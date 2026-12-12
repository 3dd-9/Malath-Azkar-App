import { toast } from "sonner";
import { Check, Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FONT_STEPS, shareText, type AzkarItem } from "@/lib/azkarStore";
import { categoryMeta } from "@/data/categories";

export default function AzkarCard({
  item,
  count,
  fontStep,
  onMark,
  showCategory = false,
}: {
  item: AzkarItem;
  count: number;
  fontStep: number;
  onMark: () => void;
  showCategory?: boolean;
}) {
  const repetitions = item.repetitions ?? 1;
  const done = count >= repetitions;
  const percent = Math.min(100, Math.round((count / repetitions) * 100));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText(item));
      toast.success("تم النسخ");
    } catch {
      toast.error("تعذّر النسخ");
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: item.title, text: shareText(item) });
      } catch {
        /* cancelled by the user */
      }
    } else {
      copy();
    }
  };

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl border bg-[var(--s-surface)] transition ${
        done ? "border-[var(--s-primary)]/40" : "border-[var(--s-border)]"
      }`}
    >
      <div className="flex-1 p-5 md:p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold leading-7">{item.title}</h3>
          {showCategory && (
            <span className="shrink-0 rounded-full bg-[var(--s-chip-bg)] px-3 py-1 text-xs font-semibold text-[var(--s-chip-fg)]">
              {item.arabicCategory || categoryMeta(item.category).label}
            </span>
          )}
        </div>
        <p
          className={`mt-4 whitespace-pre-line text-[var(--s-text)] ${FONT_STEPS[fontStep]}`}
          style={{ fontFamily: "Amiri, serif" }}
        >
          {item.content}
        </p>
        {item.source && <p className="mt-4 text-xs leading-6 text-[var(--s-faint)]">المصدر: {item.source}</p>}
      </div>

      <div className="h-1 bg-[var(--s-chip-bg)]">
        <div
          className="h-full bg-[var(--s-primary)] transition-all duration-300"
          style={{ width: `${percent}%` }}
          role="progressbar"
          aria-valuenow={count}
          aria-valuemin={0}
          aria-valuemax={repetitions}
        />
      </div>

      <div className="flex items-center justify-between gap-2 bg-[var(--s-surface)] px-4 py-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-9 w-9 text-[var(--s-muted)]" onClick={copy} aria-label="نسخ">
            <Copy className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-9 w-9 text-[var(--s-muted)]" onClick={share} aria-label="مشاركة">
            <Share2 className="h-4 w-4" />
          </Button>
          <span className="ms-2 text-sm font-semibold tabular-nums text-[var(--s-muted)]">
            {count} / {repetitions}
          </span>
        </div>
        <Button
          size="sm"
          onClick={onMark}
          disabled={done}
          className={
            done
              ? "bg-[var(--s-done-bg)] text-[var(--s-chip-fg)] disabled:opacity-100"
              : "bg-[var(--s-primary)] text-white hover:bg-[var(--s-primary-hover)]"
          }
        >
          {done && <Check className="ms-1 h-4 w-4" />}
          {done ? "اكتمل" : "تسجيل"}
        </Button>
      </div>
    </article>
  );
}
