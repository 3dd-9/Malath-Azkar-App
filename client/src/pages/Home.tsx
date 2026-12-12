import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import SectionNav from "@/components/SectionNav";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import { useInstallPrompt } from "@/lib/install";
import {
  DEFAULT_AZKAR,
  EMPTY_AZKAR,
  isIos,
  isStandalone,
  pushSupported,
  useReminders,
  type AzkarReminders,
} from "@/hooks/useReminders";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bell,
  BellRing,
  BookOpen,
  Check,
  Copy,
  Download,
  Loader2,
  Moon,
  RotateCcw,
  Search,
  Share2,
  Sun,
  Type,
} from "lucide-react";

const categoryLabels: Record<string, string> = {
  all: "الكل",
  morning: "أذكار الصباح",
  evening: "أذكار المساء",
  sleep: "أذكار النوم",
  wakeup: "الاستيقاظ",
  prayer: "بعد الصلاة",
  inprayer: "أذكار الصلاة",
  adhan: "الأذان",
  mosque: "المسجد",
  wudu: "الوضوء",
  toilet: "الخلاء",
  home: "المنزل",
  clothing: "اللباس",
  food: "الطعام والصيام",
  travel: "السفر والحج",
  distress: "الهم والكرب",
  illness: "المرض والرقية",
  istikhara: "الاستخارة",
  funeral: "الجنائز والعزاء",
  social: "السلام والمجالس",
  weather: "الريح والمطر",
  general: "أذكار متنوعة",
  quran: "أدعية من القرآن",
};

const FONT_STEPS = ["text-lg leading-9", "text-xl leading-10", "text-2xl leading-[3rem]"];

const REMINDER_LABELS: { key: keyof AzkarReminders; label: string }[] = [
  { key: "morning", label: "أذكار الصباح" },
  { key: "evening", label: "أذكار المساء" },
  { key: "sleep", label: "أذكار النوم" },
];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode / full): ignore */
  }
}

/** Today's progress; progress from previous days is discarded. */
function loadProgress(): Record<number, number> {
  try {
    const current = `malath:progress:${today()}`;
    const stale: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("malath:progress:") && key !== current) stale.push(key);
    }
    stale.forEach(key => localStorage.removeItem(key));
    return readJson<Record<number, number>>(current, {});
  } catch {
    return {};
  }
}

export default function Home() {
  const [category, setCategory] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get("c");
    return requested && requested in categoryLabels ? requested : "all";
  });
  const [search, setSearch] = useState("");
  const [completed, setCompleted] = useState<Record<number, number>>(loadProgress);
  const { theme, toggleTheme } = useSiteTheme();
  const [fontStep, setFontStep] = useState(() => {
    const stored = Number(localStorage.getItem("malath:font"));
    return stored >= 0 && stored < FONT_STEPS.length ? stored : 1;
  });
  const installer = useInstallPrompt();
  const [remindersOpen, setRemindersOpen] = useState(false);
  const reminderState = useReminders(remindersOpen);
  const [reminders, setReminders] = useState<AzkarReminders>(DEFAULT_AZKAR);
  const azkarActive = Object.values(reminderState.stored.azkar).some(Boolean);

  const azkarQuery = trpc.azkar.list.useQuery(undefined, {
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
  const usageMutation = trpc.usage.log.useMutation();
  const azkar = azkarQuery.data ?? [];

  useEffect(() => {
    localStorage.setItem("malath:font", String(fontStep));
  }, [fontStep]);

  useEffect(() => {
    writeJson(`malath:progress:${today()}`, completed);
  }, [completed]);

  // One anonymous visit count per device per day.
  useEffect(() => {
    if (localStorage.getItem("malath:visit") !== today()) {
      localStorage.setItem("malath:visit", today());
      usageMutation.mutate({ action: "visit" });
    }
    const onInstalled = () => usageMutation.mutate({ action: "install" });
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When the dialog opens, show the saved times (or the defaults when none are saved).
  useEffect(() => {
    if (!remindersOpen) return;
    const saved = reminderState.stored.azkar;
    setReminders(Object.values(saved).some(Boolean) ? saved : DEFAULT_AZKAR);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remindersOpen]);

  const categories = useMemo(() => {
    const available = Array.from(new Set(azkar.map(item => item.category)));
    return ["all", ...available.filter(item => item !== "all")];
  }, [azkar]);

  const filteredAzkar = useMemo(() => {
    const term = search.trim().toLowerCase();
    return azkar.filter(item => {
      const matchesCategory = category === "all" || item.category === category;
      const matchesSearch =
        !term ||
        `${item.title} ${item.content} ${item.arabicCategory}`.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [azkar, category, search]);

  const markProgress = (id: number, repetitions: number) =>
    setCompleted(current => ({
      ...current,
      [id]: Math.min((current[id] ?? 0) + 1, repetitions),
    }));

  const shareText = (item: (typeof azkar)[number]) =>
    `${item.title}\n\n${item.content}${item.source ? `\n\n${item.source}` : ""}\n\nمَلاذ`;

  const copyItem = async (item: (typeof azkar)[number]) => {
    try {
      await navigator.clipboard.writeText(shareText(item));
      toast.success("تم النسخ");
    } catch {
      toast.error("تعذّر النسخ");
    }
  };

  const shareItem = async (item: (typeof azkar)[number]) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: item.title, text: shareText(item) });
      } catch {
        /* cancelled by the user */
      }
    } else {
      copyItem(item);
    }
  };

  const explain = (result: string) => {
    if (result === "denied") toast.error("لم يُسمح بالإشعارات من إعدادات المتصفح");
    else if (result === "no-worker") toast.error("التذكيرات تعمل في النسخة المنشورة من الموقع فقط");
    else toast.error("تعذّر حفظ التذكيرات");
  };

  const enableReminders = async () => {
    const result = await reminderState.apply({ azkar: reminders });
    if (result === "ok") {
      toast.success("تم حفظ التذكيرات");
      setRemindersOpen(false);
    } else explain(result);
  };

  const disableReminders = async () => {
    const result = await reminderState.apply({ azkar: EMPTY_AZKAR });
    if (result === "ok") {
      toast.success("تم إيقاف تذكيرات الأذكار");
      setRemindersOpen(false);
    } else explain(result);
  };

  const headerButton =
    "border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white";

  return (
    <div
      dir="rtl"
      data-theme={theme}
      className="site min-h-screen bg-[var(--s-bg)] text-[var(--s-fg)]"
    >
      <header className="border-b border-black/20 bg-[var(--s-header)] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 md:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">مَلاذ</h1>
            <p className="text-sm text-white/70">الأذكار اليومية</p>
          </div>
          <div className="flex items-center gap-2">
            {installer.available && (
              <Button variant="outline" size="sm" onClick={installer.install} className={headerButton}>
                <Download className="ms-1 h-4 w-4" />
                <span className="hidden sm:inline">تثبيت</span>
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              className={headerButton}
              onClick={() => setFontStep(step => (step + 1) % FONT_STEPS.length)}
              aria-label="حجم الخط"
            >
              <Type className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className={headerButton}
              onClick={toggleTheme}
              aria-label="الوضع الليلي"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRemindersOpen(true)}
              className={headerButton}
            >
              {azkarActive ? <BellRing className="ms-1 h-4 w-4" /> : <Bell className="ms-1 h-4 w-4" />}
              <span className="hidden sm:inline">التذكيرات</span>
            </Button>
          </div>
        </div>
      </header>

      <SectionNav />

      <main className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-10">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h2 className="text-2xl font-bold text-[var(--s-primary)]">الأذكار</h2>
          <div className="relative w-full md:max-w-xs">
            <Search className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[var(--s-faint)]" />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="بحث"
              aria-label="بحث في الأذكار"
              className="h-10 w-full rounded-md border border-[var(--s-input)] bg-[var(--s-surface)] pe-10 ps-4 text-sm text-[var(--s-fg)] outline-none transition focus:border-[var(--s-primary)] focus:ring-2 focus:ring-[var(--s-primary)]/20"
            />
          </div>
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto border-b border-[var(--s-border)] pb-4">
          {categories.map(item => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`whitespace-nowrap rounded-md px-4 py-2 text-sm transition ${
                category === item
                  ? "bg-[var(--s-primary)] text-white"
                  : "border border-[var(--s-input)] bg-[var(--s-surface)] text-[var(--s-muted)] hover:border-[var(--s-primary)]"
              }`}
            >
              {categoryLabels[item] ?? item}
            </button>
          ))}
          {Object.keys(completed).length > 0 && (
            <button
              onClick={() => setCompleted({})}
              className="ms-auto flex items-center gap-1 whitespace-nowrap px-2 text-sm text-[var(--s-muted)] hover:text-[var(--s-fg)]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> إعادة العدّاد
            </button>
          )}
        </div>

        {azkarQuery.isLoading ? (
          <div className="flex min-h-48 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[var(--s-primary)]" />
          </div>
        ) : filteredAzkar.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--s-input)] bg-[var(--s-surface)] p-12 text-center">
            <BookOpen className="mx-auto mb-3 h-9 w-9 text-[var(--s-faint)]" />
            <p className="font-semibold">لا توجد أذكار مطابقة</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredAzkar.map(item => {
              const count = completed[item.id] ?? 0;
              const repetitions = item.repetitions ?? 1;
              const done = count >= repetitions;
              return (
                <Card
                  key={item.id}
                  className="gap-4 overflow-hidden rounded-lg border-[var(--s-border)] bg-[var(--s-surface)] text-[var(--s-fg)] shadow-none"
                >
                  <CardHeader className="pb-0">
                    <Badge
                      variant="secondary"
                      className="w-fit bg-[var(--s-chip-bg)] text-[var(--s-chip-fg)]"
                    >
                      {item.arabicCategory || categoryLabels[item.category] || "ذكر"}
                    </Badge>
                    <h3 className="pt-2 text-lg font-bold">{item.title}</h3>
                  </CardHeader>
                  <CardContent>
                    <p
                      className={`whitespace-pre-line text-[var(--s-text)] ${FONT_STEPS[fontStep]}`}
                      style={{ fontFamily: "Amiri, serif" }}
                    >
                      {item.content}
                    </p>
                    {item.source && (
                      <p className="mt-3 text-xs text-[var(--s-faint)]">المصدر: {item.source}</p>
                    )}
                  </CardContent>
                  <CardFooter className="flex items-center justify-between gap-2 border-t border-[var(--s-border)] pt-4">
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-[var(--s-muted)]"
                        onClick={() => copyItem(item)}
                        aria-label="نسخ"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-[var(--s-muted)]"
                        onClick={() => shareItem(item)}
                        aria-label="مشاركة"
                      >
                        <Share2 className="h-4 w-4" />
                      </Button>
                      <span className="ms-2 text-sm text-[var(--s-muted)]">
                        {count} / {repetitions}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => markProgress(item.id, repetitions)}
                      disabled={done}
                      className={
                        done
                          ? "bg-[var(--s-done-bg)] text-[var(--s-chip-fg)]"
                          : "bg-[var(--s-primary)] text-white hover:bg-[var(--s-primary-hover)]"
                      }
                    >
                      {done && <Check className="ms-1 h-4 w-4" />}
                      {done ? "اكتمل" : "تسجيل"}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      <footer className="flex items-center justify-center gap-4 border-t border-[var(--s-border)] py-6 text-sm text-[var(--s-faint)]">
        <span>مَلاذ</span>
        <Link href="/privacy" className="hover:text-[var(--s-fg)]">
          سياسة الخصوصية
        </Link>
      </footer>

      <Dialog open={remindersOpen} onOpenChange={setRemindersOpen}>
        <DialogContent dir="rtl" className="sm:max-w-md">
          <DialogHeader className="text-right">
            <DialogTitle>التذكيرات</DialogTitle>
            <DialogDescription>
              اختر الأوقات التي تريد أن يصلك فيها تذكير بالأذكار.
            </DialogDescription>
          </DialogHeader>

          {!pushSupported() ? (
            <p className="text-sm text-muted-foreground">
              هذا المتصفح لا يدعم التذكيرات. جرّب Chrome أو Edge أو Firefox أو Safari الحديث.
            </p>
          ) : reminderState.configLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : !reminderState.publicKey ? (
            <p className="text-sm text-muted-foreground">التذكيرات غير متاحة حاليًا.</p>
          ) : (
            <div className="space-y-4">
              {isIos() && !isStandalone() && (
                <p className="rounded-md bg-muted p-3 text-sm">
                  على iPhone وiPad: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»، وافتح مَلاذ من
                  الأيقونة، ثم فعّل التذكيرات.
                </p>
              )}
              {REMINDER_LABELS.map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={reminders[key] !== null}
                      onCheckedChange={checked =>
                        setReminders(current => ({
                          ...current,
                          [key]: checked ? DEFAULT_AZKAR[key] : null,
                        }))
                      }
                    />
                    <span className="text-sm font-medium">{label}</span>
                  </div>
                  <Input
                    type="time"
                    dir="ltr"
                    className="w-32"
                    disabled={reminders[key] === null}
                    value={reminders[key] ?? ""}
                    onChange={event =>
                      setReminders(current => ({ ...current, [key]: event.target.value || null }))
                    }
                  />
                </div>
              ))}
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={enableReminders} disabled={reminderState.saving}>
                  {reminderState.saving && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
                  {azkarActive ? "حفظ التغييرات" : "تفعيل التذكيرات"}
                </Button>
                {azkarActive && (
                  <Button variant="outline" onClick={disableReminders} disabled={reminderState.saving}>
                    إيقاف
                  </Button>
                )}
              </div>
              <p className="text-xs">
                لتنبيهات الأذان وأوقات الصلاة افتح قسم{" "}
                <Link href="/prayer" className="underline" onClick={() => setRemindersOpen(false)}>
                  مواقيت الصلاة
                </Link>
                .
              </p>
              <p className="text-xs text-muted-foreground">
                لا يلزم إنشاء حساب. يُحفظ فقط عنوان الإشعارات في متصفحك والمنطقة الزمنية وأوقاتك المختارة.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
