// Worthly calculator. Reads its settings and texts from #worthly-config (written by build.mjs).
(function () {
  'use strict';

  /* Pure pricing maths, also used by the tests. */
  function compute(p) {
    var t = Math.min(p.tax, 90) / 100;
    var goalY = p.goal * 12;
    var net = goalY * (1 + p.buffer / 100);
    var expY = p.exp * 12;
    var revenue = net / (1 - t) + expY;
    return { revenue: revenue, goalY: goalY, net: net, expY: expY, taxY: net / (1 - t) - net, bufferY: goalY * p.buffer / 100 };
  }
  function rate(revenue, p, share) {
    var billableDays = (52 - Math.min(p.off, 51)) * p.days * (share / 100);
    if (!(billableDays > 0) || !(p.hours > 0)) return null;
    var day = revenue / billableDays;
    return { day: day, hour: day / p.hours, billableDays: billableDays };
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { compute: compute, rate: rate }; }

  var cfgEl = typeof document !== 'undefined' && document.getElementById('worthly-config');
  if (!cfgEl) return;

  var cfg = JSON.parse(cfgEl.textContent);
  var S = cfg.strings;
  var $ = function (id) { return document.getElementById(id); };
  var IDS = ['goal', 'exp', 'tax', 'buffer', 'days', 'hours', 'off', 'share', 'ph', 'risk'];
  var curSel = $('cur');
  var fmt = null;

  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  var names = safe(function () { return new Intl.DisplayNames([cfg.locale], { type: 'currency' }); });
  cfg.currencies.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c;
    var n = names ? safe(function () { return names.of(c); }) : '';
    o.textContent = n ? c + ' — ' + n : c;
    curSel.appendChild(o);
  });

  var savedCur = safe(function () { return localStorage.getItem('worthly:cur'); });
  curSel.value = cfg.forceCurrency && cfg.currencies.indexOf(cfg.forceCurrency) > -1 ? cfg.forceCurrency : cfg.currencies.indexOf(savedCur) > -1 ? savedCur : (cfg.currencies.indexOf(cfg.defaultCurrency) > -1 ? cfg.defaultCurrency : 'USD');
  var saved = safe(function () { return JSON.parse(localStorage.getItem('worthly') || 'null'); });
  if (saved && !cfg.preset) IDS.forEach(function (id) { if (saved[id] != null && $(id)) $(id).value = saved[id]; });

  function val(id) { var v = parseFloat($(id).value); return isFinite(v) && v >= 0 ? v : 0; }
  function money(n) { return isFinite(n) ? fmt.format(Math.round(n)) : '—'; }
  var intFmt = new Intl.NumberFormat(cfg.locale, { maximumFractionDigits: 0 });
  function fill(tpl, map) { return tpl.replace(/\{(\w+)\}/g, function (m, k) { return map[k] != null ? map[k] : m; }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var last = { quote: NaN, hours: 0 };

  function render() {
    var code = curSel.value;
    fmt = new Intl.NumberFormat(cfg.locale, { style: 'currency', currency: code, maximumFractionDigits: 0 });
    var sym = safe(function () { return fmt.formatToParts(0).filter(function (x) { return x.type === 'currency'; })[0].value; }) || code;
    document.querySelectorAll('.cu').forEach(function (e) { e.textContent = sym; });

    var p = { goal: val('goal'), exp: val('exp'), tax: val('tax'), buffer: val('buffer'), days: val('days'), hours: val('hours'), off: val('off') };
    var share = val('share');
    var c = compute(p);
    var r = rate(c.revenue, p, share);

    ['tax', 'buffer', 'share', 'risk'].forEach(function (id) { $(id + 'O').textContent = intFmt.format(val(id)) + '%'; });

    var hour = r ? r.hour : NaN, day = r ? r.day : NaN;
    $('hour').textContent = money(hour); $('hour2').textContent = money(hour);
    $('day').textContent = money(day); $('day2').textContent = money(day);
    $('month').textContent = money(c.revenue / 12);
    $('bdays').textContent = r ? intFmt.format(Math.round(r.billableDays)) : '—';
    $('bhours').textContent = r ? intFmt.format(Math.round(r.billableDays * p.hours)) : '—';

    var parts = [
      { n: S.segments.expenses, v: c.expY, c: 'var(--seg-exp)' },
      { n: S.segments.tax, v: c.taxY, c: 'var(--seg-tax)' },
      { n: S.segments.net, v: c.goalY, c: 'var(--seg-net)' },
      { n: S.segments.buffer, v: c.bufferY, c: 'var(--seg-buf)' }
    ];
    var sp = $('split'), lg = $('legend');
    sp.textContent = ''; lg.textContent = '';
    sp.setAttribute('aria-label', S.splitLabel);
    parts.forEach(function (x) {
      var i = el('i'); i.style.width = (c.revenue > 0 ? (x.v / c.revenue) * 100 : 0) + '%'; i.style.background = x.c; sp.appendChild(i);
      var li = el('li'); var sw = el('span', 'sw'); sw.style.background = x.c;
      li.appendChild(sw); li.appendChild(el('span', '', x.n));
      li.appendChild(el('span', 'v num', money(x.v / 12) + ' ' + S.perMonth));
      lg.appendChild(li);
    });

    var ph = val('ph'), risk = val('risk');
    var quote = r ? ph * r.hour * (1 + risk / 100) : NaN;
    last = { quote: quote, hours: ph };
    $('qv').textContent = money(quote);
    $('qs').textContent = fill(S.formula, { hours: intFmt.format(ph), rate: money(hour), risk: intFmt.format(risk) });

    var body = $('scen'); body.textContent = '';
    [40, 50, 60, 70, 80].forEach(function (s) {
      var x = rate(c.revenue, p, s);
      var tr = el('tr', s === share ? 'cur-row' : '');
      tr.appendChild(el('td', 'num', intFmt.format(s) + '%'));
      tr.appendChild(el('td', 'num', x ? money(x.hour) : '—'));
      tr.appendChild(el('td', 'num', x ? money(x.day) : '—'));
      body.appendChild(tr);
    });

    safe(function () {
      var o = {}; IDS.forEach(function (id) { o[id] = $(id).value; });
      localStorage.setItem('worthly', JSON.stringify(o));
      localStorage.setItem('worthly:cur', code);
    });
  }

  IDS.concat(['cur']).forEach(function (id) { $(id).addEventListener('input', render); });
  $('cur').addEventListener('change', render);

  $('copy').addEventListener('click', function () {
    var btn = $('copy');
    var original = btn.getAttribute('data-label') || btn.textContent;
    btn.setAttribute('data-label', original);
    var txt = fill(S.summary, { hours: intFmt.format(last.hours), price: money(last.quote) });
    function done(ok) { btn.textContent = ok ? S.copied : S.copyFailed; setTimeout(function () { btn.textContent = original; }, 1800); }
    try { navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
  });

  var exp = $('export-pdf');
  if (exp && window.WorthlyDoc) {
    exp.addEventListener('click', function () {
      var D = window.WorthlyDoc, Q = cfg.quote, code = curSel.value;
      var p = { goal: val('goal'), exp: val('exp'), tax: val('tax'), buffer: val('buffer'), days: val('days'), hours: val('hours'), off: val('off') };
      var r = rate(compute(p).revenue, p, val('share'));
      if (!r) return;
      var ph = val('ph'), risk = val('risk'), base = ph * r.hour, total = base * (1 + risk / 100);
      var m = function (n) { return D.money(n, code, cfg.locale); };
      var date = safe(function () { return new Intl.DateTimeFormat(cfg.locale, { dateStyle: 'long' }).format(new Date()); }) || '';
      var who = window.WorthlyAccount && window.WorthlyAccount.displayName ? window.WorthlyAccount.displayName() : '';
      var html = '<div class="top"><div><h1>' + D.esc(Q.title) + '</h1>' + (who ? '<p style="margin-top:6px">' + D.esc(Q.preparedBy) + ': <b>' + D.esc(who) + '</b></p>' : '') + '</div><div class="meta"><div><b>' + D.esc(Q.date) + '</b> ' + D.esc(date) + '</div></div></div>' +
        '<table><thead><tr><th>' + D.esc(Q.hours) + '</th><th class="r">' + D.esc(Q.rate) + '</th><th class="r">' + D.esc(Q.subtotal) + '</th></tr></thead><tbody><tr><td>' + D.esc(intFmt.format(ph)) + ' ' + D.esc(Q.hoursUnit) + '</td><td class="r">' + D.esc(m(r.hour)) + '</td><td class="r">' + D.esc(m(base)) + '</td></tr></tbody></table>' +
        '<div class="totals"><div><span>' + D.esc(Q.subtotal) + '</span><span>' + D.esc(m(base)) + '</span></div><div><span>' + D.esc(Q.risk) + ' (' + D.esc(intFmt.format(risk)) + '%)</span><span>' + D.esc(m(total - base)) + '</span></div><div class="grand"><span>' + D.esc(Q.total) + '</span><span>' + D.esc(m(total)) + '</span></div></div>' +
        '<p style="margin-top:24px;color:#6b7a74;font-size:12px">' + D.esc(Q.note) + '</p>';
      D.exportPdf({ kind: 'quote', title: cfg.files.quote + ' - ' + m(total), html: html });
    });
  }

  /* share result: text + link, and a downloadable image card */
  function currentHour() {
    var p = { goal: val('goal'), exp: val('exp'), tax: val('tax'), buffer: val('buffer'), days: val('days'), hours: val('hours'), off: val('off') };
    var r = rate(compute(p).revenue, p, val('share'));
    return r;
  }
  var sb = $('share-btn');
  if (sb) sb.addEventListener('click', function () {
    var r = currentHour(); if (!r) return;
    var url = (cfg.site || location.origin) + '/' + cfg.lang + '/';
    var text = fill(cfg.share.text, { rate: money(r.hour) });
    if (navigator.share) { navigator.share({ text: text, url: url }).catch(function () {}); return; }
    var full = text + ' ' + url;
    function ok() { if (window.WorthlyDoc) window.WorthlyDoc.toast(cfg.share.copied); }
    try { navigator.clipboard.writeText(full).then(ok, function () {}); } catch (e) {}
  });
  var si = $('share-img');
  if (si) si.addEventListener('click', function () {
    var r = currentHour(); if (!r) return;
    var c = document.createElement('canvas'); c.width = 1200; c.height = 630; var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 1200, 630); grad.addColorStop(0, '#0A7A66'); grad.addColorStop(1, '#064c40');
    g.fillStyle = grad; g.fillRect(0, 0, 1200, 630);
    var rtl = document.documentElement.dir === 'rtl'; g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.fillStyle = '#fff';
    var fam = '"IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif';
    g.font = '600 46px ' + fam; g.globalAlpha = .9; g.fillText(cfg.share.title, 600, 190);
    g.globalAlpha = 1; g.font = '700 190px ' + fam; g.fillText(money(r.hour), 600, 390);
    g.globalAlpha = .85; g.font = '500 42px ' + fam; g.fillText(money(r.day) + ' / ' + (cfg.lang === 'ar' ? 'يوم' : cfg.lang === 'fr' ? 'jour' : 'day'), 600, 465);
    g.font = '500 34px ' + fam; g.fillText(cfg.share.sub + '  •  ' + String(cfg.site || location.host).replace(/^https?:\/\//, ''), 600, 570);
    c.toBlob(function (b) { if (!b) return; var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'worthly-rate.png'; document.body.appendChild(a); a.click(); a.remove(); }, 'image/png');
  });

  render();
})();