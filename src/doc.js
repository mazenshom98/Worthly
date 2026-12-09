// Worthly PDF engine. Opens a print-ready document in a new tab and calls the browser's print dialog
// ("Save as PDF"). A daily-limit check (WorthlyAccount.consume) runs first. No libraries needed.
(function () {
  'use strict';
  var W = window.WORTHLY || {};
  var T = W.i18n && W.i18n.common || {};
  function fill(s, m) { return String(s || '').replace(/\{(\w+)\}/g, function (x, k) { return m[k] != null ? m[k] : x; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nl2br(s) { return esc(s).replace(/\r?\n/g, '<br>'); }
  function money(n, cur, locale) {
    try { return new Intl.NumberFormat(locale || W.locale || 'en-US', { style: 'currency', currency: cur || 'USD' }).format(Number(n) || 0); }
    catch (e) { return (cur || '') + ' ' + (Number(n) || 0).toFixed(2); }
  }

  /* Shared print stylesheet. Each document type adds its own rules under .doc */
  var BASE_CSS = [
    '@page{size:A4;margin:14mm}',
    '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
    'html,body{margin:0}',
    'body{background:#e9eeec;color:#13211D;font:14px/1.6 "IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif}',
    '.toolbar{position:sticky;top:0;z-index:5;display:flex;gap:12px;align-items:center;justify-content:space-between;padding:10px 16px;background:#0A7A66;color:#fff;font-size:14px}',
    '.toolbar button{font:inherit;font-weight:600;border:0;border-radius:8px;padding:8px 14px;background:#fff;color:#0A7A66;cursor:pointer}',
    '.sheet{width:210mm;max-width:100%;margin:18px auto;padding:14mm;background:#fff;box-shadow:0 6px 24px #0002;min-height:297mm}',
    '.wm{margin-top:36px;padding-top:10px;border-top:1px solid #dfe6e3;text-align:center;color:#8a9892;font-size:11px}',
    '@media print{body{background:#fff}.toolbar{display:none}.sheet{width:auto;margin:0;padding:0;box-shadow:none;min-height:0}}',
    /* generic document pieces */
    '.doc h1{font-size:28px;margin:0;color:#0A7A66;letter-spacing:.01em}',
    '.doc h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#0A7A66;margin:26px 0 8px}',
    '.doc .top{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;padding-bottom:18px;border-bottom:3px solid #0A7A66}',
    '.doc .meta{text-align:end;font-size:13px;color:#44524c}',
    '.doc .meta b{color:#13211D}',
    '.doc .parties{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:22px}',
    '.doc .parties .lbl{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#6b7a74;margin-bottom:4px}',
    '.doc .parties .who{font-weight:700;font-size:15px}',
    '.doc table{width:100%;border-collapse:collapse;margin-top:22px}',
    '.doc th{background:#eef5f2;color:#44524c;font-size:11px;text-transform:uppercase;letter-spacing:.06em;text-align:start;padding:9px 10px}',
    '.doc td{padding:10px;border-bottom:1px solid #e3eae7;vertical-align:top;text-align:start}',
    '.doc .r{text-align:end}',
    '.doc .totals{margin-top:14px;margin-inline-start:auto;width:min(320px,100%)}',
    '.doc .totals div{display:flex;justify-content:space-between;padding:6px 10px;color:#44524c}',
    '.doc .totals .grand{margin-top:6px;background:#0A7A66;color:#fff;border-radius:8px;font-weight:700;font-size:17px;padding:11px 12px}',
    '.doc .box{background:#eef5f2;border-radius:10px;padding:16px 18px;margin-top:18px}',
    '.doc p{margin:0 0 8px;overflow-wrap:anywhere}',
    '.doc .big{font-size:30px;font-weight:700;color:#0A7A66}'
  ].join('');

  /* ---------- small UI: toast + limit modal ---------- */
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'w-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, 4200);
  }
  function showLimit(r) {
    var old = document.getElementById('w-modal'); if (old) old.remove();
    var base = W.base || '/en/';
    var next = encodeURIComponent(location.pathname + location.search);
    var m = document.createElement('div');
    m.id = 'w-modal'; m.className = 'w-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    var msg = r.guest ? fill(T.limitGuest, { used: r.used, limit: W.limit || 10 }) : fill(T.limitUser, { limit: r.limit });
    m.innerHTML = '<div class="w-card"><h2></h2><p></p><div class="w-actions"></div></div>';
    m.querySelector('h2').textContent = T.limitTitle;
    m.querySelector('p').textContent = msg;
    var acts = m.querySelector('.w-actions');
    function link(href, text, primary) { var a = document.createElement('a'); a.href = href; a.textContent = text; a.className = 'copy' + (primary ? '' : ' secondary'); acts.appendChild(a); }
    if (r.guest) link(base + 'auth/?next=' + next, T.createAccount, true);
    else link(base + 'pro/', T.upgrade, true);
    var c = document.createElement('button'); c.type = 'button'; c.className = 'copy secondary'; c.textContent = T.close; c.onclick = function () { m.remove(); }; acts.appendChild(c);
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    document.addEventListener('keydown', function esc2(e) { if (e.key === 'Escape') { m.remove(); document.removeEventListener('keydown', esc2); } });
    document.body.appendChild(m);
    acts.firstChild.focus();
  }

  /* ---------- document output ---------- */
  function pageHtml(o, withToolbar) {
    var dir = o.dir || W.dir || 'ltr', lang = o.lang || W.lang || 'en';
    var wm = o.watermark === false ? '' : '<div class="wm"><a href="' + esc((W.site || '') + (W.base || '/')) + '" style="color:inherit;text-decoration:none">' + esc(T.watermark || 'Generated by Worthly') + (W.site ? ' · ' + esc(W.site.replace(/^https?:\/\//, '')) : '') + '</a></div>';
    return '<!doctype html><html lang="' + esc(lang) + '" dir="' + esc(dir) + '"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(o.title || 'Worthly') + '</title>' +
      '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap">' +
      '<style>' + BASE_CSS + (o.css || '') + '</style></head><body>' +
      (withToolbar ? '<div class="toolbar"><span>' + esc(T.docReady || '') + '</span><button type="button" onclick="window.print()">' + esc(T.docPrint || 'Print') + '</button></div>' : '') +
      '<div class="sheet"><div class="doc ' + esc(o.kind || '') + '" dir="' + esc(dir) + '">' + o.html + '</div>' + wm + '</div>' +
      (withToolbar ? '<script>window.addEventListener("load",function(){var go=function(){setTimeout(function(){window.print()},250)};var f=document.fonts&&document.fonts.ready;var done=false;var run=function(){if(!done){done=true;go()}};if(f){f.then(run)}setTimeout(run,1800)})<\/script>' : '') +
      '</body></html>';
  }
  function viaIframe(o) {
    var f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;inset-inline-end:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(f);
    var d = f.contentWindow.document; d.open(); d.write(pageHtml(o, false)); d.close();
    var go = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast(T.popupBlocked); } setTimeout(function () { f.remove(); }, 120000); };
    var fonts = d.fonts && d.fonts.ready; var done = false;
    var run = function () { if (!done) { done = true; setTimeout(go, 200); } };
    if (fonts) fonts.then(run); setTimeout(run, 1800);
  }

  /**
   * exportPdf({kind, title, html, css, lang, dir, watermark})
   * kind: invoice | proposal | quote | cv | letter  (counted against the daily limit)
   * Must be called directly from a click handler so the browser allows the new tab.
   */
  function exportPdf(o) {
    var w = null;
    try { w = window.open('', '_blank'); } catch (e) { w = null; }
    if (w) {
      try { w.document.write('<!doctype html><title>' + esc(o.title) + '</title><body style="font-family:system-ui,sans-serif;padding:2rem;color:#13211D">' + esc(T.preparing || 'Preparing…') + '</body>'); } catch (e) {}
    }
    var A = window.WorthlyAccount;
    var gate = A && A.consume ? A.consume(o.kind, o.title) : Promise.resolve({ ok: true, guest: true, remaining: 0 });
    return gate.then(function (r) {
      if (!r.ok) { if (w) w.close(); showLimit(r); return false; }
      if (r.pro) o.watermark = false;
      if (r.actId && A && A.saveDoc) A.saveDoc(r.actId, o);
      try { if (window.WorthlyTrack) window.WorthlyTrack('pdf', o.kind); } catch (e) {}
      if (w) { w.document.open(); w.document.write(pageHtml(o, true)); w.document.close(); }
      else viaIframe(o);
      if (r.limit) toast(r.guest ? fill(T.leftToastGuest, { left: r.remaining, limit: W.limit || 10 }) : fill(T.leftToast, { left: r.remaining }));
      return true;
    }, function () { if (w) w.close(); toast(T.verifyFail); return false; });
  }

  // Opens a saved document again (profile page). Does not count against the daily limit. w = a window opened by the click.
  function reprint(o, w) {
    var A = window.WorthlyAccount; if (A && A.premium) o.watermark = false;
    if (w) { w.document.open(); w.document.write(pageHtml(o, true)); w.document.close(); } else viaIframe(o);
  }

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(function () {});
  window.WorthlyDoc = { exportPdf: exportPdf, reprint: reprint, esc: esc, nl2br: nl2br, money: money, fill: fill, toast: toast, baseCss: BASE_CSS };
})();
