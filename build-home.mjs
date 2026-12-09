// Landing page (home) for each language: what Worthly is, everything it offers, every item clickable.
import { UI, DAILY_LIMIT } from './ui-text.mjs';
import { ET } from './extra-text.mjs';
import { JOBS, COUNTRIES } from './langs.mjs';
import { ICONS, toolHref } from './build-tools.mjs';

const I = (d) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CALC = I('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M16 12h0M8 16h2M12 16h2M16 16h0"/>');
const BLOG = I('<path d="M5 4h14v16H5z"/><path d="M9 8h6M9 12h6M9 16h3"/>');
const PRO = I('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>');
const USER = I('<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"/>');
const EMBED = I('<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>');
const PEOPLE = I('<circle cx="9" cy="9" r="3"/><path d="M3 19c.8-3.4 3.3-4.8 6-4.8s5.2 1.4 6 4.8"/><path d="M16 6.5a3 3 0 010 5.5M18 14.5c1.7.6 2.8 2 3.2 4.5"/>');

const T = {
  en: {
    eyebrow: 'The free toolkit for freelancers',
    h1a: 'Price your work.', h1b: 'Get paid.', h1c: 'Get hired.',
    lead: 'Worthly is a free set of tools that helps freelancers work out the price they should charge, create the documents they send to clients, and keep track of their money, all in one place and in your own language.',
    cta1: 'Calculate my hourly rate', cta2: 'See everything we offer',
    badges: ['100% free to start', 'No sign-up needed', 'English · العربية · Français'],
    mockRate: 'Your hourly rate', mockMonth: 'Monthly goal', mockTax: 'Tax', mockSafe: 'Safety buffer', mockInv: 'Invoice', mockPaid: 'Paid', mockCv: 'CV ready',
    whatK: 'What is Worthly?', whatH: 'One place for the business side of freelancing',
    whatP: 'Most freelancers guess their prices, write invoices from scratch and lose track of who paid. Worthly fixes that in three simple steps.',
    pillars: [
      ['calc', 'Know your price', 'Enter the income you want. We add tax, expenses, holidays and unpaid time, and tell you the hourly, daily and project price you need.'],
      ['doc', 'Send professional documents', 'Make invoices, proposals, contracts and payment reminders as clean PDFs in a few minutes.'],
      ['job', 'Find work and track money', 'Build a CV and cover letter, and track what comes in and goes out each month.'],
    ],
    allK: 'Everything you can do here', allH: 'Pick what you need. Every card opens a free tool.',
    open: 'Open',
    groups: [
      ['Price it right', ['calc', 'fees', 'late']],
      ['Create documents', ['invoice', 'proposal', 'contract', 'followup']],
      ['Get hired and organised', ['cv', 'letter', 'tracker']],
    ],
    calcT: 'Freelance Rate Calculator', calcD: 'Find the hourly, daily and project price that covers tax, expenses, holidays and unpaid time.',
    howK: 'How it works', howH: 'From zero to a professional quote in 3 steps',
    steps: [['1', 'Tell us your goal', 'How much you want to earn each month and how many hours you really work.'], ['2', 'Get your price', 'See your hourly, daily and project rate instantly, with a clear breakdown.'], ['3', 'Send it to the client', 'Turn it into an invoice or proposal and download it as a PDF.']],
    statsH: 'Built to be simple and fair',
    stats: [[10, '', 'professions covered'], [3, '', 'languages'], [9, '', 'free tools'], [0, '', 'cost to start']],
    proK: 'By profession and country', proH: 'Rates that match your job and your market',
    jobsL: 'Calculators by profession', countriesL: 'Calculators by country',
    moreK: 'And more', moreH: 'Learn, grow and share',
    more: [['blog', 'Guides and articles', 'Practical advice on pricing, invoicing and getting paid on time.'], ['account', 'Your free account', 'Save your details and see everything you have created.'], ['pro', 'Worthly Pro', 'Remove the footer from your files and lift the daily export limit.'], ['widget', 'Add it to your site', 'Embed the calculator on your own website with one line of code.']],
    finalH: 'Ready to know what your work is worth?', finalP: 'It takes less than a minute, and it is free.', finalBtn: 'Start with the calculator',
    free: 'Free account: {limit} PDF exports per day.',
  },
  ar: {
    eyebrow: 'أدوات مجانية للمستقلين (الفريلانسرز)',
    h1a: 'حدّد سعر شغلك.', h1b: 'اتحاسب صح.', h1c: 'واشتغل باحتراف.',
    lead: 'Worthly موقع فيه أدوات مجانية بتساعد الفريلانسر يعرف يسعّر شغله بشكل صح، ويعمل الورق اللي بيبعته للعميل (فواتير وعروض أسعار وعقود)، ويتابع فلوسه، كل دا في مكان واحد وبلغتك.',
    cta1: 'احسب سعر ساعتي', cta2: 'شوف كل اللي بنقدمه',
    badges: ['مجاني من الأول', 'من غير تسجيل', 'العربية · English · Français'],
    mockRate: 'سعر ساعتك', mockMonth: 'هدفك الشهري', mockTax: 'الضريبة', mockSafe: 'هامش الأمان', mockInv: 'فاتورة', mockPaid: 'تم الدفع', mockCv: 'السيرة جاهزة',
    whatK: 'يعني إيه Worthly؟', whatH: 'مكان واحد لكل الجانب التجاري في شغل الفريلانس',
    whatP: 'أغلب الفريلانسرز بيخمّنوا أسعارهم، وبيكتبوا الفواتير من الصفر، وبينسوا مين دفع ومين لسه. Worthly بيحل ده في تلات خطوات بسيطة.',
    pillars: [
      ['calc', 'اعرف سعرك الصح', 'اكتب الدخل اللي عايزه، وإحنا بنضيف الضريبة والمصاريف والإجازات والوقت اللي مش مدفوع، ونطلعلك سعر الساعة واليوم والمشروع.'],
      ['doc', 'ابعت ورق احترافي', 'اعمل فواتير وعروض أسعار وعقود ورسائل تذكير بالدفع بصيغة PDF نظيفة في دقايق.'],
      ['job', 'دوّر على شغل وتابع فلوسك', 'اعمل سيرة ذاتية وخطاب تقديم، وتابع الداخل والخارج كل شهر.'],
    ],
    allK: 'كل اللي تقدر تعمله هنا', allH: 'اختار اللي محتاجه. كل كارت بيفتحلك أداة مجانية.',
    open: 'افتح',
    groups: [
      ['سعّر شغلك صح', ['calc', 'fees', 'late']],
      ['اعمل مستنداتك', ['invoice', 'proposal', 'contract', 'followup']],
      ['دوّر على شغل ونظّم نفسك', ['cv', 'letter', 'tracker']],
    ],
    calcT: 'حاسبة أسعار الفريلانسر', calcD: 'اعرف سعر الساعة واليوم والمشروع اللي بيغطي الضريبة والمصاريف والإجازات والوقت غير المدفوع.',
    howK: 'بيشتغل إزاي؟', howH: 'من الصفر لعرض سعر احترافي في 3 خطوات',
    steps: [['1', 'قولنا هدفك', 'كام عايز تكسب في الشهر وبتشتغل كام ساعة فعلًا.'], ['2', 'خد سعرك', 'هتشوف سعر الساعة واليوم والمشروع فورًا ومعاه تفصيل واضح.'], ['3', 'ابعته للعميل', 'حوّله لفاتورة أو عرض سعر ونزّله PDF.']],
    statsH: 'اتعمل علشان يكون بسيط وعادل',
    stats: [[10, '', 'مهنة مغطّاة'], [3, '', 'لغات'], [9, '', 'أدوات مجانية'], [0, '', 'تكلفة للبداية']],
    proK: 'حسب المهنة والدولة', proH: 'أسعار تناسب شغلك وسوقك',
    jobsL: 'حاسبات حسب المهنة', countriesL: 'حاسبات حسب الدولة',
    moreK: 'وكمان', moreH: 'اتعلّم وكبّر شغلك وشارك',
    more: [['blog', 'أدلة ومقالات', 'نصايح عملية عن التسعير والفواتير وإنك تاخد فلوسك في ميعادها.'], ['account', 'حسابك المجاني', 'احفظ بياناتك وشوف كل اللي عملته.'], ['pro', 'Worthly Pro', 'شيل علامة الموقع من ملفاتك وزوّد حد التصدير اليومي.'], ['widget', 'حطّه في موقعك', 'ضيف الحاسبة لموقعك بسطر كود واحد.']],
    finalH: 'جاهز تعرف شغلك يسوى كام؟', finalP: 'بياخد أقل من دقيقة، ومجاني.', finalBtn: 'ابدأ بالحاسبة',
    free: 'بحساب مجاني: {limit} عمليات تصدير PDF يوميًا.',
  },
  fr: {
    eyebrow: 'La boîte à outils gratuite des freelances',
    h1a: 'Fixez votre prix.', h1b: 'Soyez payé.', h1c: 'Soyez recruté.',
    lead: 'Worthly est un ensemble d’outils gratuits qui aide les freelances à calculer le bon tarif, à créer les documents envoyés aux clients et à suivre leur argent, au même endroit et dans leur langue.',
    cta1: 'Calculer mon taux horaire', cta2: 'Voir tout ce que nous proposons',
    badges: ['100 % gratuit pour commencer', 'Sans inscription', 'Français · English · العربية'],
    mockRate: 'Votre taux horaire', mockMonth: 'Objectif mensuel', mockTax: 'Impôts', mockSafe: 'Marge de sécurité', mockInv: 'Facture', mockPaid: 'Payée', mockCv: 'CV prêt',
    whatK: 'Qu’est-ce que Worthly ?', whatH: 'Un seul endroit pour la partie business du freelance',
    whatP: 'La plupart des freelances devinent leurs prix, rédigent leurs factures de zéro et perdent le fil des paiements. Worthly règle cela en trois étapes simples.',
    pillars: [
      ['calc', 'Connaître son juste prix', 'Indiquez le revenu voulu. Nous ajoutons impôts, charges, congés et temps non facturé, et calculons votre prix horaire, journalier et par projet.'],
      ['doc', 'Envoyer des documents pros', 'Créez factures, propositions, contrats et relances de paiement en PDF en quelques minutes.'],
      ['job', 'Trouver du travail et suivre son argent', 'Créez un CV et une lettre de motivation, et suivez les entrées et sorties chaque mois.'],
    ],
    allK: 'Tout ce que vous pouvez faire ici', allH: 'Choisissez ce qu’il vous faut. Chaque carte ouvre un outil gratuit.',
    open: 'Ouvrir',
    groups: [
      ['Fixer le bon prix', ['calc', 'fees', 'late']],
      ['Créer vos documents', ['invoice', 'proposal', 'contract', 'followup']],
      ['Trouver du travail et s’organiser', ['cv', 'letter', 'tracker']],
    ],
    calcT: 'Calculateur de tarif freelance', calcD: 'Trouvez le prix horaire, journalier et par projet qui couvre impôts, charges, congés et temps non facturé.',
    howK: 'Comment ça marche', howH: 'De zéro à un devis pro en 3 étapes',
    steps: [['1', 'Dites-nous votre objectif', 'Combien vous voulez gagner par mois et combien d’heures vous travaillez vraiment.'], ['2', 'Obtenez votre prix', 'Voyez instantanément votre taux horaire, journalier et par projet.'], ['3', 'Envoyez-le au client', 'Transformez-le en facture ou proposition et téléchargez le PDF.']],
    statsH: 'Conçu pour être simple et juste',
    stats: [[10, '', 'métiers couverts'], [3, '', 'langues'], [9, '', 'outils gratuits'], [0, '', 'coût pour démarrer']],
    proK: 'Par métier et par pays', proH: 'Des tarifs adaptés à votre métier et votre marché',
    jobsL: 'Calculateurs par métier', countriesL: 'Calculateurs par pays',
    moreK: 'Et aussi', moreH: 'Apprendre, grandir et partager',
    more: [['blog', 'Guides et articles', 'Conseils pratiques sur les tarifs, la facturation et les paiements à temps.'], ['account', 'Votre compte gratuit', 'Enregistrez vos infos et retrouvez tout ce que vous avez créé.'], ['pro', 'Worthly Pro', 'Retirez la mention Worthly de vos fichiers et levez la limite quotidienne.'], ['widget', 'Sur votre site', 'Intégrez le calculateur sur votre site avec une seule ligne de code.']],
    finalH: 'Prêt à savoir ce que vaut votre travail ?', finalP: 'Moins d’une minute, et c’est gratuit.', finalBtn: 'Commencer avec le calculateur',
    free: 'Compte gratuit : {limit} exports PDF par jour.',
  },
};

const MORE_ICON = { blog: BLOG, account: USER, pro: PRO, widget: EMBED };

export function homeMain(L, esc) {
  const t = T[L.code], u = UI[L.code], arrow = L.dir === 'rtl' ? '←' : '→';
  const c = L.code;
  const card = (href, icon, title, desc, i) => `<a class="hcard reveal" style="--d:${(i % 4) * 70}ms" href="${href}"><span class="hc-ic">${icon}</span><h3>${esc(title)}</h3><p>${esc(desc)}</p><span class="hc-go">${esc(t.open)} <i>${arrow}</i></span></a>`;
  const info = (k) => {
    if (k === 'calc') return [`/${c}/calculator/`, CALC, t.calcT, t.calcD];
    if (ET[c].items[k]) return [`/${c}/tools/${k === 'fees' ? 'platform-fees' : 'late-fee'}/`, ICONS[k], ET[c].items[k].t, ET[c].items[k].d];
    return [toolHref(c, k), ICONS[k], u.tools.items[k].t, u.tools.items[k].d];
  };
  let n = 0;
  const groups = t.groups.map(([name, keys]) => `<div class="hgroup"><h3 class="hg-t reveal">${esc(name)}</h3><div class="hgrid">${keys.map((k) => card(...info(k).slice(0, 1), ...info(k).slice(1), n++)).join('')}</div></div>`).join('');
  const pillIc = { calc: CALC, doc: ICONS.invoice, job: ICONS.cv };
  const pillars = t.pillars.map(([k, h, p], i) => `<div class="pillar reveal" style="--d:${i * 90}ms"><span class="pl-ic">${pillIc[k]}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('');
  const steps = t.steps.map(([nn, h, p], i) => `<li class="step reveal" style="--d:${i * 110}ms"><b>${nn}</b><div><h3>${esc(h)}</h3><p>${esc(p)}</p></div></li>`).join('');
  const stats = t.stats.map(([v, , l]) => `<div class="stat reveal"><b class="num" data-count="${v}">${v}</b><span>${esc(l)}</span></div>`).join('');
  const jobs = Object.keys(JOBS).map((k) => `<a href="/${c}/rate/${k}/">${esc(u.x.jobs[k].n)}</a>`).join('');
  const countries = Object.keys(COUNTRIES).map((k) => `<a href="/${c}/rate-in/${k}/">${esc(ET[c].country.names[k])}</a>`).join('');
  const more = t.more.map(([k, h, p], i) => card(k === 'account' ? `/${c}/account/` : `/${c}/${k}/`, MORE_ICON[k], h, p, i)).join('');
  const marquee = ['calc', 'invoice', 'proposal', 'contract', 'followup', 'tracker', 'cv', 'letter', 'fees', 'late'].map((k) => { const x = info(k); return `<a href="${x[0]}">${x[1]}<span>${esc(x[2])}</span></a>`; }).join('');

  return `<main class="home">
<section class="hero"><div class="hero-bg" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow reveal">${esc(t.eyebrow)}</p>
      <h1 class="hero-h"><span class="hw" style="--i:0">${esc(t.h1a)}</span> <span class="hw" style="--i:1">${esc(t.h1b)}</span> <span class="hw grad" style="--i:2">${esc(t.h1c)}</span></h1>
      <p class="hero-lead reveal" style="--d:300ms">${esc(t.lead)}</p>
      <div class="hero-cta reveal" style="--d:400ms"><a class="btn primary" href="/${c}/calculator/">${esc(t.cta1)} <i>${arrow}</i></a><a class="btn ghost" href="#all">${esc(t.cta2)}</a></div>
      <ul class="hero-badges reveal" style="--d:500ms">${t.badges.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
    </div>
    <div class="hero-art" aria-hidden="true">
      <div class="m-card m-rate"><span>${esc(t.mockRate)}</span><b class="num"><em data-count="42" data-loop>42</em></b>
        <div class="m-bars"><i style="--w:62%"></i><i style="--w:18%"></i><i style="--w:12%"></i></div>
        <small>${esc(t.mockMonth)} · ${esc(t.mockTax)} · ${esc(t.mockSafe)}</small></div>
      <div class="m-card m-inv"><div class="m-ic">${ICONS.invoice}</div><span>${esc(t.mockInv)} #014</span><em class="paid">✓ ${esc(t.mockPaid)}</em></div>
      <div class="m-card m-cv"><div class="m-ic">${ICONS.cv}</div><span>${esc(t.mockCv)}</span></div>
      <div class="m-coin c1"></div><div class="m-coin c2"></div>
    </div>
  </div>
  <div class="marquee" aria-label="${esc(t.allK)}"><div class="mq-track">${marquee}${marquee}</div></div>
</section>

<section class="wrap sec what"><p class="kicker reveal">${esc(t.whatK)}</p><h2 class="sec-h reveal">${esc(t.whatH)}</h2><p class="sec-p reveal">${esc(t.whatP)}</p><div class="pillars">${pillars}</div></section>

<section class="wrap sec" id="all"><p class="kicker reveal">${esc(t.allK)}</p><h2 class="sec-h reveal">${esc(t.allH)}</h2>${groups}<p class="sec-note reveal">${esc(t.free.replace('{limit}', DAILY_LIMIT))}</p></section>

<section class="how"><div class="wrap sec"><p class="kicker reveal">${esc(t.howK)}</p><h2 class="sec-h reveal">${esc(t.howH)}</h2><ol class="steps">${steps}</ol></div></section>

<section class="wrap sec"><h2 class="sec-h center reveal">${esc(t.statsH)}</h2><div class="stats">${stats}</div></section>

<section class="wrap sec"><p class="kicker reveal">${esc(t.proK)}</p><h2 class="sec-h reveal">${esc(t.proH)}</h2>
  <p class="chip-l reveal">${esc(t.jobsL)}</p><nav class="chips reveal" aria-label="${esc(t.jobsL)}">${jobs}</nav>
  <p class="chip-l reveal">${esc(t.countriesL)}</p><nav class="chips reveal" aria-label="${esc(t.countriesL)}">${countries}</nav></section>

<section class="wrap sec"><p class="kicker reveal">${esc(t.moreK)}</p><h2 class="sec-h reveal">${esc(t.moreH)}</h2><div class="hgrid four">${more}</div></section>

<section class="wrap"><div class="final reveal"><h2>${esc(t.finalH)}</h2><p>${esc(t.finalP)}</p><a class="btn primary big" href="/${c}/calculator/">${esc(t.finalBtn)} <i>${arrow}</i></a></div></section>
</main>
<script src="/assets/home.js" defer></script>`;
}
