# Log in to Reviewpro: redesign concept (round 6, 10 December 2026)

A redesign of the log in, on the UI App library v20, in the look of shijigroup.com. One look only, always the Shiji navy (#172554): there is no Current UI / Modernised or Light / Dark switch. The flow stays today's: the email first, because an account that logs in with its company's own login page (SSO) never sees a password step.

| Page | What |
|---|---|
| `index.html` | Step 1, the email. Any value works in this mockup. Next goes to step 2; anything at `@azurebay.com` shows the SSO path instead |
| `password.html` | Step 2, the password, already filled in with a random one (Show password reveals it). Log in opens the dashboard with the welcome overlay |
| `forgot.html` | Step 3, Forgot Your Password?: the email for the reset link |
| `sent.html` | Step 4, Check Your Email. In this mockup Send again opens step 5, standing in for the link in the email |
| `reset.html` | Step 5, Reset Your Password: the new password, which the product opens from the link in the email. Save password goes back to step 2 with "Password saved" |
| `dashboard.html` | The kit's Reviews dashboard (V2). With `?from=login` the welcome overlay plays first; without it, it is the plain dashboard |

## The log in pages

- **The form sits on the navy,** with no card (as Clay's log in), in the library's inverted colours: `login-tokens.css` pins the library's Dark tokens on the page, so the kit's fields, buttons and links always draw inverted. The title is Shiji Day Sans.
- **Top bar:** the one-line Reviewpro Reputation logo and the language. Everything that is marketing lives in the carousel.
- **The carousel card:** 5 slides with the website's own content of December 2026, as Marketing would fill it. The day and night gradient with the Shiji Platform ring; the Q3 2026 Guest Experience Benchmark Report with its three figures (they count up; the slide is wider, so its words take 2 lines and the figure labels 1); Next-gen guest surveys; the Radisson Blu press release; and "New to Reviewpro?" with Request a demo. Titles in Shiji Day Sans with the Shiji Night Serif accent, calls to action as Energetic Green pills without icons (screen readers hear "opens in a new tab").
- **The controls:** one slim frosted pill (32px) at the bottom left, in line with the slide's words: the dots, a hairline, then the two arrows side by side. The current dot is a short bar that fills in green while the slide runs. Every target is 24px. No Pause button: the slides hold while the pointer is over them, stop turning for good once the user takes over (an arrow, a dot, or keyboard focus in the carousel), and never move by themselves with reduced motion.
- **Footer** on the navy: the company, then Need help? (opens the default email app to `reviewpro.accountmanagement@shijigroup.com`, subject "Help with logging in to Reviewpro"), the legal links and the Shiji logo.
- **Get the app,** on phones and tablets only, under steps 1 and 2: "Get the Reviewpro app", one line, and the official App Store and Google Play badges (`badge-app-store.svg` from developer.apple.com, `badge-google-play.svg`, Google's badge without its padding) linking to the Shiji Reviewpro app (`apps.apple.com/app/shiji-reviewpro/id1097761493`, `play.google.com/store/apps/details?id=com.reviewpro.rp3`).
- **Motion,** only when the system allows it, and nothing loops: the form and each slide come in part by part, the ring draws its arcs and its products pop in, the photos settle, the light round the page rises once.

## The cookie notice

The kit's Dialog (xs) in the bottom right corner over a navy backdrop, the first time the page is ever opened in the browser, until the user picks Reject all or Accept all (the default and the main button, the same size, on the first screen). A click on the backdrop or Escape doesn't close it. Its paper takes the form's surface (the navy, lifted 6%, with the carousel card's edge and corners) instead of the library's neutral Night grey. The dialog takes the focus so screen readers read its title and text first; Tab stays inside; the page under it is inert; the focus goes back to the form after the choice. On phones it runs across the bottom. Nothing in the page brings it back. Mockup only: a click on the Shiji logo in the footer shows it again (the choice is in `localStorage`, key `lg-cookies`).

## The new password (step 5)

Today's page (a card with the rules beside the fields) becomes the same form as the other steps. Under the new password: the strength (Weak, Fair, Good, Strong, on the library's progress bar) and the five requirements in two columns (one on phones), each ticking as the user types. Before a first Save, the open requirements show an empty circle, never red; after a Save that fails, the missing ones turn red with a cross. Icon and words carry the state, not the colour alone, and screen readers hear "done", "missing" or "not yet". Errors: "Password must meet all the requirements", "Passwords must match". The page tells password managers the account and the rules, so they can suggest and save a strong password.

## The welcome overlay

After Log in, the navy and its edge light fade in over the log in page and the Reviews dashboard opens under them. The Shiji cycle (104px, a 7px arc in the day and night colours with round ends and a soft glow; Krystian and Robert's idea of the Cycle as the loader for all apps) spins and closes into the whole ring, with "Logging you in…" and "Taking you to Reviewpro Reputation". Then "Welcome back, Gregor" and "Your Reviews Dashboard is ready" stay for 3.2 seconds while the dashboard shows through, blurred; then the words, the cycle and the edge light fade, and the navy and its blur dissolve together into the dashboard (2.2 seconds, about 9 seconds in all). The one-line logo sits at the bottom centre, hidden on very short screens. "Redirect now", a click anywhere or Escape skips it. With reduced motion nothing moves: the words change after 1 second and the overlay goes after 4. Screen readers hear both messages; the dashboard takes focus when the overlay goes.

## Screen sizes

| Size | Layout |
|---|---|
| Phones (up to 767px) | Stacked: the form, Get the app, then the carousel as a card as tall as its tallest slide (the slides share one grid cell), then the footer in a column. The slides are compact: no pictures, the figures in three small tiles, the call to action at the foot of each slide |
| Tablets (768 to 1023px), and any upright window such as a 1024 × 1366 tablet held upright | Stacked the same way, 880px at most, centred. The slides put the words on the left and the picture on the right (the Platform ring, the survey screens, the resort photo) |
| Laptops and desktops (1024px and up, not upright) | The form and the carousel side by side, 50/50 |
| Large screens (1800 × 960 and up) | The same, with larger type, ring and form; no wider than 2200px from 2400 × 1300 |

Checked at 360 × 740, 390 × 844, 844 × 390, 768 × 1024, 820 × 1180, 1024 × 1366, 1024 × 768, 1180 × 820, 1280 × 720, 1440 × 900, 1920 × 1080 and 2560 × 1440: no sideways scroll at any of them.

## Copy changes in round 5

| Where | Was | Now |
|---|---|---|
| Overlay link | Not taken there? Go to your account | Redirect now |
| Overlay welcome | Welcome back, Gregor Samsa | Welcome back, Gregor |
| Overlay lines | Taking you to your Reviewpro Reputation account. / Your Reviews dashboard is ready. | Taking you to Reviewpro Reputation / Your Reviews Dashboard is ready |
| Step 1 | Enter the email of your Reviewpro account. | Same, no full stop (one sentence) |
| SSO | Your company logs in with its own sign-in. We're taking you there. | Your company uses its own login page. Taking you there. |
| Step 3 title | Reset Your Password | Forgot Your Password? (Reset Your Password is now step 5) |
| Step 4 | We've sent a link to set a new password to … | We've sent a reset link to … |
| Busy buttons | Logging in, Sending | Logging in…, Sending…, Saving… |

## Not here

- The other log in flow with more fields (no screenshot yet).
- Cloudflare's bot check on the reset page (a third-party widget; the product keeps it under the email field).
- Log in with Google or Microsoft buttons: Reviewpro's SSO is chosen by the email's company, so the email step covers it.
- The cookie categories (a settings panel with analytics and other switches): today's dialog has none, so neither does this one.
- A way to change the cookie choice later: the product needs one (withdrawing consent must be as easy as giving it); this mockup has only the logo shortcut.

The carousel content, its pictures (`shiji-*`), the one-line logo and the Shiji logo come from shijigroup.com, as placeholders for Marketing's material; the report's figures (86.4%, +2.3, 71%, 2.1 million reviews) are placeholders too. The cookie policy link points to Shiji's privacy policy (it has a Cookies section) until the product's own address is known. The fonts load from the Shiji website, as in the kit's V2.

Checks: `check-mockup.py` 0 errors (warnings: no app shell and the page's own `lg-` and `ld-` classes, both deliberate); `a11y-check.py` 0 errors, 0 warnings on every page. The text on every slide, measured against the real gradient behind it at 1440 × 900, 1280 × 720 and 1920 × 1080, is at least 5.5:1, and the arrows and dots at least 3.9:1. The requirements, the strength and the errors of step 5, in every state, are at least 7:1; the cookie dialog at least 6.2:1; Get the app at least 7:1. With the cookie dialog open, `a11y-check.py` reports the footer links under the backdrop as too close to its buttons: they are inert while it is open, so they can't be clicked or focused. `login.css` and `login.js` draw the frame, the carousel and the cookie notice and run the steps; `loading.css` and `loading.js` the welcome overlay. `login-tokens.css` is generated from `theme-v2.css` (`/tmp/rp/r21/make_login_tokens.py`).
