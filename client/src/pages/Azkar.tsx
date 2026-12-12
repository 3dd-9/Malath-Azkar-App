import { useEffect, useMemo, useState } from "react";
import { BookOpen, Loader2, Type } from "lucide-react";
import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import SearchBox from "@/components/SearchBox";
import CategoryCard from "@/components/CategoryCard";
import AzkarCard from "@/components/AzkarCard";
import { Button } from "@/components/ui/button";
import { CATEGORIES, GROUPS, categoryMeta } from "@/data/categories";
import {
  doneCount,
  groupByCategory,
  matchesSearch,
  useAzkar,
  useAzkarProgress,
  useFontStep,
} from "@/lib/azkarStore";

export default function Azkar() {
  const { azkar, isLoading, isError } = useAzkar();
  const { completed, mark } = useAzkarProgress();
  const font = useFontStep();
  const [search, setSearch] = useState("");

  useEffect(() => {
    document.title = "الأذكار — مَلاذ";
  }, []);

  const grouped = useMemo(() => groupByCategory(azkar), [azkar]);

  // Known categories in display order, then any new category found in the database.
  const metas = useMemo(() => {
    const known = CATEGORIES.filter(meta => grouped.has(meta.key));
    const knownKeys = new Set(CATEGORIES.map(meta => meta.key));
    const extra = Array.from(grouped.keys())
      .filter(key => !knownKeys.has(key))
      .map(key => categoryMeta(key, grouped.get(key)?.[0]?.arabicCategory));
    return [...known, ...extra];
  }, [grouped]);

  const searching = search.trim().length > 0;
  const results = useMemo(
    () => (searching ? azkar.filter(item => matchesSearch(item, search)) : []),
    [azkar, search, searching]
  );

  return (
    <SiteShell>
      <PageHero title="الأذكار" subtitle="اختر القسم لتصل إلى أذكاره مباشرة، أو ابحث في جميع الأذكار.">
        <SearchBox
          value={search}
          onChange={setSearch}
          placeholder="ابحث في الأذكار: آية الكرسي، سيد الاستغفار…"
          label="بحث في الأذكار"
          className="max-w-xl"
        />
      </PageHero>

      <main className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10">
        {isLoading ? (
          <div className="flex min-h-48 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[var(--s-primary)]" />
          </div>
        ) : isError ? (
          <p className="rounded-2xl border border-dashed border-[var(--s-input)] bg-[var(--s-surface)] p-10 text-center text-[var(--s-muted)]">
            تعذّر تحميل الأذكار. تحقق من الاتصال ثم أعد المحاولة.
          </p>
        ) : searching ? (
          <section aria-live="polite">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">
                نتائج البحث <span className="text-[var(--s-muted)]">({results.length})</span>
              </h2>
              <Button
                variant="outline"
                size="icon"
                className="border-[var(--s-input)] bg-[var(--s-surface)] text-[var(--s-fg)]"
                onClick={font.next}
                aria-label="حجم الخط"
              >
                <Type className="h-4 w-4" />
              </Button>
            </div>
            {results.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--s-input)] bg-[var(--s-surface)] p-12 text-center">
                <BookOpen className="mx-auto mb-3 h-9 w-9 text-[var(--s-faint)]" />
                <p className="font-semibold">لا توجد أذكار مطابقة</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {results.map(item => (
                  <AzkarCard
                    key={item.id}
                    item={item}
                    showCategory
                    fontStep={font.step}
                    count={completed[item.id] ?? 0}
                    onMark={() => mark(item.id, item.repetitions ?? 1)}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <div className="space-y-12">
            {[...GROUPS, { key: "other" as const, label: "أقسام أخرى" }].map(group => {
              const items = metas.filter(meta =>
                group.key === "other"
                  ? !CATEGORIES.some(known => known.key === meta.key)
                  : meta.group === group.key && CATEGORIES.some(known => known.key === meta.key)
              );
              if (!items.length) return null;
              return (
                <section key={group.key} aria-labelledby={`group-${group.key}`}>
                  <h2
                    id={`group-${group.key}`}
                    className="mb-5 flex items-center gap-3 text-xl font-extrabold text-[var(--s-primary)]"
                  >
                    <span className="h-6 w-1.5 rounded-full bg-[var(--s-accent)]" />
                    {group.label}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map(meta => {
                      const list = grouped.get(meta.key) ?? [];
                      return (
                        <CategoryCard
                          key={meta.key}
                          meta={meta}
                          total={list.length}
                          done={doneCount(list, completed)}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </SiteShell>
  );
}
