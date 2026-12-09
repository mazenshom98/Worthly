// Worthly static site generator. No dependencies: `node build.mjs` writes the site to ./dist
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, cpSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { LANGS, CURRENCIES, JOBS, COUNTRIES } from './langs.mjs';
import { UI, DAILY_LIMIT, GUEST_LIMIT } from './ui-text.mjs';
import { buildToolPages, showcase, TOOL_ORDER, toolHref } from './build-tools.mjs';
import { buildExtraPages, newsletterBox, proofBlock } from './build-extra.mjs';
import { ET } from './extra-text.mjs';
import { homeMain } from './build-home.mjs';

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

function mdToHtml(md, shift = 0) {
  const hd = (n, t) => { const l = Math.min(6, n + shift); return `<h${l}>${inline(t)}</h${l}>`; };
  return md.replace(/\r\n/g, '\n').split(/\n{2,}/).map((block) => {
    const b = block.trim();
    if (!b) return '';
    if (b.startsWith('### ')) return hd(3, b.slice(4));
    if (b.startsWith('## ')) return hd(2, b.slice(3));
    if (b.startsWith('# ')) return hd(2, b.slice(2));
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
const DOCJS = `/assets/doc.js?v=${hash('src/doc.js')}`;
const TRACKJS = `/assets/track.js?v=${hash('src/track.js')}`;
const SITEJS = `/assets/site.js?v=${hash('src/site.js')}`;
const ACCOUNTJS = `/assets/account.js?v=${hash('src/account.js')}`;
const urls = [];
const lastmod = {};
function orgLd() {
  const sameAs = [settings.socialFacebook, settings.socialInstagram, settings.socialLinkedIn, settings.socialX, settings.socialYouTube, settings.socialTikTok].filter((u) => /^https:\/\//i.test(String(u || '')));
  return { '@type': 'Organization', name: 'Worthly', url: `${base}/`, logo: `${base}/icons/icon-512.png`, ...(sameAs.length ? { sameAs } : {}), ...(settings.contactEmail ? { email: settings.contactEmail } : {}) };
}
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

const OG_LOCALE = { en: 'en_US', ar: 'ar_AR', fr: 'fr_FR' };
const SHARE_TEXT = {
  en: { label: 'Share this', copy: 'Copy link', copied: 'Link copied', cta: 'Find out your real hourly rate', ctaBtn: 'Open the free calculator' },
  ar: { label: 'شارك المقال', copy: 'نسخ الرابط', copied: 'تم نسخ الرابط', cta: 'اعرف سعر ساعتك الحقيقي', ctaBtn: 'افتح الحاسبة المجانية' },
  fr: { label: 'Partager', copy: 'Copier le lien', copied: 'Lien copié', cta: 'Découvrez votre vrai taux horaire', ctaBtn: 'Ouvrir le calculateur gratuit' },
};
// Default preview image per language; posts get their own (static/og/post-<lang>-<slug>.png, made by tools/gen-og.mjs).
const ogDefault = (code) => `/og/og-${code}.png`;
const ogForPost = (code, slug, meta = {}) => {
  if (meta.image) return meta.image;
  return existsSync(join(ROOT, 'static/og', `post-${code}-${slug}.png`)) ? `/og/post-${code}-${slug}.png` : ogDefault(code);
};
const absUrl = (u) => (/^https?:\/\//.test(u) ? u : `${base}${u}`);

function socialMeta({ L, title, description, canonical, image, ogType = 'website', published, alt }) {
  const img = image ? absUrl(image) : '';
  let h = `<meta property="og:site_name" content="Worthly">\n<meta property="og:locale" content="${OG_LOCALE[L.code] || L.locale.replace('-', '_')}">\n`;
  h += LANGS.filter((l) => l.code !== L.code).map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALE[l.code] || l.locale.replace('-', '_')}">`).join('\n') + '\n';
  if (ogType === 'article' && published) h += `<meta property="article:published_time" content="${esc(published)}">\n`;
  if (img) h += `<meta property="og:image" content="${esc(img)}">\n<meta property="og:image:secure_url" content="${esc(img)}">\n<meta property="og:image:type" content="image/png">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="${esc(alt || title)}">\n`;
  h += `<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}">\n<meta name="twitter:title" content="${esc(title)}">\n<meta name="twitter:description" content="${esc(description)}">\n`;
  if (img) h += `<meta name="twitter:image" content="${esc(img)}">\n<meta name="twitter:image:alt" content="${esc(alt || title)}">\n`;
  return h;
}

function shareBar(L, url, title, { cta = true, script = true } = {}) {
  const S = SHARE_TEXT[L.code] || SHARE_TEXT.en;
  const u = encodeURIComponent(url), tt = encodeURIComponent(title);
  const links = [
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ['X', `https://twitter.com/intent/tweet?url=${u}&text=${tt}`],
    ['WhatsApp', `https://wa.me/?text=${tt}%20${u}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
  ];
  return `<aside class="share-box" aria-label="${esc(S.label)}"><strong>${esc(S.label)}</strong><div class="share-links">${links.map(([n, h]) => `<a href="${h}" target="_blank" rel="noopener noreferrer">${n}</a>`).join('')}<button type="button" data-copy-link="${esc(url)}" data-done="${esc(S.copied)}">${esc(S.copy)}</button></div></aside>
${cta ? `<aside class="post-cta"><p>${esc(S.cta)}</p><a class="copy" href="/${L.code}/calculator/">${esc(S.ctaBtn)}</a></aside>` : ''}
${script ? SHARE_JS : ''}`;
}
const SHARE_JS = `<script>document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-copy-link]');if(!b)return;var u=b.getAttribute('data-copy-link'),d=b.getAttribute('data-done'),o=b.textContent;function ok(){b.textContent=d;setTimeout(function(){b.textContent=o},1800)}if(navigator.clipboard)navigator.clipboard.writeText(u).then(ok,function(){prompt('',u)});else prompt('',u)});</script>`;

function headExtras() {
  let h = '';
  // Script that an ad network asks you to put in the page head: Settings -> adHeadCode.
  if (settings.adHeadCode) h += settings.adHeadCode + '\n';
  if (settings.adsenseClient) h += `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(settings.adsenseClient)}" crossorigin="anonymous"></script>\n`;
  if (settings.cloudflareAnalyticsToken) h += `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${jsonForHtml({ token: settings.cloudflareAnalyticsToken })}'></script>\n`;
  return h;
}

function layout({ L, title, description, sub, alts, main, jsonld, bodyClass = '', scripts = '', image, ogType = 'website', published }) {
  const { t, pages } = data[L.code];
  const canonical = base ? `${base}/${L.code}/${sub}` : '';
  const alternateLinks = Object.keys(alts).map((c) => `<link rel="alternate" hreflang="${c}" href="${base}${alts[c]}">`).join('\n');
  const xDefault = alts.en ? `<link rel="alternate" hreflang="x-default" href="${base}${alts.en}">` : '';
  const switcher = LANGS.map((l) => {
    const href = alts[l.code] || `/${l.code}/`;
    return `<a lang="${l.code}" hreflang="${l.code}" href="${href}"${l.code === L.code ? ' aria-current="true"' : ''}>${esc(l.name)}</a>`;
  }).join('');
  const isCalc = sub === 'calculator/';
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
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${canonical ? `<meta property="og:url" content="${canonical}">` : ''}
${socialMeta({ L, title, description, canonical, image: base ? (image || ogDefault(L.code)) : '', ogType, published })}${base ? `<link rel="alternate" type="application/rss+xml" title="Worthly – ${esc(L.name)}" href="${base}/${L.code}/feed.xml">\n` : ''}
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#0A7A66">
<meta name="author" content="Worthly">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
<link rel="shortcut icon" href="/favicon.ico">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Readex+Pro:wght@500;600;700&display=swap">
<link rel="stylesheet" href="${CSS}">
${jsonld ? `<script type="application/ld+json">${jsonForHtml(jsonld)}</script>` : ''}
<script>window.WORTHLY=${jsonForHtml({ lang: L.code, locale: L.locale, dir: L.dir, base: `/${L.code}/`, site: base, limit: DAILY_LIMIT, guestLimit: GUEST_LIMIT, i18n: { common: UI[L.code].common, nav: UI[L.code].nav } })};</script>
<script src="${DOCJS}" defer></script>
<script src="${TRACKJS}" defer></script>
<script src="${SITEJS}" defer></script>
${headExtras()}</head>
<body class="${bodyClass}">
<header class="site"><div class="wrap head">
  <a class="brand" href="/${L.code}/"><img src="/icons/logo-96.png" width="34" height="34" alt=""><span>Worthly</span></a>
  <nav aria-label="Main">
    <a href="/${L.code}/calculator/"${isCalc ? ' aria-current="page"' : ''}>${esc(t.nav.calculator)}</a>
    <a href="/${L.code}/blog/"${isBlog ? ' aria-current="page"' : ''}>${esc(t.nav.blog)}</a>
    <div class="nav-drop"><a href="/${L.code}/tools/"${sub.startsWith('tools') ? ' aria-current="page"' : ''}>${esc(UI[L.code].nav.tools)} <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></a><div class="drop">${TOOL_ORDER.map((k) => `<a href="${toolHref(L.code, k)}">${esc(UI[L.code].tools.items[k].t)}</a>`).join('')}</div></div>
    <a class="nav-auth" href="/${L.code}/auth/"${sub.startsWith('auth') ? ' aria-current="page"' : ''}>${esc(UI[L.code].nav.login)}</a>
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
<script src="/assets/firebase-config.js"></script>
<script type="module" src="${ACCOUNTJS}"></script>
${scripts}
</body>
</html>
`;
}

function emit(L, sub, html) {
  write(`${L.code}/${sub}index.html`, html);
  urls.push(`/${L.code}/${sub}`);
}

function homeFaq(L) {
  const H = ET[L.code].hfaq;
  const fill = (x) => x.replace('{guest}', GUEST_LIMIT).replace('{limit}', DAILY_LIMIT);
  return `<section class="home-faq" aria-labelledby="hf-h"><h2 id="hf-h">${esc(H.t)}</h2>${H.q.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(fill(a))}</p></details>`).join('')}</section>`;
}
const homeFaqLd = (code) => ({ '@type': 'FAQPage', mainEntity: ET[code].hfaq.q.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace('{guest}', GUEST_LIMIT).replace('{limit}', DAILY_LIMIT) } })) });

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

function calcMain(L, job, opts = {}) {
  const t = data[L.code].t;
  const items = (t.affiliates && t.affiliates.items) || [];
  const aff = items.length ? `<section class="panel affiliates"><h2>${esc(t.affiliates.title)}</h2>
    <ul>${items.map((i) => `<li><a href="${esc(i.url)}" rel="sponsored nofollow noopener" target="_blank"><strong>${esc(i.title)}</strong></a><span>${esc(i.text || '')}</span></li>`).join('')}</ul>
    <p class="disclosure">${esc(t.affiliates.disclosure)}</p></section>` : '';
  const U = UI[L.code], J = job ? U.x.jobs[job] : null;
  const cfg = {
    preset: !!job || !!opts.preset, forceCurrency: opts.currency || '', share: U.x.share, site: base,
    lang: L.code, locale: L.locale, currencies: CURRENCIES, defaultCurrency: t.currency.default,
    quote: UI[L.code].quote, files: { quote: UI[L.code].doc.quoteFile },
    strings: {
      perMonth: t.result.per_month, formula: t.project.formula, summary: t.project.summary,
      copy: t.project.copy, copied: t.project.copied, copyFailed: t.project.copy_failed,
      splitLabel: t.result.split_label,
      segments: { expenses: t.result.seg_expenses, tax: t.result.seg_tax, net: t.result.seg_net, buffer: t.result.seg_buffer },
    },
  };
  return `<main class="wrap">
<section class="lead"><h1>${esc(opts.h1 || (job ? U.x.jobPage.h1.replace('{job}', J.n) : t.hero.title))}</h1><p>${esc(opts.p || (job ? U.x.jobPage.p.replace(/\{job\}/g, J.n) : t.hero.text))}</p>${!job && !opts.preset && !opts.embed ? `<ul class="trust">${ET[L.code].trust.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="counter" data-counter hidden data-min="${Number(settings.counterMin) >= 0 ? Number(settings.counterMin) : 50}" data-locale="${esc(L.locale)}" data-calc="${esc(ET[L.code].counter.calc)}" data-pdf="${esc(ET[L.code].counter.pdf)}" data-share="${esc(ET[L.code].counter.share)}"></p>` : ''}${(opts.tips || (job ? J.tips : null)) ? `<ul class="job-tips">${(opts.tips || J.tips).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  <div class="cur"><label for="cur">${esc(t.currency.label)}</label><select id="cur"></select></div></section>
<div class="grid">
  <div class="col">
    <section class="panel"><h2>${esc(t.income.title)}</h2><p class="hint">${esc(t.income.hint)}</p>
      <div class="fields">
        ${numField('goal', t.income.goal, t.income.goal_hint, null, 'min="0" step="100"', 3000)}
        ${numField('exp', t.income.expenses, t.income.expenses_hint, null, 'min="0" step="50"', 400)}
        ${rangeField('tax', t.income.tax, t.income.tax_hint, 0, 50, 1, opts.tax != null ? opts.tax : 20)}
        ${rangeField('buffer', t.income.buffer, t.income.buffer_hint, 0, 30, 1, 10)}
      </div></section>
    <section class="panel"><h2>${esc(t.time.title)}</h2><p class="hint">${esc(t.time.hint)}</p>
      <div class="fields">
        ${numField('days', t.time.days, '', t.time.days_unit, 'min="1" max="7" step="0.5"', 5)}
        ${numField('hours', t.time.hours, '', t.time.hours_unit, 'min="1" max="16" step="0.5"', 8)}
        ${numField('off', t.time.off, t.time.off_hint, t.time.off_unit, 'min="0" max="40" step="1"', 5)}
        ${rangeField('share', t.time.share, t.time.share_hint, 20, 90, 5, job ? JOBS[job] : 60)}
      </div></section>
    <details class="panel fold"><summary><h2>${esc(t.scenarios.title)}</h2></summary><p class="hint">${esc(t.scenarios.hint)}</p>
      <div class="tbl"><table><thead><tr><th>${esc(t.scenarios.col_share)}</th><th>${esc(t.scenarios.col_hour)}</th><th>${esc(t.scenarios.col_day)}</th></tr></thead><tbody id="scen"></tbody></table></div></details>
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
      <div class="share-row"><button class="copy secondary" id="share-btn" type="button">${esc(U.x.share.btn)}</button><button class="copy secondary" id="share-img" type="button">${esc(U.x.share.img)}</button></div>
    </section>
    <section class="panel"><h2>${esc(t.project.title)}</h2>
      <div class="fields">
        ${numField('ph', t.project.hours, '', t.project.hours_unit, 'min="1" step="1"', 40)}
        ${rangeField('risk', t.project.risk, '', 0, 50, 5, 20)}
      </div>
      <div class="quote"><div class="q-val num" id="qv">—</div><div class="q-sub" id="qs"></div>
        <div class="q-actions"><button class="copy" id="copy" type="button">${esc(t.project.copy)}</button><button class="copy secondary" id="export-pdf" type="button">${esc(UI[L.code].quote.export)}</button></div></div>
    </section>
  </aside>
</div>
${opts.embed ? '' : showcase(L, ['invoice', 'proposal', 'cv', 'fees']) + proofBlock(L, settings, esc)}
${opts.embed ? '' : `<details class="more-links"><summary>${esc(ET[L.code].more.t)}</summary><p class="ml-h">${esc(ET[L.code].more.jobs)}</p><nav class="jobs-links" aria-label="${esc(ET[L.code].more.jobs)}">${Object.keys(JOBS).map((k) => `<a href="/${L.code}/rate/${k}/">${esc(U.x.jobs[k].n)}</a>`).join('')}</nav><p class="ml-h">${esc(ET[L.code].more.countries)}</p><nav class="jobs-links" aria-label="${esc(ET[L.code].more.countries)}">${Object.keys(COUNTRIES).map((k) => `<a href="/${L.code}/rate-in/${k}/">${esc(ET[L.code].country.names[k])}</a>`).join('')}</nav></details>
${adSlot()}
${aff}
${newsletterBox(L, esc)}
${opts.embed || job || opts.preset ? '' : homeFaq(L)}
<p class="note">${esc(t.note)}</p>`}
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
  const calcAlts = Object.fromEntries(LANGS.map((l) => [l.code, `/${l.code}/calculator/`]));
  emit(L, '', layout({
    L, title: t.meta.title, description: t.meta.description, sub: '', alts,
    main: homeMain(L, esc), bodyClass: 'is-home',
    jsonld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebSite', name: 'Worthly', url: `${base}/`, inLanguage: LANGS.map((l) => l.code) },
      orgLd(),
    ] },
  }));
  emit(L, 'calculator/', layout({
    L, title: t.meta.title, description: t.meta.description, sub: 'calculator/', alts: calcAlts,
    main: calcMain(L),
    jsonld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebApplication', name: 'Worthly', url: `${base}/${L.code}/calculator/`, description: t.meta.description, image: absUrl(ogDefault(L.code)), applicationCategory: 'BusinessApplication', operatingSystem: 'Any', inLanguage: L.code, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
      { '@type': 'WebSite', name: 'Worthly', url: `${base}/`, inLanguage: LANGS.map((l) => l.code) },
      orgLd(),
      homeFaqLd(L.code),
    ] },
    bodyClass: 'is-calc',
  }));

  // profession landing pages (same calculator, own content and defaults)
  for (const job of Object.keys(JOBS)) {
    const J = UI[L.code].x.jobs[job], jp = UI[L.code].x.jobPage;
    emit(L, `rate/${job}/`, layout({
      L, title: jp.h1.replace('{job}', J.n), description: jp.p.replace(/\{job\}/g, J.n), sub: `rate/${job}/`,
      alts: Object.fromEntries(LANGS.map((l) => [l.code, `/${l.code}/rate/${job}/`])), main: calcMain(L, job), bodyClass: 'is-calc',
    }));
  }

  // country pages (same calculator with local currency and an illustrative tax default)
  for (const [slug, cfg] of Object.entries(COUNTRIES)) {
    const C = ET[L.code].country, name = C.names[slug];
    const title = C.h1.replace('{c}', name);
    emit(L, `rate-in/${slug}/`, layout({
      L, title, description: C.p.replace('{c}', name).replace('{cur}', cfg.currency).replace('{tax}', cfg.tax), sub: `rate-in/${slug}/`,
      alts: Object.fromEntries(LANGS.map((l) => [l.code, `/${l.code}/rate-in/${slug}/`])),
      main: calcMain(L, null, { preset: true, currency: cfg.currency, tax: cfg.tax, h1: title, p: C.p.replace('{c}', name).replace('{cur}', cfg.currency).replace('{tax}', cfg.tax), tips: C.tips[slug] }), bodyClass: 'is-calc',
    }));
  }

  // fee calculator, late-fee calculator, embeddable widget
  buildExtraPages({ L, LANGS, CURRENCIES, layout, emit, jsonForHtml, esc, calcMain, base });

  // tools hub, invoice, proposal, tracker, CV, cover letter, pro, auth and account pages
  buildToolPages({ L, LANGS, CURRENCIES, layout, emit, hash, jsonForHtml, esc });
  // blog index
  const blogAlts = Object.fromEntries(LANGS.map((l) => [l.code, `/${l.code}/blog/`]));
  const fmtDate = (d) => { try { return new Intl.DateTimeFormat(L.locale, { dateStyle: 'long' }).format(new Date(d)); } catch { return ''; } };
  // The blog page lists every article; each one opens on its own page.
  const list = posts.length
    ? `<ul class="posts">${posts.map((p) => `<li><a href="/${L.code}/blog/${p.slug}/"><h2>${esc(p.meta.title || p.slug)}</h2></a><p>${esc(p.meta.description || '')}</p><time datetime="${esc(p.meta.date || '')}">${esc(fmtDate(p.meta.date))}</time></li>`).join('')}</ul>`
    : `<p>${esc(t.blog.empty)}</p>`;
  emit(L, 'blog/', layout({
    L, title: `${t.blog.title} – Worthly`, description: t.meta.description, sub: 'blog/', alts: blogAlts,
    main: `<main class="wrap narrow"><h1 class="page-title">${esc(t.blog.title)}</h1>${list}${newsletterBox(L, esc)}${adSlot()}</main>`,
  }));

  // RSS feed (also lets LinkedIn/Feedly/Zapier-style tools pick up new posts)
  if (base) {
    const items = posts.map((p) => { const link = `${base}/${L.code}/blog/${p.slug}/`; return `<item><title>${esc(p.meta.title || p.slug)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><description>${esc(p.meta.description || '')}</description>${p.meta.date ? `<pubDate>${new Date(p.meta.date).toUTCString()}</pubDate>` : ''}<enclosure url="${absUrl(ogForPost(L.code, p.slug, p.meta))}" type="image/png" length="0"/></item>`; }).join('');
    write(`${L.code}/feed.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Worthly – ${esc(t.blog.title)}</title><link>${base}/${L.code}/blog/</link><description>${esc(t.meta.description)}</description><language>${L.code}</language>${items}</channel></rss>\n`);
  }

  // posts
  for (const p of posts) {
    const pAlts = Object.fromEntries(LANGS.filter((l) => has('posts', l.code, p.slug)).map((l) => [l.code, `/${l.code}/blog/${p.slug}/`]));
    const sw = { ...Object.fromEntries(LANGS.map((l) => [l.code, `/${l.code}/blog/`])), ...pAlts };
    if (p.meta.date) lastmod[`/${L.code}/blog/${p.slug}/`] = String(p.meta.date).slice(0, 10);
    emit(L, `blog/${p.slug}/`, layout({
      L, title: `${p.meta.title || p.slug} – Worthly`, description: p.meta.description || t.meta.description, sub: `blog/${p.slug}/`,
      image: ogForPost(L.code, p.slug, p.meta), ogType: 'article', published: p.meta.date,
      alts: pAlts, main: `<main class="wrap narrow"><article class="prose">
<p class="crumb"><a href="/${L.code}/blog/">${esc(t.blog.back)}</a></p>
<h1>${esc(p.meta.title || p.slug)}</h1>
<p class="meta">${esc(t.blog.published)} <time datetime="${esc(p.meta.date || '')}">${esc(fmtDate(p.meta.date))}</time></p>
${mdToHtml(p.body)}
${base ? shareBar(L, `${base}/${L.code}/blog/${p.slug}/`, p.meta.title || p.slug) : ''}
</article>${newsletterBox(L, esc)}${adSlot()}</main>`,
      jsonld: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.meta.title, description: p.meta.description, image: absUrl(ogForPost(L.code, p.slug, p.meta)), datePublished: p.meta.date, dateModified: p.meta.date, inLanguage: L.code, mainEntityOfPage: `${base}/${L.code}/blog/${p.slug}/`, author: { '@type': 'Organization', name: 'Worthly', url: `${base}/` }, publisher: orgLd() },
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
<title>${esc(data.en.t.meta.title)}</title>
<meta name="description" content="${esc(data.en.t.meta.description)}">
${verifyMeta()}${base ? `<link rel="canonical" href="${base}/en/">` : ''}
${LANGS.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${base}/${l.code}/">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${base}/en/">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(data.en.t.meta.title)}">
<meta property="og:description" content="${esc(data.en.t.meta.description)}">
${base ? `<meta property="og:url" content="${base}/">\n` : ''}${socialMeta({ L: LANGS.find((l) => l.code === 'en') || LANGS[0], title: data.en.t.meta.title, description: data.en.t.meta.description, canonical: base, image: base ? ogDefault('en') : '' })}<link rel="icon" href="/icons/icon-192.png">
<noscript><meta http-equiv="refresh" content="0;url=/en/"></noscript>
<script>(function(){var ok=${jsonForHtml(codes)};var l=((navigator.language||'en')+'').slice(0,2).toLowerCase();location.replace('/'+(ok.indexOf(l)>-1?l:'en')+'/');})();</script>
</head><body style="font-family:system-ui,sans-serif;padding:2rem"><p>${LANGS.map((l) => `<a href="/${l.code}/" hreflang="${l.code}">${esc(l.name)}</a>`).join(' · ')}</p></body></html>
`);

write('404.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>404 – Worthly</title><meta name="robots" content="noindex"></head>
<body style="font-family:system-ui,sans-serif;padding:2rem"><h1>404</h1><p>${LANGS.map((l) => `<a href="/${l.code}/">${esc(l.name)}</a>`).join(' · ')}</p></body></html>
`);

write('tools/cv/index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>CV Generator | Worthly</title><script>(function(){var ok=${jsonForHtml(codes)};var l=((navigator.language||'en')+'').slice(0,2).toLowerCase();location.replace('/'+(ok.indexOf(l)>-1?l:'en')+'/tools/cv/');})();</script><noscript><meta http-equiv="refresh" content="0;url=/en/tools/cv/"></noscript></head><body><a href="/en/tools/cv/">CV Generator</a></body></html>\n`);

write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.filter((u) => !/\/(account|auth|embed)\/$/.test(u)).map((u) => `  <url><loc>${base}${u}</loc>${lastmod[u] ? `<lastmod>${lastmod[u]}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
if (settings.adsenseClient) write('ads.txt', `google.com, ${settings.adsenseClient.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);

console.log(`Built ${urls.length} pages in ${LANGS.length} languages -> dist/`);
