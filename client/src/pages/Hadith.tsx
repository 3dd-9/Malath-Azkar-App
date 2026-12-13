import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Loader2, ScrollText } from "lucide-react";
import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import SearchBox from "@/components/SearchBox";
import HadithCard from "@/components/HadithCard";
import { Button } from "@/components/ui/button";
import {
  BOOKS,
  FEATURED,
  hadithOfTheDay,
  loadCorpus,
  searchHadith,
  type BookKey,
  type Corpus,
} from "@/data/hadith";

const PAGE_SIZE = 20;

const chip = (active: boolean) =>
  `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
    active
      ? "bg-[var(--s-primary)] text-white"
      : "border border-[var(--s-input)] bg-[var(--s-surface)] text-[var(--s-muted)] hover:border-[var(--s-primary)]"
  }`;

function Title({ children, count }: { children: string; count?: number }) {
  return (
    <h2 className="mb-4 flex items-center gap-3 text-xl font-extrabold text-[var(--s-primary)]">
      <span className="h-6 w-1.5 rounded-full bg-[var(--s-accent)]" />
      {children}
      {count !== undefined && <span className="text-base font-semibold text-[var(--s-muted)]">({count})</span>}
    </h2>
  );
}

export default function Hadith() {
  const [query, setQuery] = useState("");
  const [book, setBook] = useState<BookKey | "all">("all");
  const [kitab, setKitab] = useState<string>("all");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [corpus, setCorpus] = useState<Corpus | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.title = "الحديث الشريف — مَلاذ";
  }, []);

  const deferredQuery = useDeferredValue(query);
  useEffect(() => setVisible(PAGE_SIZE), [deferredQuery, book, kitab]);
  useEffect(() => setKitab("all"), [book]);

  const daily = useMemo(() => hadithOfTheDay(), []);
  const filtering = deferredQuery.trim() !== "" || book !== "all" || kitab !== "all";
  useEffect(() => {
    if (!filtering || corpus || failed) return;
    let active = true;
    loadCorpus()
      .then(data => {
        if (active) setCorpus(data);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [filtering, corpus, failed]);

  const results = useMemo(
    () => (corpus && filtering ? searchHadith(corpus, { query: deferredQuery, book, kitab }) : []),
    [corpus, filtering, deferredQuery, book, kitab]
  );
  const kitabs = corpus && (book === "bukhari" || book === "muslim") ? corpus.kitabs[book] : [];

  return (
    <SiteShell>
      <PageHero
        title="الحديث الشريف"
        subtitle="ابحث بالكلمات المفتاحية في أحاديث من صحيح البخاري وصحيح مسلم ومختارات من كتب الحديث التسعة، ومعها حديث جديد كل يوم."
      >
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="ابحث بكلمة: الصدق، الصبر، الرحمة، الصلاة…"
          label="بحث في الأحاديث"
          className="max-w-xl"
        />
      </PageHero>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 md:px-8 md:py-10">
        {!filtering && (
          <section aria-labelledby="daily-title">
            <h2 id="daily-title" className="sr-only">حديث اليوم</h2>
            <Title>حديث اليوم</Title>
            <HadithCard hadith={daily} featured />
          </section>
        )}

        <section aria-label="الأحاديث">
          <div className="mb-3 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="التصفية حسب الكتاب">
            <button className={chip(book === "all")} onClick={() => setBook("all")}>
              كل الكتب
            </button>
            {BOOKS.map(item => (
              <button key={item.key} className={chip(book === item.key)} onClick={() => setBook(item.key)}>
                {item.label}
              </button>
            ))}
          </div>

          {kitabs.length > 0 && (
            <div className="mb-5">
              <label htmlFor="kitab" className="sr-only">
                التصفية حسب الكتاب الفرعي
              </label>
              <select
                id="kitab"
                value={kitab}
                onChange={event => setKitab(event.target.value)}
                className="h-11 w-full max-w-sm rounded-xl border border-[var(--s-input)] bg-[var(--s-surface)] px-3 text-sm text-[var(--s-fg)]"
              >
                <option value="all">كل الأبواب الكبرى</option>
                {kitabs.map(name => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!filtering ? (
            <>
              <Title count={FEATURED.length}>أحاديث مختارة</Title>
              <div className="grid gap-4 lg:grid-cols-2">
                {FEATURED.slice(0, visible).map(hadith => (
                  <HadithCard key={hadith.key} hadith={hadith} />
                ))}
              </div>
              {visible < FEATURED.length && (
                <div className="mt-6 text-center">
                  <Button
                    variant="outline"
                    className="border-[var(--s-input)] bg-[var(--s-surface)] px-8 text-[var(--s-fg)]"
                    onClick={() => setVisible(count => count + PAGE_SIZE)}
                  >
                    عرض المزيد
                  </Button>
                </div>
              )}
              <p className="mt-6 text-center text-sm text-[var(--s-muted)]">
                للوصول إلى بقية الأحاديث ({FEATURED.length.toLocaleString("ar-IQ")} مختارات، وأكثر من 12 ألف حديث عبر البحث) استعمل البحث أو اختر كتابًا.
              </p>
            </>
          ) : failed ? (
            <div className="rounded-2xl border border-dashed border-[var(--s-input)] bg-[var(--s-surface)] p-10 text-center">
              <p className="font-semibold">تعذّر تحميل الأحاديث</p>
              <Button variant="outline" className="mt-4" onClick={() => setFailed(false)}>
                إعادة المحاولة
              </Button>
            </div>
          ) : !corpus ? (
            <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-[var(--s-muted)]">
              <Loader2 className="h-7 w-7 animate-spin text-[var(--s-primary)]" />
              <p className="text-sm">جارٍ تحميل قاعدة الأحاديث للبحث…</p>
            </div>
          ) : (
            <div aria-live="polite">
              <Title count={results.length}>نتائج البحث</Title>
              {results.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--s-input)] bg-[var(--s-surface)] p-12 text-center">
                  <ScrollText className="mx-auto mb-3 h-9 w-9 text-[var(--s-faint)]" />
                  <p className="font-semibold">لا توجد أحاديث مطابقة</p>
                  <p className="mt-1 text-sm text-[var(--s-muted)]">جرّب كلمة أخرى أو أزل عوامل التصفية.</p>
                  <Button
                    variant="outline"
                    className="mt-4 border-[var(--s-input)] bg-[var(--s-surface)] text-[var(--s-fg)]"
                    onClick={() => {
                      setQuery("");
                      setBook("all");
                    }}
                  >
                    مسح البحث والتصفية
                  </Button>
                </div>
              ) : (
                <>
                  <div className="grid gap-4 lg:grid-cols-2">
                    {results.slice(0, visible).map(hadith => (
                      <HadithCard key={hadith.key} hadith={hadith} query={deferredQuery} />
                    ))}
                  </div>
                  {visible < results.length && (
                    <div className="mt-6 text-center">
                      <Button
                        variant="outline"
                        className="border-[var(--s-input)] bg-[var(--s-surface)] px-8 text-[var(--s-fg)]"
                        onClick={() => setVisible(count => count + PAGE_SIZE)}
                      >
                        عرض المزيد ({(results.length - visible).toLocaleString("ar-IQ")})
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>

        <p className="rounded-2xl bg-[var(--s-chip-bg)] p-4 text-sm leading-7 text-[var(--s-chip-fg)]">
          تنبيه: التحقق الآلي من مطابقة بعض النصوص والإحالات للمصدر لا يُعد تخريجًا علميًا مستقلًا أو حكمًا بصحة الرواية. يُرجى الرجوع إلى المصادر المعتمدة، وقد لا يظهر رقم لبعض السجلات.
        </p>
      </main>
    </SiteShell>
  );
}
