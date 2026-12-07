// Worthly static site generator. No dependencies: `node build.mjs` writes the site to ./dist
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, cpSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { LANGS, CURRENCIES } from './langs.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, 'dist');

/* ---------- helpers ---------- */
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const readJSON = (p) => JSON.parse(read(p));
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const write = (p, c) => { const f = join(DIST, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, c); };
const hash = (p) => createHash('md5').update(readFileSync(join(ROOT, p))).digest('hex').slice(0, 8);
const jsonForHtml = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

function parseMd(raw) {
  const m = raw.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: raw.trim() };
  const rawMeta = {};
  let key = null;
  for (const line of m[1].split('\n')) {
    const k = line.match(/^([A-Za-z_][\w-]*):\s?(.*)$/);
    if (k) { key = k[1]; rawMeta[key] = k[2]; }
    else if (key && /^\s+\S/.test(line)) rawMeta[key] += ' ' + line.trim();
  }
  const meta = {};
  for (const [k, v0] of Object.entries(rawMeta)) {
    let v = v0.trim().replace(/^[>|][+-]?\s*/, '');
    if (v.startsWith('"') && v.endsWith('"') && v.length > 1) { try { v = JSON.parse(v); } catch { v = v.slice(1, -1); } }
    else if (v.startsWith("'") && v.endsWith("'") && v.length > 1) v = v.slice(1, -1).replace(/''/g, "'");
    meta[k] = v;
  }
  return { meta, body: m[2].trim() };
}

function inline(s) {
  s = esc(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^\s)]*)\)/g, (m, t, u) =>
    `<a href="${u}"${u.startsWith('http') ? ' rel="noopener" target="_blank"' : ''}>${t}</a>`);
  return s;
}

function mdToHtml(md) {
  return md.replace(/\r\n/g, '\n').split(/\n{2,}/).map((block) => {
    const b = block.trim();
    if (!b) return '';
    if (b.startsWith('### ')) return `<h3>${inline(b.slice(4))}</h3>`;
    if (b.startsWith('## ')) return `<h2>${inline(b.slice(3))}</h2>`;
    if (b.startsWith('# ')) return `<h2>${inline(b.slice(2))}</h2>`;
    const lines = b.split('\n');
    if (lines.every((l) => /^\s*[-*] /.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*] /, ''))}</li>`).join('')}</ul>`;
    if (lines.every((l) => /^\s*\d+\. /.test(l))) return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\s*\d+\. /, ''))}</li>`).join('')}</ol>`;
    if (lines.every((l) => /^>/.test(l))) return `<blockquote>${inline(lines.map((l) => l.replace(/^>\s?/, '')).join(' '))}</blockquote>`;
    return `<p>${inline(lines.join(' '))}</p>`;
  }).join('\n');
}

function loadDir(dir) {
  const full = join(ROOT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full).filter((f) => f.endsWith('.md')).map((f) => {
    const { meta, body } = parseMd(readFileSync(join(full, f), 'utf8'));
    return { slug: f.replace(/\.md$/, ''), meta, body };
  });
}

/* ---------- load content ---------- */
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

const settings = readJSON('content/settings.json');
const base = (settings.siteUrl || '').replace(/\/+$/, '');
const data = {};
for (const L of LANGS) {
  const posts = loadDir(`content/posts/${L.code}`).sort((a, b) => String(b.meta.date || '').localeCompare(String(a.meta.date || '')));
  data[L.code] = { t: readJSON(`content/i18n/${L.code}.json`), posts, pages: loadDir(`content/pages/${L.code}`) };
}

cpSync(join(ROOT, 'src'), join(DIST, 'assets'), { recursive: true });
if (existsSync(join(ROOT, 'static'))) cpSync(join(ROOT, 'static'), DIST, { recursive: true });
if (existsSync(join(ROOT, 'admin'))) cpSync(join(ROOT, 'admin'), join(DIST, 'admin'), { recursive: true });

const CSS = `/assets/style.css?v=${hash('src/style.css')}`;
const JS = `/assets/app.js?v=${hash('src/app.js')}`;
const urls = [];
const has = (kind, code, slug) => data[code][kind].some((x) => x.slug === slug);

/* ---------- shared pieces ---------- */
function adSlot() {
  let h = '';
  if (settings.adsenseClient && settings.adsenseSlot) {
    h += `<ins class="adsbygoogle" style="display:block" data-ad-client="${esc(settings.adsenseClient)}" data-ad-slot="${esc(settings.adsenseSlot)}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script>`;
  }
  // Any other ad network: paste the network's banner code in Settings -> adBlockHtml.
  if (settings.adBlockHtml) h += settings.adBlockHtml;
  return h ? `<div class="ad">${h}</div>` : '';
}

function verifyMeta() {
  let h = '';
  if (settings.googleSiteVerification) h += `<meta name="google-site-verification" content="${esc(settings.googleSiteVerification)}">\n`;
  if (settings.bingSiteVerification) h += `<meta name="msvalidate.01" content="${esc(settings.bingSiteVerification)}">\n`;
  return h;
}

function headExtras() {
  let h = '';
  // Script that an ad network asks you to put in the page head: Settings -> adHeadCode.
  if (settings.adHeadCode) h += settings.adHeadCode + '\n';
  if (settings.adsenseClient) h += `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(settings.adsenseClient)}" crossorigin="anonymous"></script>\n`;
  if (settings.cloudflareAnalyticsToken) h += `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${jsonForHtml({ token: settings.cloudflareAnalyticsToken })}'></script>\n`;
  return h;
}

function layout({ L, title, description, sub, alts, main, jsonld, bodyClass = '' }) {
  const { t, pages } = data[L.code];
  const canonical = base ? `${base}/${L.code}/${sub}` : '';
  const alternateLinks = Object.keys(alts).map((c) => `<link rel="alternate" hreflang="${c}" href="${base}${alts[c]}">`).join('\n');
  const xDefault = alts.en ? `<link rel="alternate" hreflang="x-default" href="${base}${alts.en}">` : '';
  const switcher = LANGS.map((l) => {
    const href = alts[l.code] || `/${l.code}/`;
    return `<a lang="${l.code}" hreflang="${l.code}" href="${href}"${l.code === L.code ? ' aria-current="true"' : ''}>${esc(l.name)}</a>`;
  }).join('');
  const isCalc = sub === '';
  const isBlog = sub.startsWith('blog');
  const footerLinks = pages.map((p) => `<a href="/${L.code}/${p.slug}/">${esc(p.meta.title || p.slug)}</a>`).join('');
  const socialItems = [
    ['Facebook', settings.socialFacebook], ['Instagram', settings.socialInstagram],
    ['LinkedIn', settings.socialLinkedIn], ['X', settings.socialX],
    ['YouTube', settings.socialYouTube], ['TikTok', settings.socialTikTok],
    ['WhatsApp', settings.socialWhatsApp],
  ].filter(([, url]) => /^https:\/\//i.test(String(url || '')));
  const socialLinks = socialItems.length ? `<nav class="social-links" aria-label="Social media">${socialItems.map(([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`).join('')}</nav>` : '';
  return `<!doctype html>
<html lang="${L.code}" dir="${L.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${verifyMeta()}${canonical ? `<link rel="canonical" href="${canonical}">` : ''}
${alternateLinks}
${xDefault}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${canonical ? `<meta property="og:url" content="${canonical}">` : ''}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230A7A66'/%3E%3Cpath d='M7 10l4.5 12L16 13l4.5 9L25 10' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Readex+Pro:wght@500;600;700&display=swap">
<link rel="stylesheet" href="${CSS}">
${jsonld ? `<script type="application/ld+json">${jsonForHtml(jsonld)}</script>` : ''}
${headExtras()}</head>
<body class="${bodyClass}">
<header class="site"><div class="wrap head">
  <a class="brand" href="/${L.code}/">Worthly</a>
  <nav aria-label="Main">
    <a href="/${L.code}/"${isCalc ? ' aria-current="page"' : ''}>${esc(t.nav.calculator)}</a>
    <a href="/${L.code}/blog/"${isBlog ? ' aria-current="page"' : ''}>${esc(t.nav.blog)}</a>
    <a href="/${L.code}/tools/">${L.code === 'ar' ? 'الأدوات' : L.code === 'fr' ? 'Outils' : 'Tools'}</a>
    <a href="/${L.code}/auth/">${L.code === 'ar' ? 'دخول / حساب جديد' : L.code === 'fr' ? 'Connexion' : 'Log in / Sign up'}</a>
  </nav>
  <div class="langs" aria-label="Language">${switcher}</div>
</div></header>
<div class="wrap global-ad top-ad">${adSlot()}</div>
${main}
<div class="wrap global-ad bottom-ad">${adSlot()}</div>
<footer class="site"><div class="wrap foot">
  <p>${esc(t.footer.text)}</p>
  <nav>${footerLinks}</nav>
  ${socialLinks}
  <p class="copy">© ${new Date().getFullYear()} Worthly</p>
</div></footer>
</body>
</html>
`;
}

function emit(L, sub, html) {
  write(`${L.code}/${sub}index.html`, html);
  urls.push(`/${L.code}/${sub}`);
}

/* ---------- calculator page ---------- */
function rangeField(id, label, hint, min, max, step, val) {
  return `<div class="field"><label for="${id}">${esc(label)}</label>
    <div class="range-row"><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><output for="${id}" id="${id}O" class="num"></output></div>
    ${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
}
function numField(id, label, hint, unit, attrs, val) {
  return `<div class="field"><label for="${id}">${esc(label)}</label>
    <div class="input-unit"><input id="${id}" type="number" inputmode="decimal" ${attrs} value="${val}"><span${unit === null ? ' class="cu"' : ''}>${unit === null ? '' : esc(unit)}</span></div>
    ${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
}

function calcMain(L) {
  const t = data[L.code].t;
  const items = (t.affiliates && t.affiliates.items) || [];
  const aff = items.length ? `<section class="panel affiliates"><h2>${esc(t.affiliates.title)}</h2>
    <ul>${items.map((i) => `<li><a href="${esc(i.url)}" rel="sponsored nofollow noopener" target="_blank"><strong>${esc(i.title)}</strong></a><span>${esc(i.text || '')}</span></li>`).join('')}</ul>
    <p class="disclosure">${esc(t.affiliates.disclosure)}</p></section>` : '';
  const cfg = {
    lang: L.code, locale: L.locale, currencies: CURRENCIES, defaultCurrency: t.currency.default,
    strings: {
      perMonth: t.result.per_month, formula: t.project.formula, summary: t.project.summary,
      copy: t.project.copy, copied: t.project.copied, copyFailed: t.project.copy_failed,
      splitLabel: t.result.split_label,
      segments: { expenses: t.result.seg_expenses, tax: t.result.seg_tax, net: t.result.seg_net, buffer: t.result.seg_buffer },
    },
  };
  return `<main class="wrap">
<section class="lead"><h1>${esc(t.hero.title)}</h1><p>${esc(t.hero.text)}</p>
  <div class="cur"><label for="cur">${esc(t.currency.label)}</label><select id="cur"></select></div></section>
<div class="grid">
  <div class="col">
    <section class="panel"><h2>${esc(t.income.title)}</h2><p class="hint">${esc(t.income.hint)}</p>
      <div class="fields">
        ${numField('goal', t.income.goal, t.income.goal_hint, null, 'min="0" step="100"', 3000)}
        ${numField('exp', t.income.expenses, t.income.expenses_hint, null, 'min="0" step="50"', 400)}
        ${rangeField('tax', t.income.tax, t.income.tax_hint, 0, 50, 1, 20)}
        ${rangeField('buffer', t.income.buffer, t.income.buffer_hint, 0, 30, 1, 10)}
      </div></section>
    <section class="panel"><h2>${esc(t.time.title)}</h2><p class="hint">${esc(t.time.hint)}</p>
      <div class="fields">
        ${numField('days', t.time.days, '', t.time.days_unit, 'min="1" max="7" step="0.5"', 5)}
        ${numField('hours', t.time.hours, '', t.time.hours_unit, 'min="1" max="16" step="0.5"', 8)}
        ${numField('off', t.time.off, t.time.off_hint, t.time.off_unit, 'min="0" max="40" step="1"', 5)}
        ${rangeField('share', t.time.share, t.time.share_hint, 20, 90, 5, 60)}
      </div></section>
    <section class="panel"><h2>${esc(t.scenarios.title)}</h2><p class="hint">${esc(t.scenarios.hint)}</p>
      <div class="tbl"><table><thead><tr><th>${esc(t.scenarios.col_share)}</th><th>${esc(t.scenarios.col_hour)}</th><th>${esc(t.scenarios.col_day)}</th></tr></thead><tbody id="scen"></tbody></table></div></section>
  </div>
  <aside class="result">
    <section class="panel">
      <div class="hero-label">${esc(t.result.hour)}</div>
      <div class="hero-val num" id="hour">—</div>
      <div class="kpis">
        <div class="kpi"><b class="num" id="day">—</b><span>${esc(t.result.day)}</span></div>
        <div class="kpi"><b class="num" id="month">—</b><span>${esc(t.result.month)}</span></div>
        <div class="kpi"><b class="num" id="bdays">—</b><span>${esc(t.result.bdays)}</span></div>
        <div class="kpi"><b class="num" id="bhours">—</b><span>${esc(t.result.bhours)}</span></div>
      </div>
      <div class="split" id="split" role="img"></div>
      <ul class="legend" id="legend"></ul>
    </section>
    <section class="panel"><h2>${esc(t.project.title)}</h2>
      <div class="fields">
        ${numField('ph', t.project.hours, '', t.project.hours_unit, 'min="1" step="1"', 40)}
        ${rangeField('risk', t.project.risk, '', 0, 50, 5, 20)}
      </div>
      <div class="quote"><div class="q-val num" id="qv">—</div><div class="q-sub" id="qs"></div>
        <button class="copy" id="copy" type="button">${esc(t.project.copy)}</button></div>
    </section>
  </aside>
</div>
${adSlot()}
${aff}
<p class="note">${esc(t.note)}</p>
</main>
<div class="bar" id="bar"><div><span>${esc(t.result.hour)}</span><div class="b-val num" id="hour2">—</div></div>
  <div class="bar-day"><span>${esc(t.result.day)}</span><div class="num" id="day2">—</div></div></div>
<script type="application/json" id="worthly-config">${jsonForHtml(cfg)}</script>
<script src="${JS}" defer></script>`;
}

/* ---------- generate pages ---------- */
for (const L of LANGS) {
  const { t, posts, pages } = data[L.code];

  // calculator
  const alts = Object.fromEntries(LANGS.map((l) => [l.code, `/${l.code}/`]));
  emit(L, '', layout({
    L, title: t.meta.title, description: t.meta.description, sub: '', alts,
    main: calcMain(L),
    jsonld: { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Worthly', applicationCategory: 'BusinessApplication', operatingSystem: 'Any', inLanguage: L.code, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
    bodyClass: 'is-calc',
  }));

  // Worthly tools hub and three free tools (localized routes)
  const toolText = {
    en: { hub:'Freelancer tools', intro:'Simple tools to run your freelance business.', invoice:'Invoice Generator', proposal:'Proposal Generator', tracker:'Income & Expense Tracker', open:'Open tool', name:'Your name / business', email:'Your email', client:'Client name', clientEmail:'Client email', number:'Invoice number', date:'Date', due:'Due date', currency:'Currency', description:'Description', qty:'Qty', rate:'Unit price', add:'Add item', total:'Total', notes:'Notes / terms', generate:'Generate PDF', save:'Save entry', income:'Income', expense:'Expense', amount:'Amount', category:'Category', month:'Month summary', balance:'Net balance', dateLabel:'Date', type:'Type', title:'Project title', scope:'Project scope', deliverables:'Deliverables', timeline:'Timeline', price:'Proposed price', terms:'Terms', print:'Download PDF', watermark:'Generated by Worthly', free:'Free plan', pro:'Worthly Pro', plan:'Monthly subscription', upgrade:'Upgrade to Pro', proInfo:'Pro removes the Worthly footer from exported files.', delete:'Delete', empty:'No entries yet.', saved:'Saved on this device.' },
    ar: { hub:'أدوات المستقلين', intro:'أدوات بسيطة لإدارة عملك الحر.', invoice:'إنشاء فاتورة', proposal:'إنشاء عرض سعر', tracker:'متابعة الدخل والمصروفات', open:'افتح الأداة', name:'اسمك / اسم النشاط', email:'بريدك الإلكتروني', client:'اسم العميل', clientEmail:'بريد العميل', number:'رقم الفاتورة', date:'التاريخ', due:'تاريخ الاستحقاق', currency:'العملة', description:'الوصف', qty:'الكمية', rate:'سعر الوحدة', add:'إضافة بند', total:'الإجمالي', notes:'ملاحظات / شروط', generate:'تحميل PDF', save:'حفظ العملية', income:'دخل', expense:'مصروف', amount:'المبلغ', category:'التصنيف', month:'ملخص الشهر', balance:'صافي الرصيد', dateLabel:'التاريخ', type:'النوع', title:'اسم المشروع', scope:'وصف المشروع', deliverables:'التسليمات', timeline:'المدة الزمنية', price:'السعر المقترح', terms:'الشروط', print:'تحميل PDF', watermark:'تم الإنشاء بواسطة Worthly', free:'الخطة المجانية', pro:'Worthly Pro', plan:'اشتراك شهري', upgrade:'الترقية إلى Pro', proInfo:'خطة Pro تزيل علامة Worthly من الملفات المُصدّرة.', delete:'حذف', empty:'لا توجد عمليات حتى الآن.', saved:'تم الحفظ على هذا الجهاز.' },
    fr: { hub:'Outils freelance', intro:'Des outils simples pour gérer votre activité freelance.', invoice:'Générateur de factures', proposal:'Générateur de propositions', tracker:'Suivi des revenus et dépenses', open:'Ouvrir', name:'Votre nom / entreprise', email:'Votre e-mail', client:'Nom du client', clientEmail:'E-mail du client', number:'Numéro de facture', date:'Date', due:'Date d’échéance', currency:'Devise', description:'Description', qty:'Qté', rate:'Prix unitaire', add:'Ajouter une ligne', total:'Total', notes:'Notes / conditions', generate:'Télécharger PDF', save:'Enregistrer', income:'Revenu', expense:'Dépense', amount:'Montant', category:'Catégorie', month:'Résumé du mois', balance:'Solde net', dateLabel:'Date', type:'Type', title:'Titre du projet', scope:'Description du projet', deliverables:'Livrables', timeline:'Délai', price:'Prix proposé', terms:'Conditions', print:'Télécharger PDF', watermark:'Généré par Worthly', free:'Offre gratuite', pro:'Worthly Pro', plan:'Abonnement mensuel', upgrade:'Passer à Pro', proInfo:'Pro retire la mention Worthly des fichiers exportés.', delete:'Supprimer', empty:'Aucune opération.', saved:'Enregistré sur cet appareil.' }
  }[L.code];
  const toolLinks = [ ['invoice', toolText.invoice], ['proposal', toolText.proposal], ['tracker', toolText.tracker] ];
  const hubMain = `<main class="wrap narrow"><section class="lead"><h1>${toolText.hub}</h1><p>${toolText.intro}</p></section><div class="tool-cards">${toolLinks.map(([slug,label])=>`<a class="panel tool-card" href="/${L.code}/tools/${slug}/"><h2>${label}</h2><span>${toolText.open} →</span></a>`).join('')}</div><section class="panel plan-panel"><h2>${toolText.pro}</h2><p>${toolText.proInfo}</p><p><strong>${toolText.plan}</strong></p><a class="copy" href="/${L.code}/pro/">${toolText.upgrade}</a></section></main>`;
  emit(L, 'tools/', layout({ L, title:`${toolText.hub} – Worthly`, description:toolText.intro, sub:'tools/', alts:Object.fromEntries(LANGS.map(x=>[x.code,`/${x.code}/tools/`])), main:hubMain }));
  const field=(id,label,type='text')=>`<label class="field">${label}<input id="${id}" type="${type}" required></label>`;
  const invoiceMain=`<main class="wrap narrow tool-page"><section class="lead"><h1>${toolText.invoice}</h1><p>${toolText.free} · ${toolText.proInfo}</p></section><form id="invoice-form" class="panel"><div class="fields">${field('seller',toolText.name)}${field('sellerEmail',toolText.email,'email')}${field('client',toolText.client)}${field('clientEmail',toolText.clientEmail,'email')}${field('invNo',toolText.number)}${field('invDate',toolText.date,'date')}${field('dueDate',toolText.due,'date')}<label class="field">${toolText.currency}<select id="invCurrency">${CURRENCIES.map(c=>`<option>${c}</option>`).join('')}</select></label></div><h2>${toolText.description}</h2><div id="invoice-items"><div class="fields invoice-line"><input aria-label="${toolText.description}" placeholder="${toolText.description}" class="item-desc"><input aria-label="${toolText.qty}" type="number" min="1" value="1" class="item-qty"><input aria-label="${toolText.rate}" type="number" min="0" step="0.01" value="0" class="item-rate"></div></div><button type="button" class="copy secondary" id="add-invoice-item">${toolText.add}</button><label class="field">${toolText.notes}<textarea id="invNotes" rows="3"></textarea></label><div class="tool-total"><strong>${toolText.total}: <span id="invoice-total">0.00</span></strong></div><button class="copy" type="submit">${toolText.generate}</button></form></main>`;
  emit(L,'tools/invoice/',layout({L,title:`${toolText.invoice} – Worthly`,description:toolText.invoice,sub:'tools/invoice/',alts:Object.fromEntries(LANGS.map(x=>[x.code,`/${x.code}/tools/invoice/`])),main:invoiceMain}));
  const proposalMain=`<main class="wrap narrow tool-page"><section class="lead"><h1>${toolText.proposal}</h1></section><form id="proposal-form" class="panel"><div class="fields">${field('propName',toolText.name)}${field('propEmail',toolText.email,'email')}${field('propClient',toolText.client)}${field('propTitle',toolText.title)}${field('propPrice',toolText.price,'number')}${field('propTimeline',toolText.timeline)}</div><label class="field">${toolText.scope}<textarea id="propScope" rows="4"></textarea></label><label class="field">${toolText.deliverables}<textarea id="propDeliverables" rows="3"></textarea></label><label class="field">${toolText.terms}<textarea id="propTerms" rows="3"></textarea></label><button class="copy" type="submit">${toolText.print}</button></form></main>`;
  emit(L,'tools/proposal/',layout({L,title:`${toolText.proposal} – Worthly`,description:toolText.proposal,sub:'tools/proposal/',alts:Object.fromEntries(LANGS.map(x=>[x.code,`/${x.code}/tools/proposal/`])),main:proposalMain}));
  const trackerMain=`<main class="wrap narrow tool-page"><section class="lead"><h1>${toolText.tracker}</h1><p>${toolText.saved}</p></section><form id="tracker-form" class="panel"><div class="fields"><label class="field">${toolText.type}<select id="entryType"><option value="income">${toolText.income}</option><option value="expense">${toolText.expense}</option></select></label>${field('entryAmount',toolText.amount,'number')}${field('entryCategory',toolText.category)}${field('entryDate',toolText.dateLabel,'date')}</div><button class="copy" type="submit">${toolText.save}</button><p id="tracker-status" class="hint"></p></form><section class="panel"><h2>${toolText.month}</h2><div class="kpis"><div class="kpi"><b id="income-total">0</b><span>${toolText.income}</span></div><div class="kpi"><b id="expense-total">0</b><span>${toolText.expense}</span></div><div class="kpi"><b id="net-total">0</b><span>${toolText.balance}</span></div></div><ul id="tracker-list" class="tracker-list"></ul></section></main>`;
  emit(L,'tools/tracker/',layout({L,title:`${toolText.tracker} – Worthly`,description:toolText.tracker,sub:'tools/tracker/',alts:Object.fromEntries(LANGS.map(x=>[x.code,`/${x.code}/tools/tracker/`])),main:trackerMain}));
  const proMain=`<main class="wrap narrow tool-page"><section class="lead"><h1>${toolText.pro}</h1><p>${toolText.proInfo}</p></section><section class="panel"><h2>${toolText.plan}</h2><p>Checkout will be enabled after the Paddle vendor account, monthly price ID, and webhook are configured.</p><p><strong>Monthly subscription</strong></p><button class="copy" type="button" disabled>Checkout setup required</button></section></main>`;
  const authText = {
    en: {title:'Your Worthly account',intro:'Create an account or sign in to keep your freelance workspace connected.',signup:'Create account',login:'Log in',name:'Full name',email:'Email address',password:'Password',confirm:'Confirm password',create:'Sign up with email',enter:'Log in with email',forgot:'Forgot password?',verify:'Verify your email',verifyText:'We sent a verification link to your inbox. Verify your address, then return here and press I have verified.',verified:'I have verified my email',resend:'Resend verification email',magic:'Email me a sign-in link',or:'Or continue with',google:'Continue with Google',github:'Continue with GitHub',facebook:'Continue with Facebook',switchLogin:'Already have an account? Log in',switchSignup:'New to Worthly? Create an account',sent:'Check your email for the link.',signed:'You are signed in.',signout:'Sign out',setup:'Authentication is not configured yet. Add your Firebase web app settings to /assets/firebase-config.js.',passwordReset:'Password reset email sent.',back:'Back to sign in'},
    ar: {title:'حسابك على Worthly',intro:'أنشئ حسابًا أو سجّل الدخول للاحتفاظ بمساحة عملك.',signup:'إنشاء حساب',login:'تسجيل الدخول',name:'الاسم بالكامل',email:'البريد الإلكتروني',password:'كلمة المرور',confirm:'تأكيد كلمة المرور',create:'إنشاء حساب بالبريد',enter:'الدخول بالبريد',forgot:'نسيت كلمة المرور؟',verify:'فعّل بريدك الإلكتروني',verifyText:'أرسلنا رابط التفعيل إلى بريدك. افتح الرسالة وفعّل الحساب، ثم ارجع واضغط تم التفعيل.',verified:'تم تفعيل بريدي',resend:'إعادة إرسال رسالة التفعيل',magic:'أرسل رابط دخول إلى بريدي',or:'أو تابع باستخدام',google:'المتابعة باستخدام Google',github:'المتابعة باستخدام GitHub',facebook:'المتابعة باستخدام Facebook',switchLogin:'لديك حساب بالفعل؟ سجّل الدخول',switchSignup:'جديد على Worthly؟ أنشئ حسابًا',sent:'راجع بريدك الإلكتروني لفتح الرابط.',signed:'تم تسجيل الدخول.',signout:'تسجيل الخروج',setup:'لم يتم إعداد تسجيل الدخول بعد. أضف إعدادات Firebase في /assets/firebase-config.js.',passwordReset:'تم إرسال رسالة إعادة تعيين كلمة المرور.',back:'العودة لتسجيل الدخول'},
    fr: {title:'Votre compte Worthly',intro:'Créez un compte ou connectez-vous pour retrouver votre espace freelance.',signup:'Créer un compte',login:'Connexion',name:'Nom complet',email:'Adresse e-mail',password:'Mot de passe',confirm:'Confirmer le mot de passe',create:'Créer avec e-mail',enter:'Connexion par e-mail',forgot:'Mot de passe oublié ?',verify:'Vérifiez votre e-mail',verifyText:'Nous avons envoyé un lien de vérification. Ouvrez-le puis revenez ici.',verified:'J’ai vérifié mon e-mail',resend:'Renvoyer l’e-mail',magic:'Recevoir un lien de connexion',or:'Ou continuer avec',google:'Continuer avec Google',github:'Continuer avec GitHub',facebook:'Continuer avec Facebook',switchLogin:'Déjà inscrit ? Connexion',switchSignup:'Nouveau sur Worthly ? Créer un compte',sent:'Consultez votre boîte e-mail.',signed:'Vous êtes connecté.',signout:'Déconnexion',setup:'Firebase Auth n’est pas encore configuré. Ajoutez les paramètres dans /assets/firebase-config.js.',passwordReset:'E-mail de réinitialisation envoyé.',back:'Retour à la connexion'}
  }[L.code];
  const authMain = `<main class="wrap narrow tool-page auth-page"><section class="lead"><h1>${authText.title}</h1><p>${authText.intro}</p></section><section class="panel auth-panel"><div id="auth-status" class="auth-status" role="status" aria-live="polite"></div><div id="auth-form-view"><div class="auth-tabs"><button type="button" class="auth-tab active" data-mode="signup">${authText.signup}</button><button type="button" class="auth-tab" data-mode="login">${authText.login}</button></div><form id="auth-email-form"><label class="field" id="auth-name-wrap">${authText.name}<input id="auth-name" autocomplete="name"></label><label class="field">${authText.email}<input id="auth-email" type="email" autocomplete="email" required></label><label class="field" id="auth-password-wrap">${authText.password}<input id="auth-password" type="password" minlength="8" autocomplete="new-password" required></label><label class="field" id="auth-confirm-wrap">${authText.confirm}<input id="auth-confirm" type="password" minlength="8" autocomplete="new-password"></label><button class="copy" id="auth-submit" type="submit">${authText.create}</button><div class="auth-actions"><button type="button" class="auth-link" id="auth-forgot">${authText.forgot}</button><button type="button" class="auth-link" id="auth-magic">${authText.magic}</button></div></form><div class="auth-divider"><span>${authText.or}</span></div><div class="auth-providers"><button type="button" class="auth-provider" data-provider="google">${authText.google}</button><button type="button" class="auth-provider" data-provider="github">${authText.github}</button><button type="button" class="auth-provider" data-provider="facebook">${authText.facebook}</button></div><button type="button" class="auth-switch" id="auth-switch">${authText.switchLogin}</button></div><div id="auth-verify-view" hidden><h2>${authText.verify}</h2><p>${authText.verifyText}</p><button type="button" class="copy" id="auth-reload">${authText.verified}</button><button type="button" class="auth-link" id="auth-resend">${authText.resend}</button></div><div id="auth-user-view" hidden><h2 id="auth-user-email"></h2><p id="auth-user-state"></p><button type="button" class="copy" id="auth-signout">${authText.signout}</button></div></section><p class="auth-footnote">${L.code==='ar'?'التسجيل مجاني. لا نطلب بيانات الدفع لإنشاء الحساب.':L.code==='fr'?'Inscription gratuite. Aucune carte bancaire requise.':'Free signup. No payment details required.'}</p></main><script>window.WORTHLY_AUTH_TEXT=${jsonForHtml(authText)};</script><script src="/assets/firebase-config.js"></script><script type="module" src="/assets/auth.js?v=${hash('src/auth.js')}"></script>`;
  emit(L,'auth/',layout({L,title:`${authText.title} – Worthly`,description:authText.intro,sub:'auth/',alts:Object.fromEntries(LANGS.map(x=>[x.code,`/${x.code}/auth/`])),main:authMain}));
  emit(L,'pro/',layout({L,title:`${toolText.pro} – Worthly`,description:toolText.proInfo,sub:'pro/',alts:Object.fromEntries(LANGS.map(x=>[x.code,`/${x.code}/pro/`])),main:proMain}));
  // blog index
  const blogAlts = Object.fromEntries(LANGS.map((l) => [l.code, `/${l.code}/blog/`]));
  const fmtDate = (d) => { try { return new Intl.DateTimeFormat(L.locale, { dateStyle: 'long' }).format(new Date(d)); } catch { return ''; } };
  const list = posts.length
    ? `<ul class="posts">${posts.map((p) => `<li><a href="/${L.code}/blog/${p.slug}/"><h2>${esc(p.meta.title || p.slug)}</h2></a><p>${esc(p.meta.description || '')}</p><time datetime="${esc(p.meta.date || '')}">${esc(fmtDate(p.meta.date))}</time></li>`).join('')}</ul>`
    : `<p>${esc(t.blog.empty)}</p>`;
  emit(L, 'blog/', layout({
    L, title: `${t.blog.title} – Worthly`, description: t.meta.description, sub: 'blog/', alts: blogAlts,
    main: `<main class="wrap narrow"><h1 class="page-title">${esc(t.blog.title)}</h1>${list}${adSlot()}</main>`,
  }));

  // posts
  for (const p of posts) {
    const pAlts = Object.fromEntries(LANGS.filter((l) => has('posts', l.code, p.slug)).map((l) => [l.code, `/${l.code}/blog/${p.slug}/`]));
    const sw = { ...Object.fromEntries(LANGS.map((l) => [l.code, `/${l.code}/blog/`])), ...pAlts };
    emit(L, `blog/${p.slug}/`, layout({
      L, title: `${p.meta.title || p.slug} – Worthly`, description: p.meta.description || t.meta.description, sub: `blog/${p.slug}/`,
      alts: pAlts, main: `<main class="wrap narrow"><article class="prose">
<p class="crumb"><a href="/${L.code}/blog/">${esc(t.blog.back)}</a></p>
<h1>${esc(p.meta.title || p.slug)}</h1>
<p class="meta">${esc(t.blog.published)} <time datetime="${esc(p.meta.date || '')}">${esc(fmtDate(p.meta.date))}</time></p>
${mdToHtml(p.body)}
</article>${adSlot()}</main>`,
      jsonld: { '@context': 'https://schema.org', '@type': 'Article', headline: p.meta.title, datePublished: p.meta.date, inLanguage: L.code },
    }).replace(/(<div class="langs"[^>]*>)([\s\S]*?)(<\/div>)/, (m, a, _b, c) => a + LANGS.map((l) => `<a lang="${l.code}" hreflang="${l.code}" href="${sw[l.code]}"${l.code === L.code ? ' aria-current="true"' : ''}>${esc(l.name)}</a>`).join('') + c));
  }

  // static pages (privacy, ...)
  for (const pg of pages) {
    const pAlts = Object.fromEntries(LANGS.filter((l) => has('pages', l.code, pg.slug)).map((l) => [l.code, `/${l.code}/${pg.slug}/`]));
    const body = mdToHtml(pg.body.replace(/\{\{email\}\}/g, settings.contactEmail || ''));
    emit(L, `${pg.slug}/`, layout({
      L, title: `${pg.meta.title || pg.slug} – Worthly`, description: pg.meta.description || t.meta.description, sub: `${pg.slug}/`,
      alts: pAlts, main: `<main class="wrap narrow"><article class="prose"><h1>${esc(pg.meta.title || pg.slug)}</h1>${body}</article></main>`,
    }));
  }
}

/* ---------- root, 404, robots, sitemap, ads.txt ---------- */
const codes = LANGS.map((l) => l.code);
write('index.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Worthly</title>
<meta name="description" content="${esc(data.en.t.meta.description)}">
${verifyMeta()}${base ? `<link rel="canonical" href="${base}/en/">` : ''}
${LANGS.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${base}/${l.code}/">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${base}/en/">
<noscript><meta http-equiv="refresh" content="0;url=/en/"></noscript>
<script>(function(){var ok=${jsonForHtml(codes)};var l=((navigator.language||'en')+'').slice(0,2).toLowerCase();location.replace('/'+(ok.indexOf(l)>-1?l:'en')+'/');})();</script>
</head><body style="font-family:system-ui,sans-serif;padding:2rem"><p>${LANGS.map((l) => `<a href="/${l.code}/" hreflang="${l.code}">${esc(l.name)}</a>`).join(' · ')}</p></body></html>
`);

write('404.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>404 – Worthly</title><meta name="robots" content="noindex"></head>
<body style="font-family:system-ui,sans-serif;padding:2rem"><h1>404</h1><p>${LANGS.map((l) => `<a href="/${l.code}/">${esc(l.name)}</a>`).join(' · ')}</p></body></html>
`);

write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
if (settings.adsenseClient) write('ads.txt', `google.com, ${settings.adsenseClient.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);

console.log(`Built ${urls.length} pages in ${LANGS.length} languages -> dist/`);
