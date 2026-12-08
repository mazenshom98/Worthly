// CV generator (with LinkedIn import) and cover letter generator. Everything runs in the browser.
(function () {
  'use strict';
  var cfgEl = document.getElementById('page-config');
  if (!cfgEl || !window.WorthlyDoc) return;
  var C = JSON.parse(cfgEl.textContent);
  if (C.kind !== 'cv' && C.kind !== 'letter') return;
  var D = window.WorthlyDoc, esc = D.esc, T = C.t;
  var $ = function (id) { return document.getElementById(id); };
  var LOCALES = { en: 'en-US', ar: 'ar-u-nu-latn', fr: 'fr-FR' };
  var safe = function (fn, d) { try { return fn(); } catch (e) { return d === undefined ? null : d; } };

  /* labels used inside the generated document (independent of the site language) */
  var DL = {
    en: { summary: 'Profile', experience: 'Experience', education: 'Education', skills: 'Skills', languages: 'Languages', certs: 'Certifications', contact: 'Contact', present: 'Present' },
    ar: { summary: 'نبذة مهنية', experience: 'الخبرات العملية', education: 'التعليم', skills: 'المهارات', languages: 'اللغات', certs: 'الشهادات', contact: 'التواصل', present: 'حتى الآن' },
    fr: { summary: 'Profil', experience: 'Expérience', education: 'Formation', skills: 'Compétences', languages: 'Langues', certs: 'Certifications', contact: 'Contact', present: 'Présent' }
  };
  var dirOf = function (l) { return l === 'ar' ? 'rtl' : 'ltr'; };

  /* ---------- shared: preview scaling, option lists ---------- */
  function fitPreview(frame, paper) {
    var s = Math.min(1, frame.clientWidth / paper.offsetWidth);
    paper.style.transform = 'scale(' + s + ')';
    frame.style.height = Math.ceil(paper.offsetHeight * s) + 'px';
  }
  function langOptions(sel) { return ['en', 'ar', 'fr'].map(function (l) { return '<option value="' + l + '"' + (l === sel ? ' selected' : '') + '>' + { en: 'English', ar: 'العربية', fr: 'Français' }[l] + '</option>'; }).join(''); }
  function whenUser(fn) {
    document.addEventListener('worthly:user', function () { if (window.WorthlyAccount) window.WorthlyAccount.getProfile().then(fn); });
    var A = window.WorthlyAccount; if (A && A.current) A.getProfile().then(fn);
  }
  function mountPreview(host, css) {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    host.innerHTML = '<div class="pv-frame"><div class="pv-paper"></div></div>';
    var frame = host.firstChild, paper = frame.firstChild;
    var ro = window.ResizeObserver ? new ResizeObserver(function () { fitPreview(frame, paper); }) : null;
    if (ro) ro.observe(frame); else window.addEventListener('resize', function () { fitPreview(frame, paper); });
    return { set: function (html) { paper.innerHTML = html; fitPreview(frame, paper); } };
  }
  var raf = function (fn) { var p = 0; return function () { if (!p) p = requestAnimationFrame(function () { p = 0; fn(); }); }; };

  /* =====================================================================
     CV
     ===================================================================== */
  if (C.kind === 'cv') {
    var KEY = 'worthly:cv:v1';
    var blankExp = function () { return { role: '', company: '', location: '', start: '', end: '', current: false, desc: '' }; };
    var blankEdu = function () { return { degree: '', school: '', start: '', end: '' }; };
    var state = safe(function () { return JSON.parse(localStorage.getItem(KEY) || 'null'); });
    var hadDraft = !!state;
    state = state || {};
    state.docLang = state.docLang || C.lang; state.tpl = state.tpl || 'modern'; state.accent = state.accent || '#0A7A66';
    state.p = Object.assign({ name: '', title: '', email: '', phone: '', location: '', website: '', linkedin: '', summary: '' }, state.p || {});
    state.exp = state.exp && state.exp.length ? state.exp : [blankExp()];
    state.edu = state.edu && state.edu.length ? state.edu : [blankEdu()];
    state.skills = state.skills || ''; state.languages = state.languages || ''; state.certs = state.certs || '';

    var CV_CSS = [
      '.cv{--acc:#0A7A66;font-size:10.5pt;line-height:1.5;color:#1b2723;font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif;text-align:start}',
      '.cv *{box-sizing:border-box}.cv h1{font-size:25pt;line-height:1.15;margin:0;color:var(--acc);letter-spacing:0}',
      '.cv .cv-title{font-size:12.5pt;font-weight:600;margin-top:3px;color:#33423c}',
      '.cv .cv-contact{margin-top:8px;font-size:9.5pt;color:#55645e}.cv .cv-contact span+span::before{content:"•";margin-inline:8px;color:var(--acc)}',
      '.cv h2{font-size:10pt;text-transform:uppercase;letter-spacing:.09em;color:var(--acc);border-bottom:1.5px solid var(--acc);padding-bottom:3px;margin:17px 0 8px}',
      '.cv p{margin:0 0 6px;overflow-wrap:anywhere}.cv ul{margin:4px 0 0;padding-inline-start:18px}.cv li{margin:2px 0}',
      '.cv .e{margin-bottom:11px;break-inside:avoid}.cv .e-h{display:flex;justify-content:space-between;gap:12px;align-items:baseline}',
      '.cv .e-t{font-weight:700}.cv .e-c{font-weight:600;color:#33423c}.cv .e-d{color:#66756f;font-size:9.5pt;white-space:nowrap}.cv .e-s{color:#66756f;font-size:9.5pt}',
      '.cv .chips{display:flex;flex-wrap:wrap;gap:5px}.cv .chip{background:color-mix(in srgb,var(--acc) 12%,#fff);color:#1b2723;border-radius:999px;padding:2px 10px;font-size:9.5pt}',
      /* classic */
      '.cv.tpl-classic{font-family:Georgia,"Times New Roman","IBM Plex Sans Arabic",serif;color:#111}.cv.tpl-classic .cv-head{text-align:center;border-bottom:2px solid #111;padding-bottom:10px}',
      '.cv.tpl-classic h1{color:#111;font-size:23pt}.cv.tpl-classic .cv-title{color:#333;font-weight:400;font-style:italic}.cv.tpl-classic .cv-contact{color:#333}.cv.tpl-classic .cv-contact span+span::before{color:#111}',
      '.cv.tpl-classic h2{color:#111;border-bottom:1px solid #111}.cv.tpl-classic .chip{background:none;border:1px solid #bbb;border-radius:3px}.cv.tpl-classic .e-t{font-weight:700}',
      /* modern */
      '.cv.tpl-modern .cv-head{border-inline-start:6px solid var(--acc);padding-inline-start:14px}',
      /* sidebar */
      '.cv.tpl-side{display:grid;grid-template-columns:33% 67%;min-height:266mm}.cv.tpl-side .cv-side{background:var(--acc);color:#fff;padding:20px 16px}',
      '.cv.tpl-side .cv-side h1{color:#fff;font-size:20pt}.cv.tpl-side .cv-side .cv-title{color:#fff;opacity:.92;margin-bottom:6px}.cv.tpl-side .cv-side h2{color:#fff;border-color:rgba(255,255,255,.55)}',
      '.cv.tpl-side .cv-side ul{list-style:none;padding:0;margin:0}.cv.tpl-side .cv-side li{margin:4px 0;font-size:9.5pt;overflow-wrap:anywhere}',
      '.cv.tpl-side .chip{background:rgba(255,255,255,.2);color:#fff}.cv.tpl-side .cv-main{padding:20px 20px 20px 22px}.cv.tpl-side .cv-main>h2:first-child{margin-top:0}',
      '[dir=rtl] .cv.tpl-side .cv-main{padding:20px 22px 20px 20px}'
    ].join('');

    var bullets = function (txt) {
      var ls = String(txt || '').split(/\r?\n/).map(function (x) { return x.replace(/^\s*[•\-–*·]\s*/, '').trim(); }).filter(Boolean);
      if (!ls.length) return '';
      return ls.length > 1 ? '<ul>' + ls.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' : '<p>' + esc(ls[0]) + '</p>';
    };
    var csv = function (s) { return String(s || '').split(/[,،\n]/).map(function (x) { return x.trim(); }).filter(Boolean); };
    var lines = function (s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); };
    var shortUrl = function (u) { return String(u || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''); };

    function buildCv(s) {
      var L = DL[s.docLang] || DL.en, p = s.p;
      var contact = [p.email, p.phone, p.location, shortUrl(p.website), shortUrl(p.linkedin)].filter(Boolean);
      var sec = function (h, inner) { return inner ? '<h2>' + esc(h) + '</h2>' + inner : ''; };
      var exp = s.exp.filter(function (e) { return e.role || e.company || e.desc; }).map(function (e) {
        var range = [e.start, e.current ? L.present : e.end].filter(Boolean).join(' – ');
        return '<div class="e"><div class="e-h"><div><span class="e-t">' + esc(e.role) + '</span>' + (e.company ? ' <span class="e-c">· ' + esc(e.company) + '</span>' : '') + '</div><div class="e-d">' + esc(range) + '</div></div>' + (e.location ? '<div class="e-s">' + esc(e.location) + '</div>' : '') + bullets(e.desc) + '</div>';
      }).join('');
      var edu = s.edu.filter(function (e) { return e.degree || e.school; }).map(function (e) {
        return '<div class="e"><div class="e-h"><div><span class="e-t">' + esc(e.degree) + '</span>' + (e.school ? ' <span class="e-c">· ' + esc(e.school) + '</span>' : '') + '</div><div class="e-d">' + esc([e.start, e.end].filter(Boolean).join(' – ')) + '</div></div></div>';
      }).join('');
      var chips = function (arr) { return arr.length ? '<div class="chips">' + arr.map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('') + '</div>' : ''; };
      var certs = lines(s.certs); var certHtml = certs.length ? '<ul>' + certs.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '';
      var summary = p.summary.trim() ? '<p>' + esc(p.summary).replace(/\r?\n/g, '<br>') + '</p>' : '';
      var name = esc(p.name || '—'), title = p.title ? '<div class="cv-title">' + esc(p.title) + '</div>' : '';
      var root = '<div class="cv tpl-' + esc(s.tpl) + '" dir="' + dirOf(s.docLang) + '" style="--acc:' + esc(s.accent) + '">';
      if (s.tpl === 'side') {
        return root + '<aside class="cv-side"><h1>' + name + '</h1>' + title +
          sec(L.contact, contact.length ? '<ul>' + contact.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '') +
          sec(L.skills, chips(csv(s.skills))) + sec(L.languages, chips(csv(s.languages))) + '</aside>' +
          '<div class="cv-main">' + sec(L.summary, summary) + sec(L.experience, exp) + sec(L.education, edu) + sec(L.certs, certHtml) + '</div></div>';
      }
      return root + '<header class="cv-head"><h1>' + name + '</h1>' + title + (contact.length ? '<div class="cv-contact">' + contact.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>' : '') + '</header>' +
        sec(L.summary, summary) + sec(L.experience, exp) + sec(L.education, edu) + sec(L.skills, chips(csv(s.skills))) + sec(L.languages, chips(csv(s.languages))) + sec(L.certs, certHtml) + '</div>';
    }

    /* ---------- form ---------- */
    var host = $('cv-app');
    var inp = function (path, label, val, type, extra) { return '<label class="field">' + esc(label) + '<input data-path="' + path + '" type="' + (type || 'text') + '" value="' + esc(val || '') + '"' + (extra || '') + '></label>'; };
    function formHtml() {
      var p = state.p;
      var expH = state.exp.map(function (e, i) {
        return '<div class="entry"><div class="fields">' + inp('exp.' + i + '.role', T.role, e.role) + inp('exp.' + i + '.company', T.company, e.company) + inp('exp.' + i + '.location', T.location, e.location) +
          inp('exp.' + i + '.start', T.start, e.start) + '<div class="end-wrap">' + inp('exp.' + i + '.end', T.end, e.end, 'text', e.current ? ' disabled' : '') + '</div>' +
          '<label class="check"><input type="checkbox" data-path="exp.' + i + '.current"' + (e.current ? ' checked' : '') + '> ' + esc(T.present) + '</label></div>' +
          '<label class="field">' + esc(T.achievements) + '<textarea data-path="exp.' + i + '.desc" rows="4">' + esc(e.desc) + '</textarea></label>' +
          '<button type="button" class="link-btn" data-rm="exp" data-i="' + i + '">' + esc(T.remove) + '</button></div>';
      }).join('');
      var eduH = state.edu.map(function (e, i) {
        return '<div class="entry"><div class="fields">' + inp('edu.' + i + '.degree', T.degree, e.degree) + inp('edu.' + i + '.school', T.school, e.school) + inp('edu.' + i + '.start', T.start.replace(/\s*\(.*\)/, ''), e.start) + inp('edu.' + i + '.end', T.end, e.end) + '</div>' +
          '<button type="button" class="link-btn" data-rm="edu" data-i="' + i + '">' + esc(T.remove) + '</button></div>';
      }).join('');
      return '<section class="panel"><div class="sec-head"><h2>' + esc(T.personal) + '</h2><button type="button" class="link-btn" id="fill-profile">' + esc(T.fillProfile) + '</button></div><div class="fields">' +
        inp('p.name', T.fullName, p.name) + inp('p.title', T.jobTitle, p.title) + inp('p.email', T.email, p.email, 'email') + inp('p.phone', T.phone, p.phone, 'tel') + inp('p.location', T.location, p.location) + inp('p.website', T.website, p.website) + inp('p.linkedin', T.linkedin, p.linkedin) + '</div>' +
        '<label class="field">' + esc(T.summary) + '<textarea data-path="p.summary" rows="4">' + esc(p.summary) + '</textarea></label></section>' +
        '<section class="panel"><h2>' + esc(T.experience) + '</h2>' + expH + '<button type="button" class="copy secondary" data-add="exp">+ ' + esc(T.addExp) + '</button></section>' +
        '<section class="panel"><h2>' + esc(T.education) + '</h2>' + eduH + '<button type="button" class="copy secondary" data-add="edu">+ ' + esc(T.addEdu) + '</button></section>' +
        '<section class="panel"><div class="fields one"><label class="field">' + esc(T.skills) + '<textarea data-path="skills" rows="2">' + esc(state.skills) + '</textarea></label>' +
        '<label class="field">' + esc(T.languages) + '<textarea data-path="languages" rows="1">' + esc(state.languages) + '</textarea></label>' +
        '<label class="field">' + esc(T.certs) + '<textarea data-path="certs" rows="3">' + esc(state.certs) + '</textarea></label></div></section>' +
        '<section class="panel"><h2>' + esc(C.ats.title) + '</h2><textarea id="ats-jd" rows="4" placeholder="' + esc(C.ats.ph) + '"></textarea><button type="button" class="copy secondary" id="ats-run" style="margin-top:10px">' + esc(C.ats.btn) + '</button><div id="ats-out" aria-live="polite"></div></section>';
    }
    host.innerHTML =
      '<section class="panel import"><h2>' + esc(T.importTitle) + '</h2><p class="hint">' + esc(T.importIntro) + '</p><div class="import-grid">' +
      '<div><h3>' + esc(T.optA) + '</h3><ol>' + T.optASteps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><label class="copy secondary file-btn">' + esc(T.uploadBtn) + '<input id="li-files" type="file" accept=".zip,.csv" multiple hidden></label></div>' +
      '<div><h3>' + esc(T.optB) + '</h3><p class="hint">' + esc(T.optBSteps) + '</p><textarea id="li-paste" rows="5" placeholder="' + esc(T.pastePh) + '"></textarea><button type="button" class="copy secondary" id="li-import">' + esc(T.pasteBtn) + '</button></div></div>' +
      '<p id="li-status" class="auth-status" role="status" aria-live="polite"></p></section>' +
      '<div class="cv-grid"><div class="cv-form" id="cv-form">' + formHtml() + '</div>' +
      '<aside class="cv-aside"><div class="panel cv-tools"><h2>' + esc(T.design) + '</h2><div class="fields">' +
      '<label class="field">' + esc(T.design) + '<select id="cv-tpl">' + ['modern', 'classic', 'side'].map(function (k) { return '<option value="' + k + '"' + (state.tpl === k ? ' selected' : '') + '>' + esc(T.templates[k]) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field">' + esc(T.docLang) + '<select id="cv-lang">' + langOptions(state.docLang) + '</select></label>' +
      '<label class="field">' + esc(T.accent) + '<input id="cv-accent" type="color" value="' + esc(state.accent) + '"></label></div>' +
      '<button type="button" class="copy" id="cv-export">' + esc(T.export) + '</button> <button type="button" class="link-btn" id="cv-clear">' + esc(T.clear) + '</button><p class="hint" style="margin:10px 0 0">' + esc(T.draft) + '</p></div>' +
      '<div class="pv-label">' + esc(T.preview) + '</div><div id="cv-preview"></div></aside></div>';

    var pv = mountPreview($('cv-preview'), CV_CSS);
    var refresh = raf(function () {
      pv.set(buildCv(state));
      safe(function () { localStorage.setItem(KEY, JSON.stringify(state)); });
    });
    var setPath = function (path, v) {
      var k = path.split('.'), o = state;
      for (var i = 0; i < k.length - 1; i++) o = o[k[i]];
      o[k[k.length - 1]] = v;
    };
    var rerender = function () { $('cv-form').innerHTML = formHtml(); refresh(); };

    host.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.path) { setPath(t.dataset.path, t.type === 'checkbox' ? t.checked : t.value); if (t.type === 'checkbox') { var wrap = t.closest('.entry').querySelector('.end-wrap input'); if (wrap) wrap.disabled = t.checked; } refresh(); }
      else if (t.id === 'cv-tpl') { state.tpl = t.value; refresh(); }
      else if (t.id === 'cv-lang') { state.docLang = t.value; refresh(); }
      else if (t.id === 'cv-accent') { state.accent = t.value; refresh(); }
    });
    host.addEventListener('click', function (e) {
      var a = e.target.closest('[data-add]'), r = e.target.closest('[data-rm]');
      if (a) { state[a.dataset.add].push(a.dataset.add === 'exp' ? blankExp() : blankEdu()); rerender(); }
      if (r) { var arr = state[r.dataset.rm]; arr.splice(+r.dataset.i, 1); if (!arr.length) arr.push(r.dataset.rm === 'exp' ? blankExp() : blankEdu()); rerender(); }
      if (e.target.id === 'fill-profile') fillFromProfile(true);
      if (e.target.id === 'cv-clear' && confirm(T.confirmClear)) { var lang = state.docLang; localStorage.removeItem(KEY); state = { docLang: lang, tpl: 'modern', accent: '#0A7A66', p: { name: '', title: '', email: '', phone: '', location: '', website: '', linkedin: '', summary: '' }, exp: [blankExp()], edu: [blankEdu()], skills: '', languages: '', certs: '' }; $('cv-tpl').value = 'modern'; $('cv-accent').value = '#0A7A66'; rerender(); }
      if (e.target.id === 'cv-export') {
        if (!state.p.name.trim()) { var n = host.querySelector('[data-path="p.name"]'); n.focus(); n.reportValidity && n.setCustomValidity(''); return; }
        D.exportPdf({ kind: 'cv', title: C.files.cv + ' - ' + state.p.name, html: buildCv(state), css: CV_CSS, lang: state.docLang, dir: dirOf(state.docLang) });
      }
    });

    function fillFromProfile(force) {
      var A = window.WorthlyAccount; if (!A) return;
      A.getProfile().then(function (pr) {
        if (!pr) return;
        var map = { name: pr.displayName, title: pr.jobTitle, email: pr.email, phone: pr.phone, location: pr.country, website: pr.website, linkedin: pr.linkedin, summary: pr.bio };
        Object.keys(map).forEach(function (k) { if (map[k] && (force || !state.p[k])) state.p[k] = map[k]; });
        rerender();
      });
    }
    if (!hadDraft) whenUser(function () { fillFromProfile(false); });

    /* ---------- LinkedIn import ---------- */
    var say = function (m, k) { var s = $('li-status'); s.textContent = m; s.dataset.kind = k || ''; };
    function parseCsv(t) {
      t = String(t).replace(/^\uFEFF/, ''); var rows = [], row = [], f = '', q = false;
      for (var i = 0; i < t.length; i++) {
        var c = t[i];
        if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
        else if (c === '"') q = true;
        else if (c === ',') { row.push(f); f = ''; }
        else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; rows.push(row); row = []; }
        else f += c;
      }
      if (f !== '' || row.length) { row.push(f); rows.push(row); }
      return rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
    }
    function toObjs(text) {
      var rows = parseCsv(text); if (!rows.length) return [];
      var max = Math.max.apply(null, rows.map(function (r) { return r.length; }));
      var hi = 0; while (hi < rows.length && rows[hi].length !== max) hi++;
      var head = (rows[hi] || []).map(function (h) { return h.trim().toLowerCase(); });
      return rows.slice(hi + 1).map(function (r) { var o = {}; head.forEach(function (h, i) { o[h] = (r[i] || '').trim(); }); return o; });
    }
    function inflate(u8) {
      return new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (b) { return new TextDecoder().decode(b); });
    }
    function readZip(buf) {
      var dv = new DataView(buf), u8 = new Uint8Array(buf), eocd = -1;
      for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
      if (eocd < 0) return Promise.reject(new Error('zip'));
      var n = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true), jobs = [];
      for (var k = 0; k < n; k++) {
        if (dv.getUint32(p, true) !== 0x02014b50) break;
        var method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
        var name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen)); p += 46 + nlen + elen + clen;
        if (!/\.csv$/i.test(name)) continue;
        var start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), data = u8.subarray(start, start + csize);
        (function (nm, m, d) { jobs.push((m === 0 ? Promise.resolve(new TextDecoder().decode(d)) : inflate(d)).then(function (txt) { return [nm.split('/').pop().toLowerCase(), txt]; })); })(name, method, data);
      }
      return Promise.all(jobs);
    }
    function fromCsv(files) {
      var get = function (re) { for (var k in files) if (re.test(k)) return toObjs(files[k]); return []; };
      var out = { p: {} }, got = false;
      var pr = get(/^profile\.csv$/)[0];
      if (pr) {
        out.p.name = [pr['first name'], pr['last name']].filter(Boolean).join(' '); out.p.title = pr.headline; out.p.summary = pr.summary; out.p.location = pr['geo location'] || pr.address;
        var w = (pr.websites || '').match(/https?:\/\/[^\s\]]+/); if (w) out.p.website = w[0]; got = true;
      }
      var em = get(/^email ?addresses\.csv$/); if (em.length) { var pe = em.filter(function (x) { return /^yes$/i.test(x.primary); })[0] || em[0]; out.p.email = pe['email address']; got = true; }
      var ph = get(/^phone ?numbers\.csv$/)[0]; if (ph) out.p.phone = ph.number;
      var pos = get(/^positions\.csv$/);
      if (pos.length) { out.exp = pos.map(function (x) { var cur = !x['finished on']; return { role: x.title || '', company: x['company name'] || '', location: x.location || '', start: x['started on'] || '', end: x['finished on'] || '', current: cur, desc: x.description || '' }; }); got = true; }
      var ed = get(/^education\.csv$/);
      if (ed.length) { out.edu = ed.map(function (x) { return { degree: [x['degree name'], x.notes && x.notes.length < 60 ? x.notes : ''].filter(Boolean).join(', '), school: x['school name'] || '', start: (x['start date'] || '').slice(-4), end: (x['end date'] || '').slice(-4) }; }); got = true; }
      var sk = get(/^skills\.csv$/); if (sk.length) { out.skills = sk.map(function (x) { return x.name; }).filter(Boolean).join(', '); got = true; }
      var lg = get(/^languages\.csv$/); if (lg.length) out.languages = lg.map(function (x) { return x.name; }).filter(Boolean).join(', ');
      var ce = get(/^certifications\.csv$/); if (ce.length) out.certs = ce.map(function (x) { return x.authority ? x.name + ' — ' + x.authority : x.name; }).join('\n');
      return got ? out : null;
    }

    var H = {
      about: /^(about|à propos|a propos|infos|نبذة|معلومات|نبذة عني)$/i,
      experience: /^(experience|expérience|expériences|الخبرة|الخبرات|الخبرة العملية)$/i,
      education: /^(education|formation|formations|التعليم)$/i,
      skills: /^(skills|compétences|competences|المهارات)$/i,
      languages: /^(languages|langues|اللغات)$/i,
      certs: /^(licenses? (&|and) certifications?|certifications?|licences et certifications|التراخيص والشهادات|الشهادات)$/i,
      stop: /^(interests|volunteering|volunteer experience|projects|publications|honors (&|and) awards|recommendations|courses|organizations|activity|featured|analytics|resources|people also viewed|more profiles for you|you might like|centres d.intérêt|bénévolat|projets|recommandations|distinctions|cours|à la une|الاهتمامات|المشاريع|التوصيات|الدورات)$/i
    };
    var DATE_RE = /\b(19|20)\d{2}\b\s*(?:-|–|—|to|à)\s*(?:present|aujourd|présent|الآن|الحالي|حتى|(?:[A-Za-zÀ-ÿ.]+\s+)?(?:19|20)\d{2})/i;
    var ARABIC_PRESENT = /(الآن|الحالي|حتى الآن|present|présent|aujourd)/i;
    function parseText(txt) {
      var all = txt.replace(/\r/g, '').split('\n').map(function (l) { return l.trim(); }).filter(function (l) { return l && !/^(…\s*)?(see more|show all|voir plus|عرض المزيد|…see more|\.\.\.see more)/i.test(l) && !/^(contact info|coordonnées|معلومات الاتصال)$/i.test(l); });
      var out = { p: {} }; if (!all.length) return null;
      var secs = {}, cur = 'head'; secs.head = [];
      all.forEach(function (l) {
        var hit = null; Object.keys(H).forEach(function (k) { if (H[k].test(l)) hit = k; });
        if (hit) { cur = hit === 'stop' ? 'stop' : hit; secs[cur] = secs[cur] || []; } else (secs[cur] = secs[cur] || []).push(l);
      });
      var head = secs.head || [];
      if (head[0]) out.p.name = head[0];
      if (head[1] && head[1].length < 160) out.p.title = head[1];
      var em = txt.match(/[\w.+-]+@[\w-]+\.[\w.-]+/); if (em) out.p.email = em[0];
      var li = txt.match(/(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w\-%]+/i); if (li) out.p.linkedin = li[0];
      if (secs.about) out.p.summary = secs.about.join('\n');
      var grouped = function (ls, mk) {
        var idx = []; ls.forEach(function (l, i) { if (DATE_RE.test(l)) idx.push(i); });
        return idx.map(function (d, n) {
          var next = idx[n + 1] != null ? Math.max(idx[n + 1] - 2, d + 1) : ls.length;
          return mk(ls[d - 2] || '', ls[d - 1] || '', ls[d], ls.slice(d + 1, next));
        });
      };
      if (secs.experience) {
        var ex = grouped(secs.experience, function (a, b, dl, rest) {
          var span = dl.split('·')[0].trim(), parts = span.split(/\s*[-–—]\s*|\s+(?:to|à)\s+/);
          var loc = '', desc = rest.slice();
          if (desc[0] && desc[0].length < 70 && /[,·]/.test(desc[0]) && !/[.!?]$/.test(desc[0])) loc = desc.shift().split('·')[0].trim();
          var isCur = ARABIC_PRESENT.test(parts[1] || '');
          return { role: a, company: b.replace(/\s*·.*$/, ''), location: loc, start: parts[0] || '', end: isCur ? '' : (parts[1] || ''), current: isCur, desc: desc.join('\n') };
        });
        if (ex.length) out.exp = ex;
      }
      if (secs.education) {
        var ed = grouped(secs.education, function (a, b, dl) { var y = dl.match(/(?:19|20)\d{2}/g) || []; return { school: a, degree: b, start: y[0] || '', end: y[1] || '' }; });
        if (!ed.length) { for (var i = 0; i < secs.education.length; i += 2) ed.push({ school: secs.education[i], degree: secs.education[i + 1] || '', start: '', end: '' }); }
        if (ed.length) out.edu = ed;
      }
      var cleanList = function (ls) { var seen = {}; return ls.filter(function (l) { var k = l.toLowerCase(); if (seen[k] || l.length > 40 || /endorse|experience|expérience|·|^\d|مهارة|تأييد/i.test(l)) return false; seen[k] = 1; return true; }); };
      if (secs.skills) out.skills = cleanList(secs.skills).join(', ');
      if (secs.languages) out.languages = secs.languages.filter(function (l) { return !/proficiency|native|bilingue|fluent|professional|elementary|limited|الكفاءة/i.test(l) || l.length < 25; }).filter(function (l) { return !/^(native|full professional|professional working|limited working|elementary)/i.test(l); }).join(', ');
      if (secs.certs) out.certs = secs.certs.filter(function (l) { return !/^(issued|credential|émis|صدرت)/i.test(l); }).slice(0, 12).join('\n');
      return (out.p.name || out.exp || out.edu || out.skills) ? out : null;
    }
    function apply(res) {
      if (!res) { say(T.importFail, 'error'); return; }
      Object.keys(res.p || {}).forEach(function (k) { if (res.p[k]) state.p[k] = res.p[k]; });
      if (res.exp) state.exp = res.exp; if (res.edu) state.edu = res.edu;
      ['skills', 'languages', 'certs'].forEach(function (k) { if (res[k]) state[k] = res[k]; });
      rerender(); say(T.imported, 'success');
    }
    $('li-files').addEventListener('change', function (e) {
      var files = Array.prototype.slice.call(e.target.files || []); if (!files.length) return;
      var map = {};
      Promise.all(files.map(function (f) {
        if (/\.zip$/i.test(f.name)) return f.arrayBuffer().then(readZip).then(function (pairs) { pairs.forEach(function (p) { map[p[0]] = p[1]; }); });
        return f.text().then(function (t) { map[f.name.toLowerCase()] = t; });
      })).then(function () { apply(fromCsv(map)); }, function () { say(T.importFail, 'error'); });
      e.target.value = '';
    });
    $('li-import').addEventListener('click', function () { apply(parseText($('li-paste').value)); });


    /* ---------- job description match ---------- */
    var A2 = C.ats;
    var STOP = /^(the|and|for|with|that|this|from|you|your|are|will|have|has|our|their|they|but|not|all|can|who|what|about|into|such|more|other|work|working|team|role|years|year|experience|ability|strong|skills|including|etc|une|des|les|pour|avec|dans|sur|par|est|sont|vous|nous|votre|notre|aux|que|qui|cette|ces|son|ses|plus|être|avoir|sans|entre|mais|ou|et|في|من|على|إلى|عن|مع|هذا|هذه|التي|الذي|أن|أو|كما|لدى|ذات|خبرة|سنوات|لديه|يجب|مثل)$/i;
    var words = function (t) { return (String(t).toLowerCase().match(/[a-zà-ÿ0-9#+.]{3,}|[\u0600-\u06FF]{3,}/gi) || []).map(function (w) { return w.replace(/^\.+|\.+$/g, ''); }).filter(function (w) { return w.length > 2; }); };
    function runAts() {
      var jd = words($('ats-jd').value).filter(function (w) { return !STOP.test(w); });
      if (!jd.length) return;
      var freq = {}; jd.forEach(function (w) { freq[w] = (freq[w] || 0) + 1; });
      var keys = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a] || b.length - a.length; }).slice(0, 25);
      var p = state.p, cvText = [p.title, p.summary, state.skills, state.languages, state.certs, state.exp.map(function (e) { return [e.role, e.company, e.desc].join(' '); }).join(' '), state.edu.map(function (e) { return e.degree + ' ' + e.school; }).join(' ')].join(' ').toLowerCase();
      var hit = keys.filter(function (k) { return cvText.indexOf(k) > -1; }), miss = keys.filter(function (k) { return cvText.indexOf(k) < 0; });
      var pct = Math.round((hit.length / keys.length) * 100);
      var chips = function (a, cls) { return a.length ? '<div class="chips ats-chips ' + cls + '">' + a.map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('') + '</div>' : ''; };
      $('ats-out').innerHTML = '<p class="usage-line">' + esc(A2.score) + ': <b class="num">' + pct + '%</b></p><div class="meter"><i style="width:' + pct + '%"></i></div><h3>' + esc(A2.missing) + '</h3>' + chips(miss, 'miss') + '<h3>' + esc(A2.ok) + '</h3>' + chips(hit, 'ok') + '<p class="hint">' + esc(A2.hint) + '</p>';
    }
    host.addEventListener('click', function (e) { if (e.target.id === 'ats-run') runAts(); });

    window.WorthlyCareer = { parseText: parseText, fromCsv: fromCsv, readZip: readZip, buildCv: buildCv, parseCsv: parseCsv };
    refresh();
  }

  /* =====================================================================
     Cover letter
     ===================================================================== */
  if (C.kind === 'letter') {
    var LK = 'worthly:letter:v1';
    var S = safe(function () { return JSON.parse(localStorage.getItem(LK) || 'null'); }) || {};
    var f0 = Object.assign({ docLang: C.lang, tone: 'formal', name: '', title: '', email: '', phone: '', recipient: '', company: '', role: '', years: '', strengths: '', achievement: '', why: '', text: '' }, S);

    var end = function (s) { s = String(s).trim(); return /[.!?؟]$/.test(s) ? s : s + '.'; };
    var list = function (arr, lang) { return safe(function () { return new Intl.ListFormat(lang, { style: 'long', type: 'conjunction' }).format(arr); }) || arr.join(', '); };
    var yAr = function (n) { n = +n; return n === 1 ? 'سنة واحدة' : n === 2 ? 'سنتين' : n >= 3 && n <= 10 ? n + ' سنوات' : n + ' سنة'; };
    var LT = {
      en: {
        dear: function (n) { return n ? 'Dear ' + n + ',' : 'Dear Hiring Manager,'; }, subject: function (r) { return 'Application for ' + r; },
        exp: function (o) { var y = o.years ? o.years + (o.years == 1 ? ' year' : ' years') + ' of experience' : ''; var t = o.title; var lead = y && t ? 'With ' + y + ' as a ' + t + ', I' : y ? 'With ' + y + ', I' : t ? 'As a ' + t + ', I' : 'I'; return lead + ' am confident I can add real value to your team.'; },
        intro: { formal: function (o) { return 'I am writing to express my interest in the ' + o.role + ' position at ' + o.company + '. ' + o.exp; }, friendly: function (o) { return 'I was excited to see the ' + o.role + ' opening at ' + o.company + ', and I would love to be considered. ' + o.exp; }, confident: function (o) { return 'I am the ' + o.role + ' that ' + o.company + ' is looking for. ' + o.exp; } },
        strengths: function (o) { return 'My core strengths include ' + o.strengths + ', which I apply to deliver reliable, high-quality results.'; },
        achievement: function (o) { return 'One achievement I am proud of: ' + end(o.achievement); },
        why: function (o) { return 'I am particularly drawn to ' + o.company + ' because ' + end(o.why); },
        close: { formal: function (o) { return 'Thank you for your time and consideration. I would welcome the opportunity to discuss how I can contribute to ' + o.company + '.'; }, friendly: function (o) { return 'Thanks so much for reading. I would love to chat about how I can help ' + o.company + '.'; }, confident: function (o) { return 'I would welcome a conversation about how I can help ' + o.company + ' reach its goals. I look forward to hearing from you.'; } },
        sign: { formal: 'Sincerely,', friendly: 'Best regards,', confident: 'Kind regards,' }
      },
      ar: {
        dear: function (n) { return n ? 'السيد/ة ' + n + ' المحترم/ة،' : 'السادة المحترمون،'; }, subject: function (r) { return 'التقديم على وظيفة ' + r; },
        exp: function (o) { var y = o.years ? 'لديّ خبرة تمتد ' + yAr(o.years) : '', t = o.title ? 'بصفتي ' + o.title : ''; if (t && y) return t + ' ولديّ خبرة تمتد ' + yAr(o.years) + '، أثق بقدرتي على إضافة قيمة حقيقية لفريقكم.'; if (y) return y + '، وأثق بقدرتي على إضافة قيمة حقيقية لفريقكم.'; if (t) return t + '، أثق بقدرتي على إضافة قيمة حقيقية لفريقكم.'; return 'أثق بقدرتي على إضافة قيمة حقيقية لفريقكم.'; },
        intro: { formal: function (o) { return 'أكتب إليكم للتعبير عن اهتمامي بوظيفة ' + o.role + ' لدى ' + o.company + '. ' + o.exp; }, friendly: function (o) { return 'سعدت جدًا بإعلانكم عن وظيفة ' + o.role + ' لدى ' + o.company + '، ويشرّفني أن أكون ضمن المرشحين. ' + o.exp; }, confident: function (o) { return 'أعتقد أنني الشخص المناسب لوظيفة ' + o.role + ' لدى ' + o.company + '. ' + o.exp; } },
        strengths: function (o) { return 'تشمل أبرز نقاط قوتي ' + o.strengths + '، وأوظّفها لتحقيق نتائج موثوقة وعالية الجودة.'; },
        achievement: function (o) { return 'ومن الإنجازات التي أعتز بها: ' + end(o.achievement); },
        why: function (o) { return 'يجذبني العمل في ' + o.company + ' لأن ' + end(o.why); },
        close: { formal: function (o) { return 'أشكركم على وقتكم واهتمامكم، وأرحّب بفرصة مناقشة كيف يمكنني الإسهام في نجاح ' + o.company + '.'; }, friendly: function (o) { return 'شكرًا لكم على القراءة، ويسعدني التحدث معكم عن كيف يمكنني مساعدة ' + o.company + '.'; }, confident: function (o) { return 'يسعدني الحديث معكم عن كيف يمكنني مساعدة ' + o.company + ' على تحقيق أهدافها، وأتطلع إلى ردكم.'; } },
        sign: { formal: 'وتفضلوا بقبول فائق الاحترام والتقدير،', friendly: 'مع خالص التحية،', confident: 'مع تحياتي،' }
      },
      fr: {
        dear: function (n) { return n ? 'Bonjour ' + n + ',' : 'Madame, Monsieur,'; }, subject: function (r) { return 'Candidature : ' + r; },
        exp: function (o) { var y = o.years ? o.years + (o.years > 1 ? ' ans' : ' an') + ' d’expérience' : '', t = o.title; var lead = y && t ? 'Avec ' + y + ' en tant que ' + t + ', je' : y ? 'Avec ' + y + ', je' : t ? 'En tant que ' + t + ', je' : 'Je'; return lead + ' suis convaincu(e) de pouvoir apporter une réelle valeur à votre équipe.'; },
        intro: { formal: function (o) { return 'Je vous écris pour vous faire part de mon intérêt pour le poste de ' + o.role + ' chez ' + o.company + '. ' + o.exp; }, friendly: function (o) { return 'J’ai été enthousiasmé(e) par votre offre de ' + o.role + ' chez ' + o.company + ' et j’aimerais vraiment que ma candidature soit étudiée. ' + o.exp; }, confident: function (o) { return 'Mon profil correspond précisément au poste de ' + o.role + ' chez ' + o.company + '. ' + o.exp; } },
        strengths: function (o) { return 'Mes principaux atouts sont ' + o.strengths + ', que je mets au service de résultats fiables et de qualité.'; },
        achievement: function (o) { return 'Une réalisation dont je suis fier(e) : ' + end(o.achievement); },
        why: function (o) { return o.company + ' m’attire particulièrement parce que ' + end(o.why); },
        close: { formal: function (o) { return 'Je vous remercie de votre attention et serais heureux(se) de discuter de ma contribution à ' + o.company + '.'; }, friendly: function (o) { return 'Merci d’avoir pris le temps de me lire. Je serais ravi(e) d’échanger sur la façon dont je peux aider ' + o.company + '.'; }, confident: function (o) { return 'Je serais heureux(se) d’échanger sur la façon dont je peux aider ' + o.company + ' à atteindre ses objectifs, et j’attends votre retour avec intérêt.'; } },
        sign: { formal: 'Veuillez agréer, Madame, Monsieur, mes salutations distinguées,', friendly: 'Cordialement,', confident: 'Bien cordialement,' }
      }
    };

    var inpL = function (id, label, val, type, req) { return '<label class="field">' + esc(label) + '<input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(val || '') + '"' + (req ? ' required' : '') + '></label>'; };
    $('letter-app').innerHTML =
      '<div class="cv-grid"><div class="cv-form"><form id="letter-form" class="stack" novalidate>' +
      '<section class="panel"><div class="sec-head"><h2>' + esc(T.you) + '</h2><button type="button" class="link-btn" id="l-fill">' + esc(T.fillCv) + '</button></div><div class="fields">' + inpL('l-name', T.yourName, f0.name) + inpL('l-title', T.yourTitle, f0.title) + inpL('l-email', T.yourEmail, f0.email, 'email') + inpL('l-phone', T.yourPhone, f0.phone, 'tel') + '</div></section>' +
      '<section class="panel"><h2>' + esc(T.job) + '</h2><div class="fields">' + inpL('l-company', T.company, f0.company) + inpL('l-role', T.role, f0.role) + inpL('l-recipient', T.recipient, f0.recipient) + '</div></section>' +
      '<section class="panel"><h2>' + esc(T.story) + '</h2><div class="fields">' +
      '<label class="field">' + esc(T.tone) + '<select id="l-tone">' + ['formal', 'friendly', 'confident'].map(function (k) { return '<option value="' + k + '"' + (f0.tone === k ? ' selected' : '') + '>' + esc(T.tones[k]) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field">' + esc(T.docLang) + '<select id="l-lang">' + langOptions(f0.docLang) + '</select></label>' + inpL('l-years', T.years, f0.years, 'number') + '</div>' +
      '<label class="field">' + esc(T.strengths) + '<textarea id="l-strengths" rows="2">' + esc(f0.strengths) + '</textarea></label>' +
      '<label class="field">' + esc(T.achievement) + '<textarea id="l-achievement" rows="2">' + esc(f0.achievement) + '</textarea></label>' +
      '<label class="field">' + esc(T.why) + '<textarea id="l-why" rows="2">' + esc(f0.why) + '</textarea></label>' +
      '<button type="button" class="copy" id="l-gen">' + esc(T.generate) + '</button></section>' +
      '<section class="panel"><h2>' + esc(T.text) + '</h2><textarea id="l-text" rows="14" class="letter-text">' + esc(f0.text) + '</textarea><p class="hint" style="margin:8px 0 0">' + esc(T.note) + '</p>' +
      '<div class="btn-row"><button type="button" class="copy" id="l-export">' + esc(T.export) + '</button><button type="button" class="copy secondary" id="l-copy">' + esc(T.copy) + '</button></div></section></form></div>' +
      '<aside class="cv-aside"><div class="pv-label">' + esc(T.preview) + '</div><div id="letter-preview"></div></aside></div>';

    var LCSS = '.letter{font-size:11pt;line-height:1.65;color:#1b2723;font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif;text-align:start}.letter .l-name{font-size:19pt;font-weight:700;color:#0A7A66;line-height:1.2}.letter .l-title{font-weight:600;color:#33423c}.letter .l-contact{color:#55645e;font-size:10pt;padding-bottom:12px;border-bottom:2px solid #0A7A66;margin-bottom:22px}.letter .l-date{color:#55645e;margin-bottom:16px}.letter .l-to{margin-bottom:16px}.letter .l-subject{font-weight:700;margin-bottom:16px}.letter p{margin:0 0 12px;overflow-wrap:anywhere}';
    var lv = mountPreview($('letter-preview'), LCSS);
    var val = function (id) { return $(id).value.trim(); };
    var readForm = function () { return { docLang: $('l-lang').value, tone: $('l-tone').value, name: val('l-name'), title: val('l-title'), email: val('l-email'), phone: val('l-phone'), recipient: val('l-recipient'), company: val('l-company'), role: val('l-role'), years: val('l-years'), strengths: val('l-strengths'), achievement: val('l-achievement'), why: val('l-why'), text: $('l-text').value }; };
    function letterDoc(f) {
      var lang = f.docLang, loc = LOCALES[lang] || 'en-US';
      var date = safe(function () { return new Intl.DateTimeFormat(loc, { dateStyle: 'long' }).format(new Date()); }) || '';
      var paras = f.text.split(/\n{2,}/).map(function (b) { return b.trim(); }).filter(Boolean).map(function (b) { return '<p>' + esc(b).replace(/\n/g, '<br>') + '</p>'; }).join('');
      var contact = [f.email, f.phone].filter(Boolean).join('  •  ');
      return '<div class="letter" dir="' + dirOf(lang) + '"><div class="l-name">' + esc(f.name || '—') + '</div>' + (f.title ? '<div class="l-title">' + esc(f.title) + '</div>' : '') + '<div class="l-contact">' + esc(contact) + '</div>' +
        '<div class="l-date">' + esc(date) + '</div>' + ((f.recipient || f.company) ? '<div class="l-to">' + (f.recipient ? '<b>' + esc(f.recipient) + '</b><br>' : '') + esc(f.company) + '</div>' : '') +
        (f.role ? '<div class="l-subject">' + esc((LT[lang] || LT.en).subject(f.role)) + '</div>' : '') + paras + '</div>';
    }
    var lrefresh = raf(function () { var f = readForm(); lv.set(letterDoc(f)); safe(function () { localStorage.setItem(LK, JSON.stringify(f)); }); });
    $('letter-form').addEventListener('input', lrefresh);
    $('letter-form').addEventListener('submit', function (e) { e.preventDefault(); });

    function generate() {
      var f = readForm(), L = LT[f.docLang] || LT.en;
      if (!f.company || !f.role) { (f.company ? $('l-role') : $('l-company')).focus(); return; }
      var o = { name: f.name, title: f.title, role: f.role, company: f.company, years: f.years, achievement: f.achievement, why: f.why, strengths: list(f.strengths.split(/[,،\n]/).map(function (x) { return x.trim(); }).filter(Boolean), f.docLang) };
      o.exp = L.exp(o);
      var parts = [L.dear(f.recipient), L.intro[f.tone](o)];
      if (o.strengths) parts.push(L.strengths(o));
      if (f.achievement) parts.push(L.achievement(o));
      if (f.why) parts.push(L.why(o));
      parts.push(L.close[f.tone](o), L.sign[f.tone] + '\n' + (f.name || ''));
      $('l-text').value = parts.join('\n\n'); lrefresh();
    }
    $('l-gen').addEventListener('click', generate);
    $('l-copy').addEventListener('click', function () {
      var b = $('l-copy'), o = b.getAttribute('data-l') || b.textContent; b.setAttribute('data-l', o);
      var ok = function () { b.textContent = T.copied; setTimeout(function () { b.textContent = o; }, 1600); };
      try { navigator.clipboard.writeText($('l-text').value).then(ok, function () { $('l-text').select(); }); } catch (e) { $('l-text').select(); }
    });
    $('l-export').addEventListener('click', function () {
      var f = readForm();
      if (!f.text.trim()) { generate(); f = readForm(); if (!f.text.trim()) return; }
      D.exportPdf({ kind: 'letter', title: C.files.letter + ' - ' + (f.company || f.name), html: letterDoc(f), css: LCSS, lang: f.docLang, dir: dirOf(f.docLang) });
    });
    function fillL(force) {
      var cv = safe(function () { return JSON.parse(localStorage.getItem('worthly:cv:v1') || 'null'); });
      var apply = function (m) { Object.keys(m).forEach(function (id) { if (m[id] && (force || !$(id).value)) $(id).value = m[id]; }); lrefresh(); };
      if (cv && cv.p) apply({ 'l-name': cv.p.name, 'l-title': cv.p.title, 'l-email': cv.p.email, 'l-phone': cv.p.phone });
      if (window.WorthlyAccount) window.WorthlyAccount.getProfile().then(function (p) { if (p) apply({ 'l-name': p.displayName, 'l-title': p.jobTitle, 'l-email': p.email, 'l-phone': p.phone }); });
    }
    $('l-fill').addEventListener('click', function () { fillL(true); });
    if (!S.name) { fillL(false); whenUser(function () { fillL(false); }); }
    lrefresh();
    window.WorthlyCareer = { generate: generate, letterDoc: letterDoc };
  }
})();
