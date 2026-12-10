/* Log in to Reviewpro: redesign concept, round 6 (10 Dec 2026). Draws what every step shares: the top bar (the one-line logo and
   the language), the Marketing carousel, the cookie notice and the footer. Everything that is marketing lives in the carousel, Request a demo too. Then runs the flow, which stays today's:
   1 index.html, the email. Any value works in this mockup. Next goes to step 2, except an account that logs in through its
     company (SSO; try anything @azurebay.com): it skips the password and goes to its company's login page, then back.
   2 password.html, the password, already filled in with a random one (Show password reveals it). Log in: the Shiji navy and
     its light fade in over the page and the Reviews dashboard opens under them (dashboard.html?from=login, loading.js).
   3 forgot.html, the email for the reset link, then 4 sent.html.
   5 reset.html, the new password, which the product opens from the link in the email. In this mockup Send again on step 4
     opens it (a stand-in for the email). Save password goes back to step 2 with "Password saved".
   The cookie notice: the library's Dialog in the bottom right corner, over a backdrop, the first time the page is ever opened,
   until the user picks Reject all or Accept all (both on the first screen, the same size). Mockup only: a click on the Shiji
   logo in the footer shows it again. Get the app (App Store and Google Play) sits under steps 1 and 2 on phones and tablets.
   The carousel: 5 slides with shijigroup.com's own content (December 2026), as Marketing would fill it, the last one Request a
   demo. A slide changes every 7 s; the green bar of the current dot shows the time left. There is no Pause button: the slides
   hold while the pointer is over them, stop turning for good once the user takes over (an arrow, a dot, or keyboard focus in
   the carousel, as the WAI-ARIA carousel pattern), and never move by themselves with reduced motion (WCAG 2.2.2). Each slide is a group with "n of 5" in its name;
   hidden slides are inert. The report's figures count up when their slide comes in (screen readers get the final value). */
(function () {
  'use strict';
  var SITE = 'https://www.shijigroup.com';
  var HELP = 'reviewpro.accountmanagement@shijigroup.com';   /* Need help? in the footer opens the default email app */
  var DASHBOARD = 'dashboard.html?from=login';
  /* Placeholder: today's dialog links the product's own cookie policy, whose address this mockup doesn't have. Shiji's privacy
     policy has a Cookies section. */
  var COOKIE_POLICY = SITE + '/legal/privacy-policy';
  var COOKIE_KEY = 'lg-cookies';
  var APPS = { ios: 'https://apps.apple.com/app/shiji-reviewpro/id1097761493', android: 'https://play.google.com/store/apps/details?id=com.reviewpro.rp3' };
  var RING = '<div class="lg-ring" aria-hidden="true"><img class="lg-ring-cycle" src="shiji-cycle.svg" alt="" /><div class="lg-ring-arc"></div>' +
    '<div class="lg-ring-core"><span class="lg-ring-dots"></span><span>Shiji<br />Platform</span></div>' +
    '<span class="lg-chip lg-chip-meridian">Meridian Experiences</span><span class="lg-chip lg-chip-reviewpro">Reviewpro Reputation</span>' +
    '<span class="lg-chip lg-chip-iceportal">Iceportal Content</span><span class="lg-chip lg-chip-daylight">Daylight PMS</span>' +
    '<span class="lg-chip lg-chip-horizon">Horizon Distribution</span></div>';
  var SLIDES = [
    { bg: 'day', kicker: 'Shiji',
      title: '<span class="lg-title-green">The best hotels run on Shiji – <strong>day and night</strong></span>',
      text: 'Our integrated product portfolio powers enterprise and independent hotels around the world. We connect operations, guest experience, and data in one secure, scalable ecosystem that helps hotels run smarter, 24/7.',
      cta: 'Explore all our products', href: SITE + '/products', art: RING },
    { bg: 'report', kicker: 'Out now',
      title: 'The Q3 2026 Guest Experience <em>Benchmark Report</em>',
      text: 'What are your guests really saying? The latest guest satisfaction trends and hospitality benchmarks, from 2.1 million reviews.',
      stats: [[86.4, '', '%', 'Average GRI™ in Europe'], [2.3, '+', '', 'Points since Q2'], [71, '', '%', 'Reviews answered']],
      cta: 'Download the report', href: 'https://insights.shijigroup.com/guest-experience-benchmark/' },
    { bg: 'reviewpro', kicker: 'Reviewpro Reputation',
      title: 'Next-gen <em>guest surveys</em>',
      text: 'Stop guessing and start listening at any stage of the journey.',
      cta: 'Explore the new surveys', href: SITE + '/reviewpro-reputation/features',
      art: '<img class="lg-art-ui" src="shiji-reviewpro-ui.webp" alt="Reviewpro Reputation screens: a survey score and its results" />' },
    { bg: 'press', kicker: 'Press release', small: true,
      title: 'Radisson Blu Resort modernizes operations with Shiji Infrasys POS and <em>Reviewpro Reputation</em>',
      cta: 'Read the press release', href: SITE + '/press-news/radisson-blu-resort-modernizes-operations-with-shiji-infrasys-pos-and-reviewpro-reputation',
      art: '<div class="lg-art"><img class="lg-frame" src="shiji-resort-pool.jpg" alt="A resort pool between palm trees and sun loungers" /></div>' },
    { bg: 'contact', large: true, kicker: 'New to Reviewpro?',
      title: '<span class="lg-title-green">Ready to transform your hospitality business?</span> <strong>Get in touch with our team today</strong>',
      cta: 'Request a demo', href: SITE + '/contact',
      art: '<div class="lg-ring lg-ring-solo" aria-hidden="true"><img class="lg-ring-cycle" src="shiji-cycle.svg" alt="" /><div class="lg-ring-arc"></div></div>' },
  ];
  var LANGS = ['English', 'Deutsch', 'Español', 'Français', 'Italiano', 'Português', '日本語', '中文'];
  var SSO = /@azurebay\.com$/i;
  var DUR = 7000;
  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)');

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function param(name) { var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : ''; }
  var NEW_TAB = '<span class="rp-visually-hidden"> (opens in a new tab)</span>';
  function ext(href, label, cls) {
    return '<a class="lg-pill ' + cls + '" href="' + href + '" target="_blank" rel="noopener">' + label + NEW_TAB + '</a>';
  }
  function fmt(v, dec, pre, suf) { return pre + v.toFixed(dec) + suf; }

  function nav() {
    var opts = LANGS.map(function (l, i) {
      return '<button type="button" class="rp-menu-item' + (i ? '' : ' rp-menu-item-selected') + '" role="option" aria-selected="' + (i ? 'false' : 'true') + '">' + l + '</button>'; }).join('');
    return '<header class="lg-nav"><img class="lg-logo" src="reviewpro-reputation-logo-line-white.svg" alt="Shiji Reviewpro Reputation" />' +
      '<div class="lg-nav-end">' +
      '<div class="rp-select rp-select-inline" id="lgLanguage"><button type="button" class="rp-field-box rp-select-trigger" aria-haspopup="listbox" aria-expanded="false" aria-label="Language">' +
      '<span class="rp-icon rp-icon-globe"></span><span class="rp-select-value">English</span></button><div class="rp-menu" role="listbox">' + opts + '</div></div>' +
      '</div></header>';
  }

  function stats(list) {
    return '<div class="lg-stats">' + list.map(function (s) {
      var dec = String(s[0]).indexOf('.') > -1 ? String(s[0]).split('.')[1].length : 0, final = fmt(s[0], dec, s[1], s[2]);
      return '<div class="lg-stat"><strong><span class="rp-visually-hidden">' + final + '</span><span aria-hidden="true" data-lg-count="' + s[0] +
        '" data-lg-dec="' + dec + '" data-lg-pre="' + esc(s[1]) + '" data-lg-suf="' + esc(s[2]) + '">' + final + '</span></strong>' +
        '<span class="lg-stat-label">' + s[3] + '</span></div>';
    }).join('') + '</div>';
  }

  function promo() {
    var n = SLIDES.length;
    var slides = SLIDES.map(function (s, i) {
      return '<div class="lg-slide lg-bg-' + s.bg + (i ? '' : ' lg-slide-active') + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of ' + n + '"' + (i ? ' inert' : '') + '>' +
        '<div class="lg-slide-body">' + (s.kicker ? '<span class="lg-kicker">' + s.kicker + '</span>' : '') +
        '<h2 class="lg-title' + (s.small ? ' lg-title-sm' : s.large ? ' lg-title-lg' : '') + '">' + s.title + '</h2>' + (s.text ? '<p class="lg-text">' + s.text + '</p>' : '') +
        (s.stats ? stats(s.stats) : '') + ext(s.href, s.cta, 'lg-pill-green') + '</div>' + (s.art || '') + '</div>';
    }).join('');
    var dots = SLIDES.map(function (s, i) {
      return '<button type="button" class="lg-dot" aria-label="Show slide ' + (i + 1) + ' of ' + n + '"' + (i ? '' : ' aria-current="true"') + '></button>'; }).join('');
    return '<section class="lg-promo" aria-roledescription="carousel" aria-label="News from Shiji" data-state="playing">' +
      '<div class="lg-slides" id="lgSlides" aria-live="off">' + slides + '</div>' +
      '<div class="lg-controls" role="group" aria-label="Slides">' +
      '<div class="lg-dots">' + dots + '</div>' +
      '<div class="lg-arrows">' +
      '<button type="button" class="lg-round" id="lgPrev" aria-label="Previous slide" aria-controls="lgSlides"><span class="rp-icon rp-icon-chevron-left"></span></button>' +
      '<button type="button" class="lg-round" id="lgNext" aria-label="Next slide" aria-controls="lgSlides"><span class="rp-icon rp-icon-chevron-right"></span></button>' +
      '</div></div></section>';
  }

  function footer() {
    return '<footer class="lg-footer"><span class="lg-footer-copy">© 2026 Shiji Information Technology Spain, S.A.</span>' +
      '<div class="lg-footer-end"><nav aria-label="Help and legal">' +
      '<a href="mailto:' + HELP + '?subject=' + encodeURIComponent('Help with logging in to Reviewpro') + '">Need help?<span class="rp-visually-hidden"> Email Reviewpro account management</span></a>' +
      '<a href="' + SITE + '/legal/legal-notice" target="_blank" rel="noopener">Legal notice' + NEW_TAB + '</a>' +
      '<a href="' + SITE + '/legal/terms-and-conditions" target="_blank" rel="noopener">Terms and conditions' + NEW_TAB + '</a>' +
      '<a href="' + SITE + '/legal/privacy-policy" target="_blank" rel="noopener">Privacy policy' + NEW_TAB + '</a></nav>' +
      '<img class="lg-footer-logo" src="shiji-logo-white.svg" alt="Shiji" /></div></footer>';
  }

  /* The cookie notice: the library's Dialog (xs) in the bottom right corner, over its backdrop (rp-dialog-overlay, data-rp-static:
     a click on the backdrop or Escape doesn't close it, a choice does). Accept all is the main button and Reject all the default
     one, the same size, side by side on the first screen. The dialog itself takes the focus, so screen readers read its title and
     text first; the focus goes back to the form after the choice. The choice is kept in the browser, so it shows once. */
  function cookieChoice(v) {
    try { if (v) localStorage.setItem(COOKIE_KEY, v); return localStorage.getItem(COOKIE_KEY) || ''; } catch (e) { return v || ''; }
  }
  function cookiesHtml() {
    return '<div class="rp-dialog-overlay lg-cookies" id="lgCookies" data-rp-static>' +
      '<div class="rp-dialog rp-dialog-max-width-xs" role="dialog" aria-modal="true" aria-labelledby="lgCookiesTitle" aria-describedby="lgCookiesText" tabindex="-1">' +
      '<div class="rp-dialog-title"><h2 class="rp-dialog-title-label" id="lgCookiesTitle">Cookies</h2></div>' +
      '<div class="rp-dialog-content"><p id="lgCookiesText">We use cookies to improve your experience, save your content and analyse how Reviewpro is used. ' +
      '<a class="rp-link" href="' + COOKIE_POLICY + '" target="_blank" rel="noopener">Read the cookie policy' + NEW_TAB + '</a></p></div>' +
      '<div class="rp-dialog-actions">' +
      '<button type="button" class="rp-default-button rp-default-button-size-small" data-lg-cookies="rejected">Reject all</button>' +
      '<button type="button" class="rp-main-button rp-main-button-size-small" data-lg-cookies="accepted">Accept all</button>' +
      '</div></div></div>';
  }
  function cookies(root, panel) {
    root.insertAdjacentHTML('beforeend', cookiesHtml());
    var box = root.querySelector('#lgCookies'), paper = box.querySelector('.rp-dialog');
    var page = [].filter.call(root.children, function (c) { return c !== box; });   /* the top bar, the stage, the footer */
    function open() {
      if (box.classList.contains('open')) return;
      var back = panel.querySelector('input:not([type="hidden"]):not([hidden])') || panel.querySelector('a[href], button');
      page.forEach(function (c) { c.setAttribute('inert', ''); });   /* under the backdrop: no focus, no clicks, not read */
      window.rpOpen(box, back);
      setTimeout(function () { paper.focus(); }, 0);   /* after the kit has focused the first control */
    }
    box.querySelectorAll('[data-lg-cookies]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        cookieChoice(btn.getAttribute('data-lg-cookies'));
        page.forEach(function (c) { c.removeAttribute('inert'); });
        window.rpClose(box);
      });
    });
    /* Mockup only: the Shiji logo in the footer shows the notice again (the product shows it once) */
    root.querySelector('.lg-footer-logo').addEventListener('click', open);
    if (!cookieChoice()) setTimeout(open, 600);
  }

  /* Get the app: the official badges, under the log in steps; login.css shows it on phones and tablets only */
  function apps() {
    return '<div class="lg-apps"><p class="lg-apps-title">Get the Reviewpro app</p>' +
      '<p class="lg-apps-text">Guest feedback and alerts, wherever you are</p><div class="lg-apps-badges">' +
      '<a href="' + APPS.ios + '" target="_blank" rel="noopener"><img src="badge-app-store.svg" alt="Download on the App Store" width="120" height="40" /><span class="rp-visually-hidden"> (opens in a new tab)</span></a>' +
      '<a href="' + APPS.android + '" target="_blank" rel="noopener"><img src="badge-google-play.svg" alt="Get it on Google Play" width="135" height="40" /><span class="rp-visually-hidden"> (opens in a new tab)</span></a>' +
      '</div></div>';
  }

  /* The report's figures: from 0 to their value in 1.1 s, after their tile has risen in */
  function countUp(slide) {
    if (REDUCE.matches) return;
    slide.querySelectorAll('[data-lg-count]').forEach(function (el, k) {
      var to = parseFloat(el.getAttribute('data-lg-count')), dec = +el.getAttribute('data-lg-dec');
      var pre = el.getAttribute('data-lg-pre'), suf = el.getAttribute('data-lg-suf'), t0 = null, wait = 320 + k * 80, dur = 1100;
      el.textContent = fmt(0, dec, pre, suf);
      function frame(now) {
        if (t0 === null) t0 = now;
        var p = Math.min(1, Math.max(0, (now - t0 - wait) / dur)), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(to * e, dec, pre, suf);
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  function carousel(root) {
    var slides = root.querySelectorAll('.lg-slide'), dots = root.querySelectorAll('.lg-dot'), live = root.querySelector('#lgSlides');
    var i = 0, timer = null, started = 0, left = DUR, held = false;
    var stopped = REDUCE.matches;   /* reduced motion: the slides never turn by themselves */
    function state() { root.setAttribute('data-state', stopped ? 'stopped' : held ? 'held' : 'playing'); }
    function run() {
      clearTimeout(timer); timer = null; state();
      if (stopped || held) return;
      started = Date.now();
      timer = setTimeout(function () { show(i + 1, false); }, left);
    }
    function show(k, fromUser) {
      i = (k + slides.length) % slides.length;
      slides.forEach(function (s, j) {
        var on = j === i;
        s.classList.toggle('lg-slide-active', on);
        if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
      });
      dots.forEach(function (d, j) { if (j === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      live.setAttribute('aria-live', fromUser ? 'polite' : 'off');
      countUp(slides[i]);
      left = DUR;
      run();
    }
    function hold(on) {
      if (on === held) return;
      if (on && timer) left = Math.max(0, left - (Date.now() - started));
      held = on;
      run();
    }
    function stop() { if (!stopped) { stopped = true; run(); } }   /* the user took over: no more turning by itself */
    root.querySelector('#lgPrev').addEventListener('click', function () { stop(); show(i - 1, true); });
    root.querySelector('#lgNext').addEventListener('click', function () { stop(); show(i + 1, true); });
    dots.forEach(function (d, j) { d.addEventListener('click', function () { stop(); show(j, true); }); });
    root.addEventListener('mouseenter', function () { hold(true); });
    root.addEventListener('mouseleave', function () { hold(false); });
    root.addEventListener('focusin', stop);
    run();
  }

  function fieldError(field, msg) {
    var helper = field.querySelector('.rp-field-helper'), input = field.querySelector('input');
    field.classList.toggle('rp-text-field-error', !!msg);
    helper.textContent = msg || '';
    helper.hidden = !msg;
    if (msg) { input.setAttribute('aria-invalid', 'true'); input.focus(); } else input.removeAttribute('aria-invalid');
  }

  function busy(btn, on, label) {
    btn.disabled = on;
    btn.classList.toggle(btn.classList.contains('rp-default-button') ? 'rp-default-button-disabled' : 'rp-main-button-disabled', on);
    if (on) { btn.dataset.label = btn.textContent; btn.innerHTML = '<span class="rp-loader rp-loader-size-24" aria-hidden="true"></span>' + esc(label); }
    else btn.textContent = btn.dataset.label;
  }

  function withEmail(root, email) {
    root.querySelectorAll('[data-lg-email]').forEach(function (el) { el.textContent = email; });
    root.querySelectorAll('[data-lg-email-link]').forEach(function (a) {
      a.href = a.getAttribute('href').split('?')[0] + (email ? '?email=' + encodeURIComponent(email) : '');
    });
  }

  /* Logged in: the navy and its light fade in over the page (loading.js), then the dashboard opens under the same look */
  function toDashboard() {
    if (window.ldCover) window.ldCover(function () { location.href = DASHBOARD; });
    else location.href = DASHBOARD;
  }

  /* Show password: each eye button reveals the field it sits in */
  function eyes(form) {
    form.querySelectorAll('[data-lg-eye]').forEach(function (eye) {
      var input = eye.closest('.rp-field-box').querySelector('input');
      eye.addEventListener('click', function () {
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        eye.setAttribute('aria-pressed', show ? 'true' : 'false');
        eye.querySelector('.rp-icon').className = 'rp-icon ' + (show ? 'rp-icon-eye-off' : 'rp-icon-eye');
        input.focus();
      });
    });
  }

  /* The new password's requirements, checked as the user types. Before a first Save they are "not yet" (an empty circle), never
     red; after a Save that fails, the missing ones turn red with a cross. Icon and words carry the state, not the colour alone. */
  var RULES = { length: function (v) { return v.length >= 8; }, upper: function (v) { return /[A-Z]/.test(v); },
    lower: function (v) { return /[a-z]/.test(v); }, number: function (v) { return /[0-9]/.test(v); }, special: function (v) { return /[^A-Za-z0-9]/.test(v); } };
  var STRENGTH = { weak: ['Weak', 25], fair: ['Fair', 50], good: ['Good', 75], strong: ['Strong', 100] };
  function requirements(form, input) {
    var items = [].slice.call(form.querySelectorAll('[data-lg-rule]')), meter = form.querySelector('.lg-strength');
    var value = meter.querySelector('.rp-progress-bar-value'), word = meter.querySelector('[data-lg-level]'), tried = false;
    function check() {
      var v = input.value, met = 0;
      items.forEach(function (li) {
        var ok = RULES[li.getAttribute('data-lg-rule')](v), state = ok ? 'met' : tried ? 'missing' : 'todo';
        if (ok) met++;
        li.setAttribute('data-state', state);
        li.querySelector('.rp-icon').className = 'rp-icon rp-icon-' + { met: 'check', missing: 'close', todo: 'radiobutton-off' }[state];
        li.querySelector('.rp-visually-hidden').textContent = { met: ', done', missing: ', missing', todo: ', not yet' }[state];
      });
      var level = !v ? '' : met < 3 ? 'weak' : met < items.length ? 'fair' : v.length < 12 ? 'good' : 'strong';
      meter.setAttribute('data-level', level);
      value.style.width = (level ? STRENGTH[level][1] : 0) + '%';
      word.textContent = level ? STRENGTH[level][0] : '';
      return met === items.length;
    }
    input.addEventListener('input', check);
    check();
    return function () { tried = true; return check(); };
  }

  function randomPassword() {
    var a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!#%*', s = '', r = new Uint32Array(14);
    (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(r) : r.forEach(function (x, k) { r[k] = Math.random() * 4294967295; });
    for (var k = 0; k < r.length; k++) s += a.charAt(r[k] % a.length);
    return s;
  }

  var STEPS = {
    email: function (form) {
      var field = form.querySelector('.rp-text-field'), input = field.querySelector('input'), btn = form.querySelector('button[type="submit"]');
      var status = form.querySelector('.lg-status');
      if (param('email')) input.value = param('email');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = input.value.trim();
        if (!v) return fieldError(field, 'Email is required');
        fieldError(field, '');
        if (SSO.test(v)) {
          busy(btn, true, 'Opening your company’s login page…');
          status.hidden = false;
          setTimeout(toDashboard, 1600);
          return;
        }
        location.href = 'password.html?email=' + encodeURIComponent(v);
      });
    },
    password: function (form) {
      var email = param('email') || 'gregor.samsa@coastalhotels.com';
      withEmail(form, email);
      var field = form.querySelector('.rp-text-field'), input = field.querySelector('input'), btn = form.querySelector('button[type="submit"]');
      input.value = randomPassword();
      eyes(form);
      if (param('reset') === 'done') setTimeout(function () { rpSnackbar('Password saved'); }, 400);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!input.value) return fieldError(field, 'Password is required');
        fieldError(field, '');
        busy(btn, true, 'Logging in…');
        setTimeout(toDashboard, 250);
      });
    },
    forgot: function (form) {
      var field = form.querySelector('.rp-text-field'), input = field.querySelector('input'), btn = form.querySelector('button[type="submit"]');
      if (param('email')) input.value = param('email');
      withEmail(form, input.value);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = input.value.trim();
        if (!v) return fieldError(field, 'Email is required');
        fieldError(field, '');
        busy(btn, true, 'Sending…');
        setTimeout(function () { location.href = 'sent.html?email=' + encodeURIComponent(v); }, 900);
      });
    },
    sent: function (form) {
      var email = param('email') || 'gregor.samsa@coastalhotels.com';
      withEmail(form, email);
      /* Mockup only: Send again stands in for the link in the email and opens step 5, the new password */
      var again = form.querySelector('#lgResend');
      again.addEventListener('click', function () {
        busy(again, true, 'Sending…');
        setTimeout(function () { location.href = 'reset.html?email=' + encodeURIComponent(email); }, 700);
      });
    },
    reset: function (form) {
      var email = param('email') || 'gregor.samsa@coastalhotels.com';
      withEmail(form, email);
      form.querySelector('[data-lg-username]').value = email;   /* lets a password manager store the new password for this account */
      var pw = form.querySelector('#newPassword'), again = form.querySelector('#confirmPassword');
      var pwField = pw.closest('.rp-text-field'), againField = again.closest('.rp-text-field'), btn = form.querySelector('button[type="submit"]');
      var validate = requirements(form, pw);
      eyes(form);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var ok = validate();
        if (!pw.value) return fieldError(pwField, 'New password is required');
        if (!ok) return fieldError(pwField, 'Password must meet all the requirements');
        fieldError(pwField, '');
        if (!again.value) return fieldError(againField, 'Enter the new password again');
        if (again.value !== pw.value) return fieldError(againField, 'Passwords must match');
        fieldError(againField, '');
        busy(btn, true, 'Saving…');
        setTimeout(function () { location.href = 'password.html?email=' + encodeURIComponent(email) + '&reset=done'; }, 800);
      });
    },
  };

  window.lg = function (step) {
    var root = document.querySelector('.lg'), stage = root.querySelector('.lg-stage'), panel = stage.querySelector('.lg-panel');
    root.insertAdjacentHTML('afterbegin', nav());
    stage.insertAdjacentHTML('beforeend', promo());
    root.insertAdjacentHTML('beforeend', footer());
    carousel(stage.querySelector('.lg-promo'));
    STEPS[step](panel.querySelector('.lg-form'));
    if (step === 'email' || step === 'password') panel.insertAdjacentHTML('beforeend', apps());
    cookies(root, panel);
    if (window.rpInit) window.rpInit(root);
  };
})();
