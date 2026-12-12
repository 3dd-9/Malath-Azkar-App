import { createHash, randomBytes } from "node:crypto";
import { importJWK, SignJWT } from "jose";
import { sql } from "drizzle-orm";
import { ENV } from "./_core/env";
import { getDb, removeExpiredPushSubscriptions } from "./db";
import prayerJson from "@shared/prayerTimes.json";
import {
  PRAYERS,
  PRAYER_LEADS,
  timesFor,
  toMinutes,
  zonedParts,
  type PrayerData,
  type PrayerKey,
} from "@shared/prayer";

/**
 * Web Push without third-party libraries.
 *
 * Messages are sent WITHOUT a payload (allowed by the Push protocol), so no
 * personal data and no message encryption is needed. The service worker decides
 * what to display from the reminder times the device saved locally.
 */

export const SLOT_KINDS = ["morning", "evening", "sleep"] as const;
export type SlotKind = (typeof SLOT_KINDS)[number];

const COLUMNS: Record<SlotKind, { time: string; sent: string }> = {
  morning: { time: "morningTime", sent: "sentMorning" },
  evening: { time: "eveningTime", sent: "sentEvening" },
  sleep: { time: "sleepTime", sent: "sentSleep" },
};

// Only genuine browser push services are allowed, so the server can never be
// used to send requests to arbitrary addresses (SSRF protection).
const ALLOWED_HOSTS = [
  /(^|\.)googleapis\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)notify\.windows\.com$/,
  /(^|\.)push\.apple\.com$/,
];

export function isAllowedEndpoint(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      ALLOWED_HOSTS.some(pattern => pattern.test(url.hostname))
    );
  } catch {
    return false;
  }
}

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function hashEndpoint(endpoint: string) {
  return createHash("sha256").update(endpoint).digest("hex");
}

export function pushConfigured() {
  return Boolean(ENV.vapidPublicKey && ENV.vapidPrivateKey && ENV.vapidSubject);
}

function base64urlToBuffer(value: string) {
  return Buffer.from(value, "base64url");
}

let signingKey: Awaited<ReturnType<typeof importJWK>> | null = null;
async function getSigningKey() {
  if (signingKey) return signingKey;
  const raw = base64urlToBuffer(ENV.vapidPublicKey); // 0x04 || X || Y
  signingKey = await importJWK(
    {
      kty: "EC",
      crv: "P-256",
      x: raw.subarray(1, 33).toString("base64url"),
      y: raw.subarray(33, 65).toString("base64url"),
      d: ENV.vapidPrivateKey,
    },
    "ES256"
  );
  return signingKey;
}

const tokenCache = new Map<string, { token: string; expiresAt: number }>();
async function vapidHeader(endpoint: string) {
  const audience = new URL(endpoint).origin;
  const cached = tokenCache.get(audience);
  if (cached && cached.expiresAt > Date.now() + 60_000) {
    return `vapid t=${cached.token}, k=${ENV.vapidPublicKey}`;
  }
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "ES256", typ: "JWT" })
    .setAudience(audience)
    .setSubject(ENV.vapidSubject)
    .setExpirationTime("12h")
    .sign(await getSigningKey());
  tokenCache.set(audience, { token, expiresAt: Date.now() + 11 * 3600_000 });
  return `vapid t=${token}, k=${ENV.vapidPublicKey}`;
}

/** Local date (YYYY-MM-DD) and the last few HH:mm values in a time zone. */
export function localClock(timeZone: string, now = new Date(), windowMinutes = 3) {
  const format = (date: Date) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date);
    const get = (type: string) => parts.find(part => part.type === type)!.value;
    return {
      date: `${get("year")}-${get("month")}-${get("day")}`,
      time: `${get("hour")}:${get("minute")}`,
    };
  };
  const current = format(now);
  const times: string[] = [];
  for (let i = 0; i < windowMinutes; i++) {
    times.push(format(new Date(now.getTime() - i * 60_000)).time);
  }
  return { date: current.date, times };
}

async function sendPush(endpoint: string): Promise<"ok" | "gone" | "retry"> {
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: await vapidHeader(endpoint),
        TTL: "3600",
        Urgency: "normal",
        "Content-Length": "0",
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 404 || response.status === 410) return "gone";
    if (response.ok) return "ok";
    return "retry";
  } catch {
    return "retry";
  }
}

async function mapLimit<T>(items: T[], limit: number, worker: (item: T) => Promise<void>) {
  let index = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const item = items[index++];
      await worker(item);
    }
  });
  await Promise.all(runners);
}

type Row = { id: number; endpoint: string };

async function processSlot(kind: SlotKind, timeZone: string) {
  const db = await getDb();
  if (!db) return;
  const { time, sent } = COLUMNS[kind];
  const clock = localClock(timeZone);
  const timeColumn = sql.raw(time);
  const sentColumn = sql.raw(sent);

  // Claim rows in batches. The UPDATE is atomic, so several server instances
  // can run this loop at the same time without sending a reminder twice.
  for (let batch = 0; batch < 200; batch++) {
    const token = randomBytes(9).toString("hex");
    const result = await db.run(sql`
      UPDATE pushSubscriptions
      SET ${sentColumn} = ${clock.date}, claimToken = ${token}
      WHERE id IN (
        SELECT id FROM pushSubscriptions
        WHERE timezone = ${timeZone}
          AND ${timeColumn} IN (${sql.join(clock.times.map(value => sql`${value}`), sql`, `)})
          AND (${sentColumn} IS NULL OR ${sentColumn} <> ${clock.date})
        ORDER BY id LIMIT 500
      )
    `);
    if (!result.meta?.changes) return;

    const rows = await db.all<Row>(sql`
      SELECT id, endpoint FROM pushSubscriptions WHERE claimToken = ${token}
    `);

    const expired: number[] = [];
    await mapLimit(rows, 50, async row => {
      const outcome = await sendPush(row.endpoint);
      if (outcome === "gone") expired.push(row.id);
    });
    if (expired.length) await removeExpiredPushSubscriptions(expired);
  }
}

let timeZoneCache: { at: number; zones: string[] } | null = null;
async function activeTimeZones() {
  if (timeZoneCache && Date.now() - timeZoneCache.at < 5 * 60_000) return timeZoneCache.zones;
  const db = await getDb();
  if (!db) return [];
  const rows = await db.all<{ timezone: string }>(
    sql`SELECT DISTINCT timezone FROM pushSubscriptions`
  );
  const zones = rows.map(row => row.timezone);
  timeZoneCache = { at: Date.now(), zones };
  return zones;
}

export function invalidateTimeZoneCache() {
  timeZoneCache = null;
}

// ---- Prayer (adhan) reminders -------------------------------------------------

const prayerData = prayerJson as PrayerData;
const PRAYER_WINDOW_MINUTES = 3;

async function claimPrayer(key: PrayerKey, lead: number, date: string) {
  const db = await getDb();
  if (!db) return;
  const marker = `${date}:${key}`;

  for (let batch = 0; batch < 200; batch++) {
    const token = randomBytes(9).toString("hex");
    const result = await db.run(sql`
      UPDATE pushSubscriptions
      SET lastPrayerKey = ${marker}, prayerClaimToken = ${token}
      WHERE prayers IS NOT NULL
        AND instr(',' || prayers || ',', ',' || ${key} || ',') > 0
        AND prayerLead = ${lead}
        AND (lastPrayerKey IS NULL OR lastPrayerKey <> ${marker})
        AND id IN (
          SELECT id FROM pushSubscriptions
          WHERE prayers IS NOT NULL
            AND instr(',' || prayers || ',', ',' || ${key} || ',') > 0
            AND prayerLead = ${lead}
            AND (lastPrayerKey IS NULL OR lastPrayerKey <> ${marker})
          ORDER BY id LIMIT 500
        )
    `);
    if (!result.meta?.changes) return;

    const rows = await db.all<Row>(sql`
      SELECT id, endpoint FROM pushSubscriptions
      WHERE prayerClaimToken = ${token} AND lastPrayerKey = ${marker}
    `);

    const expired: number[] = [];
    await mapLimit(rows, 100, async row => {
      if ((await sendPush(row.endpoint)) === "gone") expired.push(row.id);
    });
    if (expired.length) await removeExpiredPushSubscriptions(expired);
  }
}

/**
 * Sends the prayer reminders that are due now. The prayer table is for one city,
 * so "now" is always read in the table's time zone, whatever the device's zone is.
 */
export async function processPrayers(now = new Date()) {
  const local = zonedParts(now, prayerData.timezone);
  const date = `${local.year}-${String(local.month).padStart(2, "0")}-${String(local.day).padStart(2, "0")}`;
  const nowMinutes = local.hour * 60 + local.minute;

  const times = timesFor(prayerData, local.month, local.day);
  if (!times) return;
  for (const prayer of PRAYERS) {
    for (const lead of PRAYER_LEADS) {
      const elapsed = nowMinutes - (toMinutes(times[prayer.key]) - lead);
      if (elapsed < 0 || elapsed >= PRAYER_WINDOW_MINUTES) continue;
      await claimPrayer(prayer.key, lead, date);
    }
  }
}

let running = false;
async function tick() {
  if (running) return;
  running = true;
  try {
    for (const zone of await activeTimeZones()) {
      for (const kind of SLOT_KINDS) {
        await processSlot(kind, zone);
      }
    }
    await processPrayers();
  } catch (error) {
    console.error("[Push] Scheduler error:", error);
  } finally {
    running = false;
  }
}

export function startPushScheduler() {
  if (!pushConfigured()) {
    console.warn("[Push] VAPID keys are not set: reminders are disabled.");
    return;
  }
  console.log("[Push] Scheduler started.");
  setInterval(tick, 60_000);
}

/** Invoked by the Cloudflare Workers Cron Trigger. */
export async function runPushScheduler() {
  if (pushConfigured()) await tick();
}
