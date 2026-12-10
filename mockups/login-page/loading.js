/* Logging you in: redesign concept, round 5 (10 Dec 2026). The overlay between the log in and the Reviews dashboard (loading.css).
   On the log in pages: window.ldCover(then) fades the Shiji navy and its edge light in over the page, then calls then (which
   opens dashboard.html?from=login).
   On the dashboard (this script as the first thing in <body>, with data-ld-dashboard): with ?from=login the same navy and light
   are there from the first paint, so the change of page doesn't show. Then: the cycle spins and closes with "Logging you in…"
   (3.3 s); "Welcome back, Gregor" stays (3.2 s) while the dashboard shows through, blurred; the overlay dissolves into it
   (2.2 s). "Redirect now", a click anywhere or Escape skips to the dashboard. With reduced motion nothing
   moves: the words change after 1 s and the overlay goes after 4 s. Screen readers hear both messages; the page under the
   overlay is inert until it goes, then focus moves to the dashboard's main content. Gregor Samsa is the mockup's signed-in user; the welcome uses the first name. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GLOW = '<div class="ld-glow" aria-hidden="true"><span></span><span></span><span></span><span></span></div>';
  var me = document.currentScript;

  window.ldCover = function (then) {
    var el = document.createElement('div');
    el.className = 'ld ld-cover';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="ld-veil"></div>' + GLOW;
    document.body.appendChild(el);
    if (reduce) { el.classList.add('ld-in'); then(); return; }
    void el.offsetWidth;
    el.classList.add('ld-in');
    setTimeout(then, 700);
  };

  if (!me || !me.hasAttribute('data-ld-dashboard')) return;
  if (!/[?&]from=login(?:&|$)/.test(location.search)) return;

  var NAME = 'Gregor';   /* the first name: shorter, and it fits in every language */
  var ov = document.createElement('div');
  ov.className = 'ld';
  ov.id = 'ldOverlay';
  ov.setAttribute('data-state', 'loading');
  ov.innerHTML = '<div class="ld-veil"></div>' + GLOW +
    '<div class="ld-center">' +
    '<div class="ld-stage" aria-hidden="true"><div class="ld-aura"></div>' +
    '<div class="ld-cycle"><div class="ld-track"></div><div class="ld-halo"><div class="ld-arc"></div></div><div class="ld-arc"></div></div>' +
    '<div class="ld-words">' +
    '<div class="ld-msg ld-msg-loading"><p class="ld-title">Logging you in…</p><p class="ld-sub">Taking you to Reviewpro Reputation</p></div>' +
    '<div class="ld-msg ld-msg-welcome"><p class="ld-title">Welcome back, ' + NAME + '</p><p class="ld-sub">Your Reviews Dashboard is ready</p></div>' +
    '</div></div>' +
    '<p class="ld-skip"><a href="dashboard.html" id="ldSkip">Redirect now</a></p>' +
    '</div>' +
    '<img class="ld-logo" src="reviewpro-reputation-logo-line-center-white.svg" alt="" aria-hidden="true" />' +
    '<p class="rp-visually-hidden" role="status" id="ldStatus">Logging you in</p>';
  document.body.insertBefore(ov, document.body.firstChild);

  var T = reduce ? { welcome: 1000, leave: 4000, clear: 0 } : { welcome: 3300, leave: 6500, clear: 2200 };
  var timers = [], phase = 'loading', held = [];
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function hold() {   /* the dashboard under the overlay takes no focus or clicks */
    if (phase === 'gone') return;
    Array.prototype.forEach.call(document.body.children, function (c) {
      if (c !== ov && c.tagName !== 'SCRIPT' && !c.hasAttribute('inert')) { c.setAttribute('inert', ''); held.push(c); }
    });
  }
  function welcome() {
    if (phase !== 'loading') return;
    phase = 'welcome';
    ov.setAttribute('data-state', 'welcome');
    document.getElementById('ldStatus').textContent = 'Welcome back, ' + NAME + '. Your Reviews Dashboard is ready.';
  }
  function leave() {
    if (phase === 'leaving' || phase === 'gone') return;
    if (phase === 'loading') welcome();
    phase = 'leaving';
    timers.forEach(clearTimeout);
    if (!T.clear) { gone(); return; }
    ov.setAttribute('data-state', 'leaving');
    setTimeout(gone, T.clear);
  }
  function gone() {
    phase = 'gone';
    ov.remove();
    held.forEach(function (c) { c.removeAttribute('inert'); });
    var main = document.getElementById('main-content');
    if (main) main.focus({ preventScroll: true });
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* file URLs in some browsers */ }
  }
  document.addEventListener('DOMContentLoaded', hold);
  window.addEventListener('load', hold);
  ov.querySelector('#ldSkip').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); leave(); });
  ov.addEventListener('click', leave);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && phase !== 'gone') leave(); });
  at(T.welcome, welcome);
  at(T.leave, leave);
})();
