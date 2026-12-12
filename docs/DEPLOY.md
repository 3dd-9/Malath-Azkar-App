# نشر واجهة مَلاذ على Vercel وخلفيتها على Cloudflare

## الحالة والتصميم

- **الواجهة العامة:** Vite/React على Vercel، ناتج البناء `dist/public`.
- **الخادم وD1:** Cloudflare Worker `malath-website` مع قاعدة `malath-prod` وربط `DB`.
- **التمرير:** Vercel يعيد كتابة `/api/*` و`/healthz` و`/robots.txt` و`/sitemap.xml` إلى Worker؛ يظل عنوان المستخدم على نطاق Vercel وتبقى الكوكيز من نفس النطاق.
- **الدومين:** سيعطي Vercel عنوانًا افتراضيًا `*.vercel.app`. لا يلزم شراء نطاق أو تعديل DNS لهذا العنوان. أضف نطاقًا خاصًا لاحقًا فقط إذا زوّد المالك اسمه ووافق على إعداداته.
- **البيانات:** مخطط D1 والبيانات موجودان بالفعل. لا تُعد استيرادهما ولا تُعد تطبيق الترحيل على الإنتاج دون نسخة احتياطية ومراجعة.
- لا تستخدم `watch-ar-worker` لهذا الموقع ولا تعدّل إعداداته.

## 1. التطوير والفحص المحلي

شغّل الخلفية والواجهة في نافذتين منفصلتين؛ يوجّه Vite المسارات المحلية إلى Wrangler على المنفذ 8787:

```bash
corepack pnpm install --frozen-lockfile
# نافذة 1
corepack pnpm dev:worker
# نافذة 2
corepack pnpm dev
```

قبل النشر:

```bash
corepack pnpm check
corepack pnpm test
corepack pnpm build
corepack pnpm exec wrangler deploy --dry-run
```

## 2. نشر الخلفية على Cloudflare

سجّل الدخول إلى Wrangler في بيئة النشر، ثم انشر Worker:

```bash
corepack pnpm exec wrangler deploy
```

لا يلزم بناء Vite لنشر Worker وحده. إعداد D1 وCron و`workers.dev` موجود في `wrangler.toml`. عنوان Worker المستخدم في إعادة الكتابة هو `https://malath-website.abdulrahmanabbas320.workers.dev`؛ لا تُغيّر ربط D1 أو اسم Worker.

بعد معرفة عنوان Vercel النهائي، اضبط متغير Worker `SITE_URL` إلى عنوان الواجهة الكامل، مثل `https://<project>.vercel.app`، حتى يشير `robots.txt` و`sitemap.xml` إلى المضيف الصحيح. يمكن ضبطه كمتغير غير سري من Cloudflare Dashboard أو في `[vars]` بـ`wrangler.toml` ثم إعادة نشر Worker.

## 3. نشر الواجهة على Vercel

- اربط مجلد المشروع الجذري كمشروع Vite، أو شغّل Vercel CLI من جذر المشروع بعد تسجيل الدخول.
- `vercel.json` يحدد أمر البناء `pnpm build` ومجلد الناتج `dist/public` وإعادة كتابة مسارات API إلى Worker.
- ينتج Vercel عنوانًا افتراضيًا تحت `vercel.app`. بعد ظهوره، أعد نشر Worker مع `SITE_URL` المطابق له، ثم أعد نشر الواجهة إذا غيّرت إعداداتها.
- تُستخدم متغيرات Vercel النظامية `VERCEL_PROJECT_PRODUCTION_URL` و`VERCEL_URL` لإدراج عنوان النشر في بيانات Open Graph وcanonical أثناء البناء.
- لم يُربط نطاق مخصص. لا تغيّر Nameservers أو DNS قبل موافقة صريحة من المالك.

## 4. كلمة مرور لوحة الإحصاءات

المسار `/admin/statistics` غير موجود في تنقل الزوار، كما أن API الإحصاءات محمي بالجلسة. بعد نشر Worker، عيّن `ADMIN_STATS_PASSWORD` بنفسك كـ **Secret**:

1. افتح Cloudflare Dashboard ثم **Workers & Pages** واختر `malath-website`.
2. من **Settings → Variables and Secrets** أضف Secret باسم `ADMIN_STATS_PASSWORD` وضع كلمة مرور قوية وفريدة.
3. لا ترسل كلمة المرور في المحادثة ولا تضعها في Git أو ملف مشروع.

يمكن بدلًا من ذلك إدخال القيمة تفاعليًا عبر `pnpm exec wrangler secret put ADMIN_STATS_PASSWORD` من جلسة Wrangler موثّقة. عند غياب Secret تكون المصادقة مغلقة وتُرجع محاولة الدخول `503`؛ لا تعرض واجهة API الإحصاءات دون جلسة صالحة.

## 5. إعدادات اختيارية

- `VAPID_PUBLIC_KEY` و`VAPID_PRIVATE_KEY` و`VAPID_SUBJECT`: لتفعيل Web Push؛ المفتاح الخاص Secret. الإشعارات لا تعمل حتى تضبطها وتختبرها.
- إعدادات OAuth القديمة مثل `JWT_SECRET` و`VITE_APP_ID` و`OAUTH_SERVER_URL` و`OWNER_OPEN_ID` لا تُنسخ من `.project-config.json`. يلزم مزود OAuth متوافق واختبار مستقل.
- لا تضف مفاتيح سرية إلى Vercel كمتغيرات `VITE_*`؛ هذه القيم تُضمّن في JavaScript العام. مفتاح Maps لم يُهيأ في هذا النشر.
- `DATABASE_URL` و`DRIZZLE_DATABASE_URL` ليسا مطلوبين في Worker؛ البيانات تأتي عبر D1 binding `DB`.

## 6. التحقق بعد النشر

تحقق من التالي على عنوان Vercel:

- الصفحة الرئيسية و`/prayer` و`/privacy` و`/admin/statistics` تُحمّل عند فتح الرابط مباشرة.
- `/healthz` يعيد HTTP 200 عبر إعادة الكتابة.
- الأذكار تُقرأ من D1 عبر `/api/trpc`.
- `/admin/statistics` لا يظهر في التنقل العام، ولا تُعرض الإحصاءات دون كلمة مرور وجلسة صالحة.
- `robots.txt` و`sitemap.xml` يستخدمان عنوان Vercel لا عنوان Worker.
- اختبر Web Push فقط بعد ضبط VAPID على أجهزة فعلية.

## 7. البيانات القديمة

احتفظ بقاعدة MySQL/TiDB القديمة كنسخة احتياطية مؤقتة حتى ينجح الموقع المنشور وتُراجع بيانات D1. بعد التأكد، دوّر كلمة مرور MySQL القديمة وألغِ أي اعتماد لم يعد مستخدمًا.

## مراجع إعداد الاستضافة

- [Vercel: نشر مشاريع Vite](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel: Rewrites إلى أصل خارجي](https://vercel.com/docs/routing/rewrites)
- [Vercel: متغيرات النظام](https://vercel.com/docs/environment-variables/system-environment-variables)
