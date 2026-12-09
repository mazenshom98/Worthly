/* Worthly anonymous usage counters (no cookies, no personal data, no IP, never the numbers a user types).
 * Writes plain counters to Firestore over its REST API, so no Firebase SDK is loaded on public pages.
 *   daily/<YYYYMMDD>            visitors, sessions, views, calcs, pdfs, shares, language/device/source/pdf-type counters
 *   pages/<YYYYMMDD>__<path>    views per page per day
 *   stats/total                 all-time calcs, pdfs, shares (read publicly for the home-page counter)
 * Skipped for: Do Not Track / Global Privacy Control, bots, localhost, /admin. Add ?wdebug=1 to a URL to log the responses.
 * Window.WorthlyTrack(name, kind) is also used by doc.js (name 'pdf'). The key lists must match firestore.rules. */
(function () {
  var C = window.WORTHLY_FIREBASE_CONFIG || {};
  var noop = function () {};
  window.WorthlyTrack = noop;
  if (!C.apiKey || /^YOUR_/.test(C.apiKey) || !C.projectId || /^YOUR_/.test(C.projectId)) return;

  var DB = 'projects/' + C.projectId + '/databases/(default)/documents';
  var API = 'https://firestore.googleapis.com/v1/';
  var debug = /[?&]wdebug=1/.test(location.search);
  var LANGS = ['en', 'ar', 'fr'], KINDS = ['invoice', 'proposal', 'quote', 'cv', 'letter', 'contract'];

  /* ---------- public counter on the home page (reads stats/total, cached 10 min) ---------- */
  function counter() {
    var el = document.querySelector('[data-counter]');
    if (!el) return;
    function show(t) {
      var min = parseInt(el.getAttribute('data-min'), 10) || 0, fmt;
      try { fmt = new Intl.NumberFormat(el.getAttribute('data-locale') || undefined); } catch (e) { fmt = { format: String } }
      var parts = [];
      [['calcs', 'data-calc'], ['pdfs', 'data-pdf'], ['shares', 'data-share']].forEach(function (p) {
        var n = t[p[0]] || 0;
        if (n >= min && n > 0) parts.push('<span><b>' + fmt.format(n) + '</b> ' + (el.getAttribute(p[1]) || '').replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>');
      });
      if (parts.length) { el.innerHTML = parts.join(''); el.hidden = false; }
    }
    try { var c = JSON.parse(sessionStorage.getItem('w:tot') || 'null'); if (c && Date.now() - c.t < 600000) return show(c.v); } catch (e) {}
    fetch(API + DB + '/stats/total?key=' + encodeURIComponent(C.apiKey)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.fields) return;
      var v = {}; ['calcs', 'pdfs', 'shares'].forEach(function (k) { v[k] = d.fields[k] ? parseInt(d.fields[k].integerValue || '0', 10) : 0; });
      try { sessionStorage.setItem('w:tot', JSON.stringify({ t: Date.now(), v: v })); } catch (e) {}
      show(v);
    }).catch(noop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', counter); else counter();

  /* ---------- should we count this visit? ---------- */
  var ua = navigator.userAgent || '';
  var host = location.hostname;
  if (!debug && (host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.slice(-6) === '.local')) return;
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl) return;
  if (navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|telegram/i.test(ua)) return;
  if (location.pathname.indexOf('/admin') === 0) return;

  var d = new Date();
  var day = String(d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate());

  function write(path, keys) {
    return { update: { name: DB + '/' + path, fields: {} }, updateMask: { fieldPaths: [] },
      updateTransforms: keys.map(function (k) { return { fieldPath: k, increment: { integerValue: '1' } }; }) };
  }
  function commit(writes) {
    try {
      fetch(API + DB + ':commit?key=' + encodeURIComponent(C.apiKey), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ writes: writes }),
      }).then(function (r) { if (debug) r.text().then(function (t) { console.log('[worthly track]', r.status, t.slice(0, 400)); }); }).catch(noop);
    } catch (e) {}
  }
  function srcOf() {
    var r = document.referrer, h = '';
    if (!r) return 'direct';
    try { h = new URL(r).hostname.replace(/^www\./, ''); } catch (e) { return 'other'; }
    if (h === location.hostname.replace(/^www\./, '')) return 'direct';
    if (/(^|\.)(google|bing|duckduckgo|yahoo|yandex|baidu|ecosia|brave)\./.test(h)) return 'search';
    if (/(facebook|fb\.com|instagram|linkedin|lnkd\.in|twitter|^t\.co$|^x\.com$|youtube|youtu\.be|tiktok|reddit|whatsapp|wa\.me|pinterest|telegram|t\.me)/.test(h)) return 'social';
    return 'other';
  }

  /* ---------- page view ---------- */
  var keys = ['views'];
  try { if (localStorage.getItem('w:d') !== day) { localStorage.setItem('w:d', day); keys.push('visitors'); } } catch (e) {}
  try {
    if (!sessionStorage.getItem('w:s')) {
      sessionStorage.setItem('w:s', '1');
      keys.push('sessions');
      var lg = (document.documentElement.lang || '').slice(0, 2); if (LANGS.indexOf(lg) > -1) keys.push('lang_' + lg);
      keys.push(window.matchMedia && window.matchMedia('(max-width: 768px)').matches ? 'dev_m' : 'dev_d');
      keys.push('ref_' + srcOf());
    }
  } catch (e) {}
  var pid = location.pathname.toLowerCase().replace(/index\.html$/, '').replace(/\//g, '~').replace(/[^a-z0-9~-]/g, '').slice(0, 100) || '~';
  commit([write('daily/' + day, keys), write('pages/' + day + '__' + pid, ['views'])]);

  /* ---------- events ---------- */
  var done = {};
  function track(name, kind) {
    if (name === 'calc' || name === 'share') { if (done[name]) return; done[name] = 1; }
    var k = [name === 'calc' ? 'calcs' : name === 'pdf' ? 'pdfs' : 'shares'];
    if (name === 'pdf') k.push('pdf_' + (KINDS.indexOf(kind) > -1 ? kind : 'other'));
    commit([write('daily/' + day, k), write('stats/total', [k[0]])]);
  }
  window.WorthlyTrack = track;

  // "Calculator used": first real input on a calculator page (not the newsletter box).
  var calcPage = (/\/tools\/(platform-fees|late-fee)\/$/.test(location.pathname) || /(^|\s)is-calc(\s|$)/.test(document.body.className));
  if (calcPage) document.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.closest && (t.closest('.news-box') || !t.closest('main'))) return;
    track('calc');
  }, true);
  // Shares: share buttons on the calculator and under articles.
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('#share-btn, #share-img, .share-links a, [data-copy-link]');
    if (t) track('share');
  }, true);
})();
