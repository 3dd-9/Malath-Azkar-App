import { useEffect, useMemo, useState } from "react";
import { Link, Redirect } from "wouter";
import { ArrowLeft, BookOpen, Clock, MoonStar, ScrollText } from "lucide-react";
import { trpc } from "@/lib/trpc";
import SiteShell from "@/components/SiteShell";
import CategoryCard from "@/components/CategoryCard";
import CategoryIcon from "@/components/CategoryIcon";
import HadithCard from "@/components/HadithCard";
import Contributors from "@/components/Contributors";
import { categoryMeta, suggestedCategory } from "@/data/categories";
import { hadithOfTheDay } from "@/data/hadith";
import { doneCount, groupByCategory, today, useAzkar, useAzkarProgress } from "@/lib/azkarStore";

const FEATURED = ["morning", "evening", "sleep", "prayer", "wakeup", "distress", "travel", "quran"];

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour >= 4 && hour < 12) return "صباح الخير";
  if (hour >= 12 && hour < 17) return "طاب يومك";
  if (hour >= 17 && hour < 21) return "مساء الخير";
  return "ليلة طيبة";
}

function dateLabel(date: Date) {
  try {
    return new Intl.DateTimeFormat("ar-IQ", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
  } catch {
    return "";
  }
}

function SectionTitle({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-3 text-xl font-extrabold text-[var(--s-primary)] md:text-2xl">
        <span className="h-6 w-1.5 rounded-full bg-[var(--s-accent)]" />
        {title}
      </h2>
      {href && (
        <Link href={href} className="flex items-center gap-1 text-sm font-semibold text-[var(--s-primary)] hover:underline">
          {linkLabel} <ArrowLeft className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

export default function Home() {
  // Old links such as /?c=morning (notifications, bookmarks) open the matching category.
  const legacy = new URLSearchParams(window.location.search).get("c");

  const { azkar } = useAzkar();
  const { completed } = useAzkarProgress();
  const usageMutation = trpc.usage.log.useMutation();
  const [now] = useState(() => new Date());

  // One anonymous visit count per device per day.
  useEffect(() => {
    try {
      if (localStorage.getItem("malath:visit") !== today()) {
        localStorage.setItem("malath:visit", today());
        usageMutation.mutate({ action: "visit" });
      }
    } catch {
      /* storage unavailable */
    }
    const onInstalled = () => usageMutation.mutate({ action: "install" });
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.title = "مَلاذ — الأذكار اليومية";
  }, []);

  const grouped = useMemo(() => groupByCategory(azkar), [azkar]);
  const suggested = categoryMeta(suggestedCategory(now));
  const hadith = useMemo(() => hadithOfTheDay(now), [now]);
  const featured = FEATURED.filter(key => grouped.has(key) || azkar.length === 0).map(key => categoryMeta(key));

  if (legacy && /^[a-z]+$/.test(legacy)) return <Redirect to={`/azkar/${legacy}`} replace />;

  const suggestedItems = grouped.get(suggested.key) ?? [];

  return (
    <SiteShell>
      <section className="site-hero relative overflow-hidden text-white">
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-12 md:px-8 md:py-16 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold text-[var(--s-hero-accent)]">{dateLabel(now)}</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {greeting(now)}،
              <br />
              اجعل ذكر الله رفيق يومك
            </h1>
            <p className="mt-4 max-w-xl text-base leading-8 text-white/80">
              أذكار الصباح والمساء والنوم وغيرها، وأحاديث نبوية مختارة من كتب الحديث التسعة، ومواقيت الصلاة مع تنبيهات
              الأذان، في مكان واحد.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/azkar"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--s-hero-accent)] px-6 py-3 text-sm font-extrabold text-[#0a2a26] shadow-lg shadow-black/20 transition hover:brightness-110"
              >
                <BookOpen className="h-4 w-4" /> تصفح الأذكار
              </Link>
              <Link
                href="/hadith"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20"
              >
                <ScrollText className="h-4 w-4" /> الحديث الشريف
              </Link>
            </div>
          </div>

          <Link
            href={`/azkar/${suggested.key}`}
            className="group rounded-3xl border border-white/20 bg-white/10 p-6 backdrop-blur transition hover:bg-white/15"
          >
            <p className="flex items-center gap-2 text-xs font-bold text-[var(--s-hero-accent)]">
              <Clock className="h-4 w-4" /> مناسب لهذا الوقت
            </p>
            <div className="mt-4 flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                <CategoryIcon name={suggested.icon} className="h-7 w-7" />
              </span>
              <div>
                <h2 className="text-2xl font-extrabold">{suggested.label}</h2>
                <p className="mt-1 text-sm text-white/75">{suggested.description}</p>
              </div>
            </div>
            <p className="mt-5 flex items-center justify-between text-sm font-bold">
              <span>
                {suggestedItems.length > 0
                  ? `${doneCount(suggestedItems, completed)} من ${suggestedItems.length} مكتمل`
                  : "ابدأ الآن"}
              </span>
              <ArrowLeft className="h-5 w-5 transition group-hover:-translate-x-1" />
            </p>
          </Link>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-10 md:px-8 md:py-14">
        <section aria-label="حديث اليوم">
          <SectionTitle title="حديث اليوم" href="/hadith" linkLabel="البحث في الأحاديث" />
          <HadithCard hadith={hadith} featured />
        </section>

        <section aria-label="أقسام الأذكار">
          <SectionTitle title="أقسام الأذكار" href="/azkar" linkLabel="عرض جميع الأقسام" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map(meta => {
              const list = grouped.get(meta.key) ?? [];
              return <CategoryCard key={meta.key} meta={meta} total={list.length} done={doneCount(list, completed)} />;
            })}
          </div>
        </section>

        <Link
          href="/prayer"
          className="group flex items-center justify-between gap-4 rounded-3xl border border-[var(--s-border)] bg-[var(--s-surface)] p-6 transition hover:border-[var(--s-primary)]/50 hover:shadow-lg hover:shadow-black/5 md:p-8"
        >
          <div className="flex items-center gap-5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--s-chip-bg)] text-[var(--s-primary)]">
              <MoonStar className="h-7 w-7" />
            </span>
            <div>
              <h2 className="text-xl font-extrabold">مواقيت الصلاة</h2>
              <p className="mt-1 text-sm leading-6 text-[var(--s-muted)]">
                أوقات الصلوات وتنبيهات الأذان والعدّ التنازلي للصلاة القادمة.
              </p>
            </div>
          </div>
          <ArrowLeft className="h-6 w-6 shrink-0 text-[var(--s-faint)] transition group-hover:-translate-x-1 group-hover:text-[var(--s-primary)]" />
        </Link>

        <Contributors />
      </main>
    </SiteShell>
  );
}
