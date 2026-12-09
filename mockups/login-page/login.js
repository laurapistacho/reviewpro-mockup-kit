/* Log in to Reviewpro: redesign concept (9 Dec 2026). Draws the parts every step shares (the Marketing carousel on the left,
   the demo link and the footer on the right) and runs the flow, which stays today's:
   1 index.html, the email. Next decides: an account with a password goes to step 2; an account that logs in through its
     company (SSO) goes to the company's sign-in page, with no password step (shown here as a short "taking you there").
   2 password.html, the password, with Forgot your password?
   3 forgot.html, the email for the reset link, then 4 sent.html.
   Sample accounts: gregor.samsa@coastalhotels.com has a password; anyone @azurebay.com logs in with SSO.
   The carousel: 4 slides from Marketing, change every 7 s, stop on hover, on focus, with the Pause button, and never move by
   themselves when the system asks for reduced motion (WCAG 2.2.2). Each slide is a group with "n of 4" in its name. */
(function () {
  'use strict';
  var SLIDES = [
    { kicker: 'Report', title: 'The Q3 2026 Guest Experience <em>Benchmark Report</em>',
      text: 'What are your guests really saying? The latest guest satisfaction trends and hospitality benchmarks, from 2.1 million reviews.',
      stats: [['86.4%', 'Average GRI™ in Europe'], ['+2.3', 'Points since Q2'], ['71%', 'Reviews answered']],
      cta: 'Download the report', href: 'https://www.shijigroup.com/' },
    { kicker: 'New in Reviewpro', title: 'Know what to fix first with <em>Actionable Insights</em>',
      text: 'AI finds the topics with the biggest impact on your reviews and gives you prioritised actions, with the score you could win back.',
      img: 'reviews-dashboard.png', alt: 'The Reviews dashboard with its summary and the AI Powered Actionable Insights tile',
      cta: 'See what’s new', href: 'https://www.shijigroup.com/' },
    { kicker: 'Webinar · 21 January 2027', title: 'Reply to every review <em>in your own voice</em>',
      text: 'Forty minutes with the Reviewpro team on reply templates, AI suggestions and response times that guests notice.',
      img: 'hotel-photo.png', alt: 'A hotel bedroom: a bedside lamp next to a white pillow',
      cta: 'Save your seat', href: 'https://www.shijigroup.com/' },
    { kicker: 'Shiji', title: 'The best hotels run on Shiji, <em>day and night</em>',
      text: 'Operations, guest experience and data in one secure, scalable platform: Daylight PMS, Reviewpro Reputation, Meridian Experiences and more.',
      cta: 'Explore all products', href: 'https://www.shijigroup.com/' },
  ];
  var LANGS = ['English', 'Deutsch', 'Español', 'Français', 'Italiano', 'Português'];
  var SSO = /@azurebay\.com$/i;
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var V2 = document.documentElement.getAttribute('data-rp-version') === 'v2';
  function page(name) { return V2 ? name.replace('.html', '-v2.html') : name; }
  function param(name) { var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : ''; }

  function promo() {
    var n = SLIDES.length;
    var slides = SLIDES.map(function (s, i) {
      var vis = s.img ? '<img class="lg-visual" src="' + s.img + '" alt="' + esc(s.alt) + '" />' : '';
      var stats = s.stats ? '<div class="lg-stats">' + s.stats.map(function (x) {
        return '<div class="lg-stat"><strong>' + x[0] + '</strong><span>' + x[1] + '</span></div>'; }).join('') + '</div>' : '';
      return '<div class="lg-slide' + (i ? '' : ' lg-slide-active') + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of ' + n + '"' + (i ? ' hidden' : '') + '>' +
        '<span class="lg-kicker">' + s.kicker + '</span><h2 class="lg-title">' + s.title + '</h2><p class="lg-text">' + s.text + '</p>' + stats + vis +
        '<a class="lg-cta" href="' + s.href + '" target="_blank" rel="noopener">' + s.cta + '<span class="rp-icon rp-icon-external-link"></span></a></div>';
    }).join('');
    var dots = SLIDES.map(function (s, i) {
      return '<button type="button" class="lg-dot" aria-label="Show slide ' + (i + 1) + ' of ' + n + '"' + (i ? '' : ' aria-current="true"') + '></button>'; }).join('');
    return '<section class="lg-promo" aria-roledescription="carousel" aria-label="News from Reviewpro">' +
      '<div class="lg-promo-brand"><img src="reviewpro-reputation-logo-white.svg" alt="Shiji Reviewpro Reputation" /></div>' +
      '<div class="lg-slides" id="lgSlides" aria-live="off">' + slides + '</div>' +
      '<div class="lg-controls">' +
      '<button type="button" class="rp-icon-button" id="lgPause" aria-label="Pause slides" data-rp-tooltip="Pause slides"><span class="rp-icon rp-icon-pause"></span></button>' +
      '<button type="button" class="rp-icon-button" id="lgPrev" aria-label="Previous slide" aria-controls="lgSlides"><span class="rp-icon rp-icon-chevron-left"></span></button>' +
      '<button type="button" class="rp-icon-button" id="lgNext" aria-label="Next slide" aria-controls="lgSlides"><span class="rp-icon rp-icon-chevron-right"></span></button>' +
      '<div class="lg-dots">' + dots + '</div></div></section>';
  }

  function footer() {
    var opts = LANGS.map(function (l, i) {
      return '<button type="button" class="rp-menu-item' + (i ? '' : ' rp-menu-item-selected') + '" role="option" aria-selected="' + (i ? 'false' : 'true') + '">' + l + '</button>'; }).join('');
    return '<footer class="lg-footer">' +
      '<div class="rp-select rp-select-inline" id="lgLanguage"><button type="button" class="rp-field-box rp-select-trigger" aria-haspopup="listbox" aria-expanded="false" aria-label="Language">' +
      '<span class="rp-icon rp-icon-globe"></span><span class="rp-select-value">English</span></button><div class="rp-menu" role="listbox">' + opts + '</div></div>' +
      '<nav aria-label="Legal"><a href="https://www.shijigroup.com/" target="_blank" rel="noopener">Legal notice</a>' +
      '<a href="https://www.shijigroup.com/" target="_blank" rel="noopener">Terms and conditions</a>' +
      '<a href="https://www.shijigroup.com/" target="_blank" rel="noopener">Privacy policy</a></nav>' +
      '<span>© 2026 Shiji Information Technology Spain, S.A.</span></footer>';
  }

  function top() {
    return '<div class="lg-panel-top"><span>New to Reviewpro?</span>' +
      '<a class="rp-default-button rp-default-button-primary rp-default-button-size-small" href="https://www.shijigroup.com/" target="_blank" rel="noopener">Request a demo</a></div>';
  }

  function carousel(root) {
    var slides = root.querySelectorAll('.lg-slide'), dots = root.querySelectorAll('.lg-dot');
    var pause = root.querySelector('#lgPause'), live = root.querySelector('#lgSlides');
    var i = 0, timer = null, stopped = window.matchMedia('(prefers-reduced-motion: reduce)').matches, held = false;
    function show(k, fromUser) {
      i = (k + slides.length) % slides.length;
      slides.forEach(function (s, j) { var on = j === i; s.classList.toggle('lg-slide-active', on); s.hidden = !on; });
      dots.forEach(function (d, j) { if (j === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      live.setAttribute('aria-live', fromUser ? 'polite' : 'off');
    }
    function tick() { clearInterval(timer); timer = null; if (!stopped && !held) timer = setInterval(function () { show(i + 1, false); }, 7000); }
    function setStopped(v) {
      stopped = v;
      pause.setAttribute('aria-label', v ? 'Play slides' : 'Pause slides');
      pause.setAttribute('data-rp-tooltip', v ? 'Play slides' : 'Pause slides');
      pause.querySelector('.rp-icon').className = 'rp-icon ' + (v ? 'rp-icon-play' : 'rp-icon-pause');
      tick();
    }
    pause.addEventListener('click', function () { setStopped(!stopped); });
    root.querySelector('#lgPrev').addEventListener('click', function () { show(i - 1, true); tick(); });
    root.querySelector('#lgNext').addEventListener('click', function () { show(i + 1, true); tick(); });
    dots.forEach(function (d, j) { d.addEventListener('click', function () { show(j, true); tick(); }); });
    root.addEventListener('mouseenter', function () { held = true; tick(); });
    root.addEventListener('mouseleave', function () { held = false; tick(); });
    root.addEventListener('focusin', function () { held = true; tick(); });
    root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) { held = false; tick(); } });
    setStopped(stopped);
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
    btn.classList.toggle('rp-main-button-disabled', on);
    if (on) { btn.dataset.label = btn.textContent; btn.innerHTML = '<span class="rp-loader rp-loader-size-24" aria-hidden="true"></span>' + esc(label); }
    else btn.textContent = btn.dataset.label;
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
        if (!EMAIL.test(v)) return fieldError(field, 'Enter an email like name@hotel.com');
        fieldError(field, '');
        if (SSO.test(v)) {
          busy(btn, true, 'Opening your company’s sign-in');
          status.hidden = false;
          setTimeout(function () { busy(btn, false); rpSnackbar('This mockup ends here: Azure Bay Hotel’s sign-in page opens', 'info'); }, 1600);
          return;
        }
        location.href = page('password.html') + '?email=' + encodeURIComponent(v);
      });
    },
    password: function (form) {
      var email = param('email') || 'gregor.samsa@coastalhotels.com';
      form.querySelectorAll('[data-lg-email]').forEach(function (el) { el.textContent = email; });
      form.querySelectorAll('[data-lg-email-link]').forEach(function (a) { a.href = a.getAttribute('href').split('?')[0] + '?email=' + encodeURIComponent(email); });
      var field = form.querySelector('.rp-text-field'), input = field.querySelector('input'), btn = form.querySelector('button[type="submit"]');
      var eye = form.querySelector('#lgShow');
      eye.addEventListener('click', function () {
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        eye.setAttribute('aria-pressed', show ? 'true' : 'false');
        eye.querySelector('.rp-icon').className = 'rp-icon ' + (show ? 'rp-icon-eye-off' : 'rp-icon-eye');
        input.focus();
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!input.value) return fieldError(field, 'Password is required');
        if (input.value.length < 8) return fieldError(field, 'Wrong email or password. Check them, or reset your password.');
        fieldError(field, '');
        busy(btn, true, 'Logging in');
        setTimeout(function () { busy(btn, false); rpSnackbar('Logged in as ' + email + '. This mockup ends here.'); }, 1200);
      });
    },
    forgot: function (form) {
      var field = form.querySelector('.rp-text-field'), input = field.querySelector('input'), btn = form.querySelector('button[type="submit"]');
      if (param('email')) input.value = param('email');
      form.querySelectorAll('[data-lg-email-link]').forEach(function (a) { a.href = a.getAttribute('href').split('?')[0] + (input.value ? '?email=' + encodeURIComponent(input.value) : ''); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = input.value.trim();
        if (!v) return fieldError(field, 'Email is required');
        if (!EMAIL.test(v)) return fieldError(field, 'Enter an email like name@hotel.com');
        fieldError(field, '');
        busy(btn, true, 'Sending');
        setTimeout(function () { location.href = page('sent.html') + '?email=' + encodeURIComponent(v); }, 900);
      });
    },
    sent: function (form) {
      var email = param('email') || 'gregor.samsa@coastalhotels.com';
      form.querySelectorAll('[data-lg-email]').forEach(function (el) { el.textContent = email; });
      form.querySelectorAll('[data-lg-email-link]').forEach(function (a) { a.href = a.getAttribute('href').split('?')[0] + '?email=' + encodeURIComponent(email); });
      form.querySelector('#lgResend').addEventListener('click', function () { rpSnackbar('Email sent again to ' + email); });
    },
  };

  window.lg = function (step) {
    var page = document.querySelector('.lg'), panel = page.querySelector('.lg-panel'), form = panel.querySelector('.lg-form');
    page.insertAdjacentHTML('afterbegin', promo());
    panel.insertAdjacentHTML('afterbegin', top());
    panel.insertAdjacentHTML('beforeend', footer());
    carousel(page.querySelector('.lg-promo'));
    STEPS[step](form);
    if (window.rpInit) window.rpInit(panel);
  };
})();
