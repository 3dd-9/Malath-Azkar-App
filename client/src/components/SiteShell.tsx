import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { BookOpen, Download, Home, Moon, MoonStar, ScrollText, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import RemindersButton from "@/components/RemindersButton";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import { useInstallPrompt } from "@/lib/install";
import { REPORT } from "@/data/contributors";

const SECTIONS = [
  { href: "/", label: "الرئيسية", icon: Home },
  { href: "/azkar", label: "الأذكار", icon: BookOpen },
  { href: "/hadith", label: "الحديث الشريف", icon: ScrollText },
  { href: "/prayer", label: "مواقيت الصلاة", icon: MoonStar },
];

function isActive(location: string, href: string) {
  return href === "/" ? location === "/" : location === href || location.startsWith(`${href}/`);
}

type Props = {
  children: ReactNode;
  /** Extra header actions shown before the theme toggle (e.g. page-specific settings). */
  actions?: ReactNode;
  /** Show the azkar reminders button (default true). */
  reminders?: boolean;
};

/** Common frame of every public page: header, navigation, footer and theme. */
export default function SiteShell({ children, actions, reminders = true }: Props) {
  const [location] = useLocation();
  const { theme, toggleTheme } = useSiteTheme();
  const installer = useInstallPrompt();
  const headerButton = "border-white/25 bg-white/5 text-white hover:bg-white/15 hover:text-white";

  return (
    <div
      dir="rtl"
      data-theme={theme}
      className="site flex min-h-screen flex-col bg-[var(--s-bg)] pb-20 text-[var(--s-fg)] md:pb-0"
    >
      <header className="sticky top-0 z-30 border-b border-black/20 bg-[var(--s-header)] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-8">
          <Link href="/" className="flex items-center gap-3">
            <img src="/icon.svg" alt="" className="h-10 w-10 rounded-xl bg-white/10 p-1" />
            <span className="leading-tight">
              <span className="block text-xl font-extrabold tracking-tight">مَلاذ</span>
              <span className="block text-xs text-white/70">أذكار · حديث · مواقيت</span>
            </span>
          </Link>

          <nav aria-label="التنقل الرئيسي" className="hidden items-center gap-1 md:flex">
            {SECTIONS.map(section => {
              const active = isActive(location, section.href);
              return (
                <Link
                  key={section.href}
                  href={section.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    active ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {section.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {installer.available && (
              <Button variant="outline" size="sm" onClick={installer.install} className={headerButton}>
                <Download className="ms-1 h-4 w-4" />
                <span className="hidden sm:inline">تثبيت</span>
              </Button>
            )}
            {actions}
            {reminders && <RemindersButton className={headerButton} />}
            <Button
              variant="outline"
              size="icon"
              className={headerButton}
              onClick={toggleTheme}
              aria-label="تبديل الوضع الليلي"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="border-t border-[var(--s-border)] bg-[var(--s-surface)]">
        <div className="mx-auto max-w-6xl px-4 py-8 text-center md:px-8">
          <p className="text-lg font-extrabold text-[var(--s-primary)]">مَلاذ</p>
          <p className="mt-1 text-sm text-[var(--s-muted)]">أذكار الصباح والمساء، والحديث الشريف، ومواقيت الصلاة.</p>
          <p className="mt-4 text-sm text-[var(--s-text)]">{REPORT.title}</p>
          <p className="mt-1 text-xs text-[var(--s-muted)]">
            {REPORT.schoolLabel}: {REPORT.school} · {REPORT.teacherLabel}: {REPORT.teacher}
          </p>
          <p className="mt-4 flex items-center justify-center gap-4 text-xs text-[var(--s-faint)]">
            <Link href="/about" className="hover:text-[var(--s-fg)]">
              عن المشروع والمساهمون
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/privacy" className="hover:text-[var(--s-fg)]">
              سياسة الخصوصية
            </Link>
          </p>
        </div>
      </footer>

      {/* Mobile tab bar */}
      <nav
        aria-label="التنقل السريع"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--s-border)] bg-[var(--s-surface)]/95 backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {SECTIONS.map(section => {
            const active = isActive(location, section.href);
            const Icon = section.icon;
            return (
              <Link
                key={section.href}
                href={section.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                  active ? "text-[var(--s-primary)]" : "text-[var(--s-faint)]"
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                    active ? "bg-[var(--s-chip-bg)]" : ""
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                {section.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div hidden aria-hidden="true" id="third-party-data-attribution">
        يتضمن الموقع بيانات من مشروع{" "}
        <a href="https://github.com/samt-qa/open-hadith-data/tree/v0.1.0">open-hadith-data (samt-qa)، الإصدار 0.1.0</a>
        ؛ البيانات مرخصة بموجب{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/">رخصة CC BY 4.0</a>
        . عولجت السجلات وأعيد تنسيقها لأغراض البحث والعرض، ولا يعني ذلك تأييد صاحب المصدر للموقع.
      </div>
    </div>
  );
}
