import { GraduationCap } from "lucide-react";
import { CONTRIBUTORS } from "@/data/contributors";

export default function Contributors() {
  return (
    <section aria-labelledby="contributors-title" className="rounded-3xl border border-[var(--s-border)] bg-[var(--s-surface)] p-6 md:p-10">
      <div className="mx-auto max-w-2xl text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--s-accent)]/15 text-[var(--s-accent-text)]">
          <GraduationCap className="h-6 w-6" />
        </span>
        <h2 id="contributors-title" className="mt-4 text-2xl font-extrabold text-[var(--s-primary)]">
          الطلاب المساهمون
        </h2>
        <p className="mt-2 text-sm leading-7 text-[var(--s-muted)]">
          شكرًا لكل من أسهم بجهده في إنجاز هذا المشروع.
        </p>
      </div>
      <ul className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-2">
        {CONTRIBUTORS.map((name, index) => (
          <li
            key={name}
            className="flex items-center gap-4 rounded-2xl border border-[var(--s-border)] bg-[var(--s-bg)] px-4 py-4"
          >
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--s-primary)] text-lg font-extrabold text-white"
            >
              {name.charAt(0)}
            </span>
            <span className="text-base font-bold">{name}</span>
            <span className="sr-only">{index + 1}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
