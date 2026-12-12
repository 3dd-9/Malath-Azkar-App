import { useEffect } from "react";
import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";

export default function Privacy() {
  useEffect(() => {
    const previous = document.title;
    document.title = "سياسة الخصوصية — مَلاذ";
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <SiteShell>
      <PageHero title="سياسة الخصوصية" />
      <main className="mx-auto max-w-3xl space-y-8 px-4 py-10 leading-8">
        <section>
          <h2 className="mb-2 text-lg font-bold text-[var(--s-primary)]">الاستخدام دون حساب</h2>
          <p>
            لا يتطلب مَلاذ إنشاء حساب ولا يطلب اسمك أو بريدك أو رقم هاتفك.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-[var(--s-primary)]">ما يُحفظ على جهازك</h2>
          <p>
            يحفظ المتصفح على جهازك فقط: تقدّمك اليومي في العدّاد، واختيارك للوضع الليلي وحجم الخط،
            وأوقات التذكير. تُحذف بيانات التقدّم تلقائيًا في اليوم التالي.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-[var(--s-primary)]">التذكيرات</h2>
          <p>
            عند تفعيل التذكيرات نحفظ على الخادم: عنوان الإشعارات الذي يصدره متصفحك، ومنطقتك
            الزمنية، والأوقات والصلوات التي اخترتها. لا نربطها باسمك أو بأي بيانات تعريفية أخرى. تُحذف
            هذه البيانات عند إيقاف التذكيرات من الموقع أو عند إلغاء الاشتراك من المتصفح.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-[var(--s-primary)]">الإحصاءات</h2>
          <p>
            نسجّل زيارة مجهولة واحدة في اليوم لكل جهاز لمعرفة عدد المستخدمين، دون تتبع
            للأشخاص أو لما تقرؤه.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-[var(--s-primary)]">الخطوط</h2>
          <p>
            يُحمَّل خطا Amiri وTajawal من خدمة Google Fonts، وقد تستقبل هذه الخدمة عنوان IP
            الخاص بك وفق سياستها.
          </p>
        </section>
      </main>
    </SiteShell>
  );
}
