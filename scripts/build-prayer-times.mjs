// Usage: node scripts/build-prayer-times.mjs [path/to/prayer_times.csv] [IANA time zone] [place name]
// Converts the 12-hour CSV into 24-hour JSON used by the server, the site and the service worker.
import { readFileSync, writeFileSync } from "node:fs";

const input = process.argv[2] ?? "server/data/prayer_times.csv";
const timezone = process.argv[3] ?? "Asia/Baghdad";
const place = process.argv[4] ?? "قضاء الحويجة";

const text = readFileSync(input, "utf-8").replace(/^\uFEFF/, "");
const [header, ...lines] = text.split(/\r?\n/).filter(Boolean);
const columns = header.split(",");
const need = ["Month", "Day", "Fajr_1", "Fajr_2", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
for (const name of need) {
  if (!columns.includes(name)) throw new Error(`Missing column: ${name}`);
}

// The file uses a 12-hour clock without AM/PM.
function to24(value, kind) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) throw new Error(`Bad time "${value}"`);
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (["asr", "maghrib", "isha"].includes(kind) && hour < 12) hour += 12;
  if (kind === "dhuhr" && hour < 11) hour += 12;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

const days = {};
for (const line of lines) {
  const cells = line.split(",");
  const row = Object.fromEntries(columns.map((name, index) => [name, cells[index]?.trim()]));
  const month = Number(/\((\d+)\)/.exec(row.Month)?.[1]);
  const day = Number(row.Day);
  if (!month || !day) throw new Error(`Bad row: ${line}`);
  days[`${month}-${day}`] = {
    f1: to24(row.Fajr_1, "fajr"),
    f2: to24(row.Fajr_2, "fajr"),
    sr: to24(row.Sunrise, "sunrise"),
    d: to24(row.Dhuhr, "dhuhr"),
    a: to24(row.Asr, "asr"),
    m: to24(row.Maghrib, "maghrib"),
    i: to24(row.Isha, "isha"),
  };
}

// Sanity check: the six times of every day must be in increasing order.
const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
for (const [key, t] of Object.entries(days)) {
  const order = [t.f1, t.f2, t.sr, t.d, t.a, t.m, t.i].map(minutes);
  if (!order.every((value, index) => index === 0 || value > order[index - 1])) {
    throw new Error(`Times out of order on ${key}`);
  }
}

const json = JSON.stringify({ place, timezone, days });
writeFileSync("shared/prayerTimes.json", json);
writeFileSync("client/public/prayer-times.json", json);
console.log(`OK: ${Object.keys(days).length} days, time zone ${timezone}`);
