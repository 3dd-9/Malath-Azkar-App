import { useEffect, useMemo, useState } from "react";
import { ScrollText } from "lucide-react";
import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import SearchBox from "@/components/SearchBox";
import HadithCard from "@/components/HadithCard";
import { Button } from "@/components/ui/button";
import { BOOKS, HADITHS, TOPICS, hadithOfTheDay, searchHadith, type BookKey } from "@/data/hadith";

const PAGE_SIZE = 12;

const chip = (active: boolean) =>
  `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
    active
      ? "bg-[var(--s-primary)] text-white"
      : "border border-[var(--s-input)] bg-[var(--s-surface)] text-[var(--s-muted)] hover:border-[var(--s-primary)]"
  }`;

export default function Hadith() {
  const [query, setQuery] = useState("");
  const [book, setBook] = useState<BookKey | "all">("all");
  const [topic, setTopic] = useState<string | "all">("all");
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => {
    document.title = "الحديث الشريف — مَلاذ";
  }, []);

  useEffect(() => setVisible(PAGE_SIZE), [query, book, topic]);

  const daily = useMemo(() => hadithOfTheDay(), []);
  const results = useMemo(() => searchHadith({ query, book, topic }), [query, book, topic]);
  const filtering = query.trim() !== "" || book !== "all" || topic !== "all";

  return (
    <SiteShell>
      <PageHero
        title="الحديث الشريف"
        subtitle="ابحث بالكلمات المفتاحية في أحاديث نبوية مختارة من كتب الحديث التسعة، ومعها حديث جديد كل يوم."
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
            <h2 id="daily-title" className="mb-4 flex items-center gap-3 text-xl font-extrabold text-[var(--s-primary)]">
              <span className="h-6 w-1.5 rounded-full bg-[var(--s-accent)]" />
              حديث اليوم
            </h2>
            <HadithCard hadith={daily} featured />
          </section>
        )}

        <section aria-labelledby="browse-title">
          <h2 id="browse-title" className="mb-4 flex items-center gap-3 text-xl font-extrabold text-[var(--s-primary)]">
            <span className="h-6 w-1.5 rounded-full bg-[var(--s-accent)]" />
            {filtering ? "نتائج البحث" : "تصفح الأحاديث"}
            <span className="text-base font-semibold text-[var(--s-muted)]">({results.length})</span>
          </h2>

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
          <div className="mb-6 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="التصفية حسب الموضوع">
            <button className={chip(topic === "all")} onClick={() => setTopic("all")}>
              كل المواضيع
            </button>
            {TOPICS.map(item => (
              <button key={item} className={chip(topic === item)} onClick={() => setTopic(item)}>
                {item}
              </button>
            ))}
          </div>

          <div aria-live="polite">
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
                    setTopic("all");
                  }}
                >
                  مسح البحث والتصفية
                </Button>
              </div>
            ) : (
              <>
                <div className="grid gap-4 lg:grid-cols-2">
                  {results.slice(0, visible).map(hadith => (
                    <HadithCard key={hadith.id} hadith={hadith} query={query} />
                  ))}
                </div>
                {visible < results.length && (
                  <div className="mt-6 text-center">
                    <Button
                      variant="outline"
                      className="border-[var(--s-input)] bg-[var(--s-surface)] px-8 text-[var(--s-fg)]"
                      onClick={() => setVisible(count => count + PAGE_SIZE)}
                    >
                      عرض المزيد ({results.length - visible})
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        <p className="rounded-2xl bg-[var(--s-chip-bg)] p-4 text-sm leading-7 text-[var(--s-chip-fg)]">
          الأحاديث منتقاة من {BOOKS.length} كتب فقط: {BOOKS.map(item => item.label).join("، ")}. وعدد المتاح منها
          الآن {HADITHS.length} حديثًا. يُرجى التحقق من نص الحديث ورقمه في المصدر الأصلي قبل النقل.
        </p>
      </main>
    </SiteShell>
  );
}
