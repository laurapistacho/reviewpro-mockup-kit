# Detail pages (Guests › Profiles)
Kit names (`kit-detail-*`) for the parts of the detail pages of starter 28. The React components behind them in `@reviewpro/ui-components` were not checked when the kit got them, so they are kit classes for now, listed in `../rp-map.json` under `kit`. Each class maps to one product part and no page CSS or script depends on a kit-detail class for anything but that part, so renaming later is one change in `../foundation/shared.css`, `../rp-map.json`, `../examples/28-detail-pages.html` and this doc (then run `python3 .kiro/scripts/build-docs.py`).
| Part | Classes | Likely product component |
|---|---|---|
| Body | `kit-detail`, `kit-detail-main`, `kit-detail-aside` | the page layout: main column and a narrow column on the right |
| Paging | `kit-detail-pager`, `kit-detail-pager-label` | previous and next item with "Guest 3 of 51" / "Profile 6 of 68" |
| Figures | `kit-detail-summary`, `kit-detail-facts`, `kit-detail-fact`, `kit-detail-fields` | label and value pairs in a row or a column |
| Phase date | `kit-detail-date` | the date in an accordion summary |
| Event log | `kit-detail-log`, `kit-detail-event`, `-time`, `-title`, `-text` | the events of a stay |
## Rules
- The narrow column is 25% wide and never under 240px; under 900px the page is one column.
- The pager of an item sits where the item's details are: in the page header actions for a profile (`Profile 6 of 68`, next to the title), and above the narrow tile for a stay (`Guest 3 of 51`). Never centred over the whole page.
- An accordion with a date: the title does not grow, the date takes the room left over between two lines. Put the date in the summary, after the title: `<span class="rp-accordion-title">Post stay</span><span class="kit-detail-date">16 Sep 2026</span>`.
- Event: `<li class="kit-detail-event"><span class="rp-icon rp-icon-email"></span><span class="kit-detail-event-time">21:48</span><span class="kit-detail-event-title">Email sent</span><div class="kit-detail-event-text">…</div></li>`. The text part is optional.
- A table in a tile whose first column is not the one that names the row (a status chip first) marks the naming column with `rp-table-cell-primary` (see `rp-table.md`).
- Starter: `28-detail-pages.html`, with three cases in the Cases pill.
