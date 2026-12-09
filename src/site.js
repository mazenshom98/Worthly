/* Worthly runtime site settings + visitor feedback.
 *  - Reads siteConfig/public (set from the admin panel, Site tab): social links, ads, feedback on/off. Cached 5 minutes.
 *  - Floating "Feedback" button: writes one document to feedback/<id> over the Firestore REST API (no SDK needed).
 * Skipped on admin, embed and widget pages. */
(function () {
  var C = window.WORTHLY_FIREBASE_CONFIG || {};
  if (!C.apiKey || /^YOUR_/.test(C.apiKey) || !C.projectId || /^YOUR_/.test(C.projectId)) return;
  if (/\/(admin|embed|widget)(\/|$)/.test(location.pathname)) return;

  var DB = 'projects/' + C.projectId + '/databases/(default)/documents';
  var API = 'https://firestore.googleapis.com/v1/';
  var lang = (document.documentElement.lang || 'en').slice(0, 2);
  if (['en', 'ar', 'fr'].indexOf(lang) < 0) lang = 'en';

  var TX = {
    en: { btn: 'Feedback', title: 'Send feedback', intro: 'Tell us what to improve or what you liked.', type: 'Type', types: { idea: 'Idea', bug: 'Problem', praise: 'Compliment', other: 'Other' }, rate: 'Your rating', msg: 'Your message', email: 'Email (optional, if you want a reply)', send: 'Send', close: 'Close', thanks: 'Thank you! We read every message.', err: 'Could not send. Please try again.', short: 'Please write at least 3 characters.', wait: 'Please wait a minute before sending another message.' },
    ar: { btn: 'رأيك يهمنا', title: 'ابعت رأيك', intro: 'قولنا إيه اللي نحسّنه أو إيه اللي عجبك.', type: 'النوع', types: { idea: 'اقتراح', bug: 'مشكلة', praise: 'إعجاب', other: 'أخرى' }, rate: 'تقييمك', msg: 'رسالتك', email: 'الإيميل (اختياري، لو عايز رد)', send: 'إرسال', close: 'إغلاق', thanks: 'شكرًا ليك! بنقرأ كل رسالة.', err: 'ماقدرناش نبعت. جرّب تاني.', short: 'اكتب 3 حروف على الأقل.', wait: 'استنى دقيقة قبل ما تبعت رسالة تانية.' },
    fr: { btn: 'Avis', title: 'Envoyer un avis', intro: 'Dites-nous ce qu’il faut améliorer ou ce que vous avez aimé.', type: 'Type', types: { idea: 'Idée', bug: 'Problème', praise: 'Compliment', other: 'Autre' }, rate: 'Votre note', msg: 'Votre message', email: 'E-mail (facultatif, pour une réponse)', send: 'Envoyer', close: 'Fermer', thanks: 'Merci ! Nous lisons chaque message.', err: 'Envoi impossible. Réessayez.', short: 'Écrivez au moins 3 caractères.', wait: 'Patientez une minute avant un nouveau message.' }
  }[lang];

  function val(f) {
    if (!f) return undefined;
    if ('stringValue' in f) return f.stringValue;
    if ('booleanValue' in f) return f.booleanValue;
    if ('integerValue' in f) return +f.integerValue;
  }
  function load(cb) {
    try { var c = JSON.parse(sessionStorage.getItem('w:cfg') || 'null'); if (c && Date.now() - c.t < 300000) return cb(c.v); } catch (e) {}
    fetch(API + DB + '/siteConfig/public?key=' + encodeURIComponent(C.apiKey)).then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
      var v = {}, f = d.fields || {};
      Object.keys(f).forEach(function (k) { v[k] = val(f[k]); });
      try { sessionStorage.setItem('w:cfg', JSON.stringify({ t: Date.now(), v: v })); } catch (e) {}
      cb(v);
    }).catch(function () { cb({}); });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ---------- social links ---------- */
  var SOCIAL = [['Facebook', 'socialFacebook'], ['Instagram', 'socialInstagram'], ['LinkedIn', 'socialLinkedIn'], ['X', 'socialX'], ['YouTube', 'socialYouTube'], ['TikTok', 'socialTikTok'], ['WhatsApp', 'socialWhatsApp']];
  function social(c) {
    if (!SOCIAL.some(function (s) { return c[s[1]] !== undefined; })) return;   // not configured in the panel: keep the built-in links
    var foot = document.querySelector('footer.site .foot'); if (!foot) return;
    var old = foot.querySelector('.social-links'); if (old) old.remove();
    var items = SOCIAL.filter(function (s) { return /^https:\/\//i.test(c[s[1]] || ''); });
    if (!items.length) return;
    var nav = el('nav', 'social-links'); nav.setAttribute('aria-label', 'Social media');
    items.forEach(function (s) { var a = el('a', '', s[0]); a.href = c[s[1]]; a.target = '_blank'; a.rel = 'noopener noreferrer'; nav.appendChild(a); });
    var copy = foot.querySelector('p.copy'); foot.insertBefore(nav, copy || null);
  }

  /* ---------- ads ---------- */
  function ads(c) {
    if (c.adsEnabled === false) {
      var st = el('style', '', '.ad,.global-ad{display:none!important}'); document.head.appendChild(st); return;
    }
    var client = c.adsenseClient, slot = c.adsenseSlot, html = c.adBlockHtml;
    if (!((client && slot) || html)) return;
    var spots = document.querySelectorAll('.global-ad');
    for (var i = 0; i < spots.length; i++) {
      if (spots[i].querySelector('.ad')) continue;   // already filled at build time
      var box = el('div', 'ad');
      if (client && slot) {
        if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
          var sc = document.createElement('script'); sc.async = true; sc.crossOrigin = 'anonymous';
          sc.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client); document.head.appendChild(sc);
        }
        var ins = el('ins', 'adsbygoogle'); ins.style.display = 'block';
        ins.setAttribute('data-ad-client', client); ins.setAttribute('data-ad-slot', slot); ins.setAttribute('data-ad-format', 'auto'); ins.setAttribute('data-full-width-responsive', 'true');
        box.appendChild(ins); spots[i].appendChild(box);
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
      } else {
        box.appendChild(document.createRange().createContextualFragment(html)); spots[i].appendChild(box);
      }
    }
  }

  /* ---------- feedback widget ---------- */
  var CSS = '.fb-fab{position:fixed;inset-inline-end:16px;bottom:16px;z-index:40;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:11px 16px;font:inherit;font-weight:600;cursor:pointer;background:var(--accent,#0A7A66);color:var(--accent-fg,#fff);box-shadow:0 10px 26px -10px rgba(0,0,0,.45)}' +
    '.fb-fab svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
    '@media(max-width:560px){.fb-fab span{display:none}.fb-fab{padding:12px}}' +
    '.fb-ov{position:fixed;inset:0;z-index:60;background:rgba(10,24,20,.55);display:grid;place-items:center;padding:16px}' +
    '.fb-card{width:min(440px,100%);background:var(--surface,#fff);color:var(--fg,#13211D);border-radius:18px;padding:22px;max-height:92vh;overflow:auto}' +
    '.fb-card h2{margin:0 0 4px;font-size:1.2rem}.fb-card p{margin:0 0 14px;color:var(--muted,#5A6B65)}' +
    '.fb-card label{display:block;font-size:.88rem;margin:12px 0 4px;color:var(--muted,#5A6B65)}' +
    '.fb-card select,.fb-card textarea,.fb-card input[type=email]{width:100%;font:inherit;padding:10px 12px;border:1px solid var(--line,#D9E2DE);border-radius:10px;background:var(--surface,#fff);color:inherit}' +
    '.fb-card textarea{min-height:110px;resize:vertical}.fb-stars{display:flex;gap:4px}.fb-stars button{background:none;border:0;font-size:1.7rem;line-height:1;cursor:pointer;color:var(--line,#C9D3CF);padding:2px}.fb-stars button.on{color:#E8A33D}' +
    '.fb-row{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap}.fb-row button{font:inherit;font-weight:600;cursor:pointer;border-radius:10px;padding:10px 16px;border:1px solid var(--accent,#0A7A66);background:var(--accent,#0A7A66);color:var(--accent-fg,#fff)}' +
    '.fb-row button.sec{background:var(--surface,#fff);color:var(--accent,#0A7A66)}.fb-msg{min-height:1.3em;margin-top:10px;font-size:.92rem}.fb-hp{position:absolute;left:-9999px;opacity:0}';
  function rid() { var a = 'abcdefghijklmnopqrstuvwxyz0123456789', s = '', i; for (i = 0; i < 20; i++) s += a.charAt(Math.floor(Math.random() * a.length)); return s; }
  function widget() {
    var st = el('style', '', CSS); document.head.appendChild(st);
    var fab = el('button', 'fb-fab'); fab.type = 'button';
    fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span></span>'; fab.querySelector('span').textContent = TX.btn;
    fab.setAttribute('aria-label', TX.btn); document.body.appendChild(fab);
    fab.onclick = open;
  }
  function open() {
    if (document.getElementById('fb-ov')) return;
    var rating = 0, ov = el('div', 'fb-ov'); ov.id = 'fb-ov';
    var hint = ''; try { hint = (JSON.parse(localStorage.getItem('worthly:u') || 'null') || {}).e || ''; } catch (e) {}
    var card = el('div', 'fb-card'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true');
    card.appendChild(el('h2', '', TX.title)); card.appendChild(el('p', '', TX.intro));
    var l1 = el('label', '', TX.rate), stars = el('div', 'fb-stars'); card.appendChild(l1); card.appendChild(stars);
    var sb = [1, 2, 3, 4, 5].map(function (n) { var b = el('button', '', '★'); b.type = 'button'; b.setAttribute('aria-label', String(n)); b.onclick = function () { rating = rating === n ? 0 : n; sb.forEach(function (x, i) { x.classList.toggle('on', i < rating); }); }; stars.appendChild(b); return b; });
    var l2 = el('label', '', TX.type), sel = el('select'); Object.keys(TX.types).forEach(function (k) { var o = el('option', '', TX.types[k]); o.value = k; sel.appendChild(o); }); card.appendChild(l2); card.appendChild(sel);
    var l3 = el('label', '', TX.msg), ta = el('textarea'); ta.maxLength = 1000; card.appendChild(l3); card.appendChild(ta);
    var l4 = el('label', '', TX.email), em = el('input'); em.type = 'email'; em.maxLength = 120; em.value = hint; em.autocomplete = 'email'; card.appendChild(l4); card.appendChild(em);
    var hp = el('input', 'fb-hp'); hp.tabIndex = -1; hp.setAttribute('aria-hidden', 'true'); hp.autocomplete = 'off'; card.appendChild(hp);
    var msg = el('div', 'fb-msg'); msg.setAttribute('role', 'status'); card.appendChild(msg);
    var row = el('div', 'fb-row'), send = el('button', '', TX.send), cl = el('button', 'sec', TX.close); send.type = cl.type = 'button'; row.appendChild(send); row.appendChild(cl); card.appendChild(row);
    ov.appendChild(card); document.body.appendChild(ov); ta.focus();
    var close = function () { ov.remove(); document.removeEventListener('keydown', esc); }, esc = function (e) { if (e.key === 'Escape') close(); };
    cl.onclick = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); }); document.addEventListener('keydown', esc);
    send.onclick = function () {
      var text = ta.value.trim();
      if (hp.value) return close();
      if (text.length < 3) { msg.textContent = TX.short; return; }
      try { if (Date.now() - (+localStorage.getItem('w:fb') || 0) < 60000) { msg.textContent = TX.wait; return; } } catch (e) {}
      send.disabled = true;
      var f = { message: { stringValue: text }, rating: { integerValue: String(rating) }, type: { stringValue: sel.value }, page: { stringValue: location.pathname.slice(0, 200) }, lang: { stringValue: lang } };
      var mail = em.value.trim(); if (mail && mail.length <= 120) f.email = { stringValue: mail };
      fetch(API + DB + ':commit?key=' + encodeURIComponent(C.apiKey), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes: [{ update: { name: DB + '/feedback/' + rid(), fields: f }, currentDocument: { exists: false }, updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }] }] })
      }).then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        try { localStorage.setItem('w:fb', String(Date.now())); } catch (e) {}
        card.textContent = ''; card.appendChild(el('h2', '', TX.thanks)); var c2 = el('button', '', TX.close); c2.type = 'button'; c2.style.cssText = 'margin-top:14px;font:inherit;font-weight:600;cursor:pointer;border-radius:10px;padding:10px 16px;border:0;background:var(--accent,#0A7A66);color:var(--accent-fg,#fff)'; c2.onclick = close; card.appendChild(c2);
      }).catch(function () { send.disabled = false; msg.textContent = TX.err; });
    };
  }

  function start() { load(function (c) { social(c); ads(c); if (c.feedbackEnabled !== false) widget(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
