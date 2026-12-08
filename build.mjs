// Worthly static site generator. No dependencies: `node build.mjs` writes the site to ./dist
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, cpSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { LANGS, CURRENCIES } from './langs.mjs';
import { UI, DAILY_LIMIT, GUEST_LIMIT } from './ui-text.mjs';
import { buildToolPages, showcase, TOOL_ORDER, toolHref } from './build-tools.mjs';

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
const DOCJS = `/assets/doc.js?v=${hash('src/doc.js')}`;
const ACCOUNTJS = `/assets/account.js?v=${hash('src/account.js')}`;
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

function layout({ L, title, description, sub, alts, main, jsonld, bodyClass = '', scripts = '' }) {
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
<script>window.WORTHLY=${jsonForHtml({ lang: L.code, locale: L.locale, dir: L.dir, base: `/${L.code}/`, limit: DAILY_LIMIT, guestLimit: GUEST_LIMIT, i18n: { common: UI[L.code].common, nav: UI[L.code].nav } })};</script>
<script src="${DOCJS}" defer></script>
${headExtras()}</head>
<body class="${bodyClass}">
<header class="site"><div class="wrap head">
  <a class="brand" href="/${L.code}/">Worthly</a>
  <nav aria-label="Main">
    <a href="/${L.code}/"${isCalc ? ' aria-current="page"' : ''}>${esc(t.nav.calculator)}</a>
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
    quote: UI[L.code].quote, files: { quote: UI[L.code].doc.quoteFile },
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
        <div class="q-actions"><button class="copy" id="copy" type="button">${esc(t.project.copy)}</button><button class="copy secondary" id="export-pdf" type="button">${esc(UI[L.code].quote.export)}</button></div></div>
    </section>
  </aside>
</div>
${showcase(L)}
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

  // tools hub, invoice, proposal, tracker, CV, cover letter, pro, auth and account pages
  buildToolPages({ L, LANGS, CURRENCIES, layout, emit, hash, jsonForHtml, esc });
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

write('tools/cv/index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>CV Generator | Worthly</title><script>(function(){var ok=${jsonForHtml(codes)};var l=((navigator.language||'en')+'').slice(0,2).toLowerCase();location.replace('/'+(ok.indexOf(l)>-1?l:'en')+'/tools/cv/');})();</script><noscript><meta http-equiv="refresh" content="0;url=/en/tools/cv/"></noscript></head><body><a href="/en/tools/cv/">CV Generator</a></body></html>\n`);

write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.filter((u) => !/\/(account|auth)\/$/.test(u)).map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
if (settings.adsenseClient) write('ads.txt', `google.com, ${settings.adsenseClient.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);

console.log(`Built ${urls.length} pages in ${LANGS.length} languages -> dist/`);
