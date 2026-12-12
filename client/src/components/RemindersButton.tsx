import { useEffect, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { Bell, BellRing, Loader2 } from "lucide-react";
import {
  DEFAULT_AZKAR,
  EMPTY_AZKAR,
  isIos,
  isStandalone,
  pushSupported,
  useReminders,
  type AzkarReminders,
} from "@/hooks/useReminders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const REMINDER_LABELS: { key: keyof AzkarReminders; label: string }[] = [
  { key: "morning", label: "أذكار الصباح" },
  { key: "evening", label: "أذكار المساء" },
  { key: "sleep", label: "أذكار النوم" },
];

/** Header button + dialog for the daily azkar reminders. */
export default function RemindersButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const state = useReminders(open);
  const [reminders, setReminders] = useState<AzkarReminders>(DEFAULT_AZKAR);
  const active = Object.values(state.stored.azkar).some(Boolean);

  // When the dialog opens, show the saved times (or the defaults when none are saved).
  useEffect(() => {
    if (!open) return;
    const saved = state.stored.azkar;
    setReminders(Object.values(saved).some(Boolean) ? saved : DEFAULT_AZKAR);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const explain = (result: string) => {
    if (result === "denied") toast.error("لم يُسمح بالإشعارات من إعدادات المتصفح");
    else if (result === "no-worker") toast.error("التذكيرات تعمل في النسخة المنشورة من الموقع فقط");
    else toast.error("تعذّر حفظ التذكيرات");
  };

  const enable = async () => {
    const result = await state.apply({ azkar: reminders });
    if (result === "ok") {
      toast.success("تم حفظ التذكيرات");
      setOpen(false);
    } else explain(result);
  };

  const disable = async () => {
    const result = await state.apply({ azkar: EMPTY_AZKAR });
    if (result === "ok") {
      toast.success("تم إيقاف تذكيرات الأذكار");
      setOpen(false);
    } else explain(result);
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className={className}>
        {active ? <BellRing className="ms-1 h-4 w-4" /> : <Bell className="ms-1 h-4 w-4" />}
        <span className="hidden sm:inline">التذكيرات</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir="rtl" className="sm:max-w-md">
          <DialogHeader className="text-right">
            <DialogTitle>التذكيرات</DialogTitle>
            <DialogDescription>اختر الأوقات التي تريد أن يصلك فيها تذكير بالأذكار.</DialogDescription>
          </DialogHeader>

          {!pushSupported() ? (
            <p className="text-sm text-muted-foreground">
              هذا المتصفح لا يدعم التذكيرات. جرّب Chrome أو Edge أو Firefox أو Safari الحديث.
            </p>
          ) : state.configLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : !state.publicKey ? (
            <p className="text-sm text-muted-foreground">التذكيرات غير متاحة حاليًا.</p>
          ) : (
            <div className="space-y-4">
              {isIos() && !isStandalone() && (
                <p className="rounded-md bg-muted p-3 text-sm">
                  على iPhone وiPad: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»، وافتح مَلاذ من
                  الأيقونة، ثم فعّل التذكيرات.
                </p>
              )}
              {REMINDER_LABELS.map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={reminders[key] !== null}
                      onCheckedChange={checked =>
                        setReminders(current => ({
                          ...current,
                          [key]: checked ? DEFAULT_AZKAR[key] : null,
                        }))
                      }
                    />
                    <span className="text-sm font-medium">{label}</span>
                  </div>
                  <Input
                    type="time"
                    dir="ltr"
                    className="w-32"
                    disabled={reminders[key] === null}
                    value={reminders[key] ?? ""}
                    onChange={event =>
                      setReminders(current => ({ ...current, [key]: event.target.value || null }))
                    }
                  />
                </div>
              ))}
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={enable} disabled={state.saving}>
                  {state.saving && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
                  {active ? "حفظ التغييرات" : "تفعيل التذكيرات"}
                </Button>
                {active && (
                  <Button variant="outline" onClick={disable} disabled={state.saving}>
                    إيقاف
                  </Button>
                )}
              </div>
              <p className="text-xs">
                لتنبيهات الأذان وأوقات الصلاة افتح قسم{" "}
                <Link href="/prayer" className="underline" onClick={() => setOpen(false)}>
                  مواقيت الصلاة
                </Link>
                .
              </p>
              <p className="text-xs text-muted-foreground">
                لا يلزم إنشاء حساب. يُحفظ فقط عنوان الإشعارات في متصفحك والمنطقة الزمنية وأوقاتك المختارة.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
