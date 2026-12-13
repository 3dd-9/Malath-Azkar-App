import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  hadithShareText,
  BOOK_LABEL,
  formatSources,
  normalizeQuery,
  termPattern,
  foldArabic,
  type Hadith,
} from "@/data/hadith";

/** Wraps matches of the search terms in <mark>; the text has no diacritics so offsets line up. */
function highlight(text: string, query: string) {
  const terms = normalizeQuery(query);
  if (!terms.length) return text;
  const folded = foldArabic(text);
  const ranges: [number, number][] = [];
  for (const term of terms) {
    const pattern = termPattern(term);
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(folded))) {
      const start = match.index + match[1].length + match[2].length;
      ranges.push([start, start + term.length]);
    }
  }
  if (!ranges.length) return text;
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
  }
  const parts: ReactNode[] = [];
  let cursor = 0;
  merged.forEach(([start, end], index) => {
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(
      <mark key={index} className="rounded bg-[var(--s-accent)]/25 px-0.5 text-inherit">
        {text.slice(start, end)}
      </mark>
    );
    cursor = end;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
}

export default function HadithCard({
  hadith,
  query = "",
  featured = false,
}: {
  hadith: Hadith;
  query?: string;
  featured?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const long = hadith.text.length > 420;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(hadithShareText(hadith));
      toast.success("تم النسخ");
    } catch {
      toast.error("تعذّر النسخ");
    }
  };
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "حديث شريف", text: hadithShareText(hadith) });
      } catch {
        /* cancelled by the user */
      }
    } else copy();
  };

  return (
    <article
      className={`relative flex flex-col overflow-hidden rounded-2xl border bg-[var(--s-surface)] ${
        featured ? "border-[var(--s-accent)]/50 shadow-lg shadow-black/5" : "border-[var(--s-border)]"
      }`}
    >
      <div className={`absolute inset-y-0 right-0 w-1 ${featured ? "bg-[var(--s-accent)]" : "bg-[var(--s-primary)]/60"}`} />
      <div className={`flex-1 ${featured ? "p-6 md:p-8" : "p-5 md:p-6"}`}>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[var(--s-accent)]/15 px-3 py-1 text-xs font-bold text-[var(--s-accent-text)]">
            {featured || hadith.key.startsWith("f")
              ? "مختار"
              : hadith.sources.some(source => source.book === "bukhari" || source.book === "muslim")
                ? "من الصحيحين"
                : "حديث"}
          </span>
          {hadith.kitab && (
            <span className="rounded-full bg-[var(--s-chip-bg)] px-3 py-1 text-xs font-semibold text-[var(--s-chip-fg)]">
              {hadith.kitab}
            </span>
          )}
          {hadith.topics.slice(0, 3).map(topic => (
            <span key={topic} className="rounded-full bg-[var(--s-chip-bg)] px-3 py-1 text-xs font-semibold text-[var(--s-chip-fg)]">
              {topic}
            </span>
          ))}
        </div>
        <p
          className={`whitespace-pre-line text-[var(--s-text)] ${
            featured ? "text-2xl leading-[2.6rem] md:text-3xl md:leading-[3.4rem]" : "text-xl leading-10"
          } ${long && !expanded ? "line-clamp-6" : ""}`}
          style={{ fontFamily: "Amiri, serif" }}
        >
          <span className="text-[var(--s-accent)]">«</span>
          {highlight(hadith.text, query)}
          <span className="text-[var(--s-accent)]">»</span>
        </p>
        {long && (
          <button
            type="button"
            onClick={() => setExpanded(value => !value)}
            className="mt-2 text-sm font-bold text-[var(--s-primary)] hover:underline"
          >
            {expanded ? "إخفاء" : "قراءة الحديث كاملًا"}
          </button>
        )}
        {hadith.narrator && (
          <p className="mt-4 text-sm font-semibold text-[var(--s-muted)]">عن {hadith.narrator}</p>
        )}
        {hadith.bab && <p className="mt-2 text-xs leading-6 text-[var(--s-faint)]">{hadith.bab}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          {hadith.sources.map(source => (
            <span
              key={`${source.book}${source.number ?? ""}`}
              className="rounded-md border border-[var(--s-border)] px-2.5 py-1 text-xs text-[var(--s-muted)]"
            >
              {BOOK_LABEL[source.book]}
              {source.number ? ` · ${source.number}` : ""}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-end gap-1 border-t border-[var(--s-border)] px-3 py-2">
        <Button variant="ghost" size="sm" className="text-[var(--s-muted)]" onClick={copy} aria-label={`نسخ الحديث، ${formatSources(hadith)}`}>
          <Copy className="ms-1 h-4 w-4" /> نسخ
        </Button>
        <Button variant="ghost" size="sm" className="text-[var(--s-muted)]" onClick={share}>
          <Share2 className="ms-1 h-4 w-4" /> مشاركة
        </Button>
      </div>
    </article>
  );
}
