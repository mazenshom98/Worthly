/* Worthly home page: scroll-reveal, count-up numbers and a looping demo rate. No libraries. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els = [].slice.call(document.querySelectorAll('.reveal'));
  function show(e) { e.classList.add('in'); }
  function count(el) {
    var to = +el.getAttribute('data-count') || 0;
    if (reduce || !to) { el.textContent = to; return; }
    var t0 = null, dur = 1400;
    function step(t) { if (t0 === null) t0 = t; var p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach(show);
    [].forEach.call(document.querySelectorAll('[data-count]:not([data-loop])'), function (e) { e.textContent = e.getAttribute('data-count'); });
  } else {
    document.documentElement.classList.add('js-anim');
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (x) {
        if (!x.isIntersecting) return;
        show(x.target); io.unobserve(x.target);
        [].forEach.call(x.target.querySelectorAll('[data-count]:not([data-loop])'), count);
        if (x.target.hasAttribute('data-count') && !x.target.hasAttribute('data-loop')) count(x.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (e) { io.observe(e); });
  }
  // hero demo: the hourly rate gently changes so the card feels alive
  var live = document.querySelector('[data-loop]');
  if (live && !reduce) {
    var vals = [42, 55, 48, 63, 51], i = 0, cur = 42;
    setInterval(function () {
      i = (i + 1) % vals.length; var from = cur, to = vals[i], t0 = null;
      function step(t) { if (t0 === null) t0 = t; var p = Math.min(1, (t - t0) / 700); cur = Math.round(from + (to - from) * p); live.textContent = cur; if (p < 1) requestAnimationFrame(step); }
      requestAnimationFrame(step);
    }, 2600);
  }
})();
