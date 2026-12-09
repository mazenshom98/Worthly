// Strings for the extra pages: platform-fee calculator, late-fee calculator, country pages,
// embeddable widget, newsletter box and testimonials. Kept separate from ui-text.mjs on purpose.
export const EXTRA_TOOLS = ['fees', 'late'];
export const EXTRA_SLUG = { fees: 'platform-fees', late: 'late-fee' };

export const ET = {
  en: {
    items: {
      fees: { t: 'Fiverr & Upwork Fee Calculator', d: 'See what you keep after platform, payout and tax fees, or the price to charge to take home a target amount.' },
      late: { t: 'Late Payment Fee Calculator', d: 'Work out the interest and fee to add to an overdue invoice.' },
    },
    fees: {
      h1: 'Fiverr & Upwork fee calculator',
      p: 'Find out what you really keep from each order, or the price you must charge to take home the amount you need.',
      mode: 'What do you want to calculate?', modeNet: 'Price to charge for a target take-home', modePrice: 'What I keep from a price',
      amountNet: 'Amount I want to take home', amountPrice: 'Price I charge the client',
      platform: 'Platform', fiverr: 'Fiverr', upwork: 'Upwork', custom: 'Other platform',
      fee: 'Platform fee (%)', payout: 'Payout / withdrawal fee (%)', fixed: 'Fixed payout fee (per withdrawal)', tax: 'Income tax set aside (%)', currency: 'Currency',
      rPrice: 'Price to charge', rKeep: 'You take home', rPlat: 'Platform fee', rPay: 'Payout fees', rTax: 'Tax set aside',
      note: 'Defaults: Fiverr takes 20% of each order from the seller; Upwork charges freelancers a flat 10% on new contracts. Platforms change fees, so check the current rate on the platform and edit the field. Buyer-side fees (such as Fiverr’s service fee) are paid on top by the client and do not reduce your earnings. Order used: platform fee, then tax, then payout fee.',
      faq: { p: 'Freelance platforms keep a share of every payment. This calculator reverses the maths so you can price correctly.', q: [
        ['How do I price a gig to take home a fixed amount?', 'Divide the amount you want by what is left after each deduction. With a 20% platform fee and 1% payout fee, divide by 0.8 × 0.99.'],
        ['Does the client pay the platform fee?', 'Sellers pay a seller fee that comes out of their earnings. Clients pay a separate service fee on top of the price, which does not reduce your earnings.'],
        ['Should I raise my prices to cover platform fees?', 'Yes. Price from the take-home amount you need, then add the fees, instead of subtracting them from a price you already chose.'],
      ] },
    },
    late: {
      h1: 'Late payment fee calculator',
      p: 'Calculate the interest and fixed fee to add to an overdue invoice, and the new total to ask for.',
      amount: 'Invoice amount', days: 'Days overdue', rate: 'Late interest (% per year)', flat: 'Fixed late fee', currency: 'Currency',
      rInterest: 'Interest', rFlat: 'Fixed fee', rTotal: 'Total now due',
      note: 'Only charge late fees that your contract or invoice terms state, and check the limits that apply where you work. This is a simple-interest estimate, not legal advice.',
      reminder: 'Need a message to send? Open the payment reminder tool', reminderCta: 'Payment reminder generator',
      faq: { p: 'A clear late fee in your terms is the easiest way to get paid on time.', q: [
        ['How is late interest calculated?', 'Simple interest: invoice amount × yearly rate × days overdue ÷ 365.'],
        ['Can I add a late fee if it was not in my contract?', 'It is much harder to enforce. State late fees on every quote and invoice before the work starts.'],
        ['What is a reasonable late fee?', 'It depends on your market and local rules. Many freelancers use a modest yearly interest rate and a small fixed fee, written in their terms.'],
      ] },
    },
    country: {
      h1: 'Freelance hourly rate calculator for {c}',
      p: 'Work out the hourly, daily and project rate you need as a freelancer in {c}. The currency is set to {cur} and the tax slider starts at {tax}% as a starting point only: set your own after checking with an accountant.',
      names: { egypt: 'Egypt', 'saudi-arabia': 'Saudi Arabia', uae: 'the UAE' },
      tips: {
        egypt: ['If you invoice clients abroad, price in a stable currency and convert at payout.', 'Count public holidays and Ramadan hours in your days off.', 'Add payout fees (Payoneer, bank) to your expenses.'],
        'saudi-arabia': ['Check your own tax and registration position: it depends on residency and business type.', 'Count Ramadan and Eid hours in your days off.', 'Price in SAR for local clients and in USD for international ones.'],
        uae: ['Check your own tax and licence position: it depends on your business setup.', 'Include licence renewal, coworking and visa costs in expenses.', 'Price in AED for local clients and in USD for international ones.'],
      },
    },
    widget: {
      h1: 'Add the rate calculator to your website', p: 'Copy the code below into your blog or page. It is free and the calculator links back to Worthly.',
      code: 'Embed code', copy: 'Copy code', copied: 'Code copied', preview: 'Preview', powered: 'Powered by Worthly',
    },
    news: { title: 'Get new guides and free templates', text: 'One short email when we publish something useful. No spam.', email: 'Your email', btn: 'Subscribe', ok: 'Thank you, you are subscribed.', err: 'Could not subscribe. Please try again.', bad: 'Enter a valid email.' },
    proof: 'What freelancers say',
    counter: { calc: 'calculations done on Worthly', pdf: 'documents created', share: 'results shared' },
    more: { t: 'Rate calculators by profession and country', jobs: 'By profession', countries: 'By country' },
    trust: ['Free, no sign-up', 'Your numbers stay in your browser', 'English, العربية, Français'],
    hfaq: { t: 'Quick answers', q: [
      ['How is the hourly rate calculated?', 'Required revenue = (take-home income + safety margin) ÷ (1 − tax rate) + business costs. That is divided by the hours you can really bill in a year: working days minus time off, times the share of time you bill for.'],
      ['Is Worthly free?', 'Yes. The calculator is free and needs no account. The document tools are free too: guests can export {guest} PDFs a day and a free account {limit} a day.'],
      ['Are my numbers stored?', 'No. What you type stays in your browser and is not sent to us. We only keep anonymous visit counters.'],
      ['Which currencies can I use?', 'Eighteen, including USD, EUR, GBP, EGP, SAR and AED. Results are shown in the currency you choose.'],
    ] },
  },
  ar: {
    items: {
      fees: { t: 'حاسبة رسوم Fiverr وUpwork', d: 'اعرف كم تحتفظ بعد رسوم المنصة والسحب والضريبة، أو السعر الذي تطلبه لتحصل على مبلغ محدد.' },
      late: { t: 'حاسبة غرامة التأخير في الدفع', d: 'احسب الفائدة والرسوم التي تضيفها على فاتورة متأخرة.' },
    },
    fees: {
      h1: 'حاسبة رسوم Fiverr وUpwork',
      p: 'اعرف كم تحتفظ فعليًا من كل طلب، أو السعر الذي يجب أن تطلبه لتحصل على المبلغ الذي تحتاجه.',
      mode: 'ماذا تريد أن تحسب؟', modeNet: 'السعر المطلوب لأحصل على مبلغ محدد', modePrice: 'كم أحتفظ من سعر معين',
      amountNet: 'المبلغ الذي أريد أن يصلني', amountPrice: 'السعر الذي أطلبه من العميل',
      platform: 'المنصة', fiverr: 'Fiverr', upwork: 'Upwork', custom: 'منصة أخرى',
      fee: 'رسوم المنصة (%)', payout: 'رسوم السحب / التحويل (%)', fixed: 'رسوم سحب ثابتة (لكل عملية)', tax: 'ضريبة دخل أحتجزها (%)', currency: 'العملة',
      rPrice: 'السعر الذي تطلبه', rKeep: 'يصلك', rPlat: 'رسوم المنصة', rPay: 'رسوم السحب', rTax: 'ضريبة محتجزة',
      note: 'القيم الافتراضية: Fiverr تأخذ 20% من كل طلب من البائع، وUpwork تأخذ من المستقل 10% ثابتة على العقود الجديدة. المنصات تغيّر رسومها، فراجع النسبة الحالية على المنصة وعدّل الخانة. رسوم المشتري (مثل رسوم خدمة Fiverr) يدفعها العميل فوق السعر ولا تخصم من أرباحك. الترتيب المستخدم: رسوم المنصة ثم الضريبة ثم رسوم السحب.',
      faq: { p: 'منصات العمل الحر تأخذ نسبة من كل دفعة. هذه الحاسبة تعكس الحساب لتسعّر صح.', q: [
        ['كيف أسعّر خدمة لأحصل على مبلغ ثابت؟', 'اقسم المبلغ الذي تريده على ما يتبقى بعد كل خصم. مع رسوم منصة 20% ورسوم سحب 1% اقسم على 0.8 × 0.99.'],
        ['هل العميل هو من يدفع رسوم المنصة؟', 'البائع يدفع رسوم بائع تُخصم من أرباحه. العميل يدفع رسوم خدمة منفصلة فوق السعر ولا تقلل أرباحك.'],
        ['هل أرفع أسعاري لتغطية رسوم المنصة؟', 'نعم. سعّر من المبلغ الذي تحتاجه ثم أضف الرسوم، بدل أن تخصمها من سعر اخترته مسبقًا.'],
      ] },
    },
    late: {
      h1: 'حاسبة غرامة التأخير في الدفع',
      p: 'احسب الفائدة والرسوم الثابتة التي تضيفها على فاتورة متأخرة، والإجمالي الجديد المطلوب.',
      amount: 'مبلغ الفاتورة', days: 'أيام التأخير', rate: 'فائدة التأخير (% سنويًا)', flat: 'رسوم تأخير ثابتة', currency: 'العملة',
      rInterest: 'الفائدة', rFlat: 'الرسوم الثابتة', rTotal: 'الإجمالي المستحق الآن',
      note: 'لا تطبّق إلا غرامات التأخير المذكورة في عقدك أو شروط فاتورتك، وراجع الحدود المسموحة في بلدك. هذا تقدير بفائدة بسيطة وليس استشارة قانونية.',
      reminder: 'تحتاج رسالة تذكير؟ افتح أداة تذكير الدفع', reminderCta: 'مولّد تذكير الدفع',
      faq: { p: 'وجود غرامة تأخير واضحة في شروطك أسهل طريقة لتحصل على أموالك في الوقت.', q: [
        ['كيف تُحسب فائدة التأخير؟', 'فائدة بسيطة: مبلغ الفاتورة × النسبة السنوية × أيام التأخير ÷ 365.'],
        ['هل أضيف غرامة إذا لم تكن في العقد؟', 'يصعب تطبيقها كثيرًا. اذكر غرامة التأخير في كل عرض سعر وفاتورة قبل بدء الشغل.'],
        ['ما الغرامة المعقولة؟', 'تختلف حسب سوقك وقوانين بلدك. كثير من المستقلين يضعون فائدة سنوية معتدلة ورسومًا ثابتة صغيرة مكتوبة في الشروط.'],
      ] },
    },
    country: {
      h1: 'حاسبة سعر ساعة الفريلانسر في {c}',
      p: 'اعرف سعر الساعة واليوم والمشروع الذي تحتاجه كفريلانسر في {c}. العملة مضبوطة على {cur} وشريط الضريبة يبدأ عند {tax}% كنقطة بداية فقط: ضع نسبتك بعد استشارة محاسب.',
      names: { egypt: 'مصر', 'saudi-arabia': 'السعودية', uae: 'الإمارات' },
      tips: {
        egypt: ['لو بتفوتر عملاء بره مصر، سعّر بعملة مستقرة وحوّل وقت السحب.', 'احسب الإجازات الرسمية وساعات رمضان ضمن أيام الراحة.', 'أضف رسوم السحب (Payoneer، البنك) لمصروفاتك.'],
        'saudi-arabia': ['راجع وضعك الضريبي والتسجيل: يعتمد على الإقامة ونوع النشاط.', 'احسب ساعات رمضان والعيد ضمن أيام الراحة.', 'سعّر بالريال للعملاء المحليين وبالدولار للعملاء الدوليين.'],
        uae: ['راجع وضعك الضريبي والترخيص: يعتمد على شكل نشاطك.', 'ضمّن تجديد الرخصة والمساحة المشتركة والتأشيرة في المصروفات.', 'سعّر بالدرهم للعملاء المحليين وبالدولار للعملاء الدوليين.'],
      },
    },
    widget: {
      h1: 'أضف حاسبة الأسعار إلى موقعك', p: 'انسخ الكود التالي وضعه في مدونتك أو صفحتك. مجاني، والحاسبة فيها رابط يرجع إلى Worthly.',
      code: 'كود التضمين', copy: 'نسخ الكود', copied: 'تم نسخ الكود', preview: 'معاينة', powered: 'بواسطة Worthly',
    },
    news: { title: 'احصل على أحدث الأدلة والقوالب المجانية', text: 'رسالة قصيرة عند نشر شيء مفيد. بدون إزعاج.', email: 'بريدك الإلكتروني', btn: 'اشترك', ok: 'شكرًا، تم اشتراكك.', err: 'تعذّر الاشتراك. حاول مرة أخرى.', bad: 'أدخل بريدًا صحيحًا.' },
    proof: 'ماذا يقول المستقلون',
    counter: { calc: 'عملية حساب تمت على Worthly', pdf: 'مستند تم إنشاؤه', share: 'مشاركة للنتائج' },
    more: { t: 'حاسبات الأسعار حسب المهنة والدولة', jobs: 'حسب المهنة', countries: 'حسب الدولة' },
    trust: ['مجاني وبدون تسجيل', 'أرقامك تبقى في متصفحك', 'العربية، English، Français'],
    hfaq: { t: 'إجابات سريعة', q: [
      ['كيف يُحسب سعر الساعة؟', 'الإيراد المطلوب = (دخلك الصافي + هامش الأمان) ÷ (1 − نسبة الضريبة) + تكاليف العمل. ثم يُقسم على الساعات التي تستطيع فوترتها فعلًا في السنة: أيام العمل ناقص الإجازات، مضروبة في نسبة الوقت الذي تفوتره.'],
      ['هل Worthly مجاني؟', 'نعم. الحاسبة مجانية ولا تحتاج حسابًا. وأدوات المستندات مجانية أيضًا: الزائر يصدّر {guest} ملفات PDF يوميًا والحساب المجاني {limit} يوميًا.'],
      ['هل تُحفظ أرقامي؟', 'لا. ما تكتبه يبقى في متصفحك ولا يُرسل إلينا. نحتفظ فقط بعدّادات زيارات مجهولة.'],
      ['ما العملات المتاحة؟', 'ثماني عشرة عملة منها USD وEUR وGBP وEGP وSAR وAED. تظهر النتائج بالعملة التي تختارها.'],
    ] },
  },
  fr: {
    items: {
      fees: { t: 'Calculateur de frais Fiverr et Upwork', d: 'Voyez ce qu’il vous reste après frais de plateforme, de retrait et impôt, ou le prix à facturer pour obtenir un montant net.' },
      late: { t: 'Calculateur de pénalités de retard', d: 'Calculez les intérêts et frais à ajouter à une facture impayée.' },
    },
    fees: {
      h1: 'Calculateur de frais Fiverr et Upwork',
      p: 'Découvrez ce que vous gardez vraiment de chaque commande, ou le prix à facturer pour obtenir le montant dont vous avez besoin.',
      mode: 'Que voulez-vous calculer ?', modeNet: 'Prix à facturer pour un net visé', modePrice: 'Ce que je garde d’un prix',
      amountNet: 'Montant net souhaité', amountPrice: 'Prix facturé au client',
      platform: 'Plateforme', fiverr: 'Fiverr', upwork: 'Upwork', custom: 'Autre plateforme',
      fee: 'Frais de plateforme (%)', payout: 'Frais de retrait / virement (%)', fixed: 'Frais de retrait fixes (par retrait)', tax: 'Impôt mis de côté (%)', currency: 'Devise',
      rPrice: 'Prix à facturer', rKeep: 'Vous gardez', rPlat: 'Frais de plateforme', rPay: 'Frais de retrait', rTax: 'Impôt mis de côté',
      note: 'Valeurs par défaut : Fiverr prélève 20 % de chaque commande au vendeur ; Upwork prélève 10 % fixes aux freelances sur les nouveaux contrats. Les plateformes changent leurs frais : vérifiez le taux actuel et modifiez le champ. Les frais côté acheteur (comme les frais de service Fiverr) s’ajoutent au prix et ne réduisent pas vos revenus. Ordre utilisé : frais de plateforme, puis impôt, puis frais de retrait.',
      faq: { p: 'Les plateformes freelance gardent une part de chaque paiement. Ce calculateur inverse le calcul pour fixer le bon prix.', q: [
        ['Comment fixer un prix pour obtenir un montant net précis ?', 'Divisez le montant voulu par ce qui reste après chaque déduction. Avec 20 % de frais de plateforme et 1 % de frais de retrait, divisez par 0,8 × 0,99.'],
        ['Le client paie-t-il les frais de plateforme ?', 'Le vendeur paie des frais prélevés sur ses gains. Le client paie des frais de service distincts en plus du prix, qui ne réduisent pas vos gains.'],
        ['Dois-je augmenter mes prix pour couvrir les frais ?', 'Oui. Partez du montant net dont vous avez besoin puis ajoutez les frais, au lieu de les soustraire d’un prix déjà choisi.'],
      ] },
    },
    late: {
      h1: 'Calculateur de pénalités de retard',
      p: 'Calculez les intérêts et frais fixes à ajouter à une facture impayée, ainsi que le nouveau total à réclamer.',
      amount: 'Montant de la facture', days: 'Jours de retard', rate: 'Intérêt de retard (% par an)', flat: 'Frais de retard fixes', currency: 'Devise',
      rInterest: 'Intérêts', rFlat: 'Frais fixes', rTotal: 'Total dû maintenant',
      note: 'N’appliquez que les pénalités prévues par votre contrat ou vos conditions de facturation, et vérifiez les limites légales de votre pays. Estimation à intérêt simple, pas un conseil juridique.',
      reminder: 'Besoin d’un message ? Ouvrez l’outil de relance de paiement', reminderCta: 'Générateur de relance',
      faq: { p: 'Une pénalité claire dans vos conditions est le moyen le plus simple d’être payé à temps.', q: [
        ['Comment calcule-t-on l’intérêt de retard ?', 'Intérêt simple : montant de la facture × taux annuel × jours de retard ÷ 365.'],
        ['Puis-je ajouter une pénalité absente du contrat ?', 'C’est beaucoup plus difficile à faire valoir. Indiquez-la sur chaque devis et facture avant de commencer.'],
        ['Quelle pénalité est raisonnable ?', 'Cela dépend de votre marché et des règles locales. Beaucoup de freelances prévoient un intérêt annuel modéré et un petit forfait, écrits dans leurs conditions.'],
      ] },
    },
    country: {
      h1: 'Calculateur de taux horaire freelance pour {c}',
      p: 'Calculez le taux horaire, journalier et par projet dont vous avez besoin comme freelance : {c}. La devise est {cur} et le curseur d’impôt démarre à {tax} % à titre indicatif : fixez le vôtre après avis d’un comptable.',
      names: { egypt: 'Égypte', 'saudi-arabia': 'Arabie saoudite', uae: 'Émirats arabes unis' },
      tips: {
        egypt: ['Si vous facturez à l’étranger, chiffrez dans une devise stable et convertissez au retrait.', 'Comptez jours fériés et heures du Ramadan dans vos congés.', 'Ajoutez les frais de retrait (Payoneer, banque) à vos charges.'],
        'saudi-arabia': ['Vérifiez votre situation fiscale et d’enregistrement : elle dépend de la résidence et du statut.', 'Comptez Ramadan et Aïd dans vos congés.', 'Chiffrez en SAR pour les clients locaux et en USD pour l’international.'],
        uae: ['Vérifiez votre situation fiscale et de licence : elle dépend de votre structure.', 'Intégrez licence, coworking et visa aux charges.', 'Chiffrez en AED pour les clients locaux et en USD pour l’international.'],
      },
    },
    widget: {
      h1: 'Ajoutez le calculateur à votre site', p: 'Copiez le code ci-dessous dans votre blog ou votre page. C’est gratuit et le calculateur renvoie vers Worthly.',
      code: 'Code d’intégration', copy: 'Copier le code', copied: 'Code copié', preview: 'Aperçu', powered: 'Propulsé par Worthly',
    },
    news: { title: 'Recevez nos guides et modèles gratuits', text: 'Un court e-mail quand nous publions quelque chose d’utile. Pas de spam.', email: 'Votre e-mail', btn: 'S’abonner', ok: 'Merci, vous êtes abonné.', err: 'Inscription impossible. Réessayez.', bad: 'Saisissez un e-mail valide.' },
    proof: 'Ce que disent les freelances',
    counter: { calc: 'calculs réalisés sur Worthly', pdf: 'documents créés', share: 'partages' },
    more: { t: 'Calculateurs par métier et par pays', jobs: 'Par métier', countries: 'Par pays' },
    trust: ['Gratuit, sans inscription', 'Vos chiffres restent dans votre navigateur', 'English, العربية, Français'],
    hfaq: { t: 'Réponses rapides', q: [
      ['Comment le taux horaire est-il calculé ?', 'Revenu nécessaire = (revenu net + marge de sécurité) ÷ (1 − taux d’impôt) + charges professionnelles. On le divise par les heures réellement facturables sur l’année : jours travaillés moins congés, multipliés par la part de temps facturée.'],
      ['Worthly est-il gratuit ?', 'Oui. Le calculateur est gratuit et sans compte. Les outils de documents aussi : les visiteurs exportent {guest} PDF par jour et un compte gratuit {limit} par jour.'],
      ['Mes chiffres sont-ils enregistrés ?', 'Non. Ce que vous saisissez reste dans votre navigateur et ne nous est pas envoyé. Nous gardons seulement des compteurs de visites anonymes.'],
      ['Quelles devises puis-je utiliser ?', 'Dix-huit, dont USD, EUR, GBP, EGP, SAR et AED. Les résultats s’affichent dans la devise choisie.'],
    ] },
  },
};
