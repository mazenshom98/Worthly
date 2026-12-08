// Invoice, proposal and tracker tools. Reads labels from #page-config (written by build.mjs).
(function () {
  'use strict';
  var cfgEl = document.getElementById('page-config');
  if (!cfgEl) return;
  var C = JSON.parse(cfgEl.textContent);
  var D = window.WorthlyDoc, esc = D.esc, nl = D.nl2br;
  var $ = function (id) { return document.getElementById(id); };
  var money = function (n, cur) { return D.money(n, cur, C.locale); };
  function dateStr(v) {
    if (!v) return '';
    var p = String(v).split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]);
    try { return new Intl.DateTimeFormat(C.locale, { dateStyle: 'medium' }).format(d); } catch (e) { return v; }
  }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function prefill(profile) {
    if (!profile) return;
    var map = { seller: profile.displayName, sellerEmail: profile.email, propName: profile.displayName, propEmail: profile.email };
    Object.keys(map).forEach(function (id) { var e = $(id); if (e && !e.value && map[id]) e.value = map[id]; });
  }
  function whenUser(fn) {
    var A = window.WorthlyAccount;
    document.addEventListener('worthly:user', function () { if (window.WorthlyAccount) window.WorthlyAccount.getProfile().then(fn); });
    if (A && A.current) A.getProfile().then(fn);
  }
  whenUser(prefill);

  /* ---------- invoice ---------- */
  var inv = $('invoice-form');
  if (inv) {
    var items = $('invoice-items');
    var L = C.doc.invoice;
    var today = new Date(), due = new Date(); due.setDate(due.getDate() + 14);
    $('invDate').value = iso(today); $('dueDate').value = iso(due);
    $('invNo').value = 'INV-' + iso(today).replace(/-/g, '');
    var addRow = function (desc) {
      var r = document.createElement('div'); r.className = 'inv-row';
      r.innerHTML = '<input class="item-desc" placeholder="' + esc(L.desc) + '" aria-label="' + esc(L.desc) + '"><input class="item-qty" type="number" min="0" step="any" value="1" aria-label="' + esc(L.qty) + '"><input class="item-rate" type="number" min="0" step="any" value="0" aria-label="' + esc(L.rate) + '"><output class="item-amt num">0</output><button type="button" class="rm" aria-label="' + esc(C.extra.remove) + '">×</button>';
      if (desc) r.querySelector('.item-desc').value = desc;
      items.appendChild(r);
    };
    var rows = function () { return Array.prototype.slice.call(items.querySelectorAll('.inv-row')); };
    var calc = function () {
      var cur = $('invCurrency').value, sub = 0;
      rows().forEach(function (r) {
        var a = (parseFloat(r.querySelector('.item-qty').value) || 0) * (parseFloat(r.querySelector('.item-rate').value) || 0);
        sub += a; r.querySelector('.item-amt').textContent = money(a, cur);
      });
      var tax = sub * ((parseFloat($('invTax').value) || 0) / 100);
      $('inv-sub').textContent = money(sub, cur); $('inv-taxv').textContent = money(tax, cur); $('invoice-total').textContent = money(sub + tax, cur);
      return { sub: sub, tax: tax, total: sub + tax, cur: cur };
    };
    addRow();
    $('add-invoice-item').addEventListener('click', function () { addRow(); calc(); });
    items.addEventListener('input', calc);
    items.addEventListener('click', function (e) { var b = e.target.closest('.rm'); if (b && rows().length > 1) { b.parentNode.remove(); calc(); } });
    $('invCurrency').addEventListener('change', calc); $('invTax').addEventListener('input', calc);
    var saved = null; try { saved = localStorage.getItem('worthly:cur'); } catch (e) {}
    if (saved) $('invCurrency').value = saved;
    calc();
    inv.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!inv.reportValidity()) return;
      var t = calc();
      var lines = rows().map(function (r) {
        var q = parseFloat(r.querySelector('.item-qty').value) || 0, p = parseFloat(r.querySelector('.item-rate').value) || 0;
        return '<tr><td>' + nl(r.querySelector('.item-desc').value) + '</td><td class="r">' + q + '</td><td class="r">' + esc(money(p, t.cur)) + '</td><td class="r">' + esc(money(q * p, t.cur)) + '</td></tr>';
      }).join('');
      var taxRate = parseFloat($('invTax').value) || 0;
      var html = '<div class="top"><div><h1>' + esc(L.title) + '</h1></div><div class="meta"><div><b>' + esc(L.no) + '</b> ' + esc($('invNo').value) + '</div><div><b>' + esc(L.date) + '</b> ' + esc(dateStr($('invDate').value)) + '</div><div><b>' + esc(L.due) + '</b> ' + esc(dateStr($('dueDate').value)) + '</div></div></div>' +
        '<div class="parties"><div><div class="lbl">' + esc(L.from) + '</div><div class="who">' + esc($('seller').value) + '</div><div>' + esc($('sellerEmail').value) + '</div></div><div><div class="lbl">' + esc(L.billTo) + '</div><div class="who">' + esc($('client').value) + '</div><div>' + esc($('clientEmail').value) + '</div></div></div>' +
        '<table><thead><tr><th>' + esc(L.desc) + '</th><th class="r">' + esc(L.qty) + '</th><th class="r">' + esc(L.rate) + '</th><th class="r">' + esc(L.amount) + '</th></tr></thead><tbody>' + lines + '</tbody></table>' +
        '<div class="totals"><div><span>' + esc(L.subtotal) + '</span><span>' + esc(money(t.sub, t.cur)) + '</span></div>' + (taxRate ? '<div><span>' + esc(L.tax) + ' (' + taxRate + '%)</span><span>' + esc(money(t.tax, t.cur)) + '</span></div>' : '') + '<div class="grand"><span>' + esc(L.total) + '</span><span>' + esc(money(t.total, t.cur)) + '</span></div></div>' +
        ($('invNotes').value.trim() ? '<h2>' + esc(L.notes) + '</h2><p>' + nl($('invNotes').value) + '</p>' : '');
      D.exportPdf({ kind: 'invoice', title: C.files.invoice + ' ' + $('invNo').value + ' - ' + $('client').value, html: html });
    });
  }

  /* ---------- proposal ---------- */
  var prop = $('proposal-form');
  if (prop) {
    var P = C.doc.proposal;
    var sc = null; try { sc = localStorage.getItem('worthly:cur'); } catch (e) {}
    if (sc) $('propCurrency').value = sc;
    prop.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!prop.reportValidity()) return;
      var cur = $('propCurrency').value;
      var sec = function (h, v) { return v.trim() ? '<h2>' + esc(h) + '</h2><p>' + nl(v) + '</p>' : ''; };
      var html = '<div class="top"><div><h1>' + esc(P.title) + '</h1><p style="margin-top:6px;font-size:16px;font-weight:600">' + esc($('propTitle').value) + '</p></div><div class="meta"><div><b>' + esc(P.date) + '</b> ' + esc(dateStr(iso(new Date()))) + '</div></div></div>' +
        '<div class="parties"><div><div class="lbl">' + esc(P.by) + '</div><div class="who">' + esc($('propName').value) + '</div><div>' + esc($('propEmail').value) + '</div></div><div><div class="lbl">' + esc(P.for) + '</div><div class="who">' + esc($('propClient').value) + '</div></div></div>' +
        sec(P.scope, $('propScope').value) + sec(P.deliverables, $('propDeliverables').value) +
        ($('propTimeline').value.trim() ? '<h2>' + esc(P.timeline) + '</h2><p>' + esc($('propTimeline').value) + '</p>' : '') +
        '<div class="box"><div class="lbl" style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#6b7a74">' + esc(P.price) + '</div><div class="big">' + esc(money($('propPrice').value, cur)) + '</div></div>' +
        sec(P.terms, $('propTerms').value);
      D.exportPdf({ kind: 'proposal', title: C.files.proposal + ' - ' + $('propTitle').value, html: html });
    });
  }

  /* ---------- tracker (stored in this browser only) ---------- */
  var tr = $('tracker-form');
  if (tr) {
    var KEY = 'worthly-finance-v1', entries = [], cur = 'USD';
    try { entries = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) {}
    try { cur = localStorage.getItem('worthly:cur') || 'USD'; } catch (e) {}
    $('entryDate').value = iso(new Date());
    var persist = function () { try { localStorage.setItem(KEY, JSON.stringify(entries)); } catch (e) {} };
    var draw = function () {
      var month = iso(new Date()).slice(0, 7);
      var xs = entries.filter(function (x) { return (x.date || '').indexOf(month) === 0; });
      var sum = function (t) { return xs.filter(function (x) { return x.type === t; }).reduce(function (s, x) { return s + x.amount; }, 0); };
      var inc = sum('income'), exp = sum('expense');
      $('income-total').textContent = money(inc, cur); $('expense-total').textContent = money(exp, cur); $('net-total').textContent = money(inc - exp, cur);
      var list = $('tracker-list'); list.textContent = '';
      if (!entries.length) { var li0 = document.createElement('li'); li0.className = 'muted'; li0.textContent = C.tracker.empty; list.appendChild(li0); return; }
      entries.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return String(b.x.date).localeCompare(String(a.x.date)); }).forEach(function (o) {
        var li = document.createElement('li');
        li.innerHTML = '<span class="muted">' + esc(dateStr(o.x.date)) + '</span><span class="a-title">' + esc(o.x.category || '—') + '</span><b class="num ' + (o.x.type === 'income' ? 'pos' : 'neg') + '">' + (o.x.type === 'income' ? '+' : '−') + esc(money(o.x.amount, cur)) + '</b><button type="button" data-del="' + o.i + '" aria-label="' + esc(C.extra.remove) + '">×</button>';
        list.appendChild(li);
      });
    };
    tr.addEventListener('submit', function (e) {
      e.preventDefault();
      entries.push({ type: $('entryType').value, amount: Math.abs(parseFloat($('entryAmount').value)) || 0, category: $('entryCategory').value.trim(), date: $('entryDate').value || iso(new Date()) });
      persist(); $('tracker-status').textContent = C.tracker.saved; tr.reset(); $('entryDate').value = iso(new Date()); draw();
    });
    $('tracker-list').addEventListener('click', function (e) { var b = e.target.closest('[data-del]'); if (b) { entries.splice(+b.dataset.del, 1); persist(); draw(); } });
    draw();
  }

  /* ---------- proposal templates ---------- */
  var tp = $('propTpl');
  if (tp && C.tpl) tp.addEventListener('change', function () {
    var d = C.tpl[tp.value]; if (!d) return;
    $('propScope').value = d.scope; $('propDeliverables').value = d.del; $('propTerms').value = d.terms;
  });

  /* ---------- contract ---------- */
  var ct = $('contract-form');
  if (ct) {
    var K = C.contract, KT = K.t, S = K.sections;
    $('ctRev').value = 2; $('ctNotice').value = 14;
    var sc2 = null; try { sc2 = localStorage.getItem('worthly:cur'); } catch (e) {}
    if (sc2) $('ctCurrency').value = sc2;
    ct.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!$('ctFName').value.trim() || !$('ctCName').value.trim() || !$('ctProject').value.trim() || !$('ctScope').value.trim() || !$('ctFee').value) { ct.reportValidity && ['ctFName', 'ctCName', 'ctProject', 'ctScope', 'ctFee'].some(function (id) { if (!$(id).value.trim()) { $(id).focus(); return true; } }); return; }
      var f = function (tpl, m) { return D.fill(tpl, m); };
      var fee = money($('ctFee').value, $('ctCurrency').value);
      var p = function (t) { return '<p>' + esc(t) + '</p>'; };
      var h = function (t) { return '<h2>' + esc(t) + '</h2>'; };
      var date = ($('ctDue').value ? dateStr($('ctDue').value) : '—');
      var html = '<div class="top"><div><h1>' + esc(K.title) + '</h1><p style="margin-top:6px;font-weight:600">' + esc($('ctProject').value) + '</p></div><div class="meta"><div><b>' + esc(K.date) + '</b> ' + esc(dateStr(iso(new Date()))) + '</div></div></div>' +
        '<div class="parties"><div><div class="lbl">' + esc(K.freelancer) + '</div><div class="who">' + esc($('ctFName').value) + '</div><div>' + esc($('ctFEmail').value) + '</div></div><div><div class="lbl">' + esc(K.client) + '</div><div class="who">' + esc($('ctCName').value) + '</div><div>' + esc($('ctCEmail').value) + '</div></div></div>' +
        p(f(KT.agreement, { f: $('ctFName').value, c: $('ctCName').value, p: $('ctProject').value })).replace('<p>', '<p style="margin-top:18px">') +
        h(S.s1) + '<p>' + esc(f(KT.services, { s: '' })) + '</p><p>' + nl($('ctScope').value) + '</p>' +
        h(S.s2) + p(f(KT.fee, { fee: fee, t: $('ctSchedule').value.trim() || '—' })) +
        h(S.s3) + p(f(KT.delivery, { d: date, r: $('ctRev').value || 0 })) +
        h(S.s4) + p(KT.own) + h(S.s5) + p(KT.conf) +
        h(S.s6) + p(f(KT.term, { n: $('ctNotice').value || 14 })) +
        ($('ctLaw').value.trim() ? h(S.s7) + p(f(KT.law, { l: $('ctLaw').value.trim() })) : '') +
        h(S.sign) + '<div class="parties" style="margin-top:34px"><div style="border-top:1px solid #13211D;padding-top:6px">' + esc($('ctFName').value) + '<br><small>' + esc(K.freelancer) + '</small></div><div style="border-top:1px solid #13211D;padding-top:6px">' + esc($('ctCName').value) + '<br><small>' + esc(K.client) + '</small></div></div>' +
        '<p style="margin-top:22px;color:#6b7a74;font-size:11px">' + esc(K.disclaimer) + '</p>';
      D.exportPdf({ kind: 'contract', title: C.files.contract + ' - ' + $('ctProject').value, html: html });
    });
  }

  /* ---------- payment reminder (text only, not counted) ---------- */
  var fu = $('follow-form');
  if (fu) {
    var MSG = {
      en: { friendly: 'Hi {client},\n\nI hope you are well. This is a friendly reminder that invoice {inv} for {amount} was due on {due}. If it has already been paid, please ignore this message; otherwise I would appreciate it if you could arrange payment soon.\n\nThank you!\n{you}', firm: 'Hello {client},\n\nInvoice {inv} for {amount} was due on {due} and is now overdue. Please arrange payment within the next 3 days, or let me know when I can expect it.\n\nRegards,\n{you}', final: 'Dear {client},\n\nThis is a final reminder that invoice {inv} for {amount}, due on {due}, remains unpaid. Please pay within 48 hours. Otherwise I will have to pause further work and apply the late-payment terms of our agreement.\n\nRegards,\n{you}' },
      ar: { friendly: 'مرحبًا {client}،\n\nأتمنى أن تكون بخير. هذا تذكير ودّي بأن الفاتورة {inv} بمبلغ {amount} كان موعد استحقاقها {due}. إذا تم السداد فيرجى تجاهل الرسالة، وإلا فسأكون ممتنًا لو رتّبتم السداد قريبًا.\n\nشكرًا لكم،\n{you}', firm: 'السيد/ة {client}،\n\nالفاتورة {inv} بمبلغ {amount} كان موعد استحقاقها {due} وقد تأخر سدادها. يرجى ترتيب الدفع خلال 3 أيام أو إبلاغي بالموعد المتوقع.\n\nمع التحية،\n{you}', final: 'السيد/ة {client}،\n\nهذا تذكير أخير بأن الفاتورة {inv} بمبلغ {amount} المستحقة بتاريخ {due} ما زالت غير مسددة. يرجى السداد خلال 48 ساعة، وإلا سأضطر لإيقاف العمل وتطبيق شروط التأخير الواردة في اتفاقنا.\n\nمع التحية،\n{you}' },
      fr: { friendly: 'Bonjour {client},\n\nJ’espère que vous allez bien. Petit rappel : la facture {inv} de {amount} était due le {due}. Si elle a déjà été réglée, ignorez ce message ; sinon, je vous remercie de bien vouloir procéder au paiement prochainement.\n\nMerci !\n{you}', firm: 'Bonjour {client},\n\nLa facture {inv} de {amount} était due le {due} et est désormais en retard. Merci de procéder au paiement sous 3 jours ou de m’indiquer la date prévue.\n\nCordialement,\n{you}', final: 'Madame, Monsieur {client},\n\nCeci est une dernière relance : la facture {inv} de {amount}, due le {due}, reste impayée. Merci de régler sous 48 heures. À défaut, je devrai suspendre mes travaux et appliquer les pénalités de retard prévues au contrat.\n\nCordialement,\n{you}' }
    };
    fu.addEventListener('submit', function (e) {
      e.preventDefault();
      var lang = $('fuLang').value, due = $('fuDue').value ? dateStr($('fuDue').value) : '—';
      $('fuOut').value = D.fill(MSG[lang][$('fuTone').value], { client: $('fuClient').value.trim() || '—', inv: $('fuInv').value.trim() || '—', amount: $('fuAmount').value.trim() || '—', due: due, you: $('fuYou').value.trim() });
    });
    $('fuCopy').addEventListener('click', function () {
      var b = $('fuCopy'), o = b.getAttribute('data-l') || b.textContent; b.setAttribute('data-l', o);
      try { navigator.clipboard.writeText($('fuOut').value).then(function () { b.textContent = C.follow.copied; setTimeout(function () { b.textContent = o; }, 1500); }); } catch (e) { $('fuOut').select(); }
    });
    whenUser(function (p) { if (p && !$('fuYou').value) $('fuYou').value = p.displayName || ''; });
  }
})();
