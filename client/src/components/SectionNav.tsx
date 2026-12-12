import { Link, useLocation } from "wouter";

const SECTIONS = [
  { href: "/", label: "الأذكار" },
  { href: "/prayer", label: "مواقيت الصلاة" },
];

/** Two-section switcher shown under the header of the public pages. */
export default function SectionNav() {
  const [location] = useLocation();
  return (
    <nav className="border-b border-[var(--s-border)] bg-[var(--s-surface)]">
      <div className="mx-auto flex max-w-5xl gap-1 px-4 md:px-8">
        {SECTIONS.map(section => {
          const active = location === section.href;
          return (
            <Link
              key={section.href}
              href={section.href}
              className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
                active
                  ? "border-[var(--s-primary)] text-[var(--s-primary)]"
                  : "border-transparent text-[var(--s-muted)] hover:text-[var(--s-fg)]"
              }`}
            >
              {section.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
