import type { ReactNode } from "react";

/** Title band at the top of an inner page, with the geometric pattern. */
export default function PageHero({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <section className="site-hero relative overflow-hidden border-b border-black/10 text-white">
      <div className="relative mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10">
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-base leading-7 text-white/80">{subtitle}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}
