# Log in to Reviewpro: redesign concept (9 December 2026)

A redesign of the log in pages, on the UI App library v20, with the layout of shijigroup.com. The flow stays today's: the email first, because an account that logs in with its company's sign-in (SSO) never sees a password step.

| Page | What |
|---|---|
| `index.html` | Step 1, the email. Next decides: an account with a password goes to step 2; an SSO account goes to its company's sign-in (try any email at `@azurebay.com`) |
| `password.html` | Step 2, the password, with show or hide and Forgot your password? A password under 8 characters shows the error |
| `forgot.html` | Step 3, the email for the reset link |
| `sent.html` | Step 4, the link is sent, with Send again |
| `*-v2.html` | The same pages in the v20 look (Modernised), Light and Dark: the switch at the bottom |

Layout: 50/50. Left, a carousel for Marketing (reports, news, webinars, Shiji). Right, the form, the Request a demo link and the footer (language, legal links, copyright). Under 1024 px the form comes first and the carousel follows it.

What changes against today's pages:
- One blue main button. The Energetic Green Request a demo button becomes an outlined primary button: green stays for AI in the product, and only as an accent word in the carousel titles, as on shijigroup.com.
- Text always sits on a solid surface, never on a photo, so every text passes 4.5:1 whatever picture Marketing uses (the glass card over the pool photo did not).
- The carousel moves every 7 seconds, stops on hover and focus and with the Pause button, and never moves by itself when the system asks for reduced motion. Previous, Next and the dots work with the keyboard.
- Copy rewritten with the kit's writing rules: Log In to Reviewpro instead of Welcome!, Enter Your Password, Reset Your Password, Send reset link, Check Your Email, no exclamation marks, errors that say what to fix.

Not here: the other log in flow with more fields (no screenshot yet), and Cloudflare's bot check on the reset page (a third-party widget; the product keeps it under the email field).

The carousel's figures (86.4%, +2.3, 71%, 2.1 million reviews) and the webinar are placeholders for Marketing's content.

Checks: `check-mockup.py` 0 errors (warnings: no app shell and the page's own `lg-` classes, both deliberate); `a11y-check.py` 0 errors, 2 warnings (the library's placeholder grey in Current UI). `login.css` and `login.js` draw the carousel and the footer and run the steps.
