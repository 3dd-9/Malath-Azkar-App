/**
 * Prayer-time logic shared by the website, the server scheduler and the tests.
 * Pure functions only: no browser or server APIs besides Intl.
 */

export type PrayerKey = "fajr1" | "fajr2" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";

export type DayTimes = {
  f1: string; // Fajr (first)
  f2: string; // Fajr (second)
  sr: string; // Sunrise
  d: string; // Dhuhr
  a: string; // Asr
  m: string; // Maghrib
  i: string; // Isha
};

export type PrayerData = {
  place?: string;
  timezone: string;
  days: Record<string, DayTimes>;
};

export const PRAYERS: { key: PrayerKey; label: string; short: string; notificationTitle: string }[] = [
  { key: "fajr1", label: "الفجر — الأذان الأول", short: "الفجر 1", notificationTitle: "الأذان الأول للفجر" },
  { key: "fajr2", label: "الفجر — الأذان الثاني", short: "الفجر 2", notificationTitle: "الأذان الثاني للفجر" },
  { key: "sunrise", label: "الشروق", short: "الشروق", notificationTitle: "الشروق" },
  { key: "dhuhr", label: "الظهر", short: "الظهر", notificationTitle: "صلاة الظهر" },
  { key: "asr", label: "العصر", short: "العصر", notificationTitle: "صلاة العصر" },
  { key: "maghrib", label: "المغرب", short: "المغرب", notificationTitle: "صلاة المغرب" },
  { key: "isha", label: "العشاء", short: "العشاء", notificationTitle: "صلاة العشاء" },
];

export const PRAYER_LEADS = [0, 5, 10, 15, 30] as const;
export const MONTH_NAMES = [
  "كانون الثاني",
  "شباط",
  "آذار",
  "نيسان",
  "أيار",
  "حزيران",
  "تموز",
  "آب",
  "أيلول",
  "تشرين الأول",
  "تشرين الثاني",
  "كانون الأول",
];

export type Zoned = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatterFor(timeZone: string) {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** Calendar fields of an instant as seen in a time zone. */
export function zonedParts(date: Date, timeZone: string): Zoned {
  const parts = formatterFor(timeZone).formatToParts(date);
  const get = (type: string) => Number(parts.find(part => part.type === type)!.value);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

function offsetMs(instant: number, timeZone: string) {
  const p = zonedParts(new Date(instant), timeZone);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(instant / 1000) * 1000;
}

/** The instant at which a wall-clock time happens in a time zone. */
export function zonedToInstant(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string
): Date {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  let instant = guess - offsetMs(guess, timeZone);
  instant = guess - offsetMs(instant, timeZone);
  return new Date(instant);
}

export function toMinutes(hhmm: string) {
  return Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
}

/** Times for one calendar day; 29 February falls back to 28 February if absent. */
export function timesFor(data: PrayerData, month: number, day: number) {
  const row = data.days[`${month}-${day}`] ?? data.days[`${month}-${day - 1}`];
  if (!row) return null;
  return {
    fajr1: row.f1,
    fajr2: row.f2,
    sunrise: row.sr,
    dhuhr: row.d,
    asr: row.a,
    maghrib: row.m,
    isha: row.i,
  } satisfies Record<PrayerKey, string>;
}

export type DayEntry = {
  key: PrayerKey;
  label: string;
  time: string; // HH:mm
  at: Date; // instant
};

function dayEntries(data: PrayerData, year: number, month: number, day: number): DayEntry[] {
  const times = timesFor(data, month, day);
  if (!times) return [];
  return PRAYERS.map(prayer => {
    const time = times[prayer.key];
    return {
      key: prayer.key,
      label: prayer.label,
      time,
      at: zonedToInstant(year, month, day, Number(time.slice(0, 2)), Number(time.slice(3, 5)), data.timezone),
    };
  });
}

export function todayEntries(data: PrayerData, now: Date) {
  const p = zonedParts(now, data.timezone);
  return dayEntries(data, p.year, p.month, p.day);
}

/** Next prayer (or sunrise) after `now`, rolling over to tomorrow after Isha. */
export function nextEntry(data: PrayerData, now: Date) {
  const p = zonedParts(now, data.timezone);
  const today = dayEntries(data, p.year, p.month, p.day);
  const upcoming = today.find(entry => entry.at.getTime() > now.getTime());
  if (upcoming) return { entry: upcoming, tomorrow: false };
  const tomorrowDate = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
  const tomorrow = dayEntries(
    data,
    tomorrowDate.getUTCFullYear(),
    tomorrowDate.getUTCMonth() + 1,
    tomorrowDate.getUTCDate()
  );
  return { entry: tomorrow[0], tomorrow: true };
}

/** The entry whose time has most recently passed (null before today's Fajr). */
export function currentEntry(data: PrayerData, now: Date) {
  const today = todayEntries(data, now);
  let current: DayEntry | null = null;
  for (const entry of today) {
    if (entry.at.getTime() <= now.getTime()) current = entry;
  }
  return current;
}

export function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** 24-hour "HH:mm" -> Arabic 12-hour text, e.g. "5:06 م". */
export function format12(hhmm: string) {
  const h = Number(hhmm.slice(0, 2));
  const suffix = h >= 12 ? "م" : "ص";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${hhmm.slice(3, 5)} ${suffix}`;
}

// ---- Calendar export ------------------------------------------------------

function icsDate(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function icsEscape(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function fold(line: string) {
  // Fold by characters (<= 24) so multi-byte Arabic text never exceeds 75 octets per line.
  const chars = Array.from(line);
  if (chars.length <= 24) return line;
  const chunks: string[] = [];
  for (let i = 0; i < chars.length; i += 24) chunks.push(chars.slice(i, i + 24).join(""));
  return chunks.join("\r\n ");
}

export type IcsOptions = {
  keys: PrayerKey[];
  leadMinutes: number;
  days: number;
  calendarName: string;
};

/** iCalendar file with one event + alarm per selected prayer for the coming days. */
export function buildIcs(data: PrayerData, from: Date, options: IcsOptions) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Malath//Prayer Times//AR",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${icsEscape(options.calendarName)}`,
  ];
  const start = zonedParts(from, data.timezone);
  const stamp = icsDate(from);
  for (let offset = 0; offset < options.days; offset++) {
    const date = new Date(Date.UTC(start.year, start.month - 1, start.day + offset));
    const entries = dayEntries(
      data,
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate()
    );
    for (const entry of entries) {
      if (!options.keys.includes(entry.key)) continue;
      const prayer = PRAYERS.find(item => item.key === entry.key)!;
      const end = new Date(entry.at.getTime() + 15 * 60_000);
      lines.push(
        "BEGIN:VEVENT",
        `UID:${entry.key}-${icsDate(entry.at)}@malath`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${icsDate(entry.at)}`,
        `DTEND:${icsDate(end)}`,
        `SUMMARY:${icsEscape(prayer.notificationTitle)}`,
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${icsEscape(prayer.notificationTitle)}`,
        `TRIGGER:-PT${Math.max(0, options.leadMinutes)}M`,
        "END:VALARM",
        "END:VEVENT"
      );
    }
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
