# تطبيق مَلاذ للأذكار

تطبيق إسلامي للأذكار اليومية، صدقة جارية لأختي ولوالد صديقتي. يضم هذا المستودع موقع مَلاذ للأذكار وتطبيق Android.

## محتويات المستودع

- **موقع الويب والخلفية:** مصدر الواجهة في `client/` وواجهات API والجدولة في `server/`، مع ملفات الإعداد في جذر المستودع.
- **تطبيق Android:** المصدر الموجود في `mobile/` محفوظ كما هو.
- **`dashboard/`:** رابط المشروع الفرعي الموجود في المستودع؛ لم يُغيّر ضمن هذا التحديث.

## بنية الاستضافة المستهدفة

- **الواجهة:** React وVite على Cloudflare Pages، بأمر البناء `pnpm build` ومجلد الناتج `dist/public`.
- **تمرير API:** Pages Functions في `functions/` تستخدم Service Binding باسم `API` إلى Worker، مع fallback داخلي للـSPA.
- **الخلفية وAPI:** Cloudflare Worker باسم `malath-website`، مع D1 binding اسمه `DB`.
- **قاعدة البيانات:** Cloudflare D1، قاعدة الإنتاج `malath-prod`؛ لا تُعد استيراد بياناتها أو تطبيق migrations على الإنتاج دون نسخة احتياطية ومراجعة.
- **الجدولة:** Cron في Worker كل دقيقة. Web Push يبقى معطلًا حتى ضبط مفاتيح VAPID.
- **لوحة الإحصاءات:** المسار `/admin/statistics` غير ظاهر في تنقل الزوار. بعد نشر Worker، يضيف المالك `ADMIN_STATS_PASSWORD` بنفسه كـSecret في Cloudflare؛ لا تضع كلمة المرور في Git أو ملفات الواجهة.

هذه إعدادات النشر المقصودة، وليست تأكيدًا بأن الموقع أصبح منشورًا. استخدم نطاق `pages.dev` الافتراضي فقط، ولا تغيّر DNS أو أسماء الخوادم ولا تعدّل `watch-ar-worker`.

## تطوير موقع الويب محليًا

```bash
corepack pnpm install --frozen-lockfile
```

شغّل كل أمر في نافذة منفصلة:

```bash
corepack pnpm dev:worker
corepack pnpm dev
```

فحوص المشروع:

```bash
corepack pnpm check
corepack pnpm test
corepack pnpm build
corepack pnpm exec wrangler deploy --dry-run
```

راجع [دليل النشر](docs/DEPLOY.md) قبل النشر. إعدادات OAuth القديمة غير منقولة؛ Web Push يحتاج مفاتيح VAPID قبل تفعيله.

## تطبيق Android

تطبيق React Native موجود في `mobile/`. لتشغيله، جهّز متطلبات Android ثم:

```bash
cd mobile
npm install
npm run android
```

## الأمان

- لا تضمّن `.project-config.json` أو ملفات `.env` أو `.dev.vars` أو مجلدات `.wrangler` و`.vercel` في Git.
- لا تستخدم متغيرات `VITE_*` للقيم السرية؛ محتوى الواجهة يصل إلى المتصفح.
- احتفظ بقاعدة MySQL/TiDB القديمة كنسخة احتياطية حتى التحقق من بيانات D1 والخدمة المنشورة، ثم دوّر كلمة مرورها.

## الترخيص والمساهمة

MIT License. هذا المشروع صدقة جارية، ونرحب بالمساهمات التي تحسن جودته.
