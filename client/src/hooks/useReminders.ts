import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { PRAYERS, type PrayerKey } from "@shared/prayer";

/**
 * One browser subscription carries two independent kinds of reminders:
 *  - azkar reminders (morning / evening / sleep at fixed times)
 *  - prayer (adhan) reminders (taken from the prayer table, optionally N minutes early)
 * Both are merged here so saving one never erases the other.
 */

export type AzkarReminders = { morning: string | null; evening: string | null; sleep: string | null };
export type PrayerPrefs = {
  prayers: PrayerKey[]; // which prayers to alert for (in-page and push)
  lead: number; // minutes before the time
  push: boolean; // background notifications requested
  inPage: boolean; // alert + sound while the site is open
  sound: boolean;
};

export const EMPTY_AZKAR: AzkarReminders = { morning: null, evening: null, sleep: null };
export const DEFAULT_AZKAR: AzkarReminders = { morning: "05:30", evening: "17:30", sleep: "22:00" };
export const DEFAULT_PRAYER: PrayerPrefs = {
  prayers: ["fajr1", "fajr2", "dhuhr", "asr", "maghrib", "isha"],
  lead: 0,
  push: false,
  inPage: false,
  sound: true,
};

const KEY = "malath:push";

type Stored = { azkar: AzkarReminders; prayer: PrayerPrefs };

function read(): Stored {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Stored>;
      const prayer = { ...DEFAULT_PRAYER, ...parsed.prayer };
      // Keep only known prayers ("fajr" from an older version becomes the second adhan).
      const valid = new Set<string>(PRAYERS.map(item => item.key));
      prayer.prayers = Array.from(
        new Set((prayer.prayers as string[]).map(key => (key === "fajr" ? "fajr2" : key)))
      ).filter(key => valid.has(key)) as PrayerKey[];
      return { azkar: { ...EMPTY_AZKAR, ...parsed.azkar }, prayer };
    }
    // Older versions stored only the azkar times.
    const legacy = localStorage.getItem("malath:reminders");
    if (legacy) return { azkar: { ...EMPTY_AZKAR, ...JSON.parse(legacy) }, prayer: DEFAULT_PRAYER };
  } catch {
    /* ignore corrupted storage */
  }
  return { azkar: EMPTY_AZKAR, prayer: DEFAULT_PRAYER };
}

export function loadPrayerPrefs(): PrayerPrefs {
  return read().prayer;
}

function write(value: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
    window.dispatchEvent(new Event("malath:prefs"));
  } catch {
    /* storage unavailable */
  }
}

/** The service worker reads this (it has no access to localStorage) when a push arrives. */
async function writeWorkerPrefs(value: Stored) {
  try {
    const cache = await caches.open("malath-prefs");
    await cache.put(
      "/__prefs",
      new Response(
        JSON.stringify({
          ...value.azkar,
          prayers: value.prayer.push ? value.prayer.prayers : [],
          lead: value.prayer.lead,
        })
      )
    );
  } catch {
    /* cache unavailable: a generic message will be shown */
  }
}

function urlBase64ToUint8Array(value: string) {
  const padded = value + "=".repeat((4 - (value.length % 4)) % 4);
  const raw = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, char => char.charCodeAt(0));
}

export const pushSupported = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
export const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as unknown as { standalone?: boolean }).standalone === true;

export type ApplyResult = "ok" | "denied" | "no-worker" | "error";

export function useReminders(active: boolean) {
  const [stored, setStored] = useState<Stored>(read);
  const [subscribed, setSubscribed] = useState(false);
  const [saving, setSaving] = useState(false);

  const config = trpc.push.config.useQuery(undefined, { enabled: active, staleTime: Infinity });
  const subscribeMutation = trpc.push.subscribe.useMutation();
  const unsubscribeMutation = trpc.push.unsubscribe.useMutation();

  useEffect(() => {
    if (!active || !pushSupported()) return;
    navigator.serviceWorker
      .getRegistration()
      .then(reg => reg?.pushManager.getSubscription())
      .then(sub => setSubscribed(Boolean(sub)))
      .catch(() => setSubscribed(false));
  }, [active]);

  /** Merge new settings and bring the browser subscription and the server in line. */
  const apply = useCallback(
    async (change: { azkar?: AzkarReminders; prayer?: PrayerPrefs }): Promise<ApplyResult> => {
      const next: Stored = {
        azkar: change.azkar ?? stored.azkar,
        prayer: change.prayer ?? stored.prayer,
      };
      const wantsAzkar = Object.values(next.azkar).some(Boolean);
      const wantsPrayerPush = next.prayer.push && next.prayer.prayers.length > 0;
      setSaving(true);
      try {
        write(next);
        setStored(next);

        if (!wantsAzkar && !wantsPrayerPush) {
          const registration = await navigator.serviceWorker?.getRegistration();
          const subscription = await registration?.pushManager.getSubscription();
          if (subscription) {
            await unsubscribeMutation.mutateAsync({ endpoint: subscription.endpoint });
            await subscription.unsubscribe();
          }
          setSubscribed(false);
          await writeWorkerPrefs(next);
          return "ok";
        }

        const publicKey = config.data?.publicKey;
        if (!publicKey) return "error";
        const registration = await navigator.serviceWorker.getRegistration();
        if (!registration) return "no-worker";
        if ((await Notification.requestPermission()) !== "granted") return "denied";

        const subscription =
          (await registration.pushManager.getSubscription()) ??
          (await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
          }));
        await subscribeMutation.mutateAsync({
          endpoint: subscription.endpoint,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          morningTime: next.azkar.morning,
          eveningTime: next.azkar.evening,
          sleepTime: next.azkar.sleep,
          prayers: wantsPrayerPush ? next.prayer.prayers : [],
          prayerLead: next.prayer.lead as 0 | 5 | 10 | 15 | 30,
        });
        await writeWorkerPrefs(next);
        setSubscribed(true);
        return "ok";
      } catch {
        return "error";
      } finally {
        setSaving(false);
      }
    },
    [stored, config.data?.publicKey, subscribeMutation, unsubscribeMutation]
  );

  /** Save prayer preferences that do not need the server (in-page alerts only). */
  const savePrayerLocal = useCallback(
    (prayer: PrayerPrefs) => {
      const next = { ...stored, prayer };
      write(next);
      setStored(next);
      writeWorkerPrefs(next);
    },
    [stored]
  );

  return {
    stored,
    subscribed,
    saving,
    publicKey: config.data?.publicKey ?? null,
    configLoading: config.isLoading,
    apply,
    savePrayerLocal,
  };
}
