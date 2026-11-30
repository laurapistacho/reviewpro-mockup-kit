# Filters (kit names)
Kit names (`kit-filter-*`) for the parts of the Filters dialogs, the applied filters and the semantic search (starter 30). Their React components in `@reviewpro/ui-components` were not checked when the kit got them, so they are kit classes for now, listed under Kit layout in `../HANDOFF.md`. Everything else in these screens is a library component: `rp-dialog`, `rp-tabs` with `rp-tab-counter`, `rp-select` (multiple, with search), `rp-text-field`, `rp-checkbox`, `rp-radio`, `rp-switch`, `rp-chip` with `rp-chip-delete`, `rp-accordion`, `rp-menu` and `rp-popover`, `rp-alert`, `rp-badge`.

## Renaming later
Each class maps to one product part. When the React names are known:
1. Rename the class in `../foundation/shared.css` (the FILTERS section) and move its entry in `../rp-map.json` from `kit` to `components` with its React name, import and props.
2. Replace the class in `../examples/30-filters.html` (markup and the page script, which writes the dialogs from strings) and in this doc.
3. Run `python3 .kiro/scripts/build-docs.py` and `python3 .kiro/scripts/check-mockup.py --all`.

| Part | Classes | Where |
|---|---|---|
| Applied filters | `kit-filter-applied` (`-head`, `-chips`, `-actions`), on the page `+ kit-filter-banner` | Top of the Filters dialog; the page under the toolbar after Apply |
| Range | `kit-filter-range`, `-range-scale` | Simple GSOR: Overall, Recommend, question ratings |
| Advanced row | `kit-filter-row` (`-label`, `-delete`, `-controls`, `-pair`, `-or`), `kit-filter-or-pill`, `kit-filter-and` | Advanced GSOR (Surveys) |
| Condition card | `kit-filter-card` (`-head`, `-body`, `-or`, `-or-head`), `kit-filter-and-label` | Advanced GCOMMS (Stay List) |
| Field picker | `kit-filter-picker` (`-count`, `-item`, `-empty`) inside `rp-menu rp-popover` | Add establishment / response filters, the OR field |
| Counts | `kit-filter-counts`, `kit-filter-count` | Responses, Establishments, Guest stays, Mentions next to the actions |
| Semantic search | `kit-filter-query` (`-input`, `-op`, `-paren`, `-tool`), `kit-filter-chips`, `kit-filter-recent` | Semantic › Mentions › Search |
| Text | `kit-filter-section-title`, `kit-filter-intro` | Section titles and one-line explanations |

## The flow every case shares
- The filter button in the toolbar opens the dialog; its badge counts the applied filters.
- Applying shows the banner: "N filters applied", a removable chip per filter, and Refine results (opens the dialog), Update view (only when a saved view is open and its filters changed), Save as new view, Download report, Clear filters.
- Save as new view: name (required; Save view is off with a tooltip until there is one), Management Response strategy (Surveys only, then a confirmation), default view, apply to each establishment of the group, Me (always), and users with access to the group or its establishments, with specific users.
- The View select lists the saved views with edit (opens the dialog with Delete view) and pin (the default view). Guest Communications allows several views at once and then shows an info alert: the stays must be in every selected view.

## Applied filters on the page
```html
<section class="kit-filter-applied kit-filter-banner" aria-label="Applied filters">
  <button type="button" class="kit-filter-applied-head" aria-expanded="true"><span class="rp-icon rp-icon-down"></span><span class="rp-icon rp-icon-filter"></span>3 filters applied</button>
  <div class="kit-filter-applied-chips">
    <span class="rp-chip rp-chip-size-small">Overall<button type="button" class="rp-chip-delete" aria-label="Remove Overall"><span class="rp-icon rp-icon-close"></span></button></span>
  </div>
  <div class="kit-filter-applied-actions">
    <button type="button" class="rp-ghost-button"><span class="rp-icon rp-icon-edit"></span>Refine results</button>
    <button type="button" class="rp-ghost-button"><span class="rp-icon rp-icon-save"></span>Save as new view</button>
  </div>
</section>
```
Inside the dialog the same block has no `kit-filter-banner` and no actions.

## Advanced row with an OR condition
```html
<div class="kit-filter-row">
  <div class="kit-filter-row-label">State <span class="rp-chip rp-chip-size-small rp-chip-info">Location</span></div>
  <button type="button" class="rp-icon-button rp-icon-button-size-small kit-filter-row-delete" aria-label="Delete State"><span class="rp-icon rp-icon-delete"></span></button>
  <div class="kit-filter-row-controls"><!-- rp-select --><button type="button" class="rp-default-button rp-default-button-size-small"><span class="rp-icon rp-icon-add"></span>OR</button></div>
</div>
<div class="kit-filter-row kit-filter-row-or"><div class="kit-filter-row-label"><span class="kit-filter-or-pill">OR</span>Check-in time …</div>…</div>
<div class="kit-filter-and">AND</div>
```

## Semantic query
Terms are `rp-chip rp-chip-size-small rp-chip-info` with `rp-chip-delete`; between two terms a `kit-filter-query-op` (AND / OR, a menu changes it); a group is two `kit-filter-query-paren`. The logic button at the end (`rp-icon-logic`) adds OR, AND, AND group, OR group. Up to 3 terms: then the button is off with "Add up to 3 categories or concepts to your search", and the chips to pick from are `rp-chip-disabled`. Search is off while the query ends with an operator or an empty group. The applied search shows only as the badge on the search button.
