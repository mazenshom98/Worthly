// Extra pages: platform-fee calculator, late-fee calculator, embeddable widget (+ its info page),
// newsletter box and testimonials. Called from build.mjs once per language.
import { ET, EXTRA_SLUG } from './extra-text.mjs';
import { UI } from './ui-text.mjs';
import { toolHref } from './build-tools.mjs';

export const extraHref = (code, k) => `/${code}/tools/${EXTRA_SLUG[k]}/`;

/* ---------- newsletter (stored in Firestore `subscribers`; hidden when Firebase is not configured) ---------- */
export function newsletterBox(L, esc) {
  const N = ET[L.code].news;
  return `<section class="panel news-box" data-news hidden><h2>${esc(N.title)}</h2><p>${esc(N.text)}</p>
<form class="news-form" novalidate><input type="email" required autocomplete="email" placeholder="${esc(N.email)}" aria-label="${esc(N.email)}"><button class="copy" type="submit">${esc(N.btn)}</button></form><p class="news-msg" role="status" aria-live="polite"></p></section>
<script type="module">
import { getFb } from '/assets/fb.js';
const box = document.querySelector('[data-news]');
const S = ${JSON.stringify({ ok: N.ok, err: N.err, bad: N.bad, lang: L.code }).replace(/</g, '\\u003c')};
getFb().then((fb) => {
  if (!fb || !box) return;
  box.hidden = false;
  const form = box.querySelector('form'), input = form.querySelector('input'), msg = box.querySelector('.news-msg'), btn = form.querySelector('button');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = input.value.trim().toLowerCase();
    if (!/^[^@ ]+@[^@ ]+\\.[^@ ]+$/.test(email) || email.length > 120) { msg.textContent = S.bad; return; }
    btn.disabled = true;
    try {
      await fb.F.setDoc(fb.F.doc(fb.db, 'subscribers', email), { email, lang: S.lang, createdAt: fb.F.serverTimestamp() });
      msg.textContent = S.ok; form.reset();
    } catch (err) {
      // Already subscribed: the rules do not allow updating an existing document, which is fine.
      msg.textContent = err && err.code === 'permission-denied' ? S.ok : S.err;
    }
    btn.disabled = false;
  });
}).catch(() => {});
</script>`;
}

/* ---------- testimonials: shown only when content/settings.json -> testimonials has entries ---------- */
export function proofBlock(L, settings, esc) {
  const list = Array.isArray(settings.testimonials) ? settings.testimonials.filter((x) => x && x.text && x.name) : [];
  if (!list.length) return '';
  return `<section class="proof" aria-labelledby="proof-h"><h2 id="proof-h">${esc(ET[L.code].proof)}</h2><div class="proof-grid">${list.slice(0, 6).map((x) => `<figure class="panel"><blockquote>${esc(x.text)}</blockquote><figcaption><strong>${esc(x.name)}</strong>${x.role ? ` <span>${esc(x.role)}</span>` : ''}</figcaption></figure>`).join('')}</div></section>`;
}

/* ---------- pages ---------- */
export function buildExtraPages(ctx) {
  const { L, LANGS, CURRENCIES, layout, emit, jsonForHtml, esc, calcMain, base } = ctx;
  const T = ET[L.code], u = UI[L.code];
  const alt = (sub) => Object.fromEntries(LANGS.map((x) => [x.code, `/${x.code}/${sub}`]));
  const curOpts = (def) => CURRENCIES.map((c) => `<option${c === def ? ' selected' : ''}>${c}</option>`).join('');
  const hero = (h1, p) => `<section class="lead"><h1>${esc(h1)}</h1><p>${esc(p)}</p></section>`;
  const faq = (f) => {
    const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: f.q.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
    return `<section class="panel prose seo-block"><h2>${esc(u.x.seoTitle)}</h2><p>${esc(f.p)}</p>${f.q.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section><script type="application/ld+json">${jsonForHtml(ld)}</script>`;
  };
  const numIn = (id, label, val, extra = '') => `<label class="field">${esc(label)}<input id="${id}" type="number" inputmode="decimal" min="0" step="any" value="${val}" ${extra}></label>`;
  const row = (label, id, cls = '') => `<div${cls ? ` class="${cls}"` : ''}><span>${esc(label)}</span><b class="num" id="${id}">—</b></div>`;
  const page = (k, main, scripts) => {
    const sub = `tools/${EXTRA_SLUG[k]}/`;
    emit(L, sub, layout({ L, title: `${T.items[k].t} – Worthly`, description: T[k].p, sub, alts: alt(sub), main, scripts,
      jsonld: { '@context': 'https://schema.org', '@type': 'WebApplication', name: T.items[k].t, url: `${base}/${L.code}/${sub}`, description: T[k].p, applicationCategory: 'BusinessApplication', operatingSystem: 'Any', inLanguage: L.code, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } } }));
  };

  /* platform fee calculator */
  const F = T.fees;
  page('fees', `<main class="wrap narrow tool-page">${hero(F.h1, F.p)}
<section class="panel"><div class="fields">
<label class="field">${esc(F.mode)}<select id="mode"><option value="net">${esc(F.modeNet)}</option><option value="price">${esc(F.modePrice)}</option></select></label>
<label class="field" id="amt-l"><span id="amt-t">${esc(F.amountNet)}</span><input id="amt" type="number" inputmode="decimal" min="0" step="any" value="500"></label>
<label class="field">${esc(F.currency)}<select id="cur">${curOpts('USD')}</select></label>
<label class="field">${esc(F.platform)}<select id="plat"><option value="fiverr">${esc(F.fiverr)}</option><option value="upwork">${esc(F.upwork)}</option><option value="custom">${esc(F.custom)}</option></select></label>
${numIn('fee', F.fee, 20, 'max="99"')}${numIn('pay', F.payout, 1, 'max="99"')}${numIn('fixed', F.fixed, 0)}${numIn('tax', F.tax, 0, 'max="99"')}
</div>
<div class="tool-total" aria-live="polite">${row(F.rPrice, 'o-price', 'grand')}${row(F.rPlat, 'o-plat')}${row(F.rTax, 'o-tax')}${row(F.rPay, 'o-pay')}${row(F.rKeep, 'o-keep', 'grand')}</div>
<p class="hint">${esc(F.note)}</p></section>${faq(F.faq)}</main>
<script type="application/json" id="fee-cfg">${jsonForHtml({ locale: L.locale, nt: F.amountNet, pt: F.amountPrice })}</script>
<script>(function(){var c=JSON.parse(document.getElementById('fee-cfg').textContent);var $=function(i){return document.getElementById(i)};
function n(i,max){var v=parseFloat($(i).value);if(!isFinite(v)||v<0)v=0;return max?Math.min(v,max):v}
function fmt(v){try{return new Intl.NumberFormat(c.locale,{style:'currency',currency:$('cur').value,maximumFractionDigits:2}).format(v)}catch(e){return v.toFixed(2)}}
var preset={fiverr:20,upwork:10};
function calc(){var net=$('mode').value==='net';$('amt-t').textContent=net?c.nt:c.pt;
var f=n('fee',99)/100,w=n('pay',99)/100,fx=n('fixed'),tx=n('tax',99)/100,a=n('amt'),P;
if(net){P=(a+fx)/((1-f)*(1-tx)*(1-w))}else{P=a}
var pf=P*f,ap=P-pf,tv=ap*tx,at=ap-tv,pv=at*w+(P>0?fx:0),keep=Math.max(0,at-pv);
$('o-price').textContent=fmt(P);$('o-plat').textContent=fmt(pf);$('o-tax').textContent=fmt(tv);$('o-pay').textContent=fmt(pv);$('o-keep').textContent=fmt(keep)}
$('plat').addEventListener('change',function(){if(preset[this.value]!=null)$('fee').value=preset[this.value];calc()});
$('fee').addEventListener('input',function(){if(preset[$('plat').value]!==parseFloat(this.value))$('plat').value='custom'});
['mode','amt','cur','fee','pay','fixed','tax'].forEach(function(i){$(i).addEventListener('input',calc);$(i).addEventListener('change',calc)});calc()})();</script>`);

  /* late payment fee calculator */
  const D = T.late;
  page('late', `<main class="wrap narrow tool-page">${hero(D.h1, D.p)}
<section class="panel"><div class="fields">
${numIn('amt', D.amount, 1000)}${numIn('days', D.days, 30, 'step="1"')}${numIn('rate', D.rate, 10)}${numIn('flat', D.flat, 0)}
<label class="field">${esc(D.currency)}<select id="cur">${curOpts('USD')}</select></label></div>
<div class="tool-total" aria-live="polite">${row(D.rInterest, 'o-int')}${row(D.rFlat, 'o-flat')}${row(D.rTotal, 'o-total', 'grand')}</div>
<p class="hint">${esc(D.note)}</p>
<p>${esc(D.reminder)}: <a href="${toolHref(L.code, 'followup')}">${esc(D.reminderCta)}</a></p></section>${faq(D.faq)}</main>
<script type="application/json" id="late-cfg">${jsonForHtml({ locale: L.locale })}</script>
<script>(function(){var c=JSON.parse(document.getElementById('late-cfg').textContent);var $=function(i){return document.getElementById(i)};
function n(i){var v=parseFloat($(i).value);return isFinite(v)&&v>=0?v:0}
function fmt(v){try{return new Intl.NumberFormat(c.locale,{style:'currency',currency:$('cur').value,maximumFractionDigits:2}).format(v)}catch(e){return v.toFixed(2)}}
function calc(){var a=n('amt'),it=a*n('rate')/100*n('days')/365,fl=n('amt')>0?n('flat'):0;
$('o-int').textContent=fmt(it);$('o-flat').textContent=fmt(fl);$('o-total').textContent=fmt(a+it+fl)}
['amt','days','rate','flat','cur'].forEach(function(i){$(i).addEventListener('input',calc);$(i).addEventListener('change',calc)});calc()})();</script>`);

  /* embeddable calculator + the page that explains how to embed it */
  const W = T.widget, embedUrl = `${base}/${L.code}/embed/`;
  emit(L, 'embed/', layout({
    L, title: 'Worthly', description: ET.en.fees.p, sub: 'embed/', alts: alt('embed/'), bodyClass: 'is-calc embed',
    main: calcMain(L, null, { embed: true }) + `<p class="embed-credit"><a href="${base}/${L.code}/" target="_blank" rel="noopener">${esc(W.powered)}</a></p>`,
  }).replace('</title>', '</title>\n<meta name="robots" content="noindex">'));

  const snippet = `<iframe src="${embedUrl}" width="100%" height="1000" style="border:0;max-width:980px" loading="lazy" title="Worthly"></iframe>\n<p style="font-size:12px"><a href="${base}/${L.code}/">${W.powered}</a></p>`;
  emit(L, 'widget/', layout({
    L, title: `${W.h1} – Worthly`, description: W.p, sub: 'widget/', alts: alt('widget/'),
    main: `<main class="wrap narrow tool-page">${hero(W.h1, W.p)}<section class="panel"><h2>${esc(W.code)}</h2><textarea id="w-code" rows="5" readonly>${esc(snippet)}</textarea><button class="copy" type="button" id="w-copy" data-done="${esc(W.copied)}">${esc(W.copy)}</button></section>
<section class="panel"><h2>${esc(W.preview)}</h2><iframe src="/${L.code}/embed/" title="Worthly" style="width:100%;height:900px;border:1px solid var(--line);border-radius:12px" loading="lazy"></iframe></section></main>
<script>(function(){var b=document.getElementById('w-copy'),t=document.getElementById('w-code');b.addEventListener('click',function(){var o=b.textContent;function ok(){b.textContent=b.getAttribute('data-done');setTimeout(function(){b.textContent=o},1800)}t.select();if(navigator.clipboard)navigator.clipboard.writeText(t.value).then(ok,function(){document.execCommand('copy');ok()});else{document.execCommand('copy');ok()}})})();</script>`,
  }));
}
