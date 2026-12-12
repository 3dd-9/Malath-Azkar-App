# نشر مَلاذ أذكار على Cloudflare

## البنية والنطاق

- **الواجهة:** مشروع Cloudflare Pages باسم `malath-azkar` على `https://malath-azkar.pages.dev`.
- **فرع الإنتاج:** `cloudflare-pages` في مستودع `3dd-9/Malath-Azkar-App`.
- **الخلفية:** Cloudflare Worker باسم `malath-website`.
- **قاعدة البيانات:** قاعدة D1 الحالية `malath-prod`، مربوطة بالاسم `DB`.
- **ربط Pages بالخلفية:** Service Binding باسم `API` يشير إلى Worker `malath-website`.
- لا تستخدم Vercel، ولا تغيّر DNS أو النطاق، ولا تنشئ موارد مدفوعة لهذا النشر.

## نشر الواجهة عبر Pages

إعدادات مشروع Pages:

```text
Root directory: /
Build command: pnpm build
Output directory: dist/public
Production branch: cloudflare-pages
Compatibility date: 2026-12-08
Compatibility flag: nodejs_compat
```

تدفع تغييرات الموقع إلى فرع `cloudflare-pages` ليبدأ Cloudflare Pages البناء والنشر تلقائيًا. عنوان الإنتاج هو `https://malath-azkar.pages.dev`.

## بناء Worker ونشره

يبدأ نشر Worker من GitHub Actions عبر `.github/workflows/deploy-worker.yml`. يبني `scripts/build-worker.mjs` الحزمة باستخدام `wrangler deploy --dry-run` محليًا فقط، ثم يرفع `scripts/deploy-worker.mjs` الحزمة إلى Cloudflare API. لا يسجّل هذا المسار دخول Wrangler ولا ينشر من خلال Wrangler.

لعمل workflow، أضف في مستودع GitHub ضمن **Settings → Secrets and variables → Actions** الأسرار التالية:

- `CLOUDFLARE_ACCOUNT_ID`: معرّف حساب Cloudflare.
- `CLOUDFLARE_API_TOKEN`: رمز API بصلاحية تعديل Worker وإعداد Cron في الحساب.

لا تضع هذه القيم في Git أو ملفات المشروع. بعد تغيير ملفات `server/` أو سكربتات البناء والنشر، ادفع التغيير إلى `cloudflare-pages` وتحقق من نجاح workflow باسم **Deploy malath-website Worker**.

إعدادات Worker:

```text
Name: malath-website
Entry point: server/worker.ts
D1 binding: DB → malath-prod
D1 database ID: 7fae29ec-1795-4431-a3b7-a8f347e656c9
Compatibility date: 2026-12-08
Compatibility flag: nodejs_compat
NODE_ENV: production
Cron: * * * * *
```

لا تغيّر D1 binding أو اسم Worker أو جدول Cron دون مراجعة. تُشغّل مهمة Cron كل دقيقة لجدولة الإشعارات عند إعداد Web Push.

## أسرار Worker

أضف `ADMIN_STATS_PASSWORD` بنفسك كـ **Secret** من Cloudflare Dashboard:

1. افتح **Workers & Pages → malath-website → Settings → Variables and Secrets**.
2. أضف Secret باسم `ADMIN_STATS_PASSWORD` واختر كلمة مرور قوية وفريدة.
3. لا ترسلها في المحادثة ولا تحفظها في Git أو في متغير يبدأ بـ `VITE_`.

يمكن إضافة السر عبر Cloudflare API باستخدام:

```text
PUT /accounts/{account_id}/workers/scripts/malath-website/secrets
Content-Type: application/json
Body: {"name":"ADMIN_STATS_PASSWORD","type":"secret_text","text":"<value>"}
```

استخدم رمز API بصلاحية تعديل Worker، ومرّر قيمة السر بطريقة آمنة من مدير أسرار. لا تكتب القيمة في ملف أو سجل أو أمر محفوظ.

عند غياب `ADMIN_STATS_PASSWORD`، تظل المصادقة مغلقة ويرجع تسجيل الدخول `503`. لا تظهر صفحة الإحصاءات في تنقل الزوار، وواجهة بيانات الإحصاءات تتطلب جلسة مصادقًا عليها.

يبقى Web Push معطلًا إلى أن تضيف مفاتيح `VAPID_PUBLIC_KEY` و`VAPID_PRIVATE_KEY` و`VAPID_SUBJECT` بنفسك كإعدادات Worker المناسبة. لا تنقل أسرار OAuth القديمة مثل `JWT_SECRET` أو `OAUTH_SERVER_URL` أو `OWNER_OPEN_ID` إلى هذا النشر. لا تستخدم `VITE_*` لأي سر؛ قيم Vite تصبح جزءًا من ملفات الواجهة العامة.

## حماية قاعدة الإنتاج

قاعدة `malath-prod` هي قاعدة الإنتاج الحالية. لا تنشئ قاعدة بديلة، ولا تنفّذ عليها migrations أو `db:push` أو `db:remote`، ولا تعِد seed أو استيراد البيانات. لا تحذف أو تعدّل جداولها أو بياناتها أثناء النشر. يستخدم Worker ربط D1 باسم `DB` لقراءة البيانات وتحديث الاستخدام والاشتراكات فقط عند استدعاء وظائف التطبيق.

## الفحص بعد النشر

تحقق من نقاط الموقع التالية:

```text
GET https://malath-azkar.pages.dev/
GET https://malath-azkar.pages.dev/healthz
GET https://malath-azkar.pages.dev/robots.txt
GET https://malath-azkar.pages.dev/sitemap.xml
GET https://malath-azkar.pages.dev/api/trpc/azkar.list?input=%7B%22json%22%3A%7B%7D%7D
```

يجب أن يعيد مسار `azkar.list` الأذكار من D1. وللتحقق من الحماية، يتوقع أن يعيد `GET /api/admin/stats/session` قيمة `authenticated: false` دون جلسة، وأن يرفض `statistics.summary` غير المصادق عليه. يتوقع أن يعيد `push.config` قيمة `publicKey: null` حتى تضبط مفاتيح VAPID.

## الفحوص المحلية

قبل الدفع:

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
node scripts/build-worker.mjs
```

الأمر الأخير ينشئ حزمة Worker ويفحصها بوضع `--dry-run` فقط. يظل الرفع الفعلي مسؤولية GitHub Actions عبر Cloudflare API.
