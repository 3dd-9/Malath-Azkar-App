import { Link } from "wouter";
import { ChevronLeft } from "lucide-react";
import CategoryIcon from "@/components/CategoryIcon";
import type { CategoryMeta } from "@/data/categories";

/** A tappable card that opens one azkar category. */
export default function CategoryCard({
  meta,
  total,
  done,
}: {
  meta: CategoryMeta;
  total: number;
  /** Number of azkar in this category already completed today. */
  done: number;
}) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  return (
    <Link
      href={`/azkar/${meta.key}`}
      className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-[var(--s-border)] bg-[var(--s-surface)] p-5 transition hover:-translate-y-0.5 hover:border-[var(--s-primary)]/50 hover:shadow-lg hover:shadow-black/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--s-primary)]/25"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--s-chip-bg)] text-[var(--s-primary)] transition group-hover:bg-[var(--s-primary)] group-hover:text-white">
          <CategoryIcon name={meta.icon} className="h-6 w-6" />
        </span>
        <ChevronLeft className="mt-1 h-5 w-5 text-[var(--s-faint)] transition group-hover:-translate-x-1 group-hover:text-[var(--s-primary)]" />
      </div>
      <div>
        <h3 className="text-lg font-extrabold">{meta.label}</h3>
        {meta.description && <p className="mt-1 text-sm leading-6 text-[var(--s-muted)]">{meta.description}</p>}
      </div>
      <div className="mt-auto">
        <div className="flex items-center justify-between text-xs font-semibold text-[var(--s-muted)]">
          <span>{total} {total === 1 ? "ذكر" : total === 2 ? "ذكران" : total <= 10 ? "أذكار" : "ذكرًا"}</span>
          {done > 0 && <span className="text-[var(--s-primary)]">{done === total ? "اكتملت ✓" : `${done} من ${total}`}</span>}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--s-chip-bg)]">
          <div className="h-full rounded-full bg-[var(--s-primary)] transition-all" style={{ width: `${percent}%` }} />
        </div>
      </div>
    </Link>
  );
}
