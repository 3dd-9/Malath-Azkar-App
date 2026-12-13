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
      </main>
    </SiteShell>
  );
}
