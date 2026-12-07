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
  curSel.value = cfg.currencies.indexOf(savedCur) > -1 ? savedCur : (cfg.currencies.indexOf(cfg.defaultCurrency) > -1 ? cfg.defaultCurrency : 'USD');
  var saved = safe(function () { return JSON.parse(localStorage.getItem('worthly') || 'null'); });
  if (saved) IDS.forEach(function (id) { if (saved[id] != null && $(id)) $(id).value = saved[id]; });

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

  render();
})();


/* Worthly tools MVP: local-only finance records and print-to-PDF exports. */
(() => {
  const $ = (id) => document.getElementById(id);
  const money = (n, c='USD') => `${c} ${Number(n||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`;
  const printDoc = (title, rows, watermark=true) => {
    const w=window.open('','_blank'); if(!w) { alert('Please allow pop-ups to export PDF.'); return; }
    const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${safe(title)}</title><style>body{font:15px Arial,sans-serif;color:#13211D;padding:36px}h1{color:#0A7A66}table{width:100%;border-collapse:collapse;margin:24px 0}td,th{padding:10px;border-bottom:1px solid #ddd;text-align:left}.total{font-size:20px;font-weight:bold;text-align:right}.wm{text-align:center;color:#88958f;border-top:1px solid #ddd;margin-top:50px;padding-top:12px;font-size:11px}@media print{button{display:none}}</style></head><body><h1>${safe(title)}</h1>${rows}${watermark?'<div class="wm">Generated by Worthly</div>':''}<script>window.onload=()=>window.print()<\/script></body></html>`); w.document.close();
  };
  const inv=$('invoice-form');
  if(inv){
    const items=$('invoice-items'); const total=()=>[...items.querySelectorAll('.invoice-line')].reduce((s,r)=>s+(Number(r.querySelector('.item-qty').value)||0)*(Number(r.querySelector('.item-rate').value)||0),0);
    const update=()=>{$('invoice-total').textContent=money(total(),$('invCurrency').value)};
    $('add-invoice-item').addEventListener('click',()=>{const r=document.createElement('div');r.className='fields invoice-line';r.innerHTML='<input class="item-desc" placeholder="Description"><input class="item-qty" type="number" min="1" value="1"><input class="item-rate" type="number" min="0" step="0.01" value="0">';items.append(r);r.addEventListener('input',update)});
    items.addEventListener('input',update); $('invCurrency').addEventListener('change',update);
    inv.addEventListener('submit',e=>{e.preventDefault();const rows=[...items.querySelectorAll('.invoice-line')].map(r=>`<tr><td>${r.querySelector('.item-desc').value}</td><td>${r.querySelector('.item-qty').value}</td><td>${money(r.querySelector('.item-rate').value,$('invCurrency').value)}</td><td>${money((Number(r.querySelector('.item-qty').value)||0)*(Number(r.querySelector('.item-rate').value)||0),$('invCurrency').value)}</td></tr>`).join('');const seller=$('seller').value,client=$('client').value;printDoc('Invoice '+$('invNo').value,`<p><b>From:</b> ${seller} · ${$('sellerEmail').value}</p><p><b>Bill to:</b> ${client} · ${$('clientEmail').value}</p><p>Invoice date: ${$('invDate').value} · Due: ${$('dueDate').value}</p><table><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>${rows}</table><p class="total">Total: ${money(total(),$('invCurrency').value)}</p><p>${$('invNotes').value}</p>`)});
  }
  const prop=$('proposal-form'); if(prop) prop.addEventListener('submit',e=>{e.preventDefault();printDoc('Project Proposal',`<p><b>Prepared by:</b> ${$('propName').value} · ${$('propEmail').value}</p><p><b>For:</b> ${$('propClient').value}</p><h2>${$('propTitle').value}</h2><h3>Project scope</h3><p>${$('propScope').value}</p><h3>Deliverables</h3><p>${$('propDeliverables').value}</p><p><b>Timeline:</b> ${$('propTimeline').value}</p><p class="total">Proposed price: ${money($('propPrice').value)}</p><h3>Terms</h3><p>${$('propTerms').value}</p>`)});
  const tracker=$('tracker-form'); if(tracker){const key='worthly-finance-v1';let entries=[];try{entries=JSON.parse(localStorage.getItem(key)||'[]')}catch{};const render=()=>{const month=new Date().toISOString().slice(0,7),xs=entries.filter(x=>(x.date||'').startsWith(month)),inc=xs.filter(x=>x.type==='income').reduce((s,x)=>s+x.amount,0),exp=xs.filter(x=>x.type==='expense').reduce((s,x)=>s+x.amount,0);$('income-total').textContent=money(inc);$('expense-total').textContent=money(exp);$('net-total').textContent=money(inc-exp);$('tracker-list').innerHTML=entries.slice().reverse().map((x,i)=>`<li>${x.date} · ${x.category} · ${x.type} · ${money(x.amount)} <button type="button" data-del="${entries.length-1-i}">×</button></li>`).join('')||'<li>No entries yet.</li>'};tracker.addEventListener('submit',e=>{e.preventDefault();entries.push({type:$('entryType').value,amount:Number($('entryAmount').value)||0,category:$('entryCategory').value,date:$('entryDate').value||new Date().toISOString().slice(0,10)});localStorage.setItem(key,JSON.stringify(entries));$('tracker-status').textContent='Saved on this device.';tracker.reset();render()});$('tracker-list').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(b){entries.splice(Number(b.dataset.del),1);localStorage.setItem(key,JSON.stringify(entries));render()}});render()}
})();
