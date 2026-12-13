/**
 * الأحاديث مأخوذة من قاعدة open-hadith-data (CC BY 4.0، ونصوص الأحاديث ملك عام):
 *  - صحيح البخاري وصحيح مسلم كاملَين (المرفوع منهما)، يُحمَّلان عند بدء البحث أو التصفية.
 *  - مجموعة منتقاة (hadith-featured.json) بُنيت من نصوص وإحالات طابقتها أداة آليًا مع القاعدة؛
 *    هذا لا يمثل تخريجًا علميًا مستقلًا أو حكمًا بصحة كل رواية. تُستعمل لحديث اليوم.
 * انظر scripts/build-hadith-data.py وdocs/HADITH_REVIEW.md.
 */
import featuredRaw from "./hadith-featured.json";

export type BookKey =
  | "bukhari"
  | "muslim"
  | "abudawud"
  | "tirmidhi"
  | "nasai"
  | "ibnmajah"
  | "malik"
  | "darimi"
  | "ahmad";

export const BOOKS: { key: BookKey; label: string }[] = [
  { key: "bukhari", label: "صحيح البخاري" },
  { key: "muslim", label: "صحيح مسلم" },
  { key: "abudawud", label: "سنن أبي داود" },
  { key: "tirmidhi", label: "سنن الترمذي" },
  { key: "nasai", label: "سنن النسائي" },
  { key: "ibnmajah", label: "سنن ابن ماجه" },
  { key: "malik", label: "موطأ مالك" },
  { key: "darimi", label: "سنن الدارمي" },
  { key: "ahmad", label: "مسند أحمد" },
];

export const BOOK_LABEL = Object.fromEntries(BOOKS.map(b => [b.key, b.label])) as Record<BookKey, string>;

export type HadithSource = { book: BookKey; number?: string };

export type Hadith = {
  key: string;
  text: string;
  /** اسم الراوي (الصحابي) بصيغة الترضي، إن كان معلومًا. */
  narrator?: string;
  sources: HadithSource[];
  topics: string[];
  kitab?: string;
  bab?: string;
};

type FeaturedRaw = {
  id: number;
  text: string;
  narrator: string;
  topics: string[];
  sources: { book: string; number: string }[];
};

/** المختارات: تُستعمل لحديث اليوم ولقسم «أحاديث مختارة». */
export const FEATURED: Hadith[] = (featuredRaw as FeaturedRaw[]).map(item => ({
  key: `f${item.id}`,
  text: item.text,
  narrator: item.narrator,
  topics: item.topics,
  sources: item.sources.map(source => ({ book: source.book as BookKey, number: source.number })),
}));

type Payload = { kitab: string[]; bab: string[]; rows: [string | null, number, number, string][] };

export type Corpus = {
  entries: { hadith: Hadith; folded: string }[];
  kitabs: Record<"bukhari" | "muslim", string[]>;
  total: number;
};

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** توحيد الحروف لتوسيع البحث: الهمزات والياء والتاء المربوطة. الطول يبقى كما هو. */
export function foldArabic(value: string) {
  return value
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toLowerCase();
}

export function normalizeQuery(value: string) {
  return foldArabic(value.replace(DIACRITICS, "")).trim().split(/\s+/).filter(Boolean);
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * يطابق الكلمة كاملةً مع السوابق (و ف ب ل ك + ال) واللواحق الشائعة، فلا تطابق «الصدق» كلمة «الصدقة».
 * المجموعات: 1 = ما قبل الكلمة، 2 = السابقة، 3 = الكلمة نفسها.
 */
export function termPattern(term: string) {
  return new RegExp(
    `(^|[^\\p{L}])([وفبلك]?(?:ال)?)(${escapeRegExp(term)})(?:ها|هم|هما|كم|نا|ان|ين|ون|ات|ك|ي|ا)?(?![\\p{L}])`,
    "gu"
  );
}

async function fetchBook(book: "bukhari" | "muslim"): Promise<Payload> {
  const response = await fetch(`/data/hadith/${book}.json`);
  if (!response.ok) throw new Error(`hadith ${book}: ${response.status}`);
  return response.json();
}

let corpusPromise: Promise<Corpus> | null = null;

/** يحمّل صحيحَي البخاري ومسلم مرة واحدة ويبني فهرس البحث. */
export function loadCorpus(): Promise<Corpus> {
  if (!corpusPromise) {
    corpusPromise = Promise.all([fetchBook("bukhari"), fetchBook("muslim")])
      .then(([bukhari, muslim]) => {
        const entries: Corpus["entries"] = [];
        const add = (book: "bukhari" | "muslim", data: Payload) => {
          data.rows.forEach(([number, kitabIndex, babIndex, text], index) => {
            const kitab = kitabIndex >= 0 ? data.kitab[kitabIndex] : undefined;
            const bab = babIndex >= 0 ? data.bab[babIndex] : undefined;
            entries.push({
              hadith: {
                key: `${book}:${index}`,
                text,
                sources: [{ book, number: number ?? undefined }],
                topics: [],
                kitab,
                bab,
              },
              folded: foldArabic(`${text} ${kitab ?? ""} ${bab ?? ""}`),
            });
          });
        };
        add("bukhari", bukhari);
        add("muslim", muslim);
        // المختارات التي ليست في الصحيحين تدخل في البحث أيضًا.
        for (const hadith of FEATURED) {
          if (hadith.sources.some(s => s.book === "bukhari" || s.book === "muslim")) continue;
          entries.push({
            hadith,
            folded: foldArabic(`${hadith.text} ${hadith.topics.join(" ")} ${hadith.narrator ?? ""}`),
          });
        }
        return {
          entries,
          kitabs: { bukhari: bukhari.kitab, muslim: muslim.kitab },
          total: entries.length,
        };
      })
      .catch(error => {
        corpusPromise = null; // allow retry
        throw error;
      });
  }
  return corpusPromise;
}

export type HadithFilter = { query: string; book: BookKey | "all"; kitab: string | "all" };

export function searchHadith(corpus: Corpus, { query, book, kitab }: HadithFilter): Hadith[] {
  const terms = normalizeQuery(query);
  const patterns = terms.map(termPattern);
  const scored: { hadith: Hadith; score: number }[] = [];
  for (const { hadith, folded } of corpus.entries) {
    if (book !== "all" && !hadith.sources.some(s => s.book === book)) continue;
    if (kitab !== "all" && hadith.kitab !== kitab) continue;
    let score = 0;
    let matches = true;
    for (const pattern of patterns) {
      pattern.lastIndex = 0;
      let count = 0;
      while (count < 3 && pattern.exec(folded)) count++;
      if (count === 0) {
        matches = false;
        break;
      }
      score += count;
    }
    if (matches) scored.push({ hadith, score: patterns.length ? score / Math.sqrt(folded.length) : 0 });
  }
  // مع وجود كلمات بحث: الأحاديث الأكثر تركيزًا على الكلمة أولًا (فلا تتصدر الروايات الطويلة).
  if (terms.length) scored.sort((a, b) => b.score - a.score);
  return scored.map(item => item.hadith);
}

function dayNumber(date: Date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

function gcd(a: number, c: number): number {
  return c === 0 ? a : gcd(c, a % c);
}

/** حديث اليوم: يتبدل كل يوم بحسب تاريخ الجهاز، ولا يتكرر حديث قبل أن تُعرض بقية المختارات. */
export function hadithOfTheDay(date = new Date()): Hadith {
  const n = FEATURED.length;
  let step = 7;
  while (gcd(step, n) !== 1) step++;
  return FEATURED[(dayNumber(date) * step) % n];
}

export function formatSources(h: Hadith) {
  return h.sources
    .map(s => (s.number ? `${BOOK_LABEL[s.book]} (${s.number})` : BOOK_LABEL[s.book]))
    .join("، ");
}

export function hadithShareText(h: Hadith) {
  const lines = [`«${h.text}»`];
  if (h.narrator) lines.push(`عن ${h.narrator}`);
  lines.push(`المصدر: ${formatSources(h)}`, "", "مَلاذ");
  return lines.join("\n");
}
