import { useEffect } from "react";
import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import Contributors from "@/components/Contributors";

export default function About() {
  useEffect(() => {
    document.title = "عن المشروع — مَلاذ";
  }, []);

  return (
    <SiteShell>
      <PageHero title="عن المشروع" subtitle="مَلاذ موقع للأذكار والحديث الشريف ومواقيت الصلاة." />
      <main className="mx-auto max-w-5xl space-y-10 px-4 py-10 md:px-8">
        <Contributors />

        <section aria-labelledby="hadith-data-title" className="rounded-2xl border border-[var(--s-border)] bg-[var(--s-surface)] p-6 md:p-8">
          <h2 id="hadith-data-title" className="text-xl font-extrabold text-[var(--s-primary)]">مصدر بيانات الأحاديث</h2>
          <p className="mt-3 leading-8 text-[var(--s-muted)]">
            نُقلت بنية البيانات والتصحيحات من مشروع{" "}
            <a className="font-semibold text-[var(--s-primary)] underline" href="https://github.com/samt-qa/open-hadith-data/tree/v0.1.0" target="_blank" rel="noreferrer">
              open-hadith-data (samt-qa)، الإصدار 0.1.0
            </a>
            . وفق بيان الإصدار، بيانات المصدر مرخصة بموجب{" "}
            <a className="font-semibold text-[var(--s-primary)] underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
              رخصة المشاع الإبداعي: النسب 4.0 الدولية (CC BY 4.0)
            </a>
            {" "}(انظر أيضًا{" "}
            <a className="font-semibold text-[var(--s-primary)] underline" href="https://github.com/samt-qa/open-hadith-data/blob/v0.1.0/LICENSE-DATA.md" target="_blank" rel="noreferrer">
              رخصة البيانات في المصدر
            </a>
            ). متون الأحاديث في بيانات المصدر موصوفة بأنها ملك عام. في مَلاذ، عولجت السجلات وأعيد تنسيقها واختير بعضها لأغراض البحث والعرض؛ ولا يعني ذلك تأييد صاحب المصدر للموقع.
          </p>
          <p className="mt-3 text-sm leading-7 text-[var(--s-muted)]">
            التحقق الآلي من مطابقة بعض النصوص والإحالات للمصدر لا يُعد تخريجًا علميًا مستقلًا أو حكمًا بصحة الرواية؛ يُرجى الرجوع إلى المصادر المعتمدة، وقد لا يظهر رقم لبعض السجلات.
          </p>
        </section>
      </main>
    </SiteShell>
  );
}
