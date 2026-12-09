# Reviewpro UI V2 · on the UI App library (design concept)

> **A concept for discussion, owned by the Design team.** V2 is not the UI App library and not a decision to build anything. Use it only if you work in Design, to explore and compare ideas. Product managers and developers build from the Current UI (the library) and read V2 screens as proposals. Every V2 page carries a **Concept** tag in the switch at the bottom.

V2 is a modernised version of the Reviewpro admin app, built on the **UI App library** (Figma): its colour tokens, corners, surfaces and shadows, Light and Dark, plus thicker charts, restrained motion (charts and the Perkins pictograms play once) and full accessibility (WCAG 2.2 AA). Since 25 Nov 2026 V2 follows the library instead of its own palette: what was the V2 brand palette (Reviewpro Blue `#0030FF`, slate greys, `#F5F8FC` canvas, 10px buttons) is now the library's (primary blue 800 `#1E40AF`, neutral greys, `background/app` `#EEF0F2`, 8px buttons). Since 2 Dec 2026 the components follow the final library, "UI App · final v18" (Laura's version with her own fixes): its Aeonik display styles, the KPI donuts, bars and changes of the Charts page, the tinted snackbars, the hairline and the softer shadow. It is always a separate copy of a finished mockup, so the two versions can be compared screen by screen with the switch at the bottom of the page (Current UI | Modernised, Light | Dark, Alt+Shift+V).

What it would take to build, in parts and with the difficulty of each: [`MODERNISATION-PLAN.md`](MODERNISATION-PLAN.md), and the same content as Confluence wiki markup in `modernisation-plan.confluence.txt` (`python3 .kiro/scripts/md-to-confluence.py` makes it from the Markdown). Both are internal: they stay in the kit repository and on Confluence, never on the public website or in the zip (if you downloaded the kit, read the plan on Confluence). Published page: [UI Modernisation (V2): What It Contains and What It Takes](https://confluence.shijidev.com/pages/viewpage.action?pageId=926010279) (Design space, User experience and interface). Related: [Design Language Analysis: UI App, Daylight and KTW Workshop Proposals](https://confluence.shijidev.com/pages/viewpage.action?pageId=926194529).

## Files

| File | What it is |
|---|---|
| `theme-v2.css` | The kit-wide V2 layer, loaded after `shared.css` and `rp-icons.css`: the library tokens (§ 1, generated), the kit's names on them (§ 2, generated), components (§ 3), charts (§ 4), dark mode (§ 5), motion and pictograms (§ 6, pictograms generated), accessibility (§ 7) |
| `kit_v2.py` (in the colour tokens project: `users/laura-casas/reviewpro-colour-tokens/work/scripts/kit_v2.py`) | Writes the GENERATED blocks of `theme-v2.css` from the library: tokens, the kit-name mapping, the animated pictograms. Run it after a library change, then `make-v2.py --theme-only` on each mockup; `--check` says whether the theme is out of date |
| `motion-v2.js` | Loaded after `shared.js`: the charts draw themselves once |
| `.kiro/scripts/make-v2.py` | Makes `<page>-v2.html` next to a page, copies the two files, adds the accessibility markup (skip link, main target, rail button). `--theme-only` refreshes them |
| `.kiro/scripts/check-mockup.py` | Checks the V2 rules a script can check (gradients, pills, Energetic Green, display font, motion, files up to date) |
| `.kiro/scripts/a11y-check.py` | Checks WCAG 2.2 AA in Chrome, in Light and Dark, with real keyboard presses |
| Examples | the component showcase `design-system/examples/index-v2.html`; the Reviews dashboard in V2 is on the website (https://laurapistacho.github.io/reviewpro-mockup-kit/#modernised), not in the download |

## How a V2 page is made (the same steps for every designer)

1. The faithful mockup exists and passes `check-mockup.py` (skill `reviewpro-html-mockup`). V2 never starts from a sketch.
2. `python3 .kiro/scripts/make-v2.py mockups/<slug>` makes the copy. The theme does most of the work.
3. Change the `-v2` page only where a rule below asks for it (a legend for a chart told by colour, a status in words, a small-screen fix). Page-only classes start with `v2-`. Kit-wide ideas go into `theme-v2.css`, never into one page.
4. `python3 .kiro/scripts/check-mockup.py mockups/<slug>` and `python3 .kiro/scripts/a11y-check.py mockups/<slug>`: no errors, in Light and Dark.
5. Review it with Tweak comments. When a comment sets a new rule, write it here (§ The rules, § Review log) and, if a script can check it, in `check-mockup.py`, before the next mockup. A rule that only lives in one page is lost.

## The rules

Hard rules. Every V2 page and every change to `theme-v2.css` follows them. The number is the one to quote in a review.

### Scope

| # | Rule | Source |
|---|---|---|
| V2-1 | **Two versions, never mixed.** The current page stays exactly like the library; V2 lives in the `-v2` copy, `theme-v2.css` and `motion-v2.js`. Nothing of V2 goes into `shared.css`, `shared.js` or a current page (only the switch link). | Design system |
| V2-2 | **Same data, same behaviour, same hierarchy.** Same interactions, same components, one primary action per area. V2 restyles; it changes a layout only to meet a rule below (accessibility, small screens) and says so. The copy follows the Writing rules in `foundation/rules.md`: V2 may reword labels and messages, never the data. | Review 17 Nov; copy 18 Nov |
| V2-3 | **No improvised treatments.** A component without a rule here keeps the library structure with V2 tokens. A new idea goes into the report as a proposal and becomes a rule only after the Design review. | Consistency |
| V2-4 | **A concept, labelled as one.** The switch shows "Concept" on every V2 page; reports and handoffs call V2 a proposal, never "the new library". | Review 17 Nov |

### Colour

| # | Rule | Source |
|---|---|---|
| V2-5 | **No gradients anywhere.** Flat colours and opacity tints only. Logos and the Shiji marks keep their own artwork. | Review 17 Nov |
| V2-6 | **The library's colours, nothing else.** Every colour is a UI App library token (`theme-v2.css` § 1, Figma names: `text/primary` = `--text-primary`). The action colour is `background/element/primary` (blue 800 `#1E40AF`; blue 300 `#93C5FD` in Dark), links and the selected tab `text/active`. | UI App library, 25 Nov 2026 |
| V2-7 | **Energetic Green only for the AI call to action** (Generate Insights) and its quota chip. Never the avatar, the Knowledge Hub, navigation, decoration or a chart. | Review 17 Nov |
| V2-8 | **States are layers.** Hover is the grey `overlay (--opacity-hover)` layer, pressed and selected the blue `overlay-primary` layers, over the element's own colour (library rule). No new hex values in pages: use a token. | UI App library |
| V2-9 | **Never colour alone.** Status says it in words or with an icon and text ("On track", chips); charts with more than one colour have a legend with the values. | WCAG 1.4.1 |
| V2-23 | **Icons take the text token of their role**, like the text next to them: `text/primary`, `text/secondary`, `text/active`, `text/success`, `text/error`, `text/warning`, `text/inverse`, `text/ai`; labels and icons of disabled filled controls `text/disabled-strong`. `foreground/` stays only for marks: alert and card markers, dots, the switch knob, the amber warning icon (`foreground/warning-subtle`), the AI sparkle and logos. | UI App library v19 (4 Dec 2026) |

### Type, shape and layout

| # | Rule | Source |
|---|---|---|
| V2-10 | **Shiji Day Sans Aeonik only in the library's display styles**, all Medium: Page title 24/32 (the page header, drawers and side panels), Tile title 20/28 (every tile title, whatever class the current page gives it; cards, dialogs, the date period popover), Display title 34/40 (full-page messages), Hero number 34/40 (single hero numbers: KPI values, donut centres) and Number 24/32 (the value of a Data point, library v19). Noto Sans for everything else, including chips or badges inside a title. Numbers in Aeonik use tabular figures. | DE-2337 option B; UI App library v18 (2 Dec 2026) |
| V2-11 | **Buttons get 8px corners, never pills** (the library's buttons). Fields 8px too (Laura's fix in the library, 2 Dec 2026; they were 6px); chips and badges stay round (chip shape). | Review 17 Nov; library v18 |
| V2-12 | **Cards, not boxes**: `background/elevated`, 16px corners (`radius/tile`), the `border/container` hairline (5% ink in Light, "almost invisible but there"; 8% white in Dark), the `shadow-sm` effect (Daylight's section shadow), 24px padding and gaps. A tile with only its title row gets even padding. Accordions, alerts and dialogs carry the same hairline. | Review 17 Nov; library round 17 |
| V2-13 | **The page stays light and full width**: `background/app` (`#EEF0F2`, `#111111` in Dark) with the same container padding. No darker containers. Every page takes the whole width right of the side bar, with only the page padding around it: no side margins, no centred column (the library's Layout; the product's `rp-content-wrapper-constrained` is full width in V2). | Review 17 Nov; library |
| V2-14 | **The page header keeps its divider**: title row, divider, 24px, then the selectors (PageHeader). | Review 17 Nov (2) |
| V2-15 | **Fields are outlined, with no fill.** `field/border` (3:1), 8px corners, the value 16px in; the label is the same on every field (Field, Searcher, Autocomplete, TextArea): 12px from the left edge with 4px padding, so its text lines up with the value, and it takes the surface around it; focus is a 2px `state/focus` border with the focus-glow effect. | Review 17 Nov (2), WCAG 1.4.11; library |

### Navigation

| # | Rule | Source |
|---|---|---|
| V2-16 | **The top bar colour tells the view**, the same in both themes: establishment view `navigation/establishment` (blue 900 `#1E3A8A`), account (corporate) view `navigation/corporate` (blue 950 `#172554`). Two clearly different blues; never grey. | Reviews 17 Nov (1, 2); library |
| V2-17 | **Side bar**: the library's side bar tokens (`navigation/side-bar`, `item-hover`, `item-selected`), 8px highlights, `text/active` icon for the current section (V2-23); each icon grows a little on hover; "Expand navigation" is also a 32px button at the bottom of the rail. | Review 17 Nov (2), WCAG 2.5.8; library |

### Charts and motion

| # | Rule | Source |
|---|---|---|
| V2-18 | **Calm data**: 3px lines with round joins, dashed light grid, the library's chart tokens (`chart/series`, `chart/sentiment`, `chart/track`, `chart/volume`), comparison series in `chart/other`, filled areas with a 3:1 edge. **KPI donuts** (Chart/KPI donut V2): 140px with a 10px ring (14% of the radius, round 21: thinner, still thicker than today's 11%) on the track; one value with round ends; the parts of a split (also the KPI rings of a dashboard card) with their four corners rounded, a quarter of the ring (2.5px on 10px), 2px of the card between them, the same width all along (both ends parallel to the radius), and no track: `motion-v2.js` draws the rounded parts over the page's circles, so a page writes plain circles; the value in Hero number exactly in the centre of the ring, the change 8px under it in Caption 12 grey; the goal as a small status chip ("On track · Goal 77.7%") with the date under it; legends as one column per part (the share in bold, the name under it); every legend mark a dot (round 21), the line marks of line charts excepted. **Bars**: round at their two ends only, square where two parts meet, 2px between the parts of a split. **The change of a KPI value**: the trend icon (Trend_Positive, Trend_Negative) before the number, Caption 12 Bold in `text/success` or `text/error`. | Principle, WCAG 1.4.11; library v18 |
| V2-19 | **Charts draw themselves once** when they come into view (donuts sweep and count up, lines draw from left to right) and end exactly on the written values. **Pictograms play once**: the Perkins state pictograms enter and make one gesture, then stay still (under 5 s). | Review 17 Nov (2); Laura 25 Nov |
| V2-20 | **Restrained motion**: only for feedback (press, hover) and for where things come from (menus, dialogs, drawers). Interface motion under 300ms on ease-out curves, nothing loops, nothing moves with reduced motion or while Tweak is editing. Never `transition: all`. | Review 17 Nov (2) |

### Dark mode and accessibility

| # | Rule | Source |
|---|---|---|
| V2-21 | **Day and night.** Every V2 screen works in Light and Dark, with the library's Dark mode: neutral greys (`#111111` page, `#262626` cards), light blue accents, softened status colours; no blue-tinted surfaces. | Review 17 Nov; library |
| V2-22 | **Accessible by default: WCAG 2.2 AA in both themes**, checked with `a11y-check.py` (no errors before a V2 page is shared). See § Accessibility. | Law and policy |

## Rejected ideas (do not propose again)

| Idea | When | Why |
|---|---|---|
| A darker background and new paddings for the page containers | 17 Nov 2026 | "Container paddings is weird... darker background... doesn't work here" |
| Pill-shaped buttons | 17 Nov 2026 | Corners roundish, never fully round |
| Gradients (app launcher, AI tile, disclaimer) | 17 Nov 2026 | No gradients anywhere |
| Midnight top bar for every view | 17 Nov 2026 | The colour must tell establishment from account view |
| Energetic Green avatar | 17 Nov 2026 | Green is for the AI call to action only |
| A dark (Midnight) AI tile | 17 Nov 2026 | Too heavy; the AI tile is a normal card |
| ~~Shiji Day Sans on tile titles~~ | 17 Nov 2026 | Display only (DE-2337 option B). **Superseded on 2 Dec 2026**: the final library (v18) gives tiles, cards and dialogs the Aeonik "Tile title" style, so V2 follows it (V2-10) |
| Blue-tinted night surfaces (`#0B1022`, `#121933`) | 17 Nov 2026 | "Too blue": dark mode is neutral |
| A grey corporate top bar in Dark (`#1C1F2B`) | 17 Nov 2026 | Both bars must read as blue |
| Fields with a white fill on the grey page | 17 Nov 2026 | The label showed as a white patch |
| Energetic Green as a chart colour | 17 Nov 2026 | Rule V2-7, and 1.3:1 on white |

## Review log

| Date | What was asked | What it decided |
|---|---|---|
| 17 Nov 2026 (1) | 7 Tweak comments on the dashboard: container padding, round buttons, Aeonik title, gradients, two kinds of top bar, one primary action, green avatar; dark mode too blue | V2-2, V2-5, V2-7, V2-10, V2-11, V2-12, V2-13, V2-16, V2-21 |
| 17 Nov 2026 (2) | 6 comments: animate the donuts and the index chart, animate the side bar icons, two blues for the dark top bars, keep the page header divider, the label background of the Index select | V2-14, V2-15, V2-16, V2-17, V2-19, V2-20 |
| 17 Nov 2026 (3) | Make the skills consistent for every designer; V2 accessible and compliant, with keyboard navigation; V2 in the Design System website, marked as a concept; a plan for Confluence | V2-1, V2-3, V2-4, V2-9, V2-18, V2-22; `a11y-check.py`; the V2 checks in `check-mockup.py`; `MODERNISATION-PLAN.md` |
| 18 Nov 2026 | Take the KTW workshop decisions (Design Language Analysis page, 4 Nov) into account, and unify the blues | Documented only, nothing applied. The differences (action blue, round buttons, page background, cards without shadow, rectangular labels, blue family) are recorded as decisions M0.1, M0.7 to M0.11 in `MODERNISATION-PLAN.md`. V2 tokens and rules V2-1 to V2-22 stay unchanged |
| 25 Nov 2026 | "Update the mockup designer for the V2 to match this library from Figma, keep the animations for charts and add the animations to the Perkins pictograms" (colour tokens work, round 16) | V2 now takes every colour, corner, surface and shadow from the UI App library (`theme-v2.css` § 1 and § 2 generated by `kit_v2.py`): V2-6, V2-8, V2-11, V2-12, V2-13, V2-15 to V2-19, V2-21 rewritten. The chart motion is unchanged; the ten Perkins pictograms of the kit play once (V2-19). The blue button hover shadows are gone (the library changes the colour). The old `--v2-*` names stay as aliases of library tokens, so older V2 pages still work. The dashboard's AI quota chip is the library's AI chip |
| 2 Dec 2026 | Round 17 review of the kit: "the numbers in the centre of the donuts are misaligned, the chip on the metric donuts is missing, the change is a triangle instead of the icon, several things don't match the Figma changes"; then "check v18 and use it to improve the mockup builder V2" (colour tokens work, round 18) | V2-10, V2-12 and V2-18 rewritten from "UI App · final v18". Theme regenerated (`border/container` 5% ink in Light, the softer `shadow-sm`, `control-pressed`). Type: page title 24/32, tile and dialog titles 20/28, drawer titles 24/32, all Aeonik Medium. KPI donuts: library geometry, the value in the exact centre, square joins with 2px gaps on splits, the goal chip, legend values. KPI changes with the trend icons. Bars: square joins with 2px gaps. Switch: pressed tracks and the 2px `state/focus` ring 2px off the track. Chips: semantic status outlines. Snackbar: tinted for every feedback, 1px status border, no marker. Accordion: `shadow-sm`, subtle hover. Breadcrumbs: SemiBold links with a hover layer. Checkbox and radio: the focus ring close to the glyph. Switch knobs plain, as the library's default (Show icon off). Fields: 8px corners and the label 12px from the left on every field (Laura's fix in the library, same day). Pages full width, only the padding (the library's Layout; task DE-2498). Every mockup of the kit redone in `mockups/after-v18/`, the existing folders kept as the before (`mockups/after-v18/index.html` pairs them). The rejected "Aeonik on tile titles" is superseded by the library |
| 2 Dec 2026 | Round 19, Laura's review of the kit pages: "the calendar is broken", "the tile titles don't have the design", the Generate Insights states (skeleton, then filled), "remove the floating + button" | Popovers keep their own padding: the V2 menu inset (4px above and below, no sides) had reached every `rp-popover` and taken away its side padding (the date period, the KPI and filter popovers, the app launcher, the establishment selector). The date period popover follows the library's DateRange-Calendar. Every tile title takes Tile title, also the `rp-text-subtitle2` widget titles. A tile whose only visible part is its title row keeps even padding when the rest is `[hidden]`. On the reviews dashboard of the after set: the AI insights flow (loading skeleton, insight cards or executive summary, footer, quota) and no floating + button. The screenshots of the broken popover and the Summary tile were of the before set |
| 3 Dec 2026 | Tweak comments on the dashboard: "the donut sections when they have more than one segment are not rounded, correct this in the mockups and in the V2 mockup kit"; the AI insights not built from the screenshots (cards, executive summary, the order of the toggle) | Split donuts: every part has its four corners rounded, a quarter of the ring, as in the library (Chart/KPI donut and Chart/Donut, v18). Kit-wide in `motion-v2.js` (rounded bands over the page's circles, also with reduced motion and in Tweak, never saved) and `theme-v2.css`; the KPI rings of the KPI interactions page draw rounded parts in their V2 copy. The dashboard's AI insights follow the product's screenshots: Executive summary first and open by default, the insight cards one under the other |
| 4 Dec 2026 | Round 20: "add to the V2 of the mockup builder all of this" (the AI Compositions, Two list, Global bar, Distribution by volume and AI FAB of the library v19) "and any other missed update" | New kit components in Current and V2 (Mini card, Data point, Priorities card, Data list card, AI insights, Two list with arrows, Global bar, Distribution by volume, the AI FAB) with their V2 rules from v19; Disclaimer and Two list/Checkboxes mapped to their Figma names. New rule V2-23: icons take the text token of their role; the theme's icon rules moved from `foreground/` to `text/`; disabled filled controls `text/disabled-strong`. The alert markers now really take their foreground colour in V2 (the old selector never matched the marker). The top bar badge keeps its dark text in Dark. New page `mockups/after-v18/patterns/ai-compositions/`; the after set's reviews dashboard builds its AI insights tile from the kit components, with the product's labels and a feedback dialog | V2-23, V2-3, V2-7, V2-9, V2-10, V2-17 |
| 7 Dec 2026 | Round 21, Robert's comments on the library v19 and the V2 dashboard: the switch's two colours ("adapt the Daylight design ... also for warning"), "why Purple?" on the Brand chip, "thinner rings ... saving space for center numbers", "use dots here instead" on the donut legends; Laura: the split donut's "cut is not always the same", the round avatar of her v19 top bar | The switch follows AC Components (white track, outline, small flat knob, Error and Warning colour the whole switch, `rp-switch-error` and `rp-switch-warning` in Current and V2); no purple: the brand chip is a Primary chip and the `background/element/brand` tokens are gone; KPI donut rings 10px (14% of the radius); `motion-v2.js` draws each split part as one shape with parallel ends, so every gap is the same 2px; every V2 legend mark is a dot; the top bar avatar is round. Library v20 | V2-18, V2-9, V2-3 |

## Principles

| Principle | In practice |
|---|---|
| The library's colours | Every colour a UI App token; the action colour `background/element/primary` |
| Neutral, not tinted | Text and greys from the library's neutral ramp (`neutral/800` and its opacities); shadows tinted with blue 950 |
| States are layers | Hover, pressed and selected are overlay layers over the element's own colour |
| Cards, not boxes | 16px corners, an almost invisible hairline, a soft shadow, 24px padding and gaps |
| Calm data | Thicker lines, round caps, dashed light grid, an accessible palette |
| Quiet motion | Feedback and orientation only; charts draw once |
| Day and night | Every V2 screen works in Light and Dark |
| For everyone | WCAG 2.2 AA, keyboard first, nothing told by colour alone |

## Typography

The library's display styles (UI App v18, "Aeonik (display)", all Shiji Day Sans Aeonik Medium), from Laura's font analysis (DE-2337, "Shiji Day Sans Aeonik vs Noto Sans", 10 Nov 2026, option B) as she applied it in the final library:

| Style | Size | Where | Kit class |
|---|---|---|---|
| Page title | 24/32 | the page header title; drawer and side panel titles | `.rp-page-title`, `.rp-page-header-title`, `.rp-content h1`, `.rp-drawer-title-label` |
| Tile title | 20/28 | tiles, cards, dialogs, the date period popover (the library also uses it on the image editor and the mobile navigation title) | `.rp-tile-title-label`, any heading in `.rp-tile-title-text` (also `rp-text-subtitle2` widget titles), `.rp-dialog-title-label`, `.rp-top-bar-date-title` |
| Display title | 34/40 | full-page messages (Message-Page) | none in the kit yet |
| Hero number | 34/40, tabular | single hero numbers: KPI values, the centres of KPI donuts and rings | `.kit-kpi-value`, the first text of `svg.summary-donut` |
| Number | 24/32, tabular | the library's Current score blocks and the value of a Data point (v19) | `.rp-data-point-value` |

- **Noto Sans** for everything else: body, tables, forms, navigation, chart labels, chips and badges (also inside a title), headings inside the content of a tile (an insight card, a form section), and all guest content (Aeonik covers Latin only). Every tile title takes Tile title, also the widget titles the current pages set as `rp-text-subtitle2` (14px): Laura, 2 Dec 2026, "the tile titles don't have the design".
- The font loads from the Shiji website CDN and falls back to Noto Sans. The licence for display use in the product is still to be confirmed (open question 1 of the analysis).

## Tokens

V2 uses the **UI App library tokens with their Figma names**: a variable `background/element/primary` is `--background-element-primary`, `text/secondary` is `--text-secondary`, `overlay/overlay (--opacity-hover)` is `--overlay-hover`. The full list, with what each one is for, is the colour guide of the colour tokens project (`users/laura-casas/reviewpro-colour-tokens/07-colour-guide.md`) and the "How the colours work" board on the Styles page of the Figma file. In short:

| Group | Use it for | Examples |
|---|---|---|
| `text/` | every text and every icon, chosen by its use (V2-23) | `--text-primary`, `--text-secondary`, `--text-active`, `--text-error`, `--text-inverse` |
| `foreground/` | marks and small shapes: markers, dots, the switch knob, the amber warning icon (V2-23) | `--foreground-primary`, `--foreground-alert`, `--foreground-warning-subtle` |
| `background/` | what a layer stands on | `--background-app` (the page), `--background-elevated` (cards, menus), `--background-element-primary` (filled buttons) |
| `border/`, `field/` | lines, outlines, field states | `--border`, `--border-strong`, `--border-control`, `--field-border`, `--field-error` |
| `overlay/` | hover, pressed, selected layers | `--overlay-hover`, `--overlay-primary-selected`, `--overlay-primary-selected-pressed` |
| `navigation/` | top bar and side bar | `--navigation-establishment`, `--navigation-corporate`, `--navigation-item-selected` |
| `chart/` | charts | `--chart-palette-1` to `-8`, `--chart-positive`, `--chart-neutral`, `--chart-negative`, `--chart-track`, `--chart-volume` |
| `ai/` | the AI call to action and its chip only | `--ai-background`, `--ai-background-subtle`, `--ai-border` |
| Radius | V2 corners | `--radius-tile` 16, `--radius-menu` 12, `--radius-dialog` 20, `--radius-tooltip` 8, `--radius-snackbar` 12, `--radius-accordion` 12, `--radius-alert` 0, `--radius-item` 8, `--radius-menu-inset` 4 |
| Shadows | effect styles | `--shadow-xs`, `--shadow-s`, `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-xl`, `--shadow-focus-glow` |

Dark mode is the same names with their Dark values (`html[data-rp-theme="dark"]`), so a page rule written with them works in both themes. The kit's own names (`--blue-main`, `--neutral-10`, `--text-hint`...) point at library tokens (§ 2, the mapping the Figma migration uses), so every kit component follows. The V2 names of before 25 Nov 2026 (`--v2-blue`, `--v2-ink-a08`, `--v2-chart-1`...) are kept as aliases of library tokens for older pages; new pages use the library names.

## What changes, component by component

| Component | Current UI (library) | V2 |
|---|---|---|
| Top bar | RPP70 (establishment), DRPP100 (account) | `navigation/establishment` and `navigation/corporate`, the same in Dark; badges ringed in the bar colour; white focus ring |
| Avatar | white square, RPP70 initials | Avatar TopNav: `neutrals/white`, `text/active` initials, round (Laura's v19 fix, round 21) |
| Side bar | grey hover, `#BFD3E3` current | `navigation/item-hover`, `navigation/item-selected` with 8px corners, blue icon, hover growth, Expand navigation button; Knowledge Hub in the primary blue |
| Page header | h6 bold title, ghost actions, divider | the same, title in Page title (Aeonik Medium 24/32); actions wrap under the title on small screens (the library hides them) |
| Page title | h4 34/40 medium or h6 bold | Page title: Aeonik Medium 24/32 (drawers and side panels too) |
| Page width | some pages in a centred column (80% wide, at most 1660 px) | full width: only the page padding around the content |
| Tiles | 4px corners, 1px border, 16px padding | `background/elevated`, 16px corners, the 5% `border/container` hairline, `shadow-sm` (0 1 2 at 5%, 0 1 3 at 8%), 24px padding and gaps; the title in Tile title (Aeonik Medium 20/28), dialogs too |
| Buttons | `#3F7BAB`, 8px corners | `background/element/primary` (hover and pressed: lighter blues), 8px corners, a 3% dip when pressed; secondary, danger and AI as in the library |
| Focus | browser default or library rings (often under 3:1) | one solid 2px `state/focus` ring, 3:1 or more everywhere, white on the top bar |
| Outlined button | 2px grey | 1px `border/control` (`border/control-primary` for the primary one) |
| Fields | 1px `#777`, no fill | no fill, 1px `field/border` (3:1), 8px corners, the label 12px from the left on every field, 2px `state/focus` border and the focus glow |
| Switch | outline, grey knob | the library switch of v20, aligned to AC Components (Daylight): off, a white track (`background`) with a 1px `border/strong` outline and a small `control-knob-off` knob (16px, Small 10px, 5px from the edges, the faint `--shadow-xs`), hover the 5% overlay and a 2px outline, pressed the 10% overlay; on, `control-on` (hover and pressed: `-hover`, `-pressed`) with a white knob; error and warning colour the whole switch (`rp-switch-error`: `field/error` outline and `state/alert` knob, on a `state/alert` track; `rp-switch-warning`: `field/warning` and `foreground/warning-subtle`); disabled, the `border` outline and the knob at 30%, on a `state/disabled` track; no check or cross on the knob; focus the 2px `state/focus` ring 2px off the track, the on track lighter (`control-on-hover`) |
| Chips | pastel fill + border | the library chips: status chips a 30% layer with the semantic outline (`border/success`, `-warning`, `-alert`, `border/informational`); the brand chip (New) a Primary chip, the library has no purple Brand chip since v20 (round 21); AI chip `ai/background-subtle` |
| Alerts | flat bar, 4px marker | square (`radius/alert` 0), `background/success`, `-warning`, `-alert` or the 30% blue layer, the 5% hairline, marker in the foreground colour |
| AI disclaimer | white bar with a shadow | flat bar on the card colour with a hairline |
| Tabs | 2px indicator | `border/strong` divider, 2px `primary/primary-dark` indicator, the selected tab SemiBold, hover layer |
| Tables | bold grey header | SemiBold header, hover layer, `background/row-selected` |
| Menus, dialogs | 4px corners | `background/elevated` with `border/floating`, 12px (menus) and 20px (dialogs) corners, `shadow-md` / `shadow-lg`, ease in from their trigger; menu items 8px highlights 4px from the edge (menus only: popovers keep their own padding) |
| Date period popover | the product's spacing, a dash between From and To | the library's DateRange-Calendar: 424px, 16px padding, 24px between rows, the title in Tile title, From and To 12px apart with no dash, a chevron on each date field, Apply 48px full width |
| Tooltip | dark grey | `background/elevated/inverse` (light grey in Dark), 8px corners |
| Snackbar (toast) | dark grey, coloured icon | the library's tinted snackbar for every feedback (success, info, warning, error), a 1px status border instead of the marker, 12px corners, `shadow-md`, the icon in its status colour; opaque in Dark too |
| Accordion | 4px corners, shadow | one card open or closed: 12px corners, the hairline, `shadow-sm`; the summary takes the subtle 3% hover layer |
| Breadcrumbs | links in RPP70, bold current page | links `text/active` SemiBold with a hover layer (8px corners), the current page `text/primary` Regular |
| Checkbox, radio | focus ring of the browser | the 2px `state/focus` ring close to the glyph (2px corners, round on a radio) |
| App launcher | gradient image | solid `navigation/corporate` |
| Charts | 2px lines, 7px gauges, solid grid, colour-only donuts | 3px lines, dashed grid, the library's chart tokens, draw once; KPI donuts as the library's V2 (10px ring, value in the exact centre, split parts with rounded corners and even 2px gaps, goal chip, legend values with dots); KPI changes with the trend icon |
| Pictograms | static, steel blue | the library's Perkins drawings, animated once (§ Motion); light blue on the card in Dark |
| Progress and volume bars | 8px square | the track `chart/track`, the value `state/informational`, round at the two ends only, square joins with 2px of the card between the parts |
| Loading skeleton | gradient shimmer, endless | flat pulse, three times, then still |
| Icons | the library's icon colours | the text token of their role, as the text next to them; foreground only for marks (V2-23) |
| Mini card (round 20) | the sentiment's light fill and border, 8px corners | the sentiment's subtle background, border and text, 12px corners (`radius/accordion`); hover and pressed the sentiment's selected overlay layer; selected `background` with a 2px `primary/primary-dark` line; the chevron replaces the adornment on hover |
| Data point (round 20) | white box, grey caption, bold value | `background` with the `border` line, 12px corners, the value in Number (Aeonik Medium 24/32, tabular), the change in `text/success` or `text/error` with its arrow on the same token |
| Priorities card (round 20) | white card, 4px priority marker, light blue evidence | `background/elevated`, 12px corners, the marker in `foreground/primary`, `-alert` or `-warning-subtle`, the evidence on the priority's subtle background, the recommended priorities on `background/strong`, the title in Tile title |
| Data list card (round 20) | white box, sentiment dots, bold coloured phrase | `background` with the `border` line, 12px corners, dots `foreground/success` or `-alert` (marks), the phrase SemiBold `text/success` or `text/error` |
| AI insights (round 20) | the product's tile: sparkle, Requests chip, the small toggle, footer with rating and actions | the theme's tile (V2-12) with 16/24px padding per part; Generate and Regenerate Insights the library's AI button, the chip the AI chip (V2-7); the skeleton flat on `chart/track` |
| Two list (round 20) | two bordered 400px lists with arrows between them | `background` panels with the `border` line, 12px corners; rows with 8px corners, the hover layer and the 30% blue selected layer; arrows `text/secondary` |
| Global bar (round 20) | full-width bar under the top bar, edit tint | `background/informational-subtle` with a `border/informational` line, 64px |
| Distribution by volume (round 20) | red bars, the first full, the others lighter | `chart/negative` bars round at the tip, the first full, the others at 40%, the share written after each bar (V2-9) |
| AI FAB (round 20) | neon round button | `ai/background` with its hover and pressed, the AI chat icon `text/ai` |
| Small screens | side bar, date range and page actions hidden below 768px | everything stays: 48px rail, calendar button, wrapped actions, one-column grids |

## Motion

The current UI is static. V2 adds a small set of movements, each with a reason, and nothing that loops or plays on every hover of a list. They follow Emil Kowalski's animation guidelines: ease-out curves, interface motion under 300ms, only `transform`, `opacity`, clip and stroke properties, never `transition: all`.

| What | How | Why |
|---|---|---|
| Donut gauges (Summary) | Once, when about a third of the chart is on screen: the segments sweep round in order as one stroke (900ms), the number counts up with the sweep, the change fades in; donuts start 80ms apart, left to right | The numbers arrive instead of sitting there; the eye follows the order |
| Line charts (`svg.kit-chart`, Indexes Evolution) | Once, when on screen: the line draws from left to right (1100ms) and the filled area (review volume) is revealed at the same pace | Reads as a timeline |
| Side bar icons | On hover the icon grows 12% with a small overshoot (280ms); pressed it dips to 92%. The Knowledge Hub square grows 8%. The "new" dot moves with its icon | Feedback without changing the layout |
| Buttons and icon buttons | Pressed: scale 97% (icon buttons 92%), 160ms. Colours ease; focus rings appear at once | The interface confirms the press |
| Perkins pictograms (empty, error, timeout states) | Once, when the page opens: the drawing rises in (0.5s), then makes one gesture of its own (the magnifier scans, the hourglass turns, the cloud flickers) and is still by 5 seconds, on the exact static drawing. The animated drawings replace the kit's pictogram icons on V2 pages (`.rp-icon-not-found`, `.rp-icon-timeout`... ten of them), Light and Dark | An empty state reads as a message, not a broken page |
| Menus, selects, top bar popovers | Fade in from 4px above and 98% (180ms) | They open from their trigger |
| Dialogs and drawers | Backdrop fades (200ms); the dialog grows from 96% (240ms); a drawer slides in from its side (300ms) | Keeps the place and the direction |
| Snackbars | The library's slide-up, on the V2 ease-out; no slide with reduced motion | One family of curves |
| Loading skeletons | A flat pulse three times, then still | No gradients; nothing moves for more than 5 seconds |

Curves (theme-v2.css): `--v2-ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` for interface motion, `--v2-ease-pop` `cubic-bezier(0.34, 1.56, 0.64, 1)` for the side bar hover, `--v2-ease-drawer` `cubic-bezier(0.32, 0.72, 0, 1)` for drawers. Charts use an ease-out cubic, `cubic-bezier(0.33, 1, 0.68, 1)`.

- Nothing moves with the system setting *Reduce motion* (`prefers-reduced-motion`), while Tweak is open or editing, or when printing: the page shows its final state.
- Charts out of view (below the fold, or above it after the version switch kept the scroll) wait until they are on screen. A chart that is already on screen when it first gets near (a tab, a fast scroll) stays still.
- Nothing is saved into the page: `motion-v2.js` animates with the Web Animations API and puts each counted number back exactly as written, so Tweak and the checker see the same markup.
- Pictograms are SVG images with their own animation inside: they play from when the page opens (not when scrolled into view), stop by 5 seconds and stay still with reduced motion (checked in Chrome: one frame throughout with reduced motion; with motion the frames change until 4.5 s and the last one equals the still drawing).
- Not animated on purpose: page load of tiles and text, tables and the small bars in them, tooltips (they appear on every hover), tabs, the side bar panel. Add them only with a reason.
- Screenshots: emulate reduced motion, or call `rpMotionStop()` in the page, to capture final states.

## Accessibility

**Target: WCAG 2.2 level AA, in Light and Dark.** That is the level of EN 301 549 v4.1.1, the European standard for accessible ICT, published on 2 September 2026 and built on WCAG 2.2 ([AccessiWay](https://www.accessiway.com/legal-guidance/en-301-549), [Level Access](https://www.levelaccess.com/compliance-overview/en-301-549-compliance/)). The version cited today in the EU Official Journal, v3.2.1, is built on WCAG 2.1 AA, so meeting 2.2 AA meets both. The European Accessibility Act (Directive (EU) 2019/882, [EUR-Lex](https://eur-lex.europa.eu/eli/dir/2019/882/oj)) applies since 28 June 2025 to a closed list of consumer services; whether it covers the ReviewPro admin app, and which customer contracts or tenders ask for EN 301 549, is for Legal to confirm `[TBD — Requires Input]`. V2 does not wait for that answer: it meets the standard either way. Criteria: [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

What V2 guarantees, and where:

| Criterion | What V2 does | Where |
|---|---|---|
| 1.4.3 Contrast (text) | Every text 4.5:1 (large 3:1) on its surface in both themes, placeholders and helper text included | theme tokens, § 3 and § 7 |
| 1.4.11 Non-text contrast | Field outlines, checkbox and radio glyphs, switches, icon-only controls, focus rings and chart marks 3:1 | theme § 3, § 4, § 7 |
| 1.4.1 Use of colour | Charts with several colours have legends with values; goals say "On track" / "Off track"; status chips have text | page markup, rule V2-9 |
| 2.1.1, 2.1.2, 2.4.3 Keyboard | Every control reachable with Tab in a logical order; selects, menus, popovers, dialogs, drawers, tabs and the side bar work with Enter, Space, arrows and Escape, and give focus back; dialogs keep focus inside | `shared.js` (both versions) |
| 2.4.1 Bypass blocks | "Skip to main content" is the first Tab stop and moves focus to the content | `make-v2.py`, theme § 7 |
| 2.4.7, 2.4.11 Focus visible, not hidden | One solid 2px ring on every control; the page scrolls a focused control clear of the top bar and the bottom switch | theme § 7 (`scroll-padding`) |
| 2.5.8 Target size | Targets 24px or more; the 8px rail edge has a 32px Expand navigation button | `make-v2.py`, theme § 7 |
| 1.4.10 Reflow, 1.4.4 Resize text | Works at 320 CSS px (400% zoom): nothing hidden, rows wrap, grids go to one column, tables scroll inside their tile | theme § 7 |
| 1.4.13 Content on hover or focus | Tooltips show on focus too, stay while the focus scrolls, and Escape closes them | `shared.js` |
| 2.2.2, 2.3.3 Motion | Nothing loops for more than 5 seconds; nothing moves with reduced motion | theme § 6, `motion-v2.js` |
| 4.1.2, 4.1.3 Name, role, value; status messages | Every control has a name; required fields say so; snackbars are announced (`role="status"`) | `shared.js`, markup |
| Windows high contrast | Focus rings are outlines; field borders and selections stay visible | theme § 7 |

How it is checked: `python3 .kiro/scripts/a11y-check.py mockups/<slug>` loads each page in Chrome, walks it with real Tab presses (every stop must show a 3:1 focus ring and stay visible), drives each component with the keyboard, measures every text and control against the colour behind it, tests reduced motion, 200% and 400% zoom and wider text spacing, in Light and Dark. A V2 page is shared only with **no errors**. Warnings are a look-at list. On Current UI pages the same check lists the library's own issues as `library` warnings: they are the product backlog in `MODERNISATION-PLAN.md` § Accessibility, not fixed in the faithful mockup.

Accepted exceptions: the loading spinner keeps turning while something loads (essential); the version switch and the Tweak editor are kit tools, not product; data tables and charts scroll sideways inside their tile at 320px (WCAG allows two-dimensional content). **The switch track** (25 Nov 2026): the library's off track (`background/element/control`, 20%) is under 3:1, by Laura's decision (round 15: no outline); the knob (`control-knob-off`, 60%) carries the 3:1 (3.56:1 Light, 4.89:1 Dark) and, with its position, tells on from off, which is what 1.4.11 asks. `a11y-check.py` measures only the track, so it reports the switch as an error (the showcase: 3 per theme) until the check also reads the knob. Decision pending: change the check, or give the V2 switch an outline again.

What a mockup cannot prove, and the product build must still do: screen reader passes (NVDA with Chrome, VoiceOver with Safari) on the real React components; announcements for content that updates on its own; error messages tied to their fields; accessible PDF and Excel reports; a data table behind each chart; and testing with people who use assistive technology.

## Dark mode

Set by the switch (Light | Dark, saved in the browser) as `html[data-rp-theme="dark"]` on V2 pages. It is the library's Dark mode (the Dark values of the same tokens):

| Part | Value |
|---|---|
| Page, card, raised (menus, dialogs) | `background/app` `#111111`, `background/elevated` `#262626`; cards and menus keep a hairline (`border/container`, `border/floating`: 8% white) because shadows do not show |
| Side bar | `navigation/side-bar`: 3% white over the page |
| Text | `text/primary` 95% white, `text/secondary` 65% white; icons `foreground/` alike |
| Accent | `background/element/primary` blue 300 `#93C5FD` with dark text (`text/inverse`), links and the selected tab `text/active` blue 300; focus `state/focus` blue 400 |
| Status | softened: `state/success` pesto 400, `state/alert` ketchup 400, `state/warning` mustard 400; tints at 15% (`background/success`...) |
| Top bar | the same two blues as Light (`navigation/establishment`, `navigation/corporate`): white text 10:1 and 15:1 |
| Tooltip, toast | `background/elevated/inverse`: light grey with dark text |
| Energetic Green | unchanged, still only on the AI call to action; the AI chip `ai/background-subtle` |
| Pictograms | blue 300 lines on the card colour, blue 400 tints, an opaque grey badge |

Logos with dark ink are inverted; the establishment logo keeps a white tile.

## Branding requests

Not received yet. When the list arrives, add it here as a table (request, V2 rule that answers it, status) and point each V2 change at the request it answers.

## Open questions

- **The switch and the accessibility check** (25 Nov 2026): keep the library's switch without an outline and change `a11y-check.py` (`a11y-audit.js`) to accept a knob with 3:1, or give the V2 switch an outline? See Accessibility, accepted exceptions. Round 21: the V2 switch has an outline again (AC Components), `border/strong` at 1.5:1; its knob is 4.1:1. In Dark, the white knob on the red and amber tracks of an error or warning switch is under 3:1 (2.8 and 1.7): the library keeps the white knob; a dark knob there would need a token.
- **Night pictograms**: the dark colours (blue 300 lines, blue 400 tints) are a proposal; the library's Perkins pictograms have no Dark version.
- Success green: settled by the library (`pesto`); the old V2 greens derived from Energetic Green are gone.
- Unify the blues: settled by the library (one blue ramp; the action colour blue 800, the top bar blue 900 and 950).
- Legal scope: does the European Accessibility Act, or a customer contract, require EN 301 549 for the admin app? `[TBD — Requires Input]`
- **Ring KPIs of the KPI interactions pattern** (2 Dec 2026): their middle now follows the library (value centred, change under it), but the page draws its own thin rings (8% of the radius, square ends). Draw them like the KPI donut (14px ring, round ends on one value) in its V2 copy?
- **Shiji Day Sans** stays in the library's display styles (above); the product licence for display use is still open (DE-2337 open question 1).
