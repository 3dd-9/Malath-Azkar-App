import { useEffect, useMemo } from "react";
import { Link, useParams } from "wouter";
import { ArrowRight, ChevronLeft, ChevronRight, Loader2, RotateCcw, Type } from "lucide-react";
import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import AzkarCard from "@/components/AzkarCard";
import CategoryIcon from "@/components/CategoryIcon";
import NotFound from "@/pages/NotFound";
import { Button } from "@/components/ui/button";
import { CATEGORIES, categoryMeta } from "@/data/categories";
import { doneCount, groupByCategory, useAzkar, useAzkarProgress, useFontStep } from "@/lib/azkarStore";

export default function AzkarCategory() {
  const { category = "" } = useParams<{ category: string }>();
  const { azkar, isLoading } = useAzkar();
  const { completed, mark, reset } = useAzkarProgress();
  const font = useFontStep();

  const grouped = useMemo(() => groupByCategory(azkar), [azkar]);
  const items = grouped.get(category) ?? [];
  const meta = categoryMeta(category, items[0]?.arabicCategory);
  const done = doneCount(items, completed);

  useEffect(() => {
    document.title = `${meta.label} — مَلاذ`;
    window.scrollTo({ top: 0 });
  }, [meta.label]);

  // Neighbours in display order (only categories that have content).
  const order = useMemo(() => CATEGORIES.filter(c => grouped.has(c.key)), [grouped]);
  const index = order.findIndex(c => c.key === category);
  const prev = index > 0 ? order[index - 1] : null;
  const next = index >= 0 && index < order.length - 1 ? order[index + 1] : null;

  if (!isLoading && items.length === 0) return <NotFound />;

  return (
    <SiteShell>
      <PageHero title={meta.label} subtitle={meta.description}>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/azkar"
            className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
          >
            <ArrowRight className="h-4 w-4" /> كل الأقسام
          </Link>
          {items.length > 0 && (
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white">
              <CategoryIcon name={meta.icon} className="h-4 w-4" />
              {done} من {items.length} مكتمل
            </span>
          )}
        </div>
      </PageHero>

      <main className="mx-auto max-w-4xl px-4 py-8 md:px-8 md:py-10">
        {isLoading ? (
          <div className="flex min-h-48 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[var(--s-primary)]" />
          </div>
        ) : (
          <>
            <div className="mb-5 flex items-center justify-end gap-2">
              {done > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-[var(--s-muted)]"
                  onClick={() => reset(items.map(item => item.id))}
                >
                  <RotateCcw className="ms-1 h-4 w-4" /> إعادة العدّاد
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="border-[var(--s-input)] bg-[var(--s-surface)] text-[var(--s-fg)]"
                onClick={font.next}
                aria-label="حجم الخط"
              >
                <Type className="ms-1 h-4 w-4" /> حجم الخط
              </Button>
            </div>

            <div className="space-y-4">
              {items.map(item => (
                <AzkarCard
                  key={item.id}
                  item={item}
                  fontStep={font.step}
                  count={completed[item.id] ?? 0}
                  onMark={() => mark(item.id, item.repetitions ?? 1)}
                />
              ))}
            </div>

            {(prev || next) && (
              <nav aria-label="الأقسام المجاورة" className="mt-10 grid gap-3 sm:grid-cols-2">
                {prev ? (
                  <Link
                    href={`/azkar/${prev.key}`}
                    className="group flex items-center gap-3 rounded-2xl border border-[var(--s-border)] bg-[var(--s-surface)] p-4 transition hover:border-[var(--s-primary)]/50"
                  >
                    <ChevronRight className="h-5 w-5 text-[var(--s-faint)] group-hover:text-[var(--s-primary)]" />
                    <span>
                      <span className="block text-xs text-[var(--s-faint)]">القسم السابق</span>
                      <span className="font-bold">{prev.label}</span>
                    </span>
                  </Link>
                ) : (
                  <span />
                )}
                {next && (
                  <Link
                    href={`/azkar/${next.key}`}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-[var(--s-border)] bg-[var(--s-surface)] p-4 transition hover:border-[var(--s-primary)]/50"
                  >
                    <span>
                      <span className="block text-xs text-[var(--s-faint)]">القسم التالي</span>
                      <span className="font-bold">{next.label}</span>
                    </span>
                    <ChevronLeft className="h-5 w-5 text-[var(--s-faint)] group-hover:text-[var(--s-primary)]" />
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </main>
    </SiteShell>
  );
}
