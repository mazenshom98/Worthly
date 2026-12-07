# Worthly – دليل الرفع والتشغيل

موقع حاسبة تسعير للفريلانسر بثلاث لغات (العربية، English، Français)، مع لوحة تحكم، ومقالات، وأماكن للإعلانات وروابط الأفيليت. بدون أي مكتبات، والبناء بملف واحد.

## الهيكل

- `content/i18n/*.json`: كل نصوص الواجهة لكل لغة (وروابط الأفيليت).
- `content/posts/<lang>/*.md`: المقالات.
- `content/pages/<lang>/*.md`: صفحات ثابتة (الخصوصية).
- `content/settings.json`: عنوان الموقع، الإيميل، إعدادات AdSense والتحليلات.
- `src/`: التصميم (`style.css`) وكود الحاسبة (`app.js`).
- `admin/`: لوحة التحكم.
- `build.mjs`: يولّد الموقع في مجلد `dist`.

## 1) الرفع على GitHub (مجاني)

1. أنشئ حسابًا على github.com، ثم مستودعًا جديدًا اسمه `worthly` (يفضّل Private).
2. ارفع كل محتويات هذا المجلد إلى المستودع.
3. افتح `admin/config.yml` وغيّر السطر `repo: YOUR_GITHUB_USERNAME/worthly` إلى اسم حسابك الحقيقي.

## 2) النشر على Cloudflare Pages (مجاني)

1. من dash.cloudflare.com اختر Workers & Pages ثم Create ثم Pages ثم Connect to Git.
2. اختر مستودع `worthly`.
3. الإعدادات:
   - Build command: `node build.mjs`
   - Build output directory: `dist`
   - Environment variable (اختياري): `NODE_VERSION` = `20`
4. اضغط Save and Deploy. بعد دقيقة يظهر الموقع على عنوان مثل `worthly.pages.dev`.
5. افتح `content/settings.json` وضع العنوان الحقيقي في `siteUrl` (مهم للـ SEO وخريطة الموقع).

## 3) لوحة التحكم (admin)

- العنوان: `https://عنوان-موقعك/admin/`
- تسجيل الدخول بـ GitHub Personal Access Token:
  1. GitHub ثم Settings ثم Developer settings ثم Personal access tokens ثم Fine-grained tokens.
  2. Repository access: اختر مستودع `worthly` فقط.
  3. Permissions: Contents = Read and write.
  4. في صفحة `/admin/` اضغط Sign in with Token والصق التوكن.
- أي حفظ ونشر من اللوحة يعمل commit على GitHub، وCloudflare يعيد بناء الموقع تلقائيًا خلال دقيقة.
- من اللوحة تقدر تعدّل: النصوص بكل لغة، روابط الأفيليت، المقالات، الصفحات، وإعدادات الإعلانات.

## 4) الكسب من الموقع

**روابط الأفيليت (تشتغل من أول يوم):** من اللوحة افتح Texts ثم اللغة ثم Affiliates ثم Items، وأضف اسم الأداة ووصفًا قصيرًا ورابط الأفيليت الخاص بك. القسم يظهر تحت الحاسبة تلقائيًا بعد النشر. لا تضع إلا روابط أدوات تثق بها وتناسب جمهورك.

**Google AdSense:**
- غالبًا يحتاج دومين خاص بك، ولا يقبل عادةً عناوين مثل `pages.dev`.
- يحتاج محتوى حقيقيًا: أضف عدة مقالات مفيدة بكل لغة قبل التقديم.
- صفحة الخصوصية موجودة. تأكد من وضع إيميلك في `contactEmail`.
- بعد القبول ضع `adsenseClient` (مثل `ca-pub-123...`) و`adsenseSlot` في Settings. يُنشأ ملف `ads.txt` تلقائيًا.
- راجع سياسات AdSense وشروط الدفع في بلدك قبل البدء.

## 5) إضافة مقال

من اللوحة افتح Articles ثم اللغة ثم New. اكتب `Slug` بحروف لاتينية صغيرة وشرطات (مثال `how-to-price-a-logo`). استخدم نفس الـ slug في كل لغة، وسيربط الموقع الترجمات ببعضها تلقائيًا.

## 6) إضافة لغة جديدة

1. أضف سطرًا في `langs.mjs` (مثل الإسبانية `es`).
2. انسخ `content/i18n/en.json` إلى `content/i18n/es.json` وترجمه.
3. أنشئ المجلدين `content/posts/es` و`content/pages/es` وانسخ إليهما ملفات اللغة الإنجليزية وترجمها.
4. شغّل `npm run cms-config` لتظهر اللغة الجديدة في لوحة التحكم.

## 7) التجربة على جهازك

يحتاج Node.js 18 أو أحدث:

```
npm start
```

ثم افتح http://localhost:8080/

## ملاحظات

- نسبة الضريبة في الحاسبة تقدير يضعه المستخدم، والموقع ليس استشارة ضريبية.
- الدومين الخاص هو التكلفة الوحيدة المحتملة (حوالي 10 دولارات في السنة). كل شيء آخر هنا يعمل على الخطط المجانية.
- أسعار وحدود الخطط المجانية تتغير، فراجعها عند الاشتراك.
- نسخة لوحة التحكم مثبّتة في `admin/index.html` (Sveltia CMS 0.173.0). يمكنك رفع الرقم بعد قراءة ملاحظات الإصدارات.
