import { CONTRIBUTORS, REPORT } from "@/data/contributors";

/** Names of the contributing students and the school project details. */
export default function Contributors({ heading = true }: { heading?: boolean }) {
  return (
    <section
      aria-labelledby="contributors-title"
      className="rounded-3xl border border-[var(--s-border)] bg-[var(--s-surface)] p-6 md:p-10"
    >
      <div className="text-center">
        {heading && (
          <>
            <p className="text-sm font-bold text-[var(--s-accent-text)]">{REPORT.title}</p>
            <h2 id="contributors-title" className="mt-1 text-2xl font-extrabold text-[var(--s-primary)]">
              الطلاب المساهمون
            </h2>
          </>
        )}
      </div>
      <ul className="mx-auto mt-6 flex max-w-4xl flex-wrap justify-center gap-3">
        {CONTRIBUTORS.map(name => (
          <li
            key={name}
            className="flex w-full items-center gap-3 rounded-xl border border-[var(--s-border)] bg-[var(--s-bg)] px-4 py-3 sm:w-[calc(50%-0.375rem)] lg:w-[calc(25%-0.5625rem)]"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--s-primary)] text-base font-extrabold text-white"
            >
              {name.charAt(0)}
            </span>
            <span className="text-sm font-bold leading-6">{name}</span>
          </li>
        ))}
      </ul>
      <div className="mx-auto mt-8 flex max-w-2xl flex-col items-center gap-1 border-t border-[var(--s-border)] pt-6 text-center">
        <p className="text-sm text-[var(--s-muted)]">
          {REPORT.schoolLabel}: <span className="font-bold text-[var(--s-fg)]">{REPORT.school}</span>
        </p>
        <p className="text-sm text-[var(--s-muted)]">
          {REPORT.teacherLabel}: <span className="font-bold text-[var(--s-fg)]">{REPORT.teacher}</span>
        </p>
      </div>
    </section>
  );
}
