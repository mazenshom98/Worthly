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
})();
