/*
 * ReviewPro UI V2 · motion for charts (a proposal, NOT the current UI App library).
 * Loaded after shared.js in a page's -v2 copy: .kiro/scripts/make-v2.py copies it next to theme-v2.css and links it.
 * The CSS half of V2 motion (press, hover, menus, dialogs, drawers) is theme-v2.css § 6. Rules: design-system/v2/README.md.
 *
 * It also gives split donuts the library's rounded parts (roundDonuts below, V2-18): a static look that a stroke cannot
 * draw on its own, so it runs on every V2 page, with reduced motion and in Tweak too.
 *
 * Each chart draws itself once, when about a third of it is on screen (on load for the ones already in view):
 *   - donuts (an <svg> of concentric circles and texts; segments are circle[pathLength] with stroke-dasharray and
 *     stroke-dashoffset): the segments sweep round in order as one stroke, the first number counts up with the sweep,
 *     the other texts (the change) fade in;
 *   - line charts (svg.kit-chart): lines draw from left to right and filled areas are revealed at the same pace.
 * Never with prefers-reduced-motion, while Tweak is editing (html.dl-tweaking), when printing, or outside V2.
 * Nothing is saved into the page: strokes and fades run on the Web Animations API (no attribute, style or class is
 * written) and a counted number is put back exactly as it was written. No dependencies.
 */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  if (root.getAttribute('data-rp-version') !== 'v2') return;
  roundDonuts();   /* a static look, so also with reduced motion and in Tweak (see below) */
  if (typeof Element.prototype.animate !== 'function' || !window.IntersectionObserver) return;
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function tweaking() { return root.classList.contains('dl-tweaking') || !!doc.getElementById('dl-tweak-host'); }
  if ((reduce && reduce.matches) || tweaking()) return;

  var DONUT_MS = 900, LINE_MS = 1100, FADE_MS = 320, STAGGER_MS = 80, STEPS = 48;
  var EASE = bezier(0.33, 1, 0.68, 1);              /* charts: ease-out, quick start and a soft, readable landing */
  var UI_EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';    /* = --v2-ease-out in theme-v2.css */

  /* CSS cubic-bezier timing, as a function of progress 0..1 */
  function bezier(x1, y1, x2, y2) {
    function at(t, p1, p2) { return ((1 + 3 * p1 - 3 * p2) * t + (3 * p2 - 6 * p1)) * t * t + 3 * p1 * t; }
    function slope(t, p1, p2) { return 3 * (1 + 3 * p1 - 3 * p2) * t * t + 2 * (3 * p2 - 6 * p1) * t + 3 * p1; }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x, i, d, s;
      for (i = 0; i < 8; i++) {
        d = at(t, x1, x2) - x; s = slope(t, x1, x2);
        if (Math.abs(d) < 1e-6) break;
        if (Math.abs(s) < 1e-6) { t = -1; break; }
        t -= d / s;
      }
      if (!(t >= 0 && t <= 1) || Math.abs(at(t, x1, x2) - x) > 1e-4) {
        var lo = 0, hi = 1;
        for (i = 0, t = x; i < 40; i++) { d = at(t, x1, x2); if (Math.abs(d - x) < 1e-6) break; if (d < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      }
      return at(t, y1, y2);
    };
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function num(v) { return Math.round(v * 1000) / 1000; }

  /* ── Split donuts with rounded parts (Chart/KPI donut and Chart/Donut, v20: every part of a split has its four corners
     rounded, a quarter of the ring, 2.5px on the KPI donut's 10px ring, with 2px of the card between the parts, the same width
     all along). A page draws each part as one circle[pathLength] with square ends (each part 0.5 shorter and 0.25 later). This
     draws the part again as one filled shape on the same circle, the library's: the outer and inner arcs, both ends parallel to
     the radius 1px inside the boundary between two parts (so every cut is the same 2px, at the edge as in the middle; round 21,
     Laura: "the cut is not always the same"), the four corners rounded. The boundary is the middle of the page's own gap. The
     shapes carry data-dl-runtime, so Tweak never saves them; the page's circles stay the source (theme-v2.css hides them while
     shapes exist) and the shapes follow every change a page script makes to them. A part too short for its corners keeps square
     ends; one shorter than the gap is not drawn. ── */
  function roundDonuts() {
    var NS = 'http://www.w3.org/2000/svg', ATTRS = ['stroke-dasharray', 'stroke-dashoffset', 'style', 'class', 'transform'], GAP = 1;
    function parts(svg) {
      return [].filter.call(svg.querySelectorAll('circle[pathLength][stroke-dasharray]'), function (c) { return !c.hasAttribute('data-dl-runtime'); });
    }
    function concentric(svg) {
      var cs = svg.querySelectorAll('circle');
      if (!cs.length || svg.querySelector('polyline, polygon, line, rect, ellipse, image') || svg.querySelector('path:not(.v2-donut-band)')) return false;
      for (var i = 1; i < cs.length; i++) {
        for (var a = 0, at = ['cx', 'cy', 'r']; a < 3; a++) if (cs[i].getAttribute(at[a]) !== cs[0].getAttribute(at[a])) return false;
      }
      return true;
    }
    function xy(cx, cy, d, t) { return num(cx + d * Math.cos(t)) + ' ' + num(cy + d * Math.sin(t)); }
    /* the outline of a part from angle a0 to a1 (radians, clockwise from the circle's start): ends parallel to the radius, `GAP` inside
       a0 and a1, corners of radius rc (0: square ends); null when the part is shorter than its gap and corners */
    function sector(cx, cy, ro, ri, a0, a1, rc) {
      rc = Math.max(0, Math.min(rc, (ro - ri) / 2 - 0.01));
      var dO = ro - rc, dI = ri + rc, so = (GAP + rc) / dO, si = (GAP + rc) / dI;
      if (so >= 1 || si >= 1) return null;
      var t0o = a0 + Math.asin(so), t1o = a1 - Math.asin(so), t0i = a0 + Math.asin(si), t1i = a1 - Math.asin(si);
      if (t1o <= t0o + 1e-4 || t1i <= t0i + 1e-4) return null;
      var up = function (c, t) { return [c[0] + rc * Math.cos(t), c[1] + rc * Math.sin(t)]; };
      var c1o = [cx + dO * Math.cos(t1o), cy + dO * Math.sin(t1o)], c1i = [cx + dI * Math.cos(t1i), cy + dI * Math.sin(t1i)];
      var c0o = [cx + dO * Math.cos(t0o), cy + dO * Math.sin(t0o)], c0i = [cx + dI * Math.cos(t0i), cy + dI * Math.sin(t0i)];
      var A = function (r, big, sweep, pt) { return ' A' + num(r) + ' ' + num(r) + ' 0 ' + big + ' ' + sweep + ' ' + num(pt[0]) + ' ' + num(pt[1]); };
      var e1 = up(c1o, a1 + Math.PI / 2), e2 = up(c1i, a1 + Math.PI / 2), e3 = up(c0i, a0 - Math.PI / 2), e4 = up(c0o, a0 - Math.PI / 2);
      var d = 'M' + xy(cx, cy, ro, t0o) + A(ro, t1o - t0o > Math.PI ? 1 : 0, 1, [cx + ro * Math.cos(t1o), cy + ro * Math.sin(t1o)]);
      d += rc > 0 ? A(rc, 0, 1, e1) + ' L' + num(e2[0]) + ' ' + num(e2[1]) + A(rc, 0, 1, [cx + ri * Math.cos(t1i), cy + ri * Math.sin(t1i)])
        : ' L' + xy(cx, cy, ri, t1i);
      d += A(ri, t1i - t0i > Math.PI ? 1 : 0, 0, [cx + ri * Math.cos(t0i), cy + ri * Math.sin(t0i)]);
      d += rc > 0 ? A(rc, 0, 1, e3) + ' L' + num(e4[0]) + ' ' + num(e4[1]) + A(rc, 0, 1, [cx + ro * Math.cos(t0o), cy + ro * Math.sin(t0o)]) : '';
      return d + ' Z';
    }
    function draw(svg) {
      [].forEach.call(svg.querySelectorAll('.v2-donut-band'), function (b) { b.parentNode.removeChild(b); });
      var ps = parts(svg).filter(function (c) { return parseFloat(c.getAttribute('stroke-dasharray')) > 0; });
      if (ps.length < 2) return;
      var seg = ps.map(function (p) {
        var P = parseFloat(p.getAttribute('pathLength')), len = parseFloat(p.getAttribute('stroke-dasharray'));
        var start = -parseFloat(p.getAttribute('stroke-dashoffset') || '0');
        return { p: p, P: P, s: ((start % P) + P) % P, e: ((start % P) + P) % P + len };
      }).filter(function (x) { return x.P > 0 && !isNaN(x.s) && x.e > x.s; }).sort(function (x, y) { return x.s - y.s; });
      seg.forEach(function (x, i) {
        /* the boundaries: the middle of the page's gap to the next and the previous part (when they nearly touch) */
        var nx = seg[(i + 1) % seg.length], pv = seg[(i - 1 + seg.length) % seg.length], P = x.P;
        var gapN = (nx.s + (i + 1 === seg.length ? P : 0)) - x.e, gapP = x.s - (pv.e - (i === 0 ? P : 0));
        x.b1 = gapN >= 0 && gapN < P * 0.02 ? x.e + gapN / 2 : x.e;
        x.b0 = gapP >= 0 && gapP < P * 0.02 ? x.s - gapP / 2 : x.s;
      });
      seg.forEach(function (x) {
        var p = x.p, cs = getComputedStyle(p), w = parseFloat(cs.strokeWidth), r = parseFloat(cs.r);
        if (!(w > 0 && r > 0)) return;
        var cx = parseFloat(p.getAttribute('cx')) || 0, cy = parseFloat(p.getAttribute('cy')) || 0;
        var colour = p.style.getPropertyValue('stroke') || p.getAttribute('stroke') || cs.stroke;
        var a0 = x.b0 / x.P * 2 * Math.PI, a1 = x.b1 / x.P * 2 * Math.PI, ro = r + w / 2, ri = r - w / 2;
        var d = sector(cx, cy, ro, ri, a0, a1, w / 4) || sector(cx, cy, ro, ri, a0, a1, 0);
        if (!d) return;
        var e = doc.createElementNS(NS, 'path');
        if (p.hasAttribute('transform')) e.setAttribute('transform', p.getAttribute('transform'));
        e.setAttribute('class', 'v2-donut-band');
        e.setAttribute('data-dl-runtime', '');
        e.setAttribute('aria-hidden', 'true');
        e.setAttribute('d', d);
        e.setAttribute('style', 'fill: ' + colour + '; stroke: none');
        p.parentNode.insertBefore(e, p.nextSibling);
      });
    }
    var donuts = [].filter.call(doc.querySelectorAll('svg'), function (svg) {
      return !svg.closest('#dl-tweak-host, [data-dl-runtime]') && concentric(svg) && parts(svg).length > 0;
    });
    donuts.forEach(draw);
    if (!donuts.length || !window.MutationObserver) return;
    var follow = new MutationObserver(function (list) {
      var dirty = [];
      list.forEach(function (m) { var s = m.target.ownerSVGElement; if (s && dirty.indexOf(s) < 0) dirty.push(s); });
      dirty.forEach(draw);
    });
    donuts.forEach(function (svg) { parts(svg).forEach(function (p) { follow.observe(p, { attributes: true, attributeFilter: ATTRS }); }); });
  }

  /* A number written in a <text> ("88.1%", "157", "1,204") that can count up from zero and be put back exactly */
  var NUMBER = /^(\D*?)([-+\u2212]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(\D*)$/;
  function counter(el) {
    if (el.childNodes.length !== 1 || el.firstChild.nodeType !== 3) return null;
    var node = el.firstChild, original = node.nodeValue, core = original.trim(), m = NUMBER.exec(core);
    if (!m) return null;
    var value = parseFloat(m[3].replace(/,/g, '') + (m[4] ? '.' + m[4] : ''));
    if (!(value > 0)) return null;
    var pre = original.slice(0, original.indexOf(core)), post = original.slice(original.indexOf(core) + core.length);
    var places = m[4] ? m[4].length : 0, grouped = m[3].indexOf(',') >= 0;
    return {
      show: function (p) {
        var v = value * p;
        var s = grouped ? v.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places }) : v.toFixed(places);
        node.nodeValue = pre + m[1] + m[2] + s + m[5] + post;
      },
      restore: function () { node.nodeValue = original; }
    };
  }

  /* ── what each chart animates: a list of { el, frames, timing } plus counters driven by the same eased clock ── */
  function isDonut(svg) {
    var circles = svg.querySelectorAll('circle');
    if (!circles.length || !svg.querySelector('text') || svg.querySelector('path:not(.v2-donut-band), polyline, polygon, line, rect, ellipse, image')) return false;
    for (var i = 1; i < circles.length; i++) {
      for (var a = 0, at = ['cx', 'cy', 'r']; a < 3; a++) if (circles[i].getAttribute(at[a]) !== circles[0].getAttribute(at[a])) return false;
    }
    return true;
  }
  function donut(svg) {
    var parts = [], counters = [], segs = [], total = 0;
    [].forEach.call(svg.querySelectorAll('circle[pathLength][stroke-dasharray]'), function (c) {
      var P = parseFloat(c.getAttribute('pathLength')), len = parseFloat(c.getAttribute('stroke-dasharray'));
      var start = -parseFloat(c.getAttribute('stroke-dashoffset') || '0');
      if (!(P > 0) || !(len > 0) || isNaN(start)) return;
      start = ((start % P) + P) % P;
      segs.push({ el: c, P: P, len: len, start: start });
      total = Math.max(total, start + len);
    });
    segs.forEach(function (s) {   /* one continuous sweep: each segment grows only while the sweep crosses it */
      var frames = [];
      for (var k = 0; k <= STEPS; k++) {
        var shown = clamp(EASE(k / STEPS) * total - s.start, 0, s.len);
        frames.push({ offset: k / STEPS, strokeDasharray: num(shown) + ' ' + s.P, opacity: shown > 0 ? 1 : 0 });
      }
      parts.push({ el: s.el, frames: frames, timing: { duration: DONUT_MS, fill: 'backwards' } });
    });
    var texts = svg.querySelectorAll('text');
    [].forEach.call(texts, function (t, i) {
      var c = i === 0 && segs.length ? counter(t) : null;
      if (c) {
        counters.push(c);
        parts.push({ el: t, frames: [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1 }], timing: { duration: DONUT_MS, fill: 'backwards' } });
      } else if (i > 0) {
        parts.push({ el: t, frames: [{ opacity: 0 }, { opacity: 1 }], timing: { duration: FADE_MS, delay: DONUT_MS * 0.45, easing: UI_EASE, fill: 'backwards' } });
      }
    });
    /* a split donut drawn by roundDonuts: the page's circles sweep (class v2-donut-sweeping shows them), then the rounded parts are back */
    return { parts: parts, counters: counters, duration: DONUT_MS, split: !!svg.querySelector('.v2-donut-band') };
  }
  function lineChart(svg) {
    var parts = [], lines = [], areas = [], x0 = Infinity, x1 = -Infinity;
    [].forEach.call(svg.querySelectorAll('polyline, path'), function (el) {
      var cs = getComputedStyle(el), box;
      try { box = el.getBBox(); } catch (e) { return; }
      if (!(box.width > 0)) return;
      if (cs.fill === 'none' && cs.stroke !== 'none') lines.push({ el: el, box: box, dashed: cs.strokeDasharray && cs.strokeDasharray !== 'none' });
      else if (cs.fill !== 'none') areas.push({ el: el, box: box });
      else return;
      x0 = Math.min(x0, box.x); x1 = Math.max(x1, box.x + box.width);
    });
    if (!(x1 > x0)) return null;
    function xAt(k) { return x0 + EASE(k / STEPS) * (x1 - x0); }
    function reveal(item) {   /* clip from the right, keeping pace with the lines */
      var frames = [], bx = item.box.x, bw = item.box.width;
      for (var k = 0; k <= STEPS; k++) frames.push({ offset: k / STEPS, clipPath: 'inset(0 ' + num((1 - clamp((xAt(k) - bx) / bw, 0, 1)) * 100) + '% 0 0)' });
      parts.push({ el: item.el, frames: frames, timing: { duration: LINE_MS, fill: 'backwards' } });
    }
    areas.forEach(reveal);
    lines.forEach(function (item) {
      if (item.dashed) return reveal(item);
      var el = item.el, L = el.getTotalLength(), pts = [], i, k;
      if (!(L > 0)) return;
      if (el.points && el.points.numberOfItems > 1) {
        for (i = 0; i < el.points.numberOfItems; i++) { var p = el.points.getItem(i); pts.push({ x: p.x, y: p.y }); }
      } else {
        for (i = 0; i <= 200; i++) { var q = el.getPointAtLength(L * i / 200); pts.push({ x: q.x, y: q.y }); }
      }
      var cum = [0];
      for (i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      var sum = cum[cum.length - 1] || 1, rising = pts.every(function (p, j) { return !j || p.x >= pts[j - 1].x; });
      function drawnAt(x, k) {   /* length of line left of x (time series), or plain length progress otherwise */
        if (!rising) return EASE(k / STEPS) * sum;
        if (x <= pts[0].x) return 0;
        if (x >= pts[pts.length - 1].x) return sum;
        var lo = 0, hi = pts.length - 1;
        while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (pts[mid].x <= x) lo = mid; else hi = mid; }
        var w = pts[hi].x - pts[lo].x, f = w > 0 ? (x - pts[lo].x) / w : 1;
        return cum[lo] + f * (cum[hi] - cum[lo]);
      }
      var frames = [];
      for (k = 0; k <= STEPS; k++) {
        var d = clamp(drawnAt(xAt(k), k) * L / sum, 0, L);
        frames.push({ offset: k / STEPS, strokeDasharray: num(L) + ' ' + num(L), strokeDashoffset: num(L - d), opacity: d > 0.5 ? 1 : 0 });
      }
      parts.push({ el: el, frames: frames, timing: { duration: LINE_MS, fill: 'backwards' } });
    });
    return parts.length ? { parts: parts, counters: [], duration: LINE_MS } : null;
  }

  /* ── a chart: armed (held at its first frame, before it shows), then played once, or stopped (final state) ── */
  function chart(el, plan) {
    var anims = null, raf = 0, played = false, over = false;
    var c = {
      el: el,
      arm: function () {
        if (anims || over) return;
        if (plan.split) el.classList.add('v2-donut-sweeping');
        anims = plan.parts.map(function (p) { var a = p.el.animate(p.frames, p.timing); a.pause(); return a; });
      },
      play: function (delay) {
        if (over || played) return;
        played = true;
        c.arm();
        anims.forEach(function (a) { a.effect.updateTiming({ delay: (a.effect.getTiming().delay || 0) + delay }); a.play(); });
        Promise.all(anims.map(function (a) { return a.finished; })).then(c.stop, function () { /* stopped early */ });
        if (!plan.counters.length) return;
        var t0 = performance.now() + delay;
        (function frame(now) {
          if (over) return;
          var x = (now - t0) / plan.duration;
          if (x >= 1) { plan.counters.forEach(function (n) { n.restore(); }); return; }
          plan.counters.forEach(function (n) { n.show(EASE(clamp(x, 0, 1))); });
          raf = requestAnimationFrame(frame);
        })(performance.now());
      },
      stop: function () {
        if (over) return;
        over = true;
        if (plan.split) el.classList.remove('v2-donut-sweeping');
        cancelAnimationFrame(raf);
        (anims || []).forEach(function (a) { a.cancel(); });
        plan.counters.forEach(function (n) { n.restore(); });
      }
    };
    return c;
  }

  var charts = [];
  [].forEach.call(doc.querySelectorAll('svg'), function (svg) {
    if (svg.closest('#dl-tweak-host, [data-dl-runtime]')) return;
    try {
      var plan = isDonut(svg) ? donut(svg) : svg.classList.contains('kit-chart') ? lineChart(svg) : null;
      if (plan && plan.parts.length) charts.push(chart(svg, plan));
    } catch (e) { /* a chart we cannot read stays as it is */ }
  });
  if (!charts.length) return;
  function find(el) { for (var i = 0; i < charts.length; i++) if (charts[i].el === el) return charts[i]; return null; }
  function onScreen(r) { return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; }

  var play = new IntersectionObserver(function (entries) {
    entries.filter(function (e) {
      return e.isIntersecting && (e.intersectionRatio >= 0.35 || e.intersectionRect.height >= innerHeight * 0.35);
    }).map(function (e) { return e.target; }).sort(function (a, b) {
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    }).forEach(function (el, i) { play.unobserve(el); var c = find(el); if (c) c.play(i * STAGGER_MS); });
  }, { threshold: [0, 0.1, 0.2, 0.35, 0.5] });
  var arm = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      arm.unobserve(e.target);
      var c = find(e.target);
      if (!c) return;
      if (onScreen(e.boundingClientRect)) { c.stop(); return; }   /* it already showed drawn (a tab, a fast scroll): leave it */
      c.arm();
      play.observe(e.target);
    });
  }, { rootMargin: '25% 0px 25% 0px' });
  /* The version switch (shared.js, key rp-version-scroll) puts the scroll position back just after load. Judge what is
     near the view at that position, and start watching once it is back, so no chart draws unseen or is skipped. */
  var restoreY = null;
  try { var saved = sessionStorage.getItem('rp-version-scroll'); if (saved !== null && saved !== '' && !isNaN(+saved)) restoreY = +saved; } catch (e) { /* storage off */ }
  var dy = restoreY === null ? 0 : restoreY - scrollY, near = [], far = [];
  charts.forEach(function (c) {   /* the ones in view or near it (above or below) are held empty before the first paint */
    var r = c.el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom - dy > -innerHeight * 0.25 && r.top - dy < innerHeight * 1.25) { c.arm(); near.push(c); }
    else far.push(c);
  });
  function start() {
    near.forEach(function (c) { play.observe(c.el); });
    far.forEach(function (c) { arm.observe(c.el); });
  }
  if (Math.abs(dy) < 1) start();
  else {
    var started = false, go = function () { if (started) return; started = true; removeEventListener('scroll', go); start(); };
    addEventListener('scroll', go, { passive: true });
    setTimeout(go, 600);
  }

  function stopAll() {
    play.disconnect(); arm.disconnect(); watch.disconnect();
    charts.forEach(function (c) { c.stop(); });
  }
  var watch = new MutationObserver(function () { if (tweaking()) stopAll(); });   /* Tweak opened or editing */
  watch.observe(root, { attributes: true, attributeFilter: ['class'], childList: true });
  if (doc.body) watch.observe(doc.body, { childList: true });
  if (reduce) {
    var onReduce = function () { if (reduce.matches) stopAll(); };
    if (reduce.addEventListener) reduce.addEventListener('change', onReduce); else if (reduce.addListener) reduce.addListener(onReduce);
  }
  window.addEventListener('beforeprint', stopAll);
  window.rpMotionStop = stopAll;   /* screenshot tools: call it to show every chart in its final state */
})();
