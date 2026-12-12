import { useCallback, useEffect, useRef, useState } from "react";
import { BellRing, Volume2, VolumeX, X } from "lucide-react";
import prayerJson from "@shared/prayerTimes.json";
import { PRAYERS, todayEntries, type PrayerData } from "@shared/prayer";
import { loadPrayerPrefs } from "@/hooks/useReminders";
import { playAdhan, stopAdhan } from "@/lib/adhan";
import { Button } from "@/components/ui/button";

const data = prayerJson as PrayerData;
const FIRED_KEY = "malath:adhan-last";
const WINDOW_MS = 90_000;

type Alert = { label: string; time: string; lead: number };

/**
 * Mounted once for the whole site. While any page is open it watches the clock and,
 * when a chosen prayer is due, shows a full-screen alert and plays the adhan.
 * (Notifications while the site is closed are delivered by Web Push.)
 */
export default function AdhanWatcher() {
  const [alert, setAlert] = useState<Alert | null>(null);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [playing, setPlaying] = useState(false);
  const prefsRef = useRef(loadPrayerPrefs());

  useEffect(() => {
    const refresh = () => {
      prefsRef.current = loadPrayerPrefs();
    };
    window.addEventListener("malath:prefs", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("malath:prefs", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const fire = useCallback(async (next: Alert, sound: boolean, localNotification: boolean) => {
    setAlert(next);
    setSoundBlocked(false);
    if (sound) {
      const ok = await playAdhan();
      setPlaying(ok);
      setSoundBlocked(!ok);
    }
    if (localNotification && "Notification" in window && Notification.permission === "granted") {
      try {
        const registration = await navigator.serviceWorker?.getRegistration();
        await registration?.showNotification(
          next.lead > 0 ? `بقي ${next.lead} دقيقة على ${next.label}` : `حان وقت ${next.label}`,
          { icon: "/icon-192.png", lang: "ar", dir: "rtl", tag: "malath-adhan", data: { url: "/prayer" } }
        );
      } catch {
        /* the on-screen alert is enough */
      }
    }
  }, []);

  useEffect(() => {
    const check = () => {
      const prefs = prefsRef.current;
      if (!prefs.inPage || prefs.prayers.length === 0) return;
      const now = new Date();
      for (const entry of todayEntries(data, now)) {
        if (!prefs.prayers.includes(entry.key)) continue;
        const trigger = entry.at.getTime() - prefs.lead * 60_000;
        const late = now.getTime() - trigger;
        if (late < 0 || late > WINDOW_MS) continue;
        const marker = `${entry.at.toISOString().slice(0, 10)}:${entry.key}`;
        if (localStorage.getItem(FIRED_KEY) === marker) continue;
        localStorage.setItem(FIRED_KEY, marker);
        const prayer = PRAYERS.find(item => item.key === entry.key)!;
        // With background push enabled the service worker already shows the notification.
        fire({ label: prayer.notificationTitle, time: entry.time, lead: prefs.lead }, prefs.sound, !prefs.push);
        return;
      }
    };
    const id = window.setInterval(check, 1000);
    return () => window.clearInterval(id);
  }, [fire]);

  // "Test alert" button in the settings dialog.
  useEffect(() => {
    const onTest = () =>
      fire({ label: "تجربة التنبيه", time: "", lead: 0 }, prefsRef.current.sound, false);
    window.addEventListener("malath:test-adhan", onTest);
    return () => window.removeEventListener("malath:test-adhan", onTest);
  }, [fire]);

  const close = () => {
    stopAdhan();
    setPlaying(false);
    setAlert(null);
  };

  if (!alert) return null;

  return (
    <div
      dir="rtl"
      role="alertdialog"
      aria-live="assertive"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-[#0a2a26] p-6 text-center text-white"
    >
      <BellRing className="h-14 w-14 text-[#f6d98b]" />
      <div>
        <p className="mb-2 text-lg text-white/70">
          {alert.lead > 0 ? `بقي ${alert.lead} دقيقة على` : "حان وقت"}
        </p>
        <h2 className="text-5xl font-bold">{alert.label}</h2>
        {alert.time && <p className="mt-3 text-2xl text-[#f6d98b]">{alert.time}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {soundBlocked && (
          <Button
            onClick={async () => {
              const ok = await playAdhan();
              setPlaying(ok);
              setSoundBlocked(!ok);
            }}
            className="bg-[#f6d98b] text-[#0a2a26] hover:bg-[#f0cb6a]"
          >
            <Volume2 className="ms-2 h-4 w-4" /> تشغيل الصوت
          </Button>
        )}
        {playing && (
          <Button
            variant="outline"
            onClick={() => {
              stopAdhan();
              setPlaying(false);
            }}
            className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            <VolumeX className="ms-2 h-4 w-4" /> إيقاف الصوت
          </Button>
        )}
        <Button
          variant="outline"
          onClick={close}
          className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
        >
          <X className="ms-2 h-4 w-4" /> إغلاق
        </Button>
      </div>
    </div>
  );
}
