import { useEffect, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Loader2, ArrowRight, BarChart3, LogOut } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

function Stat({ label, value }: { label: string; value: number }) {
  return <Card className="border-[#dce7df] shadow-sm"><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-[#668078]">{label}</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-[#0d554d]">{value.toLocaleString("ar-EG")}</div></CardContent></Card>;
}

export default function Statistics() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { data, isLoading, isError } = trpc.statistics.summary.useQuery(undefined, {
    enabled: authenticated === true,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/admin/stats/session", { credentials: "same-origin", cache: "no-store" })
      .then(response => response.json() as Promise<{ authenticated?: boolean }>)
      .then(result => { if (active) setAuthenticated(result.authenticated === true); })
      .catch(() => { if (active) setAuthenticated(false); });
    return () => { active = false; };
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setLoginError("");
    try {
      const response = await fetch("/api/admin/stats/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "تعذر تسجيل الدخول");
      setPassword("");
      setAuthenticated(true);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "تعذر تسجيل الدخول");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/stats/logout", { method: "POST", credentials: "same-origin" });
    setAuthenticated(false);
  }

  return <div dir="rtl" className="min-h-screen bg-[#f7f8f6] text-[#16332f]">
    <header className="border-b border-[#0a4640] bg-[#0d554d] text-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 md:px-8"><div className="flex items-center gap-3"><BarChart3 className="h-5 w-5 text-[#f6d98b]" /><h1 className="text-xl font-bold">إحصائيات مَلاذ — الإدارة</h1></div><div className="flex items-center gap-4">{authenticated && <button onClick={handleLogout} className="flex items-center gap-2 text-sm text-[#dcece5] transition hover:text-white"><LogOut className="h-4 w-4" /> تسجيل الخروج</button>}<Link href="/" className="flex items-center gap-2 text-sm text-[#dcece5] transition hover:text-white"><ArrowRight className="h-4 w-4" /> العودة للموقع</Link></div></div></header>
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">
      {authenticated === null ? <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-[#0d554d]" /></div> : !authenticated ? <div className="mx-auto max-w-md py-12"><Card className="border-[#dce7df] shadow-sm"><CardHeader><CardTitle className="text-xl">دخول الإدارة</CardTitle><p className="text-sm text-[#668078]">أدخل كلمة مرور الإدارة للوصول إلى إحصاءات مَلاذ.</p></CardHeader><CardContent><form onSubmit={handleLogin} className="space-y-4"><label htmlFor="admin-password" className="block text-sm font-medium">كلمة المرور</label><input id="admin-password" type="password" autoComplete="current-password" required maxLength={512} value={password} onChange={event => setPassword(event.target.value)} className="w-full rounded-md border border-[#dce7df] bg-white px-3 py-2 text-left outline-none focus:border-[#0d554d] focus:ring-2 focus:ring-[#0d554d]/20" dir="ltr" /><button type="submit" disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-md bg-[#0d554d] px-4 py-2 font-semibold text-white transition hover:bg-[#0a4640] disabled:opacity-60">{submitting && <Loader2 className="h-4 w-4 animate-spin" />}دخول</button>{loginError && <p role="alert" className="text-sm text-red-700">{loginError}</p>}</form></CardContent></Card></div> : <><div className="mb-8"><p className="mb-2 text-sm font-semibold text-[#b17e22]">أثر مَلاذ</p><h2 className="text-3xl font-bold text-[#16332f]">نظرة عامة على الاستخدام</h2><p className="mt-2 text-sm text-[#668078]">إحصاءات مجمّعة ومجهولة الهوية عن نمو الموقع والوصول إلى الأذكار.</p></div>
        {isLoading ? <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-[#0d554d]" /></div> : isError || !data ? <Card className="border-[#ead8bb] bg-[#fffaf0]"><CardContent className="py-12 text-center text-[#7a5c1e]">تعذر تحميل الإحصاءات حاليًا. حاول تحديث الصفحة لاحقًا.</CardContent></Card> : <div className="space-y-6"><div className="grid grid-cols-2 gap-4 md:grid-cols-5"><Stat label="زيارات اليوم" value={data.visitsToday} /><Stat label="إجمالي الزيارات" value={data.visitsTotal} /><Stat label="المشتركون في التذكيرات" value={data.subscribers} /><Stat label="الأذكار المفعّلة" value={data.activeAzkar} /><Stat label="إجمالي الأذكار" value={data.totalAzkar} /></div><div className="grid gap-6 lg:grid-cols-2"><Card className="border-[#dce7df] shadow-sm"><CardHeader><CardTitle className="text-base">الزيارات آخر 14 يومًا</CardTitle></CardHeader><CardContent className="h-72" dir="ltr">{data.daily.length === 0 ? <p className="py-12 text-center text-sm text-muted-foreground">لا توجد بيانات بعد</p> : <ResponsiveContainer width="100%" height="100%"><BarChart data={data.daily}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" tickFormatter={value => String(value).slice(5)} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="visits" name="الزيارات" fill="#0d554d" isAnimationActive={false} radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>}</CardContent></Card><Card className="border-[#dce7df] shadow-sm"><CardHeader><CardTitle className="text-base">الأذكار حسب التصنيف</CardTitle></CardHeader><CardContent className="h-72" dir="ltr">{data.categories.length === 0 ? <p className="py-12 text-center text-sm text-muted-foreground">لا توجد أذكار بعد</p> : <ResponsiveContainer width="100%" height="100%"><BarChart data={data.categories} layout="vertical" margin={{ left: 8, right: 8 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="value" name="الأذكار" fill="#b17e22" isAnimationActive={false} radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer>}</CardContent></Card></div><p className="text-xs text-[#668078]">الزيارات تُحسب مرة واحدة في اليوم لكل جهاز، وتُعرض بتوقيت الخادم.</p></div>}
      </>}
    </main>
  </div>;
}
