import { Search, X } from "lucide-react";

export default function SearchBox({
  value,
  onChange,
  placeholder,
  label,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--s-faint)]" />
      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        type="search"
        className="h-12 w-full rounded-xl border border-[var(--s-input)] bg-[var(--s-surface)] pe-11 ps-12 text-base text-[var(--s-fg)] shadow-sm outline-none transition placeholder:text-[var(--s-faint)] focus:border-[var(--s-primary)] focus:ring-4 focus:ring-[var(--s-primary)]/15 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="مسح البحث"
          className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--s-faint)] hover:bg-[var(--s-chip-bg)] hover:text-[var(--s-fg)]"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
