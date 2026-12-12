import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildIcs,
  currentEntry,
  format12,
  formatCountdown,
  nextEntry,
  timesFor,
  zonedParts,
  type PrayerData,
} from "@shared/prayer";

const data = JSON.parse(
  readFileSync(new URL("../shared/prayerTimes.json", import.meta.url), "utf-8")
) as PrayerData;

describe("prayer table", () => {
  it("covers all 366 days with times in increasing order", () => {
    expect(Object.keys(data.days)).toHaveLength(366);
    const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
    for (const day of Object.values(data.days)) {
      const order = [day.f1, day.f2, day.sr, day.d, day.a, day.m, day.i].map(minutes);
      expect(order.every((value, index) => index === 0 || value > order[index - 1])).toBe(true);
    }
  });

  it("converts the 12-hour source to 24-hour time", () => {
    // Source row: 1 Jan -> Fajr 05:44 / 05:59, Dhuhr 12:13, Asr 02:50, Maghrib 05:06, Isha 06:26
    expect(timesFor(data, 1, 1)).toMatchObject({ fajr1: "05:44", fajr2: "05:59", dhuhr: "12:13", asr: "14:50", maghrib: "17:06", isha: "18:26" });
  });
});

describe("next prayer", () => {
  it("finds the next prayer and the current one", () => {
    const now = new Date("2026-12-07T12:00:00Z"); // 15:00 in Baghdad
    expect(nextEntry(data, now).entry.key).toBe("maghrib");
    expect(currentEntry(data, now)?.key).toBe("asr");
  });

  it("rolls over to tomorrow after Isha, including across the new year", () => {
    const result = nextEntry(data, new Date("2026-12-31T19:00:00Z"));
    expect(result.tomorrow).toBe(true);
    expect(result.entry.key).toBe("fajr1");
    expect(result.entry.at.toISOString().slice(0, 10)).toBe("2027-01-01");
  });

  it("reads the calendar day in the table's time zone", () => {
    const parts = zonedParts(new Date("2026-12-07T22:30:00Z"), "Asia/Baghdad");
    expect([parts.day, parts.hour]).toEqual([8, 1]);
  });
});

describe("formatting and export", () => {
  it("formats clock times and countdowns", () => {
    expect(format12("17:06")).toBe("5:06 م");
    expect(format12("00:05")).toBe("12:05 ص");
    expect(formatCountdown(3_723_000)).toBe("01:02:03");
  });

  it("builds a valid calendar file with alarms", () => {
    const ics = buildIcs(data, new Date("2026-12-07T12:00:00Z"), {
      keys: ["fajr1", "fajr2", "maghrib"],
      leadMinutes: 10,
      days: 2,
      calendarName: "test",
    });
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(6);
    expect(ics).toContain("TRIGGER:-PT10M");
    expect(ics.split("\r\n").every(line => new TextEncoder().encode(line).length <= 75)).toBe(true);
  });
});
