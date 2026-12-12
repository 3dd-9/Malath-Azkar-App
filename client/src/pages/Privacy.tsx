import { useEffect } from "react";
import { Link } from "wouter";

export default function Privacy() {
  useEffect(() => {
    const previous = document.title;
    document.title = "سياسة الخصوصية — مَلاذ";
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div dir="rtl" className="min-h-screen bg-[#f7f8f6] text-[#16332f]">
      <header className="border-b border-[#0a4640] bg-[#0d554d] text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <h1 className="text-xl font-bold">سياسة الخصوصية</h1>
          <Link href="/" className="text-sm text-white/80 hover:text-white">
            الرئيسية
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-8 px-4 py-10 leading-8">
        <section>
          <h2 className="mb-2 text-lg font-bold text-[#0d554d]">الاستخدام دون حساب</h2>
          <p>
            لا يتطلب مَلاذ إنشاء حساب ولا يطلب اسمك أو بريدك أو رقم هاتفك.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-[#0d554d]">ما يُحفظ على جهازك</h2>
          <p>
            يحفظ المتصفح على جهازك فقط: تقدّمك اليومي في العدّاد، واختيارك للوضع الليلي وحجم الخط،
            وأوقات التذكير. تُحذف بيانات التقدّم تلقائيًا في اليوم التالي.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-[#0d554d]">التذكيرات</h2>
          <p>
            عند تفعيل التذكيرات نحفظ على الخادم: عنوان الإشعارات الذي يصدره متصفحك، ومنطقتك
            الزمنية، والأوقات والصلوات التي اخترتها. لا نربطها باسمك أو بأي بيانات تعريفية أخرى. تُحذف
            هذه البيانات عند إيقاف التذكيرات من الموقع أو عند إلغاء الاشتراك من المتصفح.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-[#0d554d]">الإحصاءات</h2>
          <p>
            نسجّل زيارة مجهولة واحدة في اليوم لكل جهاز لمعرفة عدد المستخدمين، دون تتبع
            للأشخاص أو لما تقرؤه.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-[#0d554d]">الخطوط</h2>
          <p>
            يُحمَّل خطا Amiri وTajawal من خدمة Google Fonts، وقد تستقبل هذه الخدمة عنوان IP
            الخاص بك وفق سياستها.
          </p>
        </section>
      </main>
    </div>
  );
}
