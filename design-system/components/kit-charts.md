# Chart interactions (KPI cards and charts)
Kit names (`kit-chart-*`, `kit-series-*`, `kit-legend-*`, `kit-kpi-*`, `kit-breakdown*`, `kit-filter-summary*`, `kit-word-cloud*`) for the interactions of the product's KPIs and charts, from starter 29. The product draws its charts with Highcharts and its popovers with the library Popover and Tooltip; the React names of these parts were not checked when the kit got them, so they are kit classes for now, listed in `../rp-map.json` under `kit`. Each class maps to one product part, so renaming later is one change in `../foundation/shared.css`, `../rp-map.json`, `../examples/29-kpi-interactions.html` and this doc (then run `python3 .kiro/scripts/build-docs.py`).

Charts stay inline SVG drawn by the page (rules.md 2). The kit gives the parts around them and shared.js wires them.

| Part | Classes and attributes | Product part |
|---|---|---|
| Hover popover | `data-rp-hover` on a `data-rp-menu` trigger, `rp-menu rp-popover` | Tooltip with rich content (KPI breakdown, filters) |
| KPI that opens it | `kit-kpi kit-kpi-trigger` (`role="button"`, `tabindex="0"`) | the metric of a card or a summary |
| Ring KPI | `kit-kpi-ring`, `kit-kpi-ring-chart` (SVG), `kit-kpi-ring-text` | donut and gauge cards (Mentions Volume, Total Conversations, Average Time) |
| Goal | `kit-kpi-goal` (a button opens the goal editor; a div only shows it), `kit-kpi-goal-text`, `kit-kpi-goal-date` | GoalIndicator |
| Popover content | `kit-kpi-popover` (`-wide`), `kit-breakdown`, `kit-breakdown-change`, `kit-breakdown-bar`, `kit-text-sentiment-neutral` | the breakdown of Total Reviews, Total Mentions, Management Response |
| Filters of a widget | `kit-filter-summary` (`-title`, `-metric`, `-name`, `-chips`) | the filter icon of a Dynamic Dashboard widget |
| Chart tooltip | `kit-chart-tooltip` (`-title`, `-row`, `-total`, `-sub`, `-table`, `-current`), built by shared.js; `kit-chart-tooltip-dark` (`data-kit-tip-variant="dark"`) for charts that are not Highcharts | Highcharts tooltip; the Tooltip of the conversion funnel |
| Hover parts | `data-kit-tip`, `data-kit-x`, `kit-chart-hit`, `kit-chart-marker` (`-on`), `kit-chart-hover` | Highcharts hover state, markers and halo |
| Legend | `button.kit-legend-item[data-kit-series]` with `aria-pressed`, `kit-legend-center`, `kit-legend-columns`, marks `kit-legend-mark` (`-line`, `-dashed`, `-dotted`, `-dot`, `-area`) | Highcharts legend: a click shows or hides the series, a hover fades the others |
| Series checkbox | `rp-checkbox kit-series-checkbox[data-kit-series]` with `style="--kit-series: …"` | the coloured checkboxes of Indexes Evolution and the legend under the chart |
| Series states | `kit-series-hidden`, `kit-series-faded` | |
| Word cloud | `kit-word-cloud`, `kit-word-cloud-word` (font-size and colour inline, tokens only) | GRI™ Key Drivers |

Series colours: the kit tokens `--kit-chart-*` (berry, coral, violet, pink, purple, indigo, lime, deep-orange, teal, azure, steel, sky, rose, lavender, mint, olive) next to the palette tokens (`--green-main`, `--red-main`, `--orange-main`, `--blue-*`). They were sampled from product screenshots and are not in `theme.palette`.

## Which popover opens how
| Opens on | Holds | Examples | Markup |
|---|---|---|---|
| Hover (and Enter from the keyboard) | Read-only information and links: a breakdown, the filters of a widget | KPI breakdowns, Metrics with applied filters | trigger with `data-rp-menu` + `data-rp-hover` |
| Hover, plain tooltip | One short text | the view of a widget (View: Not neutral), Set goal | `data-rp-tooltip` |
| Click | Fields and actions, or several links to choose from | the goal editor, a key driver | trigger with `data-rp-menu` |
| Pointer over the chart (or arrow keys on the focused chart) | The values of one point or period | every chart | `data-kit-tip` on the hit shapes |

A hover popover stays open while the pointer is on its trigger or on the popover, so its links can be reached, and closes 150 ms after the pointer leaves both. A click on the trigger pins it open; then it closes like any menu (outside click, Escape).

## KPI with a hover popover
```html
<div class="kit-kpi kit-kpi-trigger" role="button" tabindex="0" data-rp-menu="reviewsPopover" data-rp-hover aria-haspopup="dialog" aria-expanded="false" aria-label="Reviews Volume 660, +38, show the breakdown">
  <span class="kit-kpi-value">660</span><span class="rp-text-body2 rp-text-secondary">+38</span>
  <div class="rp-volume-bar" aria-hidden="true"><div class="rp-volume-bar-value" style="width: 89.4%"></div><div class="rp-volume-bar-value-neutral" style="width: 6.1%"></div></div>
</div>
<!-- at the end of <body> -->
<div class="rp-menu rp-popover kit-kpi-popover" id="reviewsPopover" role="dialog" aria-label="Total Reviews">
  <span class="rp-text-body2 rp-text-secondary">Total Reviews</span><span class="kit-kpi-value">660</span>
  <div class="kit-breakdown" style="grid-template-columns: minmax(0, 1fr) auto auto 64px">
    <span class="rp-text-success">Positive</span><span>590</span><span>89.4%</span><span class="kit-breakdown-bar"><span style="width: 89.4%; background: var(--green-main)"></span></span>
    <span class="kit-text-sentiment-neutral">Neutral</span><span>40</span><span>6.1%</span><span class="kit-breakdown-bar"><span style="width: 6.1%; background: var(--orange-main)"></span></span>
  </div>
  <a class="rp-link rp-text-body2" href="#">Go to Reviews Tracking</a>
</div>
```
A popover with nothing to focus takes the focus itself when it opens from the keyboard, so Escape and screen readers reach it.

## Goal and the goal editor
```html
<button type="button" class="kit-kpi-goal" data-goal="gri" data-rp-menu="goalPopover" aria-haspopup="dialog" aria-expanded="false">
  <span class="rp-icon rp-icon-goal rp-text-success"></span><span class="kit-kpi-goal-text"><span>Goal 85.0%</span><span class="kit-kpi-goal-date">by 30 Jun 2026</span></span>
</button>
```
The icon is green when the goal is reached, red when it is not, grey when there is no goal (the button then says Set goal; in a table it is an icon button with the Set goal tooltip). The editor is one `rp-popover` for every goal of the page (starter 29): title "{Metric} Goal", the Goal field with its unit as an adornment and the range as helper text, the Deadline, then Update goal (Set goal for a new one) and a delete icon button. Out of range: "Goal must be between 0% and 100%". The page script fills it before it opens (a capture click listener) and writes the goal back to every place that shows it.

## Filters of a widget
The blue filter icon after the widget title (`rp-icon-button rp-icon-button-size-small rp-icon-button-primary`, `data-rp-hover`) opens `kit-filter-summary`. One metric: only its chips. Several metrics: the title Metrics with applied filters, then one `kit-filter-summary-metric` per metric (dot, name, chips; a view is a line of text). A widget filtered by a view shows the icon with `data-rp-tooltip="View: Not neutral"` instead of a popover.
```html
<div class="rp-menu rp-popover kit-filter-summary" id="customFilters" role="dialog" aria-labelledby="customFiltersTitle">
  <span class="kit-filter-summary-title" id="customFiltersTitle">Metrics with applied filters</span>
  <div class="kit-filter-summary-metric"><span class="kit-filter-summary-name"><span class="kit-legend-mark kit-legend-mark-dot" style="--kit-series: var(--kit-chart-coral)"></span>Overall Score</span>
    <div class="kit-filter-summary-chips"><span class="rp-chip rp-chip-info">Flagged responses</span></div></div>
</div>
```

## Chart: tooltip, markers, keyboard
The page draws its SVG at the width of the tile (1 unit = 1px, so text stays 12px) and gives each point or period a hit shape:
```html
<svg class="kit-chart" tabindex="0" role="img" aria-label="Global Review Index™ evolution… Arrow keys read each point">
  <g data-kit-series="gri"><path d="…" style="fill: none; stroke: var(--kit-chart-berry); stroke-width: 2"/></g>
  <g class="kit-chart-marker" data-kit-x="12" data-kit-series="gri"><circle r="10" style="fill: var(--kit-chart-berry); fill-opacity: 0.25" …/><circle r="4.5" …/></g>
  <rect class="kit-chart-hit" data-kit-x="12" data-kit-tip="&lt;div class=&quot;kit-chart-tooltip-title&quot;&gt;13 Jan 2026&lt;/div&gt;…" …/>
</svg>
```
- `data-kit-tip` holds the tooltip HTML (escaped). shared.js shows it in `kit-chart-tooltip` at the pointer, on the left when there is no room on the right.
- Markers with the same `data-kit-x` in that SVG light up (`kit-chart-marker-on`); the hovered shape gets `kit-chart-hover`. Give a marker its fade with `fill-opacity`, never `opacity` (the class sets it).
- Tooltip rows: `<div class="kit-chart-tooltip-row"><span class="kit-legend-mark kit-legend-mark-line" style="--kit-series: …"></span><span>Global Review Index™: 87.50%</span></div>`; a goal row uses `kit-legend-mark-dashed`; `kit-chart-tooltip-total` for a bold total; `kit-chart-tooltip-table` (three columns, the header row grey, `kit-chart-tooltip-current` on the hovered row) for the quadrant.
- A breakdown under a bold line (a rate split by device): `kit-chart-tooltip-row kit-chart-tooltip-total` for the line, then `kit-chart-tooltip-row kit-chart-tooltip-sub` (indented, no mark) for each part.
- `data-kit-tip-variant="dark"` on the hovered part shows the tooltip with the look of the Tooltip (dark, 14px), as the conversion funnel does; bold lines are `<strong>`.
- `tabindex="0"` on the SVG: arrow keys walk the points (Home, End), Escape hides the tooltip. `rpChartTipHide()` hides it from the page.

## Legend and series checkboxes
```html
<section class="rp-tile" data-kit-chart="custom">
  … <svg class="kit-chart">…</svg>
  <div class="kit-legend kit-legend-columns">
    <button type="button" class="kit-legend-item" aria-pressed="true" data-kit-series="gri"><span class="kit-legend-mark kit-legend-mark-area" style="--kit-series: var(--kit-chart-berry)"></span>Global Review Index™</button>
    <button type="button" class="kit-legend-item" aria-pressed="false" data-kit-series="mentionsPrev"><span class="kit-legend-mark kit-legend-mark-dotted" style="--kit-series: var(--kit-chart-violet)"></span>Mentions Volume (Previous Period)</button>
  </div>
</section>
<!-- a table row: the checkbox in the colour of its line -->
<td><label class="rp-form-control-label"><input type="checkbox" class="rp-checkbox kit-series-checkbox" data-kit-series="location" style="--kit-series: var(--kit-chart-purple)" checked aria-label="Show Location in the chart" />Location</label></td>
```
| What | How (shared.js) |
|---|---|
| Scope | `[data-kit-chart]`, else the tile: the controls and the SVG parts with the same `data-kit-series` |
| Click a legend item, change a checkbox | toggles the series (`aria-pressed`, `checked`, `kit-series-hidden` on its SVG parts), syncs every control of that series in the scope and fires `kit-series-change` `{ series, visible }` on the scope |
| Hover or focus a shown legend item | the other series fade (`kit-series-faded`) |
| A series off on load | `aria-pressed="false"` (greyed in the legend) or an unchecked box |
| Redrawing | the page reads `rpSeriesVisible(scope, key)` and redraws on `kit-series-change` (to rescale its axes and leave out an axis with no series); `rpSeriesApply(scope)` hides the parts again when a page redraws without reading it |
| Tables | a series checkbox selects nothing: no highlighted row, no bulk bar |
| Labels with a total | a checkbox label may carry the total of its series, `Emails Delivered (4,376)`; `kit-legend-columns` takes `style="--kit-columns: 3"` for three columns |

## Rules
- Hover holds information, click holds actions. A popover with fields or with several links to choose from opens on click.
- Every series has a legend item, a checkbox or a name in the tooltip: never colour alone. A ring KPI carries its value in text and its breakdown in the popover.
- A Data grouping select (Daily, Weekly, Monthly) sits in the title actions of the tile and redraws the chart; Display picks what a chart compares (the quadrant).
- The previous period is the dotted version of its series; a goal is a dashed line in the colour of its series with a Goal tag on its axis.
- A Metric select next to Data grouping picks what an evolution chart shows (Abandoned rate, Completion rate, Drop-off rate); Data grouping always means Daily, Weekly, Monthly.
- Funnels: a flow (steps as bars, the guests that go on as green bands and the ones that leave as red bands, each with a tooltip) or a conversion funnel (one bar per step at its share of the first step, the rates in a dark tooltip), with the numbers of each step in a table under it.
- A breakdown bar in a table cell (`td > .kit-breakdown-bar`) is at least 80px wide; its spans take a width or `flex: 1` for the rest.
- Starter: `29-kpi-interactions.html`, five dashboards in the Dashboard select and the Cases pill.
