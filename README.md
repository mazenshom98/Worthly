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

## 8) إعلانات من شبكة غير AdSense

من لوحة التحكم افتح Settings، وفيه خانتان:
- `adHeadCode`: الكود اللي تطلب الشبكة وضعه في رأس الصفحة (script).
- `adBlockHtml`: كود البانر نفسه. بيظهر تحت الحاسبة وتحت كل مقال.

أي شبكة بتعطيك كود، الصقه في الخانة المناسبة واحفظ. بعض الشبكات تقبل المواقع على عناوين مجانية وبعضها لا، لكل شبكة شروطها، فراجعها قبل التسجيل. وانتبه من الإعلانات المنبثقة والمزعجة لأنها تضر الزوار وتضعف الموقع في البحث.

## 9) الظهور في نتائج البحث

1. ضع عنوان موقعك الحقيقي في `siteUrl` (Settings). الموقع ينشئ `sitemap.xml` و`robots.txt` تلقائيًا.
2. سجّل في Google Search Console (search.google.com/search-console)، وأضف الموقع بنوع **URL prefix**، واختر التحقق بوسم HTML. انسخ قيمة `content` من الوسم والصقها في `googleSiteVerification`، وانتظر النشر ثم اضغط Verify.
3. من Search Console افتح Sitemaps وأضف `sitemap.xml`.
4. كرر نفس الشيء مع Bing Webmaster Tools (الخانة `bingSiteVerification`).
5. الأرشفة قد تأخذ أيامًا أو أسابيع. والظهور في أول النتائج يحتاج محتوى مفيدًا وكثيرًا بكل لغة، وروابط من مواقع أخرى. أضف مقالات بانتظام.

## 10) إحصائيات الزوار

لوحة التحكم هنا لا تعرض إحصائيات. استخدم Cloudflare Web Analytics (مجاني): من حسابك افتح Web Analytics وأضف موقعك، وانسخ الـ token والصقه في `cloudflareAnalyticsToken`. تظهر لك الزيارات والدول والصفحات ومصادر الزيارات في لوحة Cloudflare.

## ملاحظات

- نسبة الضريبة في الحاسبة تقدير يضعه المستخدم، والموقع ليس استشارة ضريبية.
- الدومين الخاص هو التكلفة الوحيدة المحتملة (حوالي 10 دولارات في السنة). كل شيء آخر هنا يعمل على الخطط المجانية.
- أسعار وحدود الخطط المجانية تتغير، فراجعها عند الاشتراك.
- نسخة لوحة التحكم مثبّتة في `admin/index.html` (Sveltia CMS 0.173.0). يمكنك رفع الرقم بعد قراءة ملاحظات الإصدارات.


## Freelancer tools MVP

Added localized tool pages at `/en/tools/`, `/ar/tools/`, and `/fr/tools/`: Invoice Generator, Proposal Generator, and Income & Expense Tracker. Invoice and proposal exports use the browser print dialog (choose Save as PDF); free exports include “Generated by Worthly”. Tracker entries are stored locally in the visitor's browser and are not synced across devices.

### Paddle Pro status

The Pro information page is included, but Paddle checkout is intentionally not enabled yet. Before accepting payments, configure a Paddle monthly Price ID and implement a server-side checkout endpoint, signed webhook verification, and durable subscription storage. Do not put Paddle API keys or webhook secrets in browser JavaScript or CMS settings. A paid/no-watermark entitlement must be verified server-side; a client-only flag is not secure.

## Free account sign-in (Firebase Authentication)

The site includes a multilingual account page at `/en/auth/`, `/ar/auth/`, and `/fr/auth/`.
It supports email/password with mandatory email verification, password reset, passwordless email-link sign-in, and Google, GitHub, and Facebook sign-in. Phone/SMS and Apple sign-in are intentionally not included in this no-cost setup (SMS is billable and Apple sign-in requires an Apple Developer account).

### One-time setup (Firebase Spark — no payment method required)

1. Create a Firebase project at https://console.firebase.google.com/ and keep it on the **Spark** plan.
2. In Project settings, create a **Web app** and copy its public web configuration.
3. Edit `src/firebase-config.js` and replace `YOUR_FIREBASE_API_KEY`, `YOUR_PROJECT_ID`, and `YOUR_FIREBASE_APP_ID` with the values from Firebase. These web-app values are public; never put service-account JSON or Admin SDK private keys in this file.
4. In Firebase Authentication > Sign-in method, enable **Email/Password**, **Google**, **GitHub**, and **Facebook**. Email Link is available through the Email/Password provider. For GitHub and Facebook, create their OAuth apps and enter their Client ID/Secret in Firebase; add the Firebase callback URL shown by the console to each provider's OAuth app.
5. In Firebase Authentication > Settings > Authorized domains, add `worthly.mazenshom98.workers.dev` (and your custom domain if you use one).
6. In Firebase Authentication > Templates, customize the email verification and password-reset messages if desired.
7. Run `npm run build` and deploy the generated `dist` directory to Cloudflare Workers.

Firebase's free Spark plan currently includes up to 1,000 address-verification emails per day and does not require a payment method. Phone/SMS verification is pay-as-you-go and is deliberately excluded. Quotas can change; check Firebase's official limits before launch.

**Important:** Firebase Authentication securely verifies identity, but this static-site release does not yet provide a private server-side user database or cross-device cloud storage for tracker records. Do not treat client-side UI state as authorization for paid Worthly Pro features; those require a trusted server-side entitlement check.

## v2: accounts, limits, PDF, CV and cover letter

**PDF export.** `src/doc.js` opens a print-ready tab and the browser's "Save as PDF" dialog (works on desktop and mobile, supports Arabic/RTL, no libraries). Allow pop-ups if the browser asks. Tool scripts: `src/tools.js` (invoice, proposal, tracker), `src/career.js` (CV + cover letter), quote export is in `src/app.js`.

**Accounts.** `src/account.js` runs on every page: shows the user's first name in the header and enforces the daily limit. `/{lang}/account/` (`src/profile.js`) shows profile editing, today's usage, totals per document type and recent activity.

**Limits.** Signed-in: 10 PDF exports/day (counted in Firestore `users/{uid}/usage/{yyyymmdd}`, UTC day). Visitors: 3/day (browser only). Change `DAILY_LIMIT` / `GUEST_LIMIT` in `ui-text.mjs` and the `10` in `firestore.rules`.
**You must publish the new `firestore.rules`** (Firebase Console > Firestore > Rules). Until then signed-in users fall back to a local counter.
The limit is enforced by Firestore rules for the counter, but PDFs are generated in the browser, so a technical user can bypass it. Real paid gating needs a server-side check (see Paddle notes above).

**LinkedIn import.** LinkedIn gives no public API for reading a profile from a URL, so the CV page imports from LinkedIn's own data export (ZIP/CSV) or from pasted profile text. All parsing happens in the browser.

Old `/tools/cv/` redirects to `/{lang}/tools/cv/`. Strings for all new features live in `ui-text.mjs`.

## v3: growth features

- **SEO pages:** FAQ blocks with structured data on every tool, profession pages (`/{lang}/rate/designer/`, developer, writer, translator, editor; edit text in `ui-extra.mjs`, defaults in `langs.mjs`), and two articles per language in `content/posts/`.
- **Sharing:** the calculator can share its result as text + link or download a 1200x630 image. PDF footers now link to the site.
- **New tools:** freelance contract (PDF, counted in the daily limit), payment reminder messages (text, not counted), proposal templates, CV vs job-description keyword match.
- **Public page:** from the profile page a user can publish `/{lang}/u/?s=name` (Firestore `publicProfiles`). Publish the updated `firestore.rules`.
- **PWA:** `manifest.webmanifest`, icons and a network-first `sw.js` make the site installable on phones.
- **Marketing copy:** see `MARKETING.md`.
- Not included (needs a server or accounts you must create): online payments (Paymob/Fawry/Paddle), tax calculator figures per country, weekly emails, referral credits.


## معاينة الروابط (LinkedIn / فيسبوك / X / واتساب)

- كل صفحة فيها الآن `og:image` و`twitter:card`. الصور في `static/og/` (1200×630): صورة لكل لغة، وصورة لكل مقال.
- بعد إضافة مقال جديد: `npm i -D playwright && npx playwright install chromium` ثم `node tools/gen-og.mjs` لتوليد صورته (أو ضع `image:` في بيانات المقال). لو مفيش صورة، بيستخدم صورة اللغة تلقائيًا.
- لينكدإن بيحفظ نسخة قديمة من أي رابط شافه. بعد كل نشر افتح https://www.linkedin.com/post-inspector/ وضع الرابط واضغط Inspect لتحديث المعاينة.
- لو مفيش معاينة لسه: تأكد إن `siteUrl` في `content/settings.json` هو الدومين الفعلي.
- روابط حساباتك (LinkedIn/X/…) من Settings تظهر في الفوتر وفي بيانات Schema.org.
- ملفات RSS: `/en/feed.xml` و`/ar/feed.xml` و`/fr/feed.xml`.

## الإضافات الجديدة

- **أدوات:** حاسبة رسوم Fiverr/Upwork (`/tools/platform-fees/`) وحاسبة غرامة التأخير (`/tools/late-fee/`). النصوص في `extra-text.mjs` والكود في `build-extra.mjs`. نسب الرسوم الافتراضية (Fiverr 20%، Upwork 10%) قابلة للتعديل في الصفحة، وراجعها كل فترة.
- **مهن جديدة:** سوشيال ميديا، UI/UX، تعليق صوتي، تسويق، تصوير (`JOBS` في `langs.mjs`).
- **صفحات الدول:** مصر والسعودية والإمارات (`COUNTRIES` في `langs.mjs`). نسبة الضريبة فيها رقم استرشادي فقط.
- **المدونة:** صفحة `/blog/` فيها كل المقالات كاملة مع فهرس، ولكل مقال صفحته الخاصة للمشاركة.
- **Widget للتضمين:** `/widget/` فيه كود iframe جاهز، والحاسبة المضمّنة (`/embed/`) فيها رابط يرجع للموقع.
- **النشرة البريدية:** تُحفظ الإيميلات في Firestore (مجموعة `subscribers`). انشر `firestore.rules` من جديد، والصندوق يظهر فقط لو Firebase مفعّل. القائمة تظهر من Firebase Console أو لحساب الأدمن.
- **آراء المستخدمين:** أضف عناصر `{ "name": "", "role": "", "text": "" }` في `testimonials` داخل `content/settings.json`، وتظهر تلقائيًا. لا تضف إلا آراء حقيقية.
- **الإعلان الوهمي:** تم إخفاؤه. نصه القديم محفوظ في `content/ad-placeholder.html` لو حبيت ترجّعه في `adBlockHtml`.

## الإحصائيات وعداد الاستخدام

- **التتبع:** `src/track.js` يسجّل عدّادات مجهولة فقط (مشاهدات، زوار، جلسات، لغة، نوع الجهاز، مصدر الزيارة، استخدام الحاسبة، ملفات PDF، المشاركات) في Firestore عبر REST بدون مكتبات. لا يرسل أي أرقام يكتبها المستخدم، ولا يستخدم cookies، ويتجاهل Do Not Track والبوتات وlocalhost وصفحات `/admin`.
- **لوحة الإحصائيات:** `/admin/stats.html` (لحساب الأدمن فقط): زوار ومشاهدات وجلسات، رسم يومي، مقارنة بالفترة السابقة، أهم الصفحات، المصادر، اللغات، الأجهزة، أنواع الـ PDF، عدد المستخدمين والمشتركين، وتصدير CSV.
- **قبل أول استخدام:** انشر `firestore.rules` من جديد (Firebase Console ثم Firestore ثم Rules). ثم افتح لوحة الإحصائيات واضغط **Send test event**: لو ظهر OK يبقى التتبع شغال.
- **العدّاد العام:** يظهر في الصفحة الرئيسية فقط بعد ما يوصل الرقم الحقيقي إلى `counterMin` في `content/settings.json` (الافتراضي 50)، علشان ما يظهرش رقم صغير. الأرقام حقيقية 100% من نفس العدّادات.
- **الحصة المجانية:** كل زيارة = كتابتين في Firestore. الخطة المجانية (Spark) تسمح بحوالي 20 ألف كتابة يوميًا، يعني حوالي 10 آلاف زيارة يوميًا. راقب الاستخدام في Firebase Console، ولو زادت الزيارات رقّي لخطة Blaze مع تنبيه ميزانية.
- **لغة جديدة:** أضف مفاتيح `lang_xx` في `firestore.rules` وفي `LANGS` داخل `src/track.js`.
- **الدقة:** أي شخص تقنيًا يقدر يستدعي الـ API يدويًا ويزوّد العدّادات (القواعد بتسمح بزيادة +1 فقط). فاعتبر الأرقام تقديرية. للأرقام الأدق والدول استخدم Cloudflare Web Analytics (ضع الـ token في `cloudflareAnalyticsToken`).
