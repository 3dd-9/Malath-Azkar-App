import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import prayerJson from "@shared/prayerTimes.json";
import {
  MONTH_NAMES,
  PRAYERS,
  PRAYER_LEADS,
  buildIcs,
  currentEntry,
  format12,
  formatCountdown,
  nextEntry,
  timesFor,
  todayEntries,
  zonedParts,
  type PrayerData,
  type PrayerKey,
} from "@shared/prayer";
import SectionNav from "@/components/SectionNav";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import {
  isIos,
  isStandalone,
  pushSupported,
  useReminders,
  type PrayerPrefs,
} from "@/hooks/useReminders";
import { useInstallPrompt } from "@/lib/install";
import { playAdhan, stopAdhan } from "@/lib/adhan";
import {
  BellRing,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Loader2,
  Maximize2,
  Moon,
  Sun,
  Volume2,
  X,
} from "lucide-react";

const data = prayerJson as PrayerData;
const COLUMNS: PrayerKey[] = PRAYERS.map(prayer => prayer.key);

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

function dateLabel(now: Date) {
  const weekday = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", {
    weekday: "long",
    timeZone: data.timezone,
  }).format(now);
  const p = zonedParts(now, data.timezone);
  return `${weekday} ${p.day} ${MONTH_NAMES[p.month - 1]} ${p.year}`;
}

/** Full-screen "clock" view that keeps the display awake. */
function ClockMode({
  now,
  show,
  onClose,
}: {
  now: Date;
  show: (hhmm: string) => string;
  onClose: () => void;
}) {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const request = async () => {
      try {
        lock = await (
          navigator as unknown as {
            wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
          }
        ).wakeLock?.request("screen") ?? null;
      } catch {
        lock = null;
      }
    };
    request();
    const onVisible = () => document.visibilityState === "visible" && request();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("keydown", onKey);
    document.documentElement.requestFullscreen?.().catch(() => {});
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("keydown", onKey);
      lock?.release().catch(() => {});
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [onClose]);

  const next = nextEntry(data, now);
  const entries = todayEntries(data, now);
  const current = currentEntry(data, now);
  const p = zonedParts(now, data.timezone);
  const clock = `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}:${String(p.second).padStart(2, "0")}`;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[90] flex flex-col items-center justify-between bg-[#071d1a] p-6 text-white"
    >
      <button
        onClick={onClose}
        aria-label="إغلاق"
        className="self-start rounded-full p-2 text-white/70 hover:bg-white/10 hover:text-white"
      >
        <X className="h-6 w-6" />
      </button>
      <div className="text-center">
        <p className="text-lg text-white/60">{dateLabel(now)}</p>
        <p className="my-4 font-mono text-7xl font-bold tabular-nums sm:text-9xl" dir="ltr">
          {clock}
        </p>
        <p className="text-xl text-white/70">
          {next.entry.label} {next.tomorrow ? "غدًا" : ""} — {show(next.entry.time)}
        </p>
        <p className="mt-2 font-mono text-4xl text-[#f6d98b] tabular-nums" dir="ltr">
          {formatCountdown(next.entry.at.getTime() - now.getTime())}
        </p>
      </div>
      <div className="grid w-full max-w-4xl grid-cols-3 gap-3 sm:grid-cols-7">
        {entries.map(entry => (
          <div
            key={entry.key}
            className={`rounded-lg border p-3 text-center ${
              current?.key === entry.key
                ? "border-[#f6d98b] bg-white/10"
                : "border-white/10"
            }`}
          >
            <p className="text-xs text-white/60">{PRAYERS.find(item => item.key === entry.key)!.short}</p>
            <p className="mt-1 text-lg font-semibold">{show(entry.time)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PrayerTimes() {
  const { theme, toggleTheme } = useSiteTheme();
  const installer = useInstallPrompt();
  const now = useNow();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [clockOpen, setClockOpen] = useState(false);
  const reminder = useReminders(settingsOpen);
  const prefs = reminder.stored.prayer;
  const [draft, setDraft] = useState<PrayerPrefs>(prefs);
  const [format, setFormat] = useState<"12" | "24">(() =>
    localStorage.getItem("malath:fmt") === "24" ? "24" : "12"
  );
  const [viewMonth, setViewMonth] = useState(() => zonedParts(new Date(), data.timezone).month);

  const show = (hhmm: string) => (format === "12" ? format12(hhmm) : hhmm);

  useEffect(() => {
    localStorage.setItem("malath:fmt", format);
  }, [format]);

  useEffect(() => {
    const previous = document.title;
    document.title = "مواقيت الصلاة — مَلاذ";
    return () => {
      document.title = previous;
    };
  }, []);

  useEffect(() => {
    if (settingsOpen) setDraft(prefs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsOpen]);

  const today = zonedParts(now, data.timezone);
  const entries = useMemo(
    () => todayEntries(data, now),
    // recompute when the calendar day or variant changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [today.day, today.month]
  );
  const next = nextEntry(data, now);
  const current = currentEntry(data, now);
  const remaining = next.entry.at.getTime() - now.getTime();

  const daysInMonth = new Date(Date.UTC(today.year, viewMonth, 0)).getUTCDate();
  const monthRows = useMemo(
    () =>
      Array.from({ length: daysInMonth }, (_, index) => ({
        day: index + 1,
        times: timesFor(data, viewMonth, index + 1),
      })),
    [daysInMonth, viewMonth]
  );

  const exportCalendar = () => {
    const keys = prefs.prayers.length ? prefs.prayers : PRAYERS.filter(p => p.key !== "sunrise").map(p => p.key);
    const ics = buildIcs(data, new Date(), {
      keys,
      leadMinutes: prefs.lead,
      days: 30,
      calendarName: "مواقيت الصلاة — مَلاذ",
    });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "malath-prayer-times.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("تم تنزيل ملف التقويم لمدة 30 يومًا");
  };

  const copyToday = async () => {
    const text = [dateLabel(now), ...entries.map(entry => `${entry.label}: ${show(entry.time)}`), "مَلاذ"].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("تم النسخ");
    } catch {
      toast.error("تعذّر النسخ");
    }
  };

  const toggleDraftPrayer = (key: PrayerKey, on: boolean) =>
    setDraft(current => ({
      ...current,
      prayers: on ? Array.from(new Set([...current.prayers, key])) : current.prayers.filter(item => item !== key),
    }));

  const saveSettings = async () => {
    if (draft.push || prefs.push) {
      const result = await reminder.apply({ prayer: draft });
      if (result === "denied") toast.error("لم يُسمح بالإشعارات من إعدادات المتصفح");
      else if (result === "no-worker") toast.error("الإشعارات تعمل في النسخة المنشورة من الموقع فقط");
      else if (result === "error") toast.error("تعذّر حفظ الإعدادات");
      else {
        toast.success("تم حفظ تنبيهات الأذان");
        setSettingsOpen(false);
      }
      return;
    }
    reminder.savePrayerLocal(draft);
    toast.success("تم حفظ تنبيهات الأذان");
    setSettingsOpen(false);
  };

  const headerButton = "border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white";
  const actionButton =
    "border-[var(--s-input)] bg-[var(--s-surface)] text-[var(--s-fg)] hover:bg-[var(--s-chip-bg)]";
  const pushPossible = pushSupported() && Boolean(reminder.publicKey);

  return (
    <div dir="rtl" data-theme={theme} className="site min-h-screen bg-[var(--s-bg)] text-[var(--s-fg)]">
      <header className="border-b border-black/20 bg-[var(--s-header)] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 md:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">مَلاذ</h1>
            <p className="text-sm text-white/70">مواقيت الصلاة — {data.place}</p>
          </div>
          <div className="flex items-center gap-2">
            {installer.available && (
              <Button variant="outline" size="sm" onClick={installer.install} className={headerButton}>
                <Download className="ms-1 h-4 w-4" />
                <span className="hidden sm:inline">تثبيت</span>
              </Button>
            )}
            <Button variant="outline" size="icon" className={headerButton} onClick={toggleTheme} aria-label="الوضع الليلي">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button variant="outline" size="sm" className={headerButton} onClick={() => setSettingsOpen(true)}>
              <BellRing className="ms-1 h-4 w-4" />
              <span className="hidden sm:inline">تنبيهات الأذان</span>
            </Button>
          </div>
        </div>
      </header>

      <SectionNav />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 md:px-8">
        {/* Next prayer */}
        <section className="rounded-lg border border-[var(--s-border)] bg-[var(--s-surface)] p-6 text-center">
          <p className="text-sm text-[var(--s-muted)]">{dateLabel(now)}</p>
          <p className="mt-4 text-sm text-[var(--s-muted)]">
            الصلاة القادمة{next.tomorrow ? " (غدًا)" : ""}
          </p>
          <h2 className="mt-1 text-4xl font-bold text-[var(--s-primary)]">{next.entry.label}</h2>
          <p className="mt-1 text-lg">{show(next.entry.time)}</p>
          <p className="mt-4 font-mono text-5xl font-bold tabular-nums" dir="ltr">
            {formatCountdown(remaining)}
          </p>
          {current && (
            <p className="mt-4 text-sm text-[var(--s-muted)]">
              الوقت الحالي: {current.label} منذ {show(current.time)}
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button variant="outline" size="sm" className={actionButton} onClick={() => setClockOpen(true)}>
              <Maximize2 className="ms-1 h-4 w-4" /> عرض على الشاشة
            </Button>
            <Button variant="outline" size="sm" className={actionButton} onClick={exportCalendar}>
              <CalendarPlus className="ms-1 h-4 w-4" /> إضافة إلى التقويم
            </Button>
            <Button variant="outline" size="sm" className={actionButton} onClick={copyToday}>
              <Copy className="ms-1 h-4 w-4" /> نسخ مواقيت اليوم
            </Button>
          </div>
        </section>

        {/* Options */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--s-muted)]">{data.place} — الأوقات بتوقيت {data.timezone}</p>
          <div className="flex items-center gap-2" role="group" aria-label="نظام الساعة">
            {(["12", "24"] as const).map(value => (
              <button
                key={value}
                onClick={() => setFormat(value)}
                className={`rounded-md px-3 py-1.5 text-sm transition ${
                  format === value
                    ? "bg-[var(--s-primary)] text-white"
                    : "border border-[var(--s-input)] bg-[var(--s-surface)] text-[var(--s-muted)] hover:border-[var(--s-primary)]"
                }`}
              >
                {value === "12" ? "12 ساعة" : "24 ساعة"}
              </button>
            ))}
          </div>
        </section>

        {/* Today */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {entries.map(entry => {
            const isNext = next.entry.key === entry.key && !next.tomorrow;
            const passed = entry.at.getTime() <= now.getTime();
            return (
              <div
                key={entry.key}
                className={`rounded-lg border p-4 text-center transition ${
                  isNext
                    ? "border-[var(--s-primary)] bg-[var(--s-chip-bg)]"
                    : "border-[var(--s-border)] bg-[var(--s-surface)]"
                } ${passed && !isNext ? "opacity-60" : ""}`}
              >
                <p className="text-sm text-[var(--s-muted)]">{entry.label}</p>
                <p className="mt-2 text-xl font-bold">{show(entry.time)}</p>
              </div>
            );
          })}
        </section>

        {/* Month */}
        <section className="overflow-hidden rounded-lg border border-[var(--s-border)] bg-[var(--s-surface)]">
          <div className="flex items-center justify-between border-b border-[var(--s-border)] px-4 py-3">
            <Button
              variant="ghost"
              size="icon"
              aria-label="الشهر التالي"
              onClick={() => setViewMonth(month => (month === 12 ? 1 : month + 1))}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
            <h3 className="font-bold">
              {MONTH_NAMES[viewMonth - 1]} ({viewMonth})
            </h3>
            <Button
              variant="ghost"
              size="icon"
              aria-label="الشهر السابق"
              onClick={() => setViewMonth(month => (month === 1 ? 12 : month - 1))}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-center text-sm">
              <thead className="bg-[var(--s-chip-bg)] text-[var(--s-chip-fg)]">
                <tr>
                  <th className="px-2 py-2 font-semibold">اليوم</th>
                  {COLUMNS.map(key => (
                    <th key={key} className="px-2 py-2 font-semibold">
                      {PRAYERS.find(p => p.key === key)!.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {monthRows.map(row => {
                  const isToday = viewMonth === today.month && row.day === today.day;
                  return (
                    <tr
                      key={row.day}
                      className={`border-t border-[var(--s-border)] ${
                        isToday ? "bg-[var(--s-chip-bg)] font-bold" : ""
                      }`}
                    >
                      <td className="px-2 py-2">{row.day}</td>
                      {COLUMNS.map(key => (
                        <td key={key} className="px-2 py-2" dir="ltr">
                          {row.times ? show(row.times[key]) : "—"}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="flex items-center justify-center gap-4 border-t border-[var(--s-border)] py-6 text-sm text-[var(--s-faint)]">
        <span>مَلاذ</span>
        <Link href="/privacy" className="hover:text-[var(--s-fg)]">
          سياسة الخصوصية
        </Link>
      </footer>

      {clockOpen && <ClockMode now={now} show={show} onClose={() => setClockOpen(false)} />}

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent dir="rtl" className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader className="text-right">
            <DialogTitle>تنبيهات الأذان</DialogTitle>
            <DialogDescription>اختر الصلوات التي تريد التنبيه لها ووقت التنبيه.</DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <div className="space-y-3">
              {PRAYERS.map(prayer => (
                <div key={prayer.key} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{prayer.label}</span>
                  <Switch
                    checked={draft.prayers.includes(prayer.key)}
                    onCheckedChange={checked => toggleDraftPrayer(prayer.key, checked)}
                  />
                </div>
              ))}
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">التنبيه قبل الوقت</p>
              <div className="flex flex-wrap gap-2">
                {PRAYER_LEADS.map(lead => (
                  <button
                    key={lead}
                    onClick={() => setDraft(current => ({ ...current, lead }))}
                    className={`rounded-md border px-3 py-1.5 text-sm ${
                      draft.lead === lead ? "border-transparent bg-primary text-primary-foreground" : "bg-background"
                    }`}
                  >
                    {lead === 0 ? "عند الوقت" : `${lead} د`}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 border-t pt-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">تنبيه على الشاشة عند فتح الموقع</p>
                  <p className="text-xs text-muted-foreground">يظهر تنبيه كامل الشاشة مع الصوت.</p>
                </div>
                <Switch checked={draft.inPage} onCheckedChange={checked => setDraft(current => ({ ...current, inPage: checked }))} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">صوت الأذان</p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      stopAdhan();
                      playAdhan().then(ok => ok || toast.error("الصوت محظور حتى تتفاعل مع الصفحة"));
                    }}
                  >
                    <Volume2 className="ms-1 h-4 w-4" /> تجربة
                  </Button>
                  <Switch checked={draft.sound} onCheckedChange={checked => setDraft(current => ({ ...current, sound: checked }))} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">إشعارات حتى عند إغلاق الموقع</p>
                  <p className="text-xs text-muted-foreground">
                    {pushPossible ? "تصل كإشعار على جهازك في وقت الأذان." : "غير متاحة على هذا المتصفح أو غير مفعّلة من الخادم."}
                  </p>
                </div>
                <Switch
                  disabled={!pushPossible}
                  checked={draft.push}
                  onCheckedChange={checked => setDraft(current => ({ ...current, push: checked }))}
                />
              </div>
              {isIos() && !isStandalone() && (
                <p className="rounded-md bg-muted p-3 text-xs">
                  على iPhone وiPad: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»، وافتح مَلاذ من الأيقونة، ثم فعّل
                  الإشعارات.
                </p>
              )}
            </div>

            <div className="flex gap-2">
              <Button className="flex-1" onClick={saveSettings} disabled={reminder.saving}>
                {reminder.saving && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
                حفظ
              </Button>
              <Button variant="outline" onClick={() => window.dispatchEvent(new Event("malath:test-adhan"))}>
                تجربة التنبيه
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              لا يلزم إنشاء حساب. يُحفظ على الخادم فقط عنوان الإشعارات والصلوات المختارة ووقت التنبيه.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
