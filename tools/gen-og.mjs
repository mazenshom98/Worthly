// Generates the social preview images (1200x630 PNG) used by og:image / twitter:image.
// Run after adding a post or changing the site text:   node tools/gen-og.mjs
// Needs Playwright (npm i -D playwright && npx playwright install chromium). The site build itself does NOT need it:
// the PNG files live in static/og/ and are simply copied to dist/.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { LANGS } from '../langs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'static', 'og');
mkdirSync(OUT, { recursive: true });

const font = (f) => `data:font/woff2;base64,${readFileSync(join(ROOT, 'tools', 'fonts', f)).toString('base64')}`;
const FONTS = `
@font-face{font-family:W;font-weight:500;src:url(${font('ibm-plex-sans-arabic-arabic-500-normal.woff2')});unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF}
@font-face{font-family:W;font-weight:600;src:url(${font('ibm-plex-sans-arabic-arabic-600-normal.woff2')});unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF}
@font-face{font-family:W;font-weight:500;src:url(${font('ibm-plex-sans-arabic-latin-500-normal.woff2')});unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122}
@font-face{font-family:W;font-weight:600;src:url(${font('ibm-plex-sans-arabic-latin-600-normal.woff2')});unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122}`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const settings = JSON.parse(readFileSync(join(ROOT, 'content/settings.json'), 'utf8'));
const host = (settings.siteUrl || 'worthly.pages.dev').replace(/^https?:\/\//, '').replace(/\/+$/, '');

// Small per-language labels used only inside the images.
const LABEL = {
  en: { rate: 'Your hourly rate', free: 'Free · No sign-up', blog: 'Blog' },
  ar: { rate: 'سعر ساعتك', free: 'مجاني · بدون تسجيل', blog: 'المدونة' },
  fr: { rate: 'Votre taux horaire', free: 'Gratuit · Sans inscription', blog: 'Blog' },
};

const MARK = `<svg width="64" height="64" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#fff"/><path d="M7 10l4.5 12L16 13l4.5 9L25 10" fill="none" stroke="#0A7A66" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function card(L, { title, sub, kind }) {
  const lb = LABEL[L.code];
  const size = title.length > 70 ? 54 : title.length > 45 ? 62 : 72;
  const visual = kind === 'post'
    ? `<div class="chip">${esc(lb.blog)}</div>`
    : `<div class="result"><div class="rl">${esc(lb.rate)}</div><div class="rv">$48<small>/h</small></div><div class="bar"><i style="width:34%;background:#F5B544"></i><i style="width:20%;background:#7FD6C2"></i><i style="width:46%;background:#fff"></i></div></div>`;
  return `<!doctype html><html lang="${L.code}" dir="${L.dir}"><head><meta charset="utf-8"><style>${FONTS}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;font-family:W,system-ui,sans-serif;color:#fff;background:linear-gradient(135deg,#0A7A66 0%,#065446 100%);position:relative;overflow:hidden}
.bg{position:absolute;inset:0;overflow:hidden}
.bg:before{content:"";position:absolute;width:760px;height:760px;border-radius:50%;background:rgba(255,255,255,.07);top:-300px;right:-220px}
[dir=rtl] .bg:before{right:auto;left:-220px}
.in{position:absolute;inset:0;padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between}
.brand{display:flex;align-items:center;gap:18px;font-weight:600;font-size:40px;letter-spacing:-.5px}
.main{display:flex;align-items:center;justify-content:space-between;gap:48px}
.txt{flex:1}
h1{font-weight:600;font-size:${size}px;line-height:1.18;letter-spacing:-1px}
p{margin-top:22px;font-size:30px;line-height:1.4;font-weight:500;color:rgba(255,255,255,.82)}
.result{width:330px;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.28);border-radius:28px;padding:30px 34px;flex:none}
.rl{font-size:24px;font-weight:500;color:rgba(255,255,255,.85)}
.rv{font-size:96px;font-weight:600;line-height:1.1;margin:6px 0 16px;direction:ltr;text-align:start}
.rv small{font-size:36px;font-weight:500;opacity:.8}
.bar{display:flex;height:16px;border-radius:9px;overflow:hidden;gap:3px;direction:ltr}
.bar i{display:block}
.chip{flex:none;background:#fff;color:#0A7A66;font-weight:600;font-size:30px;padding:12px 28px;border-radius:40px}
.foot{display:flex;justify-content:space-between;font-size:26px;font-weight:500;color:rgba(255,255,255,.85)}
.foot span:last-child{direction:ltr}
</style></head><body><div class="bg"></div><div class="in">
<div class="brand">${MARK}<span>Worthly</span></div>
<div class="main"><div class="txt"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${visual}</div>
<div class="foot"><span>${esc(lb.free)}</span><span>${esc(host)}</span></div>
</div></body></html>`;
}

const parseFront = (raw) => {
  const m = raw.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/);
  const o = {};
  if (m) for (const line of m[1].split('\n')) { const k = line.match(/^([A-Za-z_][\w-]*):\s?(.*)$/); if (k) o[k[1]] = k[2].trim().replace(/^["']|["']$/g, ''); }
  return o;
};

const jobs = [];
for (const L of LANGS) {
  const i18n = JSON.parse(readFileSync(join(ROOT, `content/i18n/${L.code}.json`), 'utf8'));
  jobs.push({ file: `og-${L.code}.png`, html: card(L, { title: i18n.hero.title, sub: i18n.meta.title.replace(/^Worthly\s*[–-]\s*/, ''), kind: 'home' }) });
  const dir = join(ROOT, 'content/posts', L.code);
  if (existsSync(dir)) for (const f of readdirSync(dir).filter((x) => x.endsWith('.md'))) {
    const fm = parseFront(readFileSync(join(dir, f), 'utf8'));
    jobs.push({ file: `post-${L.code}-${f.replace(/\.md$/, '')}.png`, html: card(L, { title: fm.title || f, sub: '', kind: 'post' }) });
  }
}

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const j of jobs) {
  await page.setContent(j.html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(join(OUT, j.file), await page.screenshot({ type: 'png' }));
  console.log('wrote static/og/' + j.file);
}
await browser.close();
