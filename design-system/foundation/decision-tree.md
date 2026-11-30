# Pattern Decision Tree

Map the request to a starter, then read its section in `../pattern-blueprints.md` and only the component docs you need.

```
Tables (one pattern, starters 09–16; the Cases pill at the bottom of each opens the others). Decide the table type first
(components/rp-table.md § 1): read and compare = analysis, analyse and act = hybrid, find and go = index, edit row by row =
operations. Then Simple (no toolbar, ≤ 2 single filters in the headers) or Complex (toolbar).
"compare" / "by country / market / source" / "KPIs per row" / "change vs previous period" / "results" / "breakdown" / "ranking"
  → 10 Analysis table: field-as-header filter, change columns, bars, highlighted total row on top (Regular)
"group → establishments" / "expand" / "drill down in the table" / "by language and establishment"
  → 11 Accordion table: parent rows expand into child rows, two-level header, pinned first column (Compact)
"goals" / "analyse and act" / "KPIs and actions in one list"
  → 12 Hybrid table: tile tabs, toolbar (selects, search field, clear all, Sort by), bulk bar, column actions, trash per row
"rules" / "turn on and off" / "search in a column" / "delivery channels"
  → 13 Index table: switch column with a select-all switch, searchers in the headers, icon chains, resizable columns
"list where each row opens its settings" / "navigator list"
  → 14 Index navigation: clickable rows (mouse and keyboard) open a drawer, field-as-header filter
"enter figures" / "edit in the table" / "monthly data" / "STR"
  → 15 Editable table: edit tile, inline fields, reset per row, an input method toggle (Comfortable)
"reorder rows" / "order of a list in a table" / "edit a table in a tile and reorder it" / "draggable rows"
  → 16 Draggable rows: an edit table in an edit tile, rows that move by the handle in the first column or by Move up / Move down in the kebab
Any other list or table (the general case, after the specific ones above):
"list" / "table" / "manage …" / "users" / "settings page with items" / "take action on items" / "bulk actions" / "filter chips"
  → 09 Settings list: title actions, toolbar (folded searcher → chip, selects, Filters drawer, Export, Sort by), switch after the
    checkbox, kebab per row, bulk bar with overflow, pagination, add / edit drawer, delete dialog. Keep only what the request needs
  → Items are created or edited in a drawer → keep the drawer of 09
  → Short create form (2–5 fields) → dialog: 07

"settings" / "hub" / "overview of options"
  → 01 Settings hub: tiles with link cards in a 3-column grid

"dashboard" / "KPIs" / "overview" / "chart"
  → 02 Dashboard: page title + toolbar (selectors, Actions menu) + KPI tiles + chart tile + table tile

"toggle" / "concepts or topics" / "switch the data" / "switch the view" / "corporate or establishment dashboards"
  → 03 Toggle button: a content switch (same tiles, other data) and a view switch (other dashboards); keep the screen you need

"tabs" / "hotel vs restaurants" / "two kinds of the same list"
  → 04 Tabs in a tile: tile tabs + one table per tab + edit drawer

"edit" / "profile" / "form" / "configuration"
  → 05 Edit form: one tile per section, fields in kit-form, TileActions (Cancel, Save changes)

"inbox" / "tracking" / "reviews to reply" / "list → detail"
  → 06 Tracking inbox: filtered list + View opens a detail drawer with a reply composer

"create" / "new" / "confirm" / "delete"
  → 07 Dialog form: list with a "Create …" dialog (md) and a delete confirmation (xs)

"wizard" / "steps" / "create survey"
  → 08 Wizard: stepper in a tile, one panel per step, Back / Next / action verb
"survey responses" / "answers" / "expandable rows" / "list of records with details"
  → 17 Response list: summary tile + accordion rows that expand into their details + reply drawer
"translation" / "languages" / "multilingual" / "email template" / "texts in several languages"
  → 18 Translation editor: preview of one language next to the editor of another, completion chip per section
"upload" / "image" / "logo" / "photo" / "crop" / "custom tile images" / "set the image of …"
  → 19 Upload: a tile per image; the pencil opens an edit tile with the image uploader, a chosen image opens the image editor

Drag and Drop (one pattern, starters 20–21; the Cases pill opens the other). Rows of a table: 16 Draggable rows (Tables).
"drag and drop" / "reorder" / "move by dragging" / "order of questions, cards or items" / "add by dragging from a panel"
  → 20 Drag and drop cards: cards that move by their handle, a palette that drops new items (survey questions)
"edit the dashboard" / "arrange widgets" / "move widgets between sections" / "dashboard layout"
  → 21 Drag and drop widgets: containers of widgets (one level), the drop waits 2 s over one area

"detail panel" / "side panel" / "open the detail next to the list" / "topic detail" / "compare a row with the page"
  → 22 Detail side panel: a click on a row opens a persistent drawer next to the page; in group view the establishments first
"pick several items" / "add items to a category" / "two lists" / "available and selected" / "choose establishments" / "transfer list"
  → 23 Two-list selection: Available and Selected side by side, Add and Remove; cases Semantic categories (concepts or topics) and
    Establishments (Survey Settings: The following establishments, Groups or All establishments). Keep the case you need
"settings page with sections" / "edit a section" / "pencil" / "edit in place" / "edit on another page" / "survey settings"
  → 24 Editable tiles: tiles that read, with a pencil. Same-page editing (the tile turns into the edit variant, Cancel and Save)
    or new-page editing (the pencil opens a page with the form). Keep the case you need
"design builder" / "theme" / "customise the survey look" / "live preview" / "colours and fonts" / "device preview"
  → 25 Design builder: a settings panel of accordions next to a live preview in a device frame, Undo last change, Preview changes
"add a metric" / "metrics editor" / "metric configuration" / "metric library" / "evolution chart" / "configure a dashboard metric" / "preview next to the options" / "steps panel"
  → 26 Dashboard metrics editor: steps, options and a live preview side by side; Single Metric case and Chart case
"messaging" / "conversations" / "chat" / "inbox of messages" / "WhatsApp" / "reply to a guest" / "assign to me" / "quick replies" / "chat bubbles"
  → 27 Messaging conversations: folders, conversation list, thread, composer and the side panel (kit-chat-*)
"detail page" / "profile" / "guest profile" / "stay detail" / "open a row" / "page of one item" / "previous and next item" / "narrow details tile" / "activity log"
  → 28 Detail pages: a list that opens a page of one item, tiles in the main column, the item's details in a narrow tile on the right (kit-detail-*)
"KPI popover" / "hover a KPI" / "breakdown on hover" / "chart tooltip" / "legend that hides a series" / "show and hide KPIs" / "checkboxes that show lines" / "group by" / "data grouping" / "daily weekly monthly" / "goal" / "edit a goal" / "applied filters" / "donut" / "gauge" / "pie" / "word cloud" / "key drivers" / "quadrant" / "heat map" / "busy hours" / "evolution chart" / "stacked columns" / "funnel" / "conversion funnel" / "completion funnel" / "flow" / "sankey" / "drop-off" / "horizontal bars" / "chatbot performance" / "delivery evolution"
  → 29 KPI interactions: a Dynamic Dashboard of five dashboards (metric cards, evolution charts, charts with a table, funnels, more chart types) with hover popovers (breakdowns, filters) and click popovers (goal editor, key driver), chart tooltips, legends and series checkboxes (kit-charts.md). Keep the widgets you need
"filters" / "filter dialog" / "applied filters" / "save as a view" / "update view" / "advanced filters" / "AND / OR conditions" / "search by concept"
  → 30 Filters: the Filters dialog in five product flavours (Cases pill), the applied filters banner, saved views

Nothing fits → 00 Blank page + compose from tiles (below)
```

## Pattern → starter example
| # | Starter | Shell section |
|---|---------|---------------|
| 00 | `examples/00-blank-page.html` | Settings |
| 01 | `examples/01-settings-hub.html` | Settings |
| 02 | `examples/02-dashboard.html` | Reviews › Dashboard |
| 03 | `examples/03-toggle-button.html` | Semantic › Dashboard and Dynamic Dashboard (establishment and corporate view) |
| 04 | `examples/04-tabs-tile.html` | Settings |
| 05 | `examples/05-edit-form.html` | Settings › Your Profile |
| 06 | `examples/06-tracking-inbox.html` | Reviews › Tracking |
| 07 | `examples/07-dialog-form.html` | Manage › Alerts |
| 08 | `examples/08-wizard.html` | Surveys |
| 09 | `examples/09-settings-list.html` (Tables) | Settings › Organisation |
| 10 | `examples/10-analysis-table.html` (Tables) | Reviews › Results |
| 11 | `examples/11-accordion-table.html` (Tables) | Semantic › Results |
| 12 | `examples/12-hybrid-table.html` (Tables) | Manage › Goals |
| 13 | `examples/13-index-table.html` (Tables) | Settings › Messaging (account view) |
| 14 | `examples/14-index-navigation.html` (Tables) | Settings › Organisation (account view) |
| 15 | `examples/15-editable-table.html` (Tables) | Revenue Optimizer › STR Data |
| 16 | `examples/16-draggable-rows.html` (Tables) | Settings › Digital Stay Settings › an integration › Establishment Settings (account view) |
| 17 | `examples/17-response-list.html` | Surveys › Responses |
| 18 | `examples/18-translation-editor.html` | Settings › Account Administration |
| 19 | `examples/19-upload.html` | Settings › Headers › an establishment › Custom Tile Images (account view) |
| 20 | `examples/20-drag-cards.html` (Drag and Drop) | Settings › Surveys › a survey › Questions (account view) |
| 21 | `examples/21-drag-widgets.html` (Drag and Drop) | Dynamic Dashboard in edit mode (establishment view) |
| 22 | `examples/22-detail-panel.html` | Semantic › Topic Results (establishment and group view) |
| 23 | `examples/23-two-list-selection.html` | Settings › Semantic Categories › New Category, and Settings › Surveys › a survey › Survey Settings (account view) |
| 24 | `examples/24-editable-tiles.html` | Settings › Surveys › a survey, its Survey Settings and Review Solicitation (account view) |
| 25 | `examples/25-design-builder.html` | Settings › Survey Design Builder › a theme › Design (account view) |
| 26 | `examples/26-dashboard-metrics-editor.html` | Dynamic Dashboard › Add Metric › Metric, and Evolution Chart (establishment view) |
| 27 | `examples/27-messaging-conversations.html` | Messaging › Conversations (establishment view) |
| 28 | `examples/28-detail-pages.html` | Guests › Profiles: list, a profile, a stay (establishment view) |
| 29 | `examples/29-kpi-interactions.html` | Dynamic Dashboard › My dashboards: four dashboards of KPI cards and charts (establishment view) |
| 30 | `examples/30-filters.html` | Surveys › Management Response, Surveys › Results by Question, Semantic › Mentions, Guests › Stay List (group view) |

## Composition (no pattern fits)
| Need | Use |
|------|-----|
| A widget, a form section, a card | `rp-tile` (+ title, content or table, actions) |
| Label / value pairs (read only) | `kit-label-value` in a `kit-grid` inside a tile |
| A number that matters | `kit-kpi` in a tile |
| A list of records | `rp-table` in `rp-tile-table`, with a density class (`rp-table.md` § 1) |
| A score per item | `rp-progress-bar` or `rp-volume-bar` |
| Status | `rp-chip` (small in tables) |
| Views of the same content | `rp-tabs` or `rp-toggle-button-group` |
| Filtering | toolbar `rp-search` + `rp-select` (`data-rp-filter`), more filters in a drawer |
| Feedback | `rpSnackbar`, `rp-alert`, `rp-placeholder` |
| A kanban or timeline | tiles in a `kit-grid`, chips for status |

## Selection components
| Choice | Component |
|---|---|
| One of 2–5 visible options | `rp-radio` group, or `rp-toggle-button-group` for views |
| One of many | `rp-select` |
| Several of many | `rp-select rp-select-multiple` |
| On / off that applies at once | `rp-switch` |
| Several independent options | `rp-checkbox` group |
