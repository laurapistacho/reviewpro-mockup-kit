/* ReviewPro HTML mockup kit — shared behaviors (no build step, no dependencies).
   Everything is wired by event delegation from the DS markup, so pages write no handlers for it:
   selects, menus, dialogs, drawers, snackbars, tabs, accordions, tile expand, switches, toggle buttons,
   chips, table selection / sort / filter / pagination, form validation, side bar panels, tooltips.
   Declarative hooks on any element:
     data-rp-open="id"        open a dialog or drawer          data-rp-close         close the overlay it is in
     data-rp-menu="id"        open the menu with that id        data-rp-snackbar="…"  show a snackbar
     data-rp-validate="…"     check required fields, then show the snackbar "…" (and close the overlay)
     data-rp-hover            on a data-rp-menu trigger: the popover opens on hover   data-kit-series / data-kit-tip   charts
   Public API: rpOpen(id) · rpClose(id) · rpSnackbar(message, variant) · rpRefreshTable(tableOrId) ·
   rpSeriesVisible(scope, key) · rpSeriesApply(scope) · rpChartTipHide(). */
(function () {
  'use strict';
  var doc = document;
  function $$(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function closest(el, sel) { return el && el.nodeType === 1 ? el.closest(sel) : null; }
  function text(el) { return (el ? el.textContent : '').replace(/\s+/g, ' ').trim(); }
  function fire(el, name) { el.dispatchEvent(new Event(name, { bubbles: true })); }
  /* elements this script decorates at runtime (Tweak mode never saves these attributes) */
  function kb(el, attrs) { el._dlKb = true; Object.keys(attrs).forEach(function (k) { if (!el.hasAttribute(k)) el.setAttribute(k, attrs[k]); }); }

  /* ═══ SNACKBAR — rpSnackbar('Report scheduled'), rpSnackbar('Failed to save changes', 'error') ═══
     variants: confirmation (default) · info · warning · error. Position: data-rp-snackbar-position on <body>. */
  var SNACK_ICON = { confirmation: 'check', info: 'info', warning: 'warning', error: 'error' };
  function stack() {
    var s = doc.querySelector('.rp-snackbar-stack');
    if (!s) {
      s = doc.createElement('div');
      var pos = doc.body.getAttribute('data-rp-snackbar-position');
      s.className = 'rp-snackbar-stack' + (pos === 'center' || pos === 'right' ? ' rp-snackbar-stack-' + pos : '');
      s.setAttribute('data-dl-runtime', '');
      s.setAttribute('aria-live', 'polite');
      doc.body.appendChild(s);
    }
    return s;
  }
  function closeSnack(el) {
    if (!el || el._closing) return;
    el._closing = true;
    el.classList.add('rp-snackbar-leave');
    setTimeout(function () { el.remove(); }, 200);
  }
  window.rpSnackbar = function (message, variant, opts) {
    variant = SNACK_ICON[variant] ? variant : 'confirmation';
    opts = opts || {};
    var el = doc.createElement('div');
    el.className = 'rp-snackbar rp-snackbar-' + variant;
    el.setAttribute('role', variant === 'error' ? 'alert' : 'status');
    el.setAttribute('data-dl-runtime', '');
    el.innerHTML = '<span class="rp-icon rp-icon-' + SNACK_ICON[variant] + '"></span><span class="rp-snackbar-message"></span>' +
      (opts.action ? '<button type="button" class="rp-ghost-button rp-snackbar-action"></button>' : '') +
      '<button type="button" class="rp-icon-button rp-icon-button-size-small" aria-label="Close message"><span class="rp-icon rp-icon-close"></span></button>';
    el.querySelector('.rp-snackbar-message').textContent = message;
    if (opts.action) {
      var a = el.querySelector('.rp-snackbar-action');
      a.textContent = opts.action;
      a.onclick = function () { if (opts.onAction) opts.onAction(); closeSnack(el); };
    }
    el.querySelector('.rp-icon-button').onclick = function () { closeSnack(el); };
    stack().appendChild(el);
    setTimeout(function () { closeSnack(el); }, opts.duration || 5000);
    return el;
  };
  window.showToast = window.rpSnackbar; /* the Daylight kit name, so older prompts still work */

  /* ═══ OVERLAYS — dialogs and drawers. Hidden until .open; X ([data-rp-close]), backdrop and Escape close them ═══ */
  var OVERLAY = '.rp-dialog-overlay, .rp-drawer-overlay';
  var opened = [];
  function focusables(root) {
    return $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])', root)
      .filter(function (e) { return e.offsetParent !== null || e === doc.activeElement; });
  }
  function overlayEl(id) {
    var o = typeof id === 'string' ? doc.getElementById(id) : id;
    if (!o) return null;
    return o.matches(OVERLAY) ? o : (o.closest(OVERLAY) || o.querySelector(OVERLAY) || o);
  }
  window.rpOpen = function (id, opener) {
    var o = overlayEl(id);
    if (!o) { console.warn('[rp] no dialog or drawer with id', id); return; }
    closeMenus();
    hideTip();
    o.classList.add('open');
    opened = opened.filter(function (x) { return x.o !== o; });
    opened.push({ o: o, f: opener || doc.activeElement });
    var box = o.querySelector('.rp-dialog, .rp-drawer') || o;
    if (!box.hasAttribute('role')) kb(box, { role: 'dialog', 'aria-modal': 'true' });
    var first = focusables(box).filter(function (e) { return !e.matches('[data-rp-close]'); })[0] || focusables(box)[0];
    setTimeout(function () { if (first) first.focus(); }, 0);
  };
  window.rpClose = function (id) {
    var o = id ? overlayEl(id) : (opened.length ? opened[opened.length - 1].o : null);
    if (!o) return;
    o.classList.remove('open');
    var rec = opened.filter(function (x) { return x.o === o; })[0];
    opened = opened.filter(function (x) { return x.o !== o; });
    if (rec && rec.f && rec.f.focus && doc.contains(rec.f)) rec.f.focus();
  };
  window.openModal = window.rpOpen; window.closeModal = window.rpClose; window.openPanel = window.rpOpen; window.closePanel = window.rpClose;
  function topOverlay() { for (var i = opened.length - 1; i >= 0; i--) if (opened[i].o.classList.contains('open')) return opened[i].o; return null; }

  /* ═══ MENUS — page menus (kebab, actions, top bar) open with data-rp-menu="id"; select menus live inside .rp-select ═══ */
  function parentMenu(el) { return el && el.parentElement ? closest(el.parentElement, '.rp-menu') : null; }
  function innerMenu() { var o = $$('.rp-menu.open'); return o.filter(function (m) { return !o.some(function (x) { return x !== m && m.contains(x); }); }).pop() || null; }
  function closeMenus(except) {
    $$('.rp-menu.open').forEach(function (m) {
      if (except && (m === except || m.contains(except))) return;
      m.classList.remove('open');
      unplace(m);
      if (m._trigger) m._trigger.setAttribute('aria-expanded', 'false');
      var sel = closest(m, '.rp-select');
      if (sel) sel.classList.remove('open');
    });
  }
  /* every menu opens fixed at its trigger, on top of every layer, so a tile, a table, a drawer or a dialog never clips it or scrolls
     for it. It opens where it fits: below its trigger and from its left edge; above it when there is no room below; from its right
     edge when it would pass the right edge of the window (and back to the left edge when that passes the left edge). With no room
     on either side it takes the larger side and scrolls (popovers keep their size). */
  function room(menu, r) {
    var vh = window.innerHeight, below = vh - r.bottom - 12, above = r.top - 12, h = menu.offsetHeight;
    var up = h > below && above > below, space = up ? above : below;
    if (h > space && !menu.classList.contains('rp-popover')) { menu.style.maxHeight = Math.max(120, space) + 'px'; h = menu.offsetHeight; }
    return { up: up, h: h };
  }
  function place(menu, trigger) {
    if (menu._rpStyle === undefined) menu._rpStyle = menu.getAttribute('style'); /* put back when the menu closes */
    menu.classList.add('rp-menu-fixed');
    menu.style.maxHeight = '';
    /* a select menu is at least as wide as its field (min-width: 100% would be the window once it is fixed) */
    var field = closest(menu, '.rp-select');
    if (field && !closest(menu, 'th.rp-table-head-filter')) menu.style.minWidth = field.getBoundingClientRect().width + 'px';
    // the menu of an inline header filter takes the width and the left edge of its header cell
    var cell = closest(menu, 'th.rp-table-head-filter');
    if (cell) menu.style.width = cell.getBoundingClientRect().width + 'px';
    var r = (cell || trigger).getBoundingClientRect(), w = menu.offsetWidth, fitV = room(menu, r), h = fitV.h;
    var left = menu.hasAttribute('data-rp-align-right') || r.left + w > window.innerWidth - 8 ? r.right - w : r.left;
    if (left < 8 && r.left + w <= window.innerWidth - 8) left = r.left;
    left = Math.min(left, window.innerWidth - w - 8); /* never past the right edge, even when the trigger scrolled out of view */
    var top = fitV.up ? r.top - h - 4 : r.bottom + 4;
    left = Math.max(8, left); top = Math.max(8, top);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    /* an ancestor with a transform, a filter or containment becomes the containing block of a fixed menu: correct for its offset
       (read from the ancestor, not from the menu, whose own opening animation would move its box) */
    var cb = fixedBase(menu);
    if (cb) { menu.style.left = (left - cb.x) + 'px'; menu.style.top = (top - cb.y) + 'px'; }
  }
  function fixedBase(menu) {
    for (var e = menu.parentElement; e && e !== doc.body && e !== doc.documentElement; e = e.parentElement) {
      var s = getComputedStyle(e);
      if (s.transform !== 'none' || s.perspective !== 'none' || s.filter !== 'none' || (s.backdropFilter && s.backdropFilter !== 'none') ||
          /paint|layout|strict|content/.test(s.contain || '') || (s.containerType && s.containerType !== 'normal') || /transform|filter|perspective/.test(s.willChange || '')) {
        var r = e.getBoundingClientRect();
        return { x: r.left + e.clientLeft, y: r.top + e.clientTop };
      }
    }
    return null;
  }
  function unplace(m) {
    if (m._rpStyle === undefined) return;
    if (m._rpStyle === null) m.removeAttribute('style'); else m.setAttribute('style', m._rpStyle);
    m._rpStyle = undefined;
    m.classList.remove('rp-menu-fixed');
  }
  function openMenu(menu, trigger, viaKeyboard) {
    closeMenus(menu);
    menu.classList.add('open');
    menu._trigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');
    place(menu, trigger);
    var search = menu.querySelector('input[type="search"], [data-rp-autofocus]');
    if (search) { search.value = ''; filterMenu(menu, ''); setTimeout(function () { search.focus(); }, 0); }
    else if (viaKeyboard) {
      var it = items(menu)[0] || focusables(menu)[0];
      /* a popover with nothing to focus (a read-only breakdown) takes the focus itself, so Escape and screen readers reach it */
      if (!it && menu.classList.contains('rp-popover')) { kb(menu, { tabindex: '-1' }); it = menu; }
      if (it) it.focus();
    }
  }
  function items(menu) { return $$('.rp-menu-item', menu).filter(function (i) { return !i.disabled && !i.hidden && i.offsetParent !== null; }); }
  function filterMenu(menu, q) {
    q = q.trim().toLowerCase();
    $$('.rp-menu-item', menu).forEach(function (i) { i.hidden = !!q && text(i).toLowerCase().indexOf(q) < 0; });
    $$('.rp-list-subheader, .rp-menu-group-label', menu).forEach(function (h) {
      var n = h.nextElementSibling, any = false;
      while (n && !n.matches('.rp-list-subheader, .rp-menu-group-label')) { if (n.matches('.rp-menu-item') && !n.hidden) any = true; n = n.nextElementSibling; }
      h.hidden = !any;
    });
    $$('[data-rp-menu-empty]', menu).forEach(function (e) { e.hidden = $$('.rp-menu-item', e.parentElement).some(function (i) { return !i.hidden; }); });
  }
  window.openKebabMenu = function (e, btn) { var m = doc.getElementById(btn.getAttribute('data-rp-menu') || 'rowMenu'); if (m) openMenu(m, btn); if (e) e.stopPropagation(); };

  /* ═══ SELECT — single (default) or .rp-select-multiple; .rp-select-search filters the options ═══ */
  function selectValue(sel) {
    var val = sel.querySelector('.rp-select-value');
    if (!val) return;
    var chosen = $$('.rp-menu-item-selected', sel).map(function (i) { return i.getAttribute('data-rp-value') || text(i); });
    var all = $$('.rp-menu-item', sel).length;
    var ph = sel.getAttribute('data-rp-placeholder') || 'Select';
    var label = !chosen.length ? ph
      : sel.classList.contains('rp-select-multiple') && chosen.length === all && sel.hasAttribute('data-rp-all-text') ? sel.getAttribute('data-rp-all-text')
      : sel.classList.contains('rp-select-multiple') && chosen.length > 2 ? chosen.length + ' selected'
      : chosen.join(', ');
    val.textContent = label;
    val.classList.toggle('rp-select-placeholder', !chosen.length);
  }
  function pick(item) {
    var sel = closest(item, '.rp-select');
    if (!sel) return;
    var multiple = sel.classList.contains('rp-select-multiple');
    if (multiple) {
      item.classList.toggle('rp-menu-item-selected');
      item.setAttribute('aria-selected', item.classList.contains('rp-menu-item-selected'));
    } else {
      $$('.rp-menu-item', sel).forEach(function (i) { i.classList.toggle('rp-menu-item-selected', i === item); i.setAttribute('aria-selected', i === item); });
    }
    selectValue(sel);
    fire(sel, 'change');
    if (!multiple) { closeMenus(parentMenu(sel)); var t = sel.querySelector('.rp-select-trigger'); if (t) t.focus(); }
  }
  window.rpSelectValues = function (sel) { return $$('.rp-menu-item-selected', sel).map(function (i) { return i.getAttribute('data-rp-value') || text(i); }); };

  /* ═══ TABLES — row selection + bulk bar, sort, filter (search + selects), pagination, empty state ═══ */
  /* a row's selection checkbox; a series checkbox (data-kit-series, § CHARTS) shows a line in a chart and selects nothing */
  var ROWBOX = 'td .rp-checkbox:not([data-kit-series])';
  function bodyRows(t) { return t && t.tBodies[0] ? $$(':scope > tr', t.tBodies[0]).filter(function (r) { return !r.classList.contains('rp-table-row-total') && !r.hasAttribute('data-rp-static') && !r.hasAttribute('data-rp-parent'); }) : []; }
  function kids(row) { var id = row.getAttribute('data-rp-row'); return id && row.parentNode ? $$(':scope > tr[data-rp-parent="' + id + '"]:not(.rp-table-row-pagination)', row.parentNode) : []; }
  function kidPager(row) { var id = row.getAttribute('data-rp-row'); return id && row.parentNode ? row.parentNode.querySelector(':scope > tr.rp-table-row-pagination[data-rp-parent="' + id + '"]') : null; }
  function syncSelection(t) {
    var rows = bodyRows(t).filter(function (r) { return !r.hidden; });
    var boxes = rows.map(function (r) { return r.querySelector(ROWBOX); }).filter(Boolean);
    rows.forEach(function (r) { var c = r.querySelector(ROWBOX); if (c) r.classList.toggle('rp-table-row-selected', c.checked); });
    var n = boxes.filter(function (c) { return c.checked; }).length;
    var head = t.querySelector('thead .rp-checkbox');
    if (head) { head.checked = boxes.length > 0 && n === boxes.length; head.indeterminate = n > 0 && n < boxes.length; }
    var tile = closest(t, '.rp-tile');
    var bulk = (t.id && doc.querySelector('.rp-toolbar-bulk[data-rp-table="' + t.id + '"]')) || (tile && tile.querySelector('.rp-toolbar-bulk'));
    updateCounts(t, n);
    if (bulk) {
      bulk.classList.toggle('open', n > 0);
      var cnt = bulk.querySelector('.rp-toolbar-bulk-count');
      if (cnt) cnt.textContent = (cnt.getAttribute('data-rp-label') || '{n} selected').replace('{n}', n);
    }
  }
  /* live counts: data-rp-label="{n} / {total} results found" (+ data-rp-label-selected=" - {selected} items selected" while rows are selected) */
  function updateCounts(t, selected) {
    if (!t.id) return;
    var shown = t._rpShown !== undefined ? t._rpShown : bodyRows(t).length, pager = pagerFor(t);
    var total = pager && pager.hasAttribute('data-rp-total') ? Math.max(parseInt(pager.getAttribute('data-rp-total'), 10), bodyRows(t).length) : bodyRows(t).length;
    $$('[data-rp-count-for="' + t.id + '"]').forEach(function (c) {
      var lab = (shown === 1 && c.getAttribute('data-rp-label-one')) || c.getAttribute('data-rp-label') || '{n} results';
      if (selected && c.hasAttribute('data-rp-label-selected')) lab += c.getAttribute('data-rp-label-selected');
      var n = !t._rpFiltered && lab.indexOf('{total}') > -1 ? total : shown; /* unfiltered: the whole list, not only the rows of the mockup */
      c.textContent = lab.replace('{n}', n).replace('{total}', total).replace('{selected}', selected || 0);
    });
  }
  function cellValue(row, idx) {
    var c = row.cells[idx];
    return c ? (c.getAttribute('data-rp-sort-value') || text(c)) : '';
  }
  /* sort: Unsorted → first direction (data-rp-sort-first on the th, default ascending) → the other → unsorted.
     A second header line with data-rp-sort-level="child" sorts the child rows inside each parent. */
  function sortIconOf(btn) { var l = btn.querySelectorAll('.rp-icon'); return l[l.length - 1]; }
  function setSortIcon(btn, dir) {
    var ic = sortIconOf(btn);
    if (!ic || !/rp-icon-(sort-by|arrow-up|arrow-down)\b/.test(ic.className)) return;
    ic.classList.remove('rp-icon-sort-by', 'rp-icon-arrow-up', 'rp-icon-arrow-down');
    ic.classList.add(dir === 'ascending' ? 'rp-icon-arrow-up' : dir === 'descending' ? 'rp-icon-arrow-down' : 'rp-icon-sort-by');
  }
  function sortBy(btn, force) {
    if (btn.tagName === 'TH') btn = btn.querySelector('.rp-table-sort') || btn;
    var th = closest(btn, 'th'), t = closest(th, 'table'), idx = th.cellIndex, child = btn.getAttribute('data-rp-sort-level') === 'child';
    var body = t.tBodies[0];
    if (!body) return;
    $$(':scope > tr', body).forEach(function (r, i) { if (r._rpOrder === undefined) r._rpOrder = i; });
    var prev = btn.getAttribute('data-rp-sorted') || (!child && th.getAttribute('aria-sort')) || 'none';
    var first = th.getAttribute('data-rp-sort-first') || 'ascending', other = first === 'ascending' ? 'descending' : 'ascending';
    var dir = force || (prev === 'none' ? first : prev === first ? other : 'none');
    $$('thead th', t).forEach(function (h) { h.classList.remove('rp-table-sorted'); h.removeAttribute('aria-sort'); });
    $$('thead .rp-table-sort', t).forEach(function (b) { b.removeAttribute('data-rp-sorted'); b.classList.remove('rp-table-sort-active'); setSortIcon(b, 'none'); });
    if (dir !== 'none') {
      th.classList.add('rp-table-sorted'); th.setAttribute('aria-sort', dir);
      btn.setAttribute('data-rp-sorted', dir); btn.classList.add('rp-table-sort-active'); setSortIcon(btn, dir);
    }
    var num = function (s) { var v = parseFloat(String(s).replace(/[^\d.,-]/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.')); return isNaN(v) ? null : v; };
    var byOrder = function (a, b) { return a._rpOrder - b._rpOrder; };
    var cmp = dir === 'none' ? byOrder : function (a, b) {
      var x = cellValue(a, idx), y = cellValue(b, idx), nx = num(x), ny = num(y);
      var r = nx !== null && ny !== null ? nx - ny : x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' });
      return dir === 'ascending' ? r : -r;
    };
    var rows = bodyRows(t), totals = $$(':scope > tr.rp-table-row-total', body);
    rows.sort(child ? function (a, b) { return 0; } : cmp);
    var tree = function (r) { body.appendChild(r); kids(r).sort(child || dir === 'none' ? cmp : byOrder).forEach(tree); var pg = kidPager(r); if (pg) body.appendChild(pg); r._rpKidPage = 0; };
    rows.forEach(tree);
    totals.forEach(function (r) { body.appendChild(r); });
    t._rpPage = 0;
    refreshTable(t);
  }
  function filtersFor(t) { return t.id ? $$('[data-rp-filter="' + t.id + '"]') : []; }
  /* a select value matches where it starts a word of the cell, so "Active" does not match "Inactive" */
  function startsWord(cell, v) {
    var c = String(cell).toLowerCase(), w = String(v).toLowerCase(), i = c.indexOf(w);
    while (i > -1) { if (!i || !/[a-z0-9\u00c0-\u024f]/.test(c.charAt(i - 1))) return true; i = c.indexOf(w, i + 1); }
    return false;
  }
  function matches(row, t) {
    return filtersFor(t).every(function (f) {
      if (f.classList.contains('rp-select')) {
        var vals = window.rpSelectValues(f), col = parseInt(f.getAttribute('data-rp-filter-column'), 10);
        var any = f.getAttribute('data-rp-filter-all') || 'All';
        if (!vals.length || vals.indexOf(any) > -1) return true;
        var cell = isNaN(col) ? text(row) : cellValue(row, col);
        return vals.some(function (v) { return startsWord(cell, v); });
      }
      var input = f.matches('input') ? f : f.querySelector('input');
      var q = input ? input.value.trim().toLowerCase() : '';
      if (!q) return true;
      var sc = searchColumn(f, t);
      return (isNaN(sc) ? text(row) : text(row.cells[sc])).toLowerCase().indexOf(q) > -1;
    });
  }
  /* the column a search filters: data-rp-filter-column, else the header cell it sits in (an inline header search);
     NaN = the whole row (a toolbar search) */
  function searchColumn(f, t) {
    var c = parseInt(f.getAttribute('data-rp-filter-column'), 10), th = closest(f, 'th');
    return !isNaN(c) ? c : th && t.contains(th) ? th.cellIndex : NaN;
  }
  function pagerFor(t) { return t.id ? doc.querySelector('.rp-table-pagination[data-rp-table="' + t.id + '"]') : null; }
  function perPage(pager) {
    var sel = pager && pager.querySelector('.rp-select');
    var v = sel ? parseInt(window.rpSelectValues(sel)[0], 10) : NaN;
    return isNaN(v) ? parseInt(pager && pager.getAttribute('data-rp-rows') || '10', 10) : v;
  }
  function refreshTable(t) {
    if (typeof t === 'string') t = doc.getElementById(t);
    if (!t) return;
    var rows = bodyRows(t), shown = rows.filter(function (r) { return matches(r, t); });
    var pager = pagerFor(t), size = pager ? perPage(pager) : shown.length || 1;
    var pages = Math.max(1, Math.ceil(shown.length / size));
    t._rpPage = Math.min(t._rpPage || 0, pages - 1);
    var from = t._rpPage * size;
    rows.forEach(function (r) { r.hidden = true; });
    shown.forEach(function (r, i) { r.hidden = !!pager && (i < from || i >= from + size); });
    if (pager) {
      var range = pager.querySelector('.rp-table-pagination-range');
      var total = pager.hasAttribute('data-rp-total') && !t._rpFiltered ? parseInt(pager.getAttribute('data-rp-total'), 10) : shown.length;
      if (range) range.textContent = shown.length ? (from + 1) + '-' + Math.min(from + size, shown.length) + ' of ' + Math.max(total, shown.length) : '0 of 0';
      var at = function (k, off) { var b = pager.querySelector('[data-rp-page="' + k + '"]'); if (b) b.disabled = off; };
      at('first', t._rpPage === 0); at('prev', t._rpPage === 0); at('next', t._rpPage >= pages - 1); at('last', t._rpPage >= pages - 1);
    }
    if (t.id) {
      $$('[data-rp-empty-for="' + t.id + '"]').forEach(function (p) { p.classList.toggle('rp-placeholder-show', shown.length === 0); });
      t._rpShown = shown.length;
    }
    syncChildren(t);
    syncFilterUi(t);
    syncSelection(t);
  }
  window.rpRefreshTable = refreshTable;
  /* child rows (data-rp-parent="id" → the row with data-rp-row="id") show while the parent is shown and expanded */
  function syncChildren(t) {
    var body = t.tBodies[0];
    if (!body) return;
    $$(':scope > tr[data-rp-parent]', body).forEach(function (r) {
      var p = body.querySelector(':scope > tr[data-rp-row="' + r.getAttribute('data-rp-parent') + '"]'), b = p && p.querySelector('.rp-table-expand');
      r.hidden = !p || p.hidden || !(b && b.getAttribute('aria-expanded') === 'true');
    });
    /* a group with a pagination row (tr.rp-table-row-pagination data-rp-parent) shows one page of its children */
    $$(':scope > tr.rp-table-row-pagination', body).forEach(function (pr) {
      var p = body.querySelector(':scope > tr[data-rp-row="' + pr.getAttribute('data-rp-parent') + '"]');
      if (!p || pr.hidden) return;
      var list = kids(p), pager = pr.querySelector('.rp-table-pagination'), size = perPage(pager), pages = Math.max(1, Math.ceil(list.length / size));
      p._rpKidPage = Math.min(p._rpKidPage || 0, pages - 1);
      var from = p._rpKidPage * size;
      list.forEach(function (k, i) { k.hidden = i < from || i >= from + size; if (k.hidden) $$(':scope ~ tr[data-rp-parent="' + k.getAttribute('data-rp-row') + '"]', body).forEach(function (g) { g.hidden = true; }); });
      var range = pager.querySelector('.rp-table-pagination-range');
      if (range) range.textContent = (from + 1) + '-' + Math.min(from + size, list.length) + ' of ' + list.length;
      var at = function (k, off) { var x = pager.querySelector('[data-rp-page="' + k + '"]'); if (x) x.disabled = off; };
      at('first', p._rpKidPage === 0); at('prev', p._rpKidPage === 0); at('next', p._rpKidPage >= pages - 1); at('last', p._rpKidPage >= pages - 1);
    });
  }
  function toggleExpand(btn) {
    var on = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', on);
    var t = closest(btn, 'table');
    if (t) syncChildren(t);
  }
  /* the values a filter applies (null = no filter) */
  function filterActive(f) {
    if (f.classList.contains('rp-select')) {
      var v = window.rpSelectValues(f), all = f.getAttribute('data-rp-filter-all') || 'All';
      return v.length && v.indexOf(all) < 0 ? v : null;
    }
    var i = f.matches('input') ? f : f.querySelector('input');
    return i && i.value.trim() ? [i.value.trim()] : null;
  }
  function filterLabel(f) {
    var l = f.getAttribute('data-rp-chip-label') || text(f.querySelector('.rp-field-label, .rp-table-head-filter-label'));
    return l || (f.classList.contains('rp-select') ? '' : 'Search');
  }
  /* applied filters → header state (inline filters), dismissible chips (.rp-toolbar-chips[data-rp-table]),
     the count badge ([data-rp-filter-count-for]) and the reorder lock (drag is off while filtered or sorted) */
  function syncFilterUi(t) {
    if (!t.id) return;
    var fs = filtersFor(t), n = 0, head = t.tHead && t.tHead.rows[t.tHead.rows.length - 1];
    /* chips only for filters the toolbar does not show: drawer or dialog filters, multiple selects, the collapsed searcher */
    var hiddenValue = function (f) { return !!closest(f, '.rp-drawer-overlay, .rp-dialog-overlay, .rp-toolbar-search') || f.classList.contains('rp-select-multiple'); };
    if (head) $$(':scope > th', head).forEach(function (h) { h.classList.remove('rp-table-head-filtered'); });
    fs.forEach(function (f) {
      var on = !!filterActive(f), th = closest(f, 'th'), col = parseInt(f.getAttribute('data-rp-filter-column'), 10);
      if (on && !th && head && !isNaN(col) && head.cells[col]) head.cells[col].classList.add('rp-table-head-filtered');
      if (th) {
        th.classList.toggle(th.classList.contains('rp-table-head-filter') ? 'rp-table-head-filter-applied' : 'rp-table-head-search-applied', on);
        if (th.classList.contains('rp-table-head-search')) headSearchUi(th, on ? filterActive(f)[0] : '');
        return;
      }
      if (on && f.classList.contains('rp-select') && hiddenValue(f)) n++;
    });
    $$('[data-rp-filter-count-for="' + t.id + '"]').forEach(function (c) { c.textContent = n; c.hidden = !n; });
    $$('.rp-toolbar-chips[data-rp-table="' + t.id + '"]').forEach(function (box) {
      $$('[data-rp-filter-chip]', box).forEach(function (c) { c.remove(); });
      var before = box.querySelector('[data-rp-clear-filters]');
      fs.forEach(function (f) {
        if (closest(f, 'th') || !hiddenValue(f)) return;
        (filterActive(f) || []).forEach(function (v) {
          var lab = filterLabel(f), c = doc.createElement('span');
          c.className = 'rp-chip rp-chip-size-small rp-chip-info';
          c.setAttribute('data-rp-filter-chip', '');
          c.innerHTML = '<span></span><button type="button" class="rp-chip-delete"><span class="rp-icon rp-icon-close"></span></button>';
          c.firstChild.textContent = (lab ? lab + ': ' : '') + (f.classList.contains('rp-select') ? v : '\u201c' + v + '\u201d');
          c.lastChild.setAttribute('aria-label', 'Remove filter ' + c.firstChild.textContent);
          c._rpFilter = f; c._rpValue = v;
          box.insertBefore(c, before);
        });
      });
    });
    var locked = !!t._rpFiltered || !!t.querySelector('thead [aria-sort]');
    $$('.rp-table-drag', t).forEach(function (b) { b.disabled = locked; });
  }
  /* closed searcher with a query: the second header line shows it (magnifier + text, opens the field) and the slot button clears it */
  function headSearchUi(th, q) {
    var head = th.querySelector('.rp-table-head'), btn = head && head.querySelector('[data-rp-head-search]');
    if (!btn) return;
    var val = head.querySelector('.rp-table-head-search-value');
    if (!val) {
      val = doc.createElement('button'); val.type = 'button'; val.className = 'rp-table-head-search-value'; val.setAttribute('data-rp-head-search', '');
      val.innerHTML = '<span class="rp-icon rp-icon-search"></span><span></span>';
      head.appendChild(val); /* the second line of the header: the label above, the slot button beside both */
      btn._rpLabel = btn.getAttribute('aria-label');
    }
    val.lastChild.textContent = q;
    val.setAttribute('aria-label', 'Edit search ' + q);
    var ic = btn.querySelector('.rp-icon');
    if (ic) { ic.classList.toggle('rp-icon-search', !q); ic.classList.toggle('rp-icon-close', !!q); }
    btn.setAttribute('aria-label', q ? 'Clear search ' + q : btn._rpLabel || btn.getAttribute('aria-label'));
  }
  function clearOneFilter(f, v) {
    if (f.classList.contains('rp-select')) {
      var all = f.getAttribute('data-rp-filter-all') || 'All';
      $$('.rp-menu-item', f).forEach(function (i) {
        var iv = i.getAttribute('data-rp-value') || text(i);
        if (iv === v) { i.classList.remove('rp-menu-item-selected'); i.setAttribute('aria-selected', 'false'); }
      });
      if (!f.querySelector('.rp-menu-item-selected')) $$('.rp-menu-item', f).forEach(function (i) { if (text(i) === all) { i.classList.add('rp-menu-item-selected'); i.setAttribute('aria-selected', 'true'); } });
      selectValue(f);
      fire(f, 'change');
    } else {
      var i = f.matches('input') ? f : f.querySelector('input');
      if (i) { i.value = ''; fire(i, 'input'); }
      var w = closest(f, '.rp-toolbar-search');
      if (w) w.classList.remove('rp-toolbar-search-open');
    }
  }
  /* pinned columns: the th marked rp-table-cell-pinned (and every column before it) stick to the left */
  function applyPins(t) {
    var head = t.tHead && t.tHead.rows[t.tHead.rows.length - 1];
    if (!head) return;
    var n = 0;
    $$(':scope > th', head).forEach(function (h, i) { if (h.classList.contains('rp-table-cell-pinned')) n = i + 1; });
    var lefts = $$(':scope > th', head).map(function (h) { return h.offsetLeft - head.cells[0].offsetLeft; });
    var box = t.parentElement, over = !!box && box.scrollWidth > box.clientWidth + 1; /* the divider shows only while the table scrolls */
    $$('tr', t).forEach(function (r) {
      if (r.parentNode === t.tHead && r !== head) return;
      $$(':scope > th, :scope > td', r).forEach(function (c, i) {
        var on = i < n && !(r.cells.length === 1 && c.colSpan > 1);
        c.classList.toggle('rp-table-cell-pinned', on);
        c.classList.toggle('rp-table-cell-pinned-last', on && over && i === n - 1);
        c.style.left = on && lefts[i] ? lefts[i] + 'px' : '';
        if (!c.getAttribute('style')) c.removeAttribute('style');
      });
    });
    $$('[data-rp-pin]', head).forEach(function (b) { b.setAttribute('aria-pressed', closest(b, 'th').classList.contains('rp-table-cell-pinned')); });
  }
  function togglePin(th) {
    var t = closest(th, 'table'), head = th.parentNode, on = !th.classList.contains('rp-table-cell-pinned');
    $$(':scope > th', head).forEach(function (h) { h.classList.remove('rp-table-cell-pinned'); });
    if (on) th.classList.add('rp-table-cell-pinned');
    applyPins(t);
    window.rpSnackbar(on ? text(th.querySelector('.rp-table-sort, .rp-table-head, .rp-table-head-filter-label') || th) + ' column pinned' : 'Column unpinned', 'info');
  }
  /* show / hide a column: header column actions (Hide) or a menu with data-rp-table and data-rp-column-toggle="index" items */
  function setColumnHidden(t, idx, hide) {
    $$('tr', t).forEach(function (r) { var c = r.cells[idx]; if (c && !(c.colSpan > 1)) c.hidden = hide; });
    $$('.rp-menu[data-rp-table="' + t.id + '"] [data-rp-column-toggle="' + idx + '"]').forEach(function (i) {
      i.classList.toggle('rp-menu-item-selected', !hide); i.setAttribute('aria-checked', !hide);
    });
  }
  function columnAction(item) {
    var menu = closest(item, '.rp-menu'), trig = menu && menu._trigger, th = trig && closest(trig, 'th');
    if (!th) return;
    var a = item.getAttribute('data-rp-column-action'), btn = th.querySelector('.rp-table-sort');
    if ((a === 'sort-asc' || a === 'sort-desc') && btn) sortBy(btn, a === 'sort-asc' ? 'ascending' : 'descending');
    else if (a === 'pin') togglePin(th);
    else if (a === 'hide') { setColumnHidden(closest(th, 'table'), th.cellIndex, true); window.rpSnackbar('Column hidden', 'info'); }
    trig.focus();
  }
  function syncColumnMenu(menu, trig) {
    var smt = menu.getAttribute('data-rp-table') && doc.getElementById(menu.getAttribute('data-rp-table'));
    if (smt && menu.querySelector('[data-rp-sort-by]')) {
      var hr = smt.tHead.rows[smt.tHead.rows.length - 1];
      $$('[data-rp-sort-by]', menu).forEach(function (i) { var h = hr.cells[parseInt(i.getAttribute('data-rp-sort-by'), 10)]; i.classList.toggle('rp-menu-item-selected', !!h && h.getAttribute('aria-sort') === (i.getAttribute('data-rp-sort-dir') || 'ascending')); });
    }
    var th = closest(trig, 'th');
    if (!th) return;
    $$('[data-rp-column-action="pin"]', menu).forEach(function (i) { var l = i.querySelector('.rp-menu-item-text') || i; l.lastChild.textContent = th.classList.contains('rp-table-cell-pinned') ? 'Unpin column' : 'Pin column'; });
    var sorted = th.getAttribute('aria-sort');
    $$('[data-rp-column-action^="sort-"]', menu).forEach(function (i) { i.hidden = !th.querySelector('.rp-table-sort'); i.classList.toggle('rp-menu-item-selected', sorted === (i.getAttribute('data-rp-column-action') === 'sort-asc' ? 'ascending' : 'descending')); });
  }
  /* column resize (.rp-table-resizable): drag the right edge of a header, double-click to fit the content again */
  function initResize(t) {
    var head = t.tHead && t.tHead.rows[t.tHead.rows.length - 1];
    if (!head) return;
    $$(':scope > th', head).forEach(function (h, i, all) {
      if (i === all.length - 1 || h.matches('.rp-table-cell-checkbox, .rp-table-cell-control, .rp-table-cell-actions') || h.querySelector('.rp-table-resize-handle')) return;
      var g = doc.createElement('span'); g.className = 'rp-table-resize-handle'; g.setAttribute('aria-hidden', 'true'); h.appendChild(g);
    });
  }
  function freezeWidths(t) {
    var head = t.tHead.rows[t.tHead.rows.length - 1];
    $$(':scope > th', head).forEach(function (h) { h.style.width = h.offsetWidth + 'px'; });
    t.style.tableLayout = 'fixed';
  }
  var resizing = null;
  doc.addEventListener('pointerdown', function (e) {
    var g = closest(e.target, '.rp-table-resize-handle');
    if (!g) return;
    var th = closest(g, 'th'), t = closest(th, 'table');
    freezeWidths(t);
    resizing = { th: th, t: t, x: e.clientX, w: th.offsetWidth };
    t.classList.add('rp-table-resizing');
    e.preventDefault();
  });
  doc.addEventListener('pointermove', function (e) {
    if (!resizing) return;
    resizing.th.style.width = Math.max(48, resizing.w + e.clientX - resizing.x) + 'px';
    applyPins(resizing.t);
  });
  doc.addEventListener('pointerup', function () { if (resizing) { resizing.t.classList.remove('rp-table-resizing'); resizing = null; } });
  /* the X of an open header search keeps the focus in the field until the click, so leaving the field never closes it first */
  doc.addEventListener('mousedown', function (e) { if (closest(e.target, '.rp-table-head-search-open .rp-search-clear')) e.preventDefault(); });
  doc.addEventListener('dblclick', function (e) {
    var g = closest(e.target, '.rp-table-resize-handle');
    if (!g) return;
    var th = closest(g, 'th'), t = closest(th, 'table');
    t.style.tableLayout = ''; th.style.width = '';
    $$('thead th', t).forEach(function (h) { if (h !== th) h.style.width = ''; });
    var keep = $$('thead tr:last-child > th', t).map(function (h) { return h.offsetWidth; });
    $$('thead tr:last-child > th', t).forEach(function (h, i) { h.style.width = keep[i] + 'px'; });
    t.style.tableLayout = 'fixed';
    applyPins(t);
  });
  /* drag to reorder (.rp-table-drag): the Sortable block at the end of this file */
  function refreshFiltered(f) {
    var t = doc.getElementById(f.getAttribute('data-rp-filter'));
    if (!t) return;
    t._rpPage = 0;
    t._rpFiltered = filtersFor(t).some(function (x) { return !!filterActive(x); });
    refreshTable(t);
  }
  /* reset every filter of a table: data-rp-clear-filters="tableId" */
  function clearFilters(id) {
    var t = doc.getElementById(id);
    if (!t) return;
    filtersFor(t).forEach(function (f) {
      if (f.classList.contains('rp-select')) {
        var all = f.getAttribute('data-rp-filter-all') || 'All';
        $$('.rp-menu-item', f).forEach(function (i) { var on = !f.classList.contains('rp-select-multiple') && text(i) === all; i.classList.toggle('rp-menu-item-selected', on); i.setAttribute('aria-selected', on); });
        selectValue(f);
      } else { var i = f.matches('input') ? f : f.querySelector('input'); if (i) i.value = ''; syncClear(f); }
    });
    t._rpPage = 0; t._rpFiltered = false;
    refreshTable(t);
  }
  function syncClear(search) {
    var root = closest(search, '.rp-search') || search, input = root.querySelector('input'), clear = root.querySelector('.rp-search-clear');
    if (clear && input) clear.hidden = !input.value && !closest(root, 'th.rp-table-head-search');
  }

  /* ═══ FORM VALIDATION — data-rp-validate="Settings saved" on the save button ═══
     Required = a field whose label has .rp-field-label-required. Missing value → {root}-error + helper text. */
  var FIELD_ROOTS = ['rp-text-field', 'rp-select', 'rp-search', 'rp-text-area', 'rp-date-picker'];
  function fieldRoot(el) { return closest(el, '.' + FIELD_ROOTS.join(', .')); }
  function rootClass(f) { return FIELD_ROOTS.filter(function (c) { return f.classList.contains(c); })[0]; }
  function fieldEmpty(f) {
    if (f.classList.contains('rp-select')) return !f.querySelector('.rp-menu-item-selected');
    var i = f.querySelector('input, textarea');
    return i ? !i.value.trim() : false;
  }
  function setError(f, on) {
    var cls = rootClass(f) + '-error', helper = f.querySelector('.rp-field-helper');
    f.classList.toggle(cls, on);
    if (on) {
      var label = text(f.querySelector('.rp-field-label')).replace(/\s*\*$/, '');
      var msg = f.getAttribute('data-rp-required-text') || (label ? label + ' is required' : 'This field is required');
      if (!helper) { helper = doc.createElement('span'); helper.className = 'rp-field-helper'; helper.setAttribute('data-rp-runtime-helper', ''); f.appendChild(helper); }
      if (!helper.hasAttribute('data-rp-original')) helper.setAttribute('data-rp-original', helper.textContent);
      helper.textContent = msg;
    } else if (helper) {
      if (helper.hasAttribute('data-rp-runtime-helper')) helper.remove();
      else if (helper.hasAttribute('data-rp-original')) { helper.textContent = helper.getAttribute('data-rp-original'); helper.removeAttribute('data-rp-original'); }
    }
  }
  function validate(btn) {
    var scope = btn.matches('[data-rp-form]') ? btn : closest(btn, '[data-rp-form], .rp-dialog, .rp-drawer, form, .rp-tile') || doc.body;
    var bad = $$('.rp-field-label-required', scope).map(fieldRoot).filter(Boolean).filter(fieldEmpty);
    $$('.rp-field-label-required', scope).map(fieldRoot).filter(Boolean).forEach(function (f) { setError(f, bad.indexOf(f) > -1); });
    if (bad.length) {
      bad[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
      var i = bad[0].querySelector('input, textarea, .rp-select-trigger'); if (i) setTimeout(function () { i.focus(); }, 250);
      return false;
    }
    var ov = btn.hasAttribute('data-rp-validate') && closest(btn, OVERLAY);
    if (ov) window.rpClose(ov);
    var msg = btn.getAttribute('data-rp-validate');
    if (msg) window.rpSnackbar(msg, btn.getAttribute('data-rp-snackbar-variant') || 'confirmation');
    return true;
  }
  window.rpValidate = validate;
  function markRequired(scope) {
    $$('.rp-field-label-required', scope).map(fieldRoot).filter(Boolean).forEach(function (f) {
      $$('input:not([type="hidden"]), textarea', f).forEach(function (c) { if (!c.hasAttribute('aria-required')) c.setAttribute('aria-required', 'true'); });
      var tr = f.querySelector('.rp-select-trigger');
      if (tr) { var n = tr.getAttribute('aria-label') || text(f.querySelector('.rp-field-label') || f); if (!/required/i.test(n)) tr.setAttribute('aria-label', n.replace(/\s*\*$/, '') + ', required'); }
    });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { markRequired(doc); }); else markRequired(doc);

  /* ═══ SIDE BAR — rail items open their section panel (aria-controls); sections without a panel in the page
     get the production section list (compositions/Navigation constants) as a runtime panel ═══ */
  /* Figma UI App › Navigation › SideNav/Desktop (one panel per section). "*" = New chip, "—" = divider.
     Social Media and LiveFAQ are not in the Figma rail; they stay for accounts that have them. */
  var NAV = {
    dashboard: ['Dynamic Dashboard', ['My dashboards*']],
    home: ['My Page', ['My page']],
    reviews: ['Reviews', ['Dashboard', 'Results', 'Tracking', 'Competition', 'Brand Competition', 'Management Response']],
    surveys: ['Surveys', ['Dashboard', 'Results', 'Results by Question', 'Responses', 'Management Response', 'Delivery', 'Behavior', 'Reports']],
    semantic: ['Semantic', ['Dashboard', 'Results', 'Results Topics', 'Mentions', 'Competition', 'Brand Competition']],
    cases: ['Cases', ['To Do', 'Inbox', 'Results']],
    messaging: ['Messaging', ['Conversations*', 'Performance', 'Chatbot Performance', 'Chatbot Conversion', 'Usage']],
    guests: ['Guests', ['Stays', 'Delivery', 'Profiles*', 'Activities*']],
    revenue: ['Revenue Optimizer*', ['Dashboard', 'Data Import']],
    analytics: ['Analytics', ['My analytics']],
    manage: ['Manage', ['Alerts', 'Warnings', 'Configuration', 'Reports', 'Goals', 'Usage']],
    settings: ['Settings', ['All Settings', '—', 'Your Profile', 'Account Administration', 'Organisation', 'Surveys', 'Case Management', 'Live FAQ', 'Messaging', 'Guests', 'Integrations', 'Legal & Privacy']],
    socialmedia: ['Social Media', ['Dashboard', 'Stream', 'Saved Searches']],
    livefaq: ['LiveFAQ', ['Establishment Profile', 'Knowledge Base']]
  };
  var NEW_CHIP = '<span class="rp-chip rp-chip-size-small rp-chip-brand rp-chip-squared">New</span>';
  function navLabel(s) { return s.replace(/\*$/, ''); }
  function panelFor(item) {
    var id = item.getAttribute('aria-controls'), p = id && doc.getElementById(id);
    if (p) return p;
    var key = item.getAttribute('data-rp-section'), nav = NAV[key];
    if (!nav) return null;
    p = doc.getElementById('rp-runtime-panel-' + key);
    if (!p) {
      var logo = doc.querySelector('.rp-side-bar-panel-logo');
      p = doc.createElement('aside');
      p.className = 'rp-side-bar-panel';
      p.id = 'rp-runtime-panel-' + key;
      p.setAttribute('data-dl-runtime', '');
      p.setAttribute('aria-label', nav[0] + ' pages');
      p.innerHTML = '<div class="rp-side-bar-panel-header"><span></span>' + (/\*$/.test(nav[0]) ? NEW_CHIP : '') + '</div><ul class="rp-side-bar-panel-list">' +
        nav[1].map(function (it) {
          return it === '—' ? '<li class="rp-side-bar-panel-divider" role="separator"></li>'
            : '<li><a class="rp-side-bar-panel-item" href="#"><span></span>' + (/\*$/.test(it) ? NEW_CHIP : '') + '</a></li>';
        }).join('') + '</ul>' +
        (logo ? '<img class="rp-side-bar-panel-logo" alt="ReviewPro Reputation" src="' + logo.getAttribute('src') + '" />' : '');
      p.querySelector('.rp-side-bar-panel-header > span').textContent = navLabel(nav[0]);
      var labels = nav[1].filter(function (it) { return it !== '—'; });
      $$('.rp-side-bar-panel-item > span:first-child', p).forEach(function (s, i) { s.textContent = navLabel(labels[i]); });
      var rail = closest(item, '.rp-side-bar');
      rail.parentNode.insertBefore(p, rail.nextSibling);
    }
    return p;
  }
  function toggleSection(item) {
    var p = panelFor(item);
    var rail = closest(item, '.rp-side-bar');
    if (!p) {
      if (item.tagName !== 'A') window.rpSnackbar(text(item) || item.getAttribute('aria-label') || 'Page', 'info');
      return;
    }
    var open = p.classList.contains('open');
    $$('.rp-side-bar-panel.open').forEach(function (x) { x.classList.remove('open'); });
    $$('.rp-side-bar-item', rail).forEach(function (i) { i.classList.remove('rp-side-bar-item-active'); i.setAttribute('aria-expanded', 'false'); });
    if (!open) { p.classList.add('open'); item.classList.add('rp-side-bar-item-active'); item.setAttribute('aria-expanded', 'true'); pins(p); railExpanded(rail, false, true); }
    else { var cur = rail.querySelector('[data-rp-current]'); if (cur) cur.classList.add('rp-side-bar-item-active'); railExpanded(rail, null); }
  }
  /* expanded rail (SidebarNav isExpanded): the edge handle toggles it; it folds while a section panel is open */
  function railExpanded(rail, on, temporary) {
    if (!rail) return;
    if (on === null) on = !!rail._rpExpanded;
    else if (!temporary) rail._rpExpanded = on;
    rail.classList.toggle('rp-side-bar-expanded', on);
    var l = on ? 'Collapse navigation' : 'Expand navigation';
    $$('.rp-side-bar-toggle, [data-rp-side-bar-toggle]', rail).forEach(function (h) {
      h.setAttribute('aria-label', l); h.setAttribute('data-rp-tooltip', l); h.setAttribute('aria-expanded', on);
      var lab = h.querySelector('.rp-side-bar-item-label'); if (lab) lab.textContent = l;
    });
  }
  function decorateRail(rail) {
    if (rail._rpDecorated) return;
    rail._rpDecorated = true;
    var h = doc.createElement('button');
    h.type = 'button'; h.className = 'rp-side-bar-toggle'; h.setAttribute('data-dl-runtime', ''); h.setAttribute('data-rp-tooltip-placement', 'right');
    rail.appendChild(h);
    $$('.rp-side-bar-item', rail).forEach(function (i) {
      var label = i.getAttribute('aria-label') || '';
      if (label && !i.querySelector('.rp-side-bar-item-label')) {
        var s = doc.createElement('span'); s.className = 'rp-side-bar-item-label'; s.setAttribute('data-dl-runtime', ''); s.textContent = label; i.appendChild(s);
      }
      if (i.querySelector('.rp-badge-dot') && !i.querySelector('.rp-side-bar-item-chip')) {
        var c = doc.createElement('span'); c.className = 'rp-side-bar-item-chip rp-chip rp-chip-size-small rp-chip-brand rp-chip-squared'; c.setAttribute('data-dl-runtime', ''); c.textContent = 'New'; i.appendChild(c);
      }
    });
    railExpanded(rail, false);
  }
  /* pin = set the page as your default (SidebarNav panel items, shown on hover; the pinned one stays visible) */
  function pins(panel) {
    $$('.rp-side-bar-panel-item', panel).forEach(function (it) {
      if (it.querySelector('.rp-side-bar-panel-pin') || it.classList.contains('rp-side-bar-panel-divider')) return;
      var box = it.querySelector('.rp-side-bar-panel-actions');
      if (!box) { box = doc.createElement('span'); box.className = 'rp-side-bar-panel-actions'; box.setAttribute('data-dl-runtime', ''); it.appendChild(box); }
      $$('.rp-chip', it).forEach(function (c) { if (c.parentNode === it) box.appendChild(c); });
      var b = doc.createElement('button');
      b.type = 'button'; b.className = 'rp-side-bar-panel-pin'; b.setAttribute('data-dl-runtime', ''); b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', 'Set as default'); b.setAttribute('data-rp-tooltip', 'Set as default'); b.setAttribute('data-rp-tooltip-placement', 'right');
      b.innerHTML = '<span class="rp-icon rp-icon-pin"></span>';
      box.appendChild(b);
    });
  }
  doc.addEventListener('click', function (e) {
    var b = closest(e.target, '.rp-side-bar-panel-pin, .rp-side-bar-toggle, [data-rp-side-bar-toggle]');
    if (!b || closest(e.target, '#dl-tweak-host') || doc.documentElement.classList.contains('dl-tweaking')) return;
    e.preventDefault(); e.stopPropagation(); hideTip();
    if (!b.classList.contains('rp-side-bar-panel-pin')) { var rail = closest(b, '.rp-side-bar') || doc.querySelector('.rp-side-bar'); closeSections(); railExpanded(rail, !rail._rpExpanded); return; }
    var on = b.getAttribute('aria-pressed') !== 'true';
    $$('.rp-side-bar-panel-pin').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); x.setAttribute('aria-label', 'Set as default'); x.setAttribute('data-rp-tooltip', 'Set as default'); });
    if (on) { b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', 'Remove default'); b.setAttribute('data-rp-tooltip', 'Remove default'); }
    window.rpSnackbar(on ? text(closest(b, '.rp-side-bar-panel-item')) + ' is now your default page' : 'Default page removed', 'info');
  }, true);
  /* the panel is a flyout, closed on page load (Sidebar.mdx, QA): choosing a page, a click outside it or Escape closes it */
  function closeSections() {
    var open = $$('.rp-side-bar-panel.open');
    if (!open.length) return false;
    open.forEach(function (x) { x.classList.remove('open'); });
    $$('.rp-side-bar').forEach(function (rail) {
      $$('.rp-side-bar-item', rail).forEach(function (i) { i.classList.remove('rp-side-bar-item-active'); if (i.hasAttribute('aria-expanded')) i.setAttribute('aria-expanded', 'false'); });
      var cur = rail.querySelector('[data-rp-current]'); if (cur) cur.classList.add('rp-side-bar-item-active');
      railExpanded(rail, null);
    });
    return true;
  }
  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!doc.querySelector('.rp-side-bar-panel.open') || closest(t, '#dl-tweak-host') || doc.documentElement.classList.contains('dl-tweaking')) return;
    if (closest(t, '.rp-side-bar-panel-pin')) return;
    if (closest(t, '.rp-side-bar-panel-item') || (!closest(t, '.rp-side-bar') && !closest(t, '.rp-side-bar-panel'))) closeSections();
  }, true);

  /* ═══ TOOLTIP — data-rp-tooltip="Text" (data-rp-tooltip-placement: top | right | bottom | left) ═══ */
  var tip = null, tipFor = null;
  function showTip(el) {
    var msg = el.getAttribute('data-rp-tooltip');
    if (!msg || (el.classList.contains('rp-side-bar-item') && closest(el, '.rp-side-bar-expanded'))) return;
    if (!tip) { tip = doc.createElement('div'); tip.className = 'rp-tooltip'; tip.setAttribute('role', 'tooltip'); tip.setAttribute('data-dl-runtime', ''); tip.setAttribute('data-h2d-ignore', 'true'); doc.body.appendChild(tip); }
    tip.textContent = msg;
    tip.hidden = false;
    tipFor = el;
    var r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, pl = el.getAttribute('data-rp-tooltip-placement') || 'top';
    var x = r.left + r.width / 2 - w / 2, y = r.top - h - 4;
    if (pl === 'right') { x = r.right + 4; y = r.top + r.height / 2 - h / 2; }
    else if (pl === 'left') { x = r.left - w - 4; y = r.top + r.height / 2 - h / 2; }
    else if (pl === 'bottom' || y < 8) { y = r.bottom + 4; }
    tip.style.left = Math.max(8, Math.min(x, window.innerWidth - w - 8)) + 'px';
    tip.style.top = Math.max(8, y) + 'px';
  }
  function hideTip() { if (tip) tip.hidden = true; tipFor = null; }
  doc.addEventListener('mouseover', function (e) { var el = closest(e.target, '[data-rp-tooltip]'); if (el && el !== tipFor) showTip(el); else if (!el && tipFor) hideTip(); });
  doc.addEventListener('focusin', function (e) { var el = closest(e.target, '[data-rp-tooltip]'); if (el) showTip(el); });
  doc.addEventListener('focusout', hideTip);
  window.addEventListener('scroll', function () {
    if (tipFor && tipFor === doc.activeElement) showTip(tipFor); else hideTip();
    $$('.rp-menu.open.rp-menu-fixed').forEach(function (m) { if (m._trigger) place(m, m._trigger); });
  }, true);
  window.addEventListener('resize', function () {
    $$('.rp-menu.open.rp-menu-fixed').forEach(function (m) { if (m._trigger) place(m, m._trigger); });
  });

  /* ═══ HOVER POPOVERS — data-rp-hover on a data-rp-menu trigger: the popover opens while the pointer is on the trigger and stays
     open while it is on the trigger or on the popover, so its links can be reached; it closes 150 ms after the pointer leaves both.
     A click pins it open (then it closes like any menu: outside click, Escape). Enter or Space on a role="button" trigger opens it
     from the keyboard; a popover with nothing to focus takes the focus itself. ═══ */
  var hoverTimer = null;
  function hoverMenuOf(el) {
    var trig = closest(el, '[data-rp-hover][data-rp-menu]');
    if (trig && !closest(trig, '.rp-menu')) return { trig: trig, menu: doc.getElementById(trig.getAttribute('data-rp-menu')) };
    var m = closest(el, '.rp-menu.open');
    return m && m._rpHover ? { trig: m._trigger, menu: m } : null;
  }
  function closeHover(m) {
    if (!m._rpHover || !m.classList.contains('open')) return;
    m.classList.remove('open'); unplace(m); m._rpHover = false;
    if (m._trigger) m._trigger.setAttribute('aria-expanded', 'false');
  }
  doc.addEventListener('mouseover', function (e) {
    var h = hoverMenuOf(e.target);
    if (!h || !h.menu || doc.documentElement.classList.contains('dl-tweaking')) return;
    clearTimeout(hoverTimer);
    if (closest(e.target, '.rp-menu') || (h.menu.classList.contains('open') && h.menu._trigger === h.trig)) return;
    openMenu(h.menu, h.trig, false);
    h.menu._rpHover = true;
  });
  doc.addEventListener('mouseout', function (e) {
    var h = hoverMenuOf(e.target), to = e.relatedTarget;
    if (!h || !h.menu || !h.menu._rpHover) return;
    if (to && (h.menu.contains(to) || (h.trig && h.trig.contains(to)))) return;
    var m = h.menu;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(function () { closeHover(m); }, 150);
  });

  /* ═══ CHARTS — series, legends and the tooltip of the inline SVG charts (components/kit-charts.md, starter 29).
     Series: chart parts carry data-kit-series="key". A legend button (button.kit-legend-item[data-kit-series], aria-pressed) or a
     series checkbox (input.rp-checkbox.kit-series-checkbox[data-kit-series]) in the same scope ([data-kit-chart], else the tile)
     shows and hides them, and the scope fires kit-series-change { series, visible } so the page can rescale its chart. Hovering or
     focusing a shown legend item fades the other series. rpSeriesVisible(scope, key) tells the page what to draw;
     rpSeriesApply(scope) hides the parts of hidden series again after the page redraws without reading it.
     Tooltip: a chart part with data-kit-tip="<html>" shows the kit-chart-tooltip at the pointer; with data-kit-x the markers of that
     point (.kit-chart-marker[data-kit-x]) light up; data-kit-tip-variant="dark" gives it the look of the Tooltip. An svg.kit-chart with
     tabindex="0" walks its points with the arrow keys (Home,
     End), Escape hides the tooltip. rpChartTipHide() hides it. ═══ */
  function seriesScope(el) { return closest(el, '[data-kit-chart]') || closest(el, '.rp-tile') || doc.body; }
  function seriesSel(key) { return '[data-kit-series="' + String(key).replace(/["\\]/g, '\\$&') + '"]'; }
  function seriesControl(el) { return el.matches('button.kit-legend-item, input'); }
  function seriesOn(c) { return c.matches('input') ? c.checked : c.getAttribute('aria-pressed') !== 'false'; }
  window.rpSeriesVisible = function (scope, key) {
    var c = $$(seriesSel(key), scope).filter(seriesControl)[0];
    return c ? seriesOn(c) : true;
  };
  window.rpSeriesApply = function (scope) {
    var on = {};
    $$('[data-kit-series]', scope).filter(seriesControl).forEach(function (c) { on[c.getAttribute('data-kit-series')] = seriesOn(c); });
    $$('[data-kit-series]', scope).forEach(function (el) { if (!seriesControl(el)) el.classList.toggle('kit-series-hidden', on[el.getAttribute('data-kit-series')] === false); });
  };
  function setSeries(scope, key, on) {
    $$(seriesSel(key), scope).forEach(function (el) {
      if (el.matches('input')) el.checked = on;
      else if (el.matches('button.kit-legend-item')) el.setAttribute('aria-pressed', on ? 'true' : 'false');
      else el.classList.toggle('kit-series-hidden', !on);
    });
    fadeSeries(null);
    hideChartTip();
    scope.dispatchEvent(new CustomEvent('kit-series-change', { bubbles: true, detail: { series: key, visible: on } }));
  }
  var fadedIn = null;
  function fadeSeries(item) {
    if (fadedIn) $$('svg .kit-series-faded', fadedIn).forEach(function (x) { x.classList.remove('kit-series-faded'); });
    fadedIn = null;
    if (!item || item.getAttribute('aria-pressed') === 'false') return;
    var scope = seriesScope(item), key = item.getAttribute('data-kit-series');
    $$('svg [data-kit-series]:not(.kit-chart-marker)', scope).forEach(function (x) { if (x.getAttribute('data-kit-series') !== key) x.classList.add('kit-series-faded'); });
    fadedIn = scope;
  }
  var LEGEND = 'button.kit-legend-item[data-kit-series]';
  doc.addEventListener('click', function (e) {
    var it = closest(e.target, LEGEND);
    if (it && !doc.documentElement.classList.contains('dl-tweaking')) setSeries(seriesScope(it), it.getAttribute('data-kit-series'), it.getAttribute('aria-pressed') === 'false');
  });
  doc.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches && t.matches('input[data-kit-series]')) setSeries(seriesScope(t), t.getAttribute('data-kit-series'), t.checked);
  });
  doc.addEventListener('mouseover', function (e) { var it = closest(e.target, LEGEND); if (it) fadeSeries(it); });
  doc.addEventListener('mouseout', function (e) { var it = closest(e.target, LEGEND); if (it && !(e.relatedTarget && it.contains(e.relatedTarget))) fadeSeries(null); });
  doc.addEventListener('focusin', function (e) { fadeSeries(closest(e.target, LEGEND)); });
  var ctip = null, ctipFor = null;
  function markPoint(el, on) {
    var svg = closest(el, 'svg'), x = el.getAttribute('data-kit-x');
    el.classList.toggle('kit-chart-hover', on);
    if (!svg || x === null) return;
    $$('.kit-chart-marker[data-kit-x="' + x + '"]', svg).forEach(function (m) { m.classList.toggle('kit-chart-marker-on', on && !closest(m, '.kit-series-hidden')); });
  }
  function showChartTip(el, x, y) {
    if (!ctip) {
      ctip = doc.createElement('div'); ctip.className = 'kit-chart-tooltip'; ctip.setAttribute('role', 'tooltip'); ctip.setAttribute('aria-live', 'polite');
      ctip.setAttribute('data-dl-runtime', ''); doc.body.appendChild(ctip);
    }
    if (ctipFor !== el) {
      if (ctipFor) markPoint(ctipFor, false);
      ctip.innerHTML = el.getAttribute('data-kit-tip');
      ctip.classList.toggle('kit-chart-tooltip-dark', el.getAttribute('data-kit-tip-variant') === 'dark');
      ctipFor = el; markPoint(el, true);
    }
    ctip.hidden = false;
    var w = ctip.offsetWidth, h = ctip.offsetHeight, left = x + 16, top = y - h - 12;
    if (left + w > window.innerWidth - 8) left = x - w - 16;
    if (top < 8) top = y + 16;
    ctip.style.left = Math.max(8, left) + 'px';
    ctip.style.top = Math.max(8, top) + 'px';
  }
  function hideChartTip() { if (ctip) ctip.hidden = true; if (ctipFor) markPoint(ctipFor, false); ctipFor = null; }
  window.rpChartTipHide = hideChartTip;
  doc.addEventListener('mousemove', function (e) {
    var el = closest(e.target, '[data-kit-tip]');
    if (el && !closest(el, '.kit-series-hidden')) showChartTip(el, e.clientX, e.clientY);
    else if (ctipFor) hideChartTip();
  });
  doc.addEventListener('keydown', function (e) {
    var svg = e.target, step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -1e9, End: 1e9 }[e.key];
    if (!step || !(svg.matches && svg.matches('svg.kit-chart[tabindex]'))) return;
    var pts = $$('[data-kit-tip]', svg).filter(function (p) { return !closest(p, '.kit-series-hidden'); });
    if (!pts.length) return;
    var i = pts.indexOf(ctipFor);
    i = i < 0 && Math.abs(step) === 1 ? (step > 0 ? 0 : pts.length - 1) : Math.max(0, Math.min(pts.length - 1, i + step));
    var r = pts[i].getBoundingClientRect();
    showChartTip(pts[i], r.left + r.width / 2, r.top + Math.min(r.height / 2, 40));
    e.preventDefault();
  });
  doc.addEventListener('focusout', function (e) { if (e.target.matches && e.target.matches('svg.kit-chart[tabindex]')) hideChartTip(); });
  window.addEventListener('scroll', function () { if (ctipFor) hideChartTip(); }, true);

  /* ═══ CLICK DELEGATION ═══ */
  doc.addEventListener('click', function (e) {
    if (closest(e.target, '#dl-tweak-host')) return;
    var t = e.target, el;
    /* overlays: backdrop click closes */
    if (t.matches && t.matches(OVERLAY) && t.classList.contains('open') && !t.hasAttribute('data-rp-static')) { window.rpClose(t); return; }
    if ((el = closest(t, '[data-rp-close]'))) { var cid = el.getAttribute('data-rp-close'); window.rpClose(cid || closest(el, OVERLAY)); return; }
    /* select */
    if ((el = closest(t, '.rp-select-trigger'))) {
      var sel = closest(el, '.rp-select'), menu = sel && sel.querySelector('.rp-menu');
      if (!menu || sel.classList.contains('rp-select-disabled')) return;
      if (sel.classList.contains('open')) closeMenus(parentMenu(sel)); else { sel.classList.add('open'); openMenu(menu, el, e.detail === 0); }
      return;
    }
    if ((el = closest(t, '.rp-select .rp-menu-item'))) { pick(el); return; }
    if (closest(t, '.rp-select .rp-menu')) return;
    /* menu triggers */
    if ((el = closest(t, '[data-rp-menu]'))) {
      var m = doc.getElementById(el.getAttribute('data-rp-menu'));
      /* a popover opened by hover (data-rp-hover) stays open on a click: the click pins it */
      if (m) { if (m.classList.contains('open') && m._trigger === el) { if (m._rpHover) m._rpHover = false; else closeMenus(); } else { syncColumnMenu(m, el); openMenu(m, el, e.detail === 0); m._rpHover = false; } }
      e.preventDefault();
      return;
    }
    if ((el = closest(t, '.rp-menu .rp-menu-item'))) {
      var menuEl = closest(el, '.rp-menu'), trig = menuEl._trigger;
      if (menuEl.hasAttribute('data-rp-selectable')) {
        $$('.rp-menu-item', menuEl).forEach(function (i) { i.classList.toggle('rp-menu-item-selected', i === el); });
        var lab = trig && trig.querySelector('[data-rp-menu-label]');
        if (lab) lab.textContent = el.getAttribute('data-rp-value') || text(el);
      }
      if (!el.hasAttribute('data-rp-keep-open')) closeMenus();
      /* fall through: the item may also carry data-rp-open / data-rp-snackbar / href */
    } else if (!closest(t, '.rp-menu')) closeMenus();
    if ((el = closest(t, '[data-rp-column-action]'))) { columnAction(el); return; }
    if ((el = closest(t, '.rp-menu[data-rp-assign-menu] .rp-menu-item'))) {
      var am = closest(el, '.rp-menu'), at = am._trigger;
      if (at && at.classList.contains('rp-table-assignee')) {
        var nm = el.getAttribute('data-rp-value') || text(el), dep = el.getAttribute('data-rp-department') || '';
        var ini = el.getAttribute('data-rp-initials') || nm.split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
        at.classList.remove('rp-table-assignee-empty');
        at.innerHTML = '<span class="rp-avatar"></span><span class="rp-table-person-text"><span class="rp-table-person-primary"></span><span class="rp-table-person-secondary"></span></span>';
        at.querySelector('.rp-avatar').textContent = ini; at.querySelector('.rp-table-person-primary').textContent = nm; at.querySelector('.rp-table-person-secondary').textContent = dep;
        at.setAttribute('aria-label', 'Assigned to ' + nm + ', change');
        window.rpSnackbar('Assigned to ' + nm);
        at.focus();
      }
      return;
    }
    if ((el = closest(t, '[data-rp-sort-by]'))) {
      var sm = closest(el, '.rp-menu'), st = sm && doc.getElementById(sm.getAttribute('data-rp-table')), sh = st && st.tHead.rows[st.tHead.rows.length - 1].cells[parseInt(el.getAttribute('data-rp-sort-by'), 10)];
      var sb = sh && sh.querySelector('.rp-table-sort');
      if (sb) sortBy(sb, el.getAttribute('data-rp-sort-dir') || 'ascending');
      if (sm._trigger) sm._trigger.focus();
      return;
    }
    if ((el = closest(t, '[data-rp-column-toggle]'))) {
      var cm = closest(el, '.rp-menu'), ct = cm && doc.getElementById(cm.getAttribute('data-rp-table'));
      if (ct) setColumnHidden(ct, parseInt(el.getAttribute('data-rp-column-toggle'), 10), el.classList.contains('rp-menu-item-selected'));
      return;
    }
    if ((el = closest(t, '[data-rp-open]'))) { e.preventDefault(); window.rpOpen(el.getAttribute('data-rp-open'), el); }
    if ((el = closest(t, '[data-rp-validate]'))) { e.preventDefault(); validate(el); return; }
    if ((el = closest(t, '[data-rp-snackbar]'))) { if (el.getAttribute('href') === '#') e.preventDefault(); window.rpSnackbar(el.getAttribute('data-rp-snackbar'), el.getAttribute('data-rp-snackbar-variant')); }
    if ((el = closest(t, '[data-rp-clear-filters]'))) { clearFilters(el.getAttribute('data-rp-clear-filters')); }
    /* switch */
    if ((el = closest(t, '.rp-switch'))) {
      if (el.disabled || el.classList.contains('rp-switch-disabled')) return;
      if (el.tagName === 'LABEL') return;
      var on = !el.classList.contains('rp-switch-checked');
      el.classList.toggle('rp-switch-checked', on);
      el.setAttribute('aria-checked', on);
      fire(el, 'change');
      return;
    }
    /* toggle buttons */
    if ((el = closest(t, '.rp-toggle-button'))) {
      var grp = closest(el, '.rp-toggle-button-group');
      if (grp && !grp.hasAttribute('data-rp-multiple')) $$('.rp-toggle-button', grp).forEach(function (b) { b.classList.toggle('rp-toggle-button-selected', b === el); b.setAttribute('aria-pressed', b === el); });
      else { el.classList.toggle('rp-toggle-button-selected'); el.setAttribute('aria-pressed', el.classList.contains('rp-toggle-button-selected')); }
      fire(el, 'change');
    }
    /* tabs */
    if ((el = closest(t, '.rp-tab'))) {
      if (el.disabled || el.classList.contains('rp-tab-disabled')) return;
      var href = el.getAttribute('href');
      if (href && href !== '#') return;
      e.preventDefault();
      selectTab(el);
    }
    /* accordion */
    if ((el = closest(t, '.rp-accordion-summary'))) {
      var acc = closest(el, '.rp-accordion');
      if (acc.classList.contains('rp-accordion-disabled')) return;
      acc.classList.toggle('rp-accordion-expanded');
      el.setAttribute('aria-expanded', acc.classList.contains('rp-accordion-expanded'));
    }
    /* tile expand */
    if ((el = closest(t, '.rp-tile-expand'))) {
      var tile = closest(el, '.rp-tile'), exp = !tile.classList.contains('rp-tile-expanded');
      tile.classList.toggle('rp-tile-expanded', exp);
      el.setAttribute('aria-expanded', exp);
      var l = el.querySelector('.rp-tile-expand-label');
      if (l && el.hasAttribute('data-rp-label-expanded')) {
        if (!el.hasAttribute('data-rp-label-collapsed')) el.setAttribute('data-rp-label-collapsed', l.textContent);
        l.textContent = exp ? el.getAttribute('data-rp-label-expanded') : el.getAttribute('data-rp-label-collapsed');
      }
    }
    /* chips */
    if ((el = closest(t, '[data-rp-filter-chip] .rp-chip-delete'))) {
      var fc = closest(el, '.rp-chip'), fbox = fc.parentNode, nextChip = fc.nextElementSibling;
      clearOneFilter(fc._rpFilter, fc._rpValue);
      var nf = nextChip && fbox.contains(nextChip) ? nextChip.querySelector('button') || nextChip : fbox.querySelector('.rp-chip-delete, [data-rp-clear-filters]');
      if (nf && nf.offsetParent) nf.focus();
      return;
    }
    if ((el = closest(t, '.rp-chip-delete'))) { var chip = closest(el, '.rp-chip'), box = chip.parentNode; chip.remove(); fire(box, 'change'); return; }
    /* table */
    if ((el = closest(t, '.rp-table-sort'))) { sortBy(el); return; }
    if ((el = closest(t, '.rp-table-expand'))) { toggleExpand(el); return; }
    if ((el = closest(t, '[data-rp-pin]'))) { togglePin(closest(el, 'th')); return; }
    if ((el = closest(t, '[data-rp-head-search]')) && closest(el, 'th').classList.contains('rp-table-head-search-applied') && !closest(el, 'th').classList.contains('rp-table-head-search-open') && !el.matches('.rp-table-head-search-value')) {
      var ci2 = closest(el, 'th').querySelector('.rp-table-head-search-field input'); ci2.value = ''; fire(ci2, 'input'); el.focus();
      return;
    }
    /* the whole header cell opens its search (the label's sort button keeps sorting) */
    if ((el = closest(t, '[data-rp-head-search]')) || ((el = closest(t, 'th.rp-table-head-search')) && !el.classList.contains('rp-table-head-search-open') && !closest(t, 'button, a, input, .rp-table-resize-handle'))) {
      var hs = closest(el, 'th'); hs.classList.add('rp-table-head-search-open');
      var hf = hs.querySelector('.rp-table-head-search-field'); if (hf) syncClear(hf);
      var hi = hs.querySelector('.rp-table-head-search-field input'); if (hi) hi.focus();
      return;
    }
    if ((el = closest(t, '.rp-toolbar-search-toggle'))) {
      var ts = closest(el, '.rp-toolbar-search'); ts.classList.add('rp-toolbar-search-open');
      var ti = ts.querySelector('input'); if (ti) ti.focus();
      return;
    }
    if ((el = closest(t, '[data-rp-clear-selection]'))) {
      var bb = closest(el, '.rp-toolbar-bulk'), bt = bb && (doc.getElementById(bb.getAttribute('data-rp-table') || '') || (closest(bb, '.rp-tile') || doc).querySelector('table.rp-table'));
      if (bt) { $$('tbody .rp-checkbox:not([data-kit-series])', bt).forEach(function (c) { c.checked = false; }); syncSelection(bt); var hc = bt.querySelector('thead .rp-checkbox'); if (hc) hc.focus(); }
      return;
    }
    if ((el = closest(t, '[data-rp-reset-row]'))) {
      $$('input', closest(el, 'tr')).forEach(function (i) { i.value = i.defaultValue; fire(i, 'input'); });
      return;
    }
    if ((el = closest(t, '.rp-table tr.rp-table-row-clickable')) && !closest(t, 'button, a, input, label, .rp-select, .rp-switch')) {
      var ex = el.querySelector('.rp-table-expand'); if (ex) { toggleExpand(ex); return; }
    }
    if ((el = closest(t, '.rp-table-row-pagination [data-rp-page]'))) {
      var kpr = closest(el, 'tr'), kt = closest(kpr, 'table'), kp = kt.tBodies[0].querySelector(':scope > tr[data-rp-row="' + kpr.getAttribute('data-rp-parent') + '"]');
      var kn = kids(kp).length, ksz = perPage(closest(el, '.rp-table-pagination')), klast = Math.max(0, Math.ceil(kn / ksz) - 1), kk = el.getAttribute('data-rp-page');
      kp._rpKidPage = kk === 'first' ? 0 : kk === 'last' ? klast : kk === 'prev' ? Math.max(0, (kp._rpKidPage || 0) - 1) : Math.min(klast, (kp._rpKidPage || 0) + 1);
      syncChildren(kt);
      return;
    }
    if ((el = closest(t, '.rp-table-pagination [data-rp-page]'))) {
      var pg = closest(el, '.rp-table-pagination'), tb = doc.getElementById(pg.getAttribute('data-rp-table'));
      if (!tb) return;
      var shownRows = bodyRows(tb).filter(function (r) { return matches(r, tb); }).length, size = perPage(pg), last = Math.max(0, Math.ceil(shownRows / size) - 1);
      var k = el.getAttribute('data-rp-page');
      tb._rpPage = k === 'first' ? 0 : k === 'last' ? last : k === 'prev' ? Math.max(0, (tb._rpPage || 0) - 1) : Math.min(last, (tb._rpPage || 0) + 1);
      refreshTable(tb);
      return;
    }
    if ((el = closest(t, '.rp-search-clear'))) {
      var root = closest(el, '.rp-search'), inp = root.querySelector('input'), hth = closest(el, 'th.rp-table-head-search');
      inp.value = ''; fire(inp, 'input');
      if (hth) { hth.classList.remove('rp-table-head-search-open'); var hb = hth.querySelector('.rp-table-head [data-rp-head-search]'); if (hb) hb.focus(); }
      else inp.focus();
      return;
    }
    /* side bar */
    if ((el = closest(t, '.rp-side-bar-item')) && !el.classList.contains('rp-side-bar-knowledge-hub')) {
      if (el.tagName === 'A' && el.getAttribute('href') && el.getAttribute('href') !== '#' && !el.hasAttribute('aria-controls')) return;
      e.preventDefault();
      toggleSection(el);
    }
    /* links that go nowhere in a mockup */
    if ((el = closest(t, 'a[href="#"]')) && !el.hasAttribute('data-rp-snackbar') && !el.hasAttribute('data-rp-open')) e.preventDefault();
  });

  function selectTab(tab) {
    var list = closest(tab, '.rp-tabs');
    $$('.rp-tab', list).forEach(function (x) {
      var on = x === tab;
      x.classList.toggle('rp-tab-selected', on);
      x.setAttribute('aria-selected', on);
      var pid = x.getAttribute('aria-controls'), p = pid && doc.getElementById(pid);
      if (p) p.hidden = !on;
    });
    fire(tab, 'change');
  }

  /* ═══ CHANGE / INPUT — selection checkboxes, filters, counters ═══ */
  doc.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches && t.matches('.rp-table .rp-checkbox:not([data-kit-series])')) {
      var table = closest(t, 'table');
      if (closest(t, 'thead')) bodyRows(table).filter(function (r) { return !r.hidden; }).forEach(function (r) { var c = r.querySelector(ROWBOX); if (c && !c.disabled) c.checked = t.checked; });
      syncSelection(table);
    }
    if (t.matches && t.matches('.rp-table .rp-switch')) {
      var st = closest(t, 'table'), rowSw = $$('tbody tr:not([hidden]) .rp-switch', st).filter(function (x) { return !x.disabled && !x.classList.contains('rp-switch-disabled'); });
      var hsw = st.querySelector('thead .rp-switch');
      if (closest(t, 'thead')) {
        var to = t.classList.contains('rp-switch-checked');
        rowSw.forEach(function (x) { if (x.classList.contains('rp-switch-checked') !== to) { x.classList.toggle('rp-switch-checked', to); x.setAttribute('aria-checked', to); fire(x, 'change'); } });
      } else if (hsw) {
        var allOn = rowSw.length > 0 && rowSw.every(function (x) { return x.classList.contains('rp-switch-checked'); });
        hsw.classList.toggle('rp-switch-checked', allOn); hsw.setAttribute('aria-checked', allOn);
      }
    }
    if (t.matches && t.matches('.rp-select[data-rp-filter]')) refreshFiltered(t);
    if (t.matches && t.matches('.rp-table-row-pagination .rp-select')) { var kr = closest(t, 'tr'), ktb = closest(kr, 'table'), kpar = ktb.tBodies[0].querySelector(':scope > tr[data-rp-row="' + kr.getAttribute('data-rp-parent') + '"]'); if (kpar) kpar._rpKidPage = 0; syncChildren(ktb); }
    else if (t.matches && t.matches('.rp-table-pagination .rp-select')) { var tb = doc.getElementById(closest(t, '.rp-table-pagination').getAttribute('data-rp-table')); if (tb) { tb._rpPage = 0; refreshTable(tb); } }
    var f = fieldRoot(t);
    if (f && !fieldEmpty(f)) setError(f, false);
  });
  doc.addEventListener('input', function (e) {
    var t = e.target, f;
    if ((f = closest(t, '[data-rp-filter]')) && !f.classList.contains('rp-select')) { syncClear(f); refreshFiltered(f); }
    else if (closest(t, '.rp-search')) syncClear(closest(t, '.rp-search'));
    if (closest(t, '.rp-menu') && t.matches('input[type="search"], .rp-select-search input')) filterMenu(closest(t, '.rp-menu'), t.value);
    var ta = closest(t, '.rp-text-area[data-rp-max]');
    if (ta) { var c = ta.querySelector('.rp-text-area-count'); if (c) c.textContent = t.value.length + '/' + ta.getAttribute('data-rp-max'); }
    if ((f = fieldRoot(t)) && !fieldEmpty(f)) setError(f, false);
  });

  doc.addEventListener('focusout', function (e) {
    var w = closest(e.target, '.rp-toolbar-search-open, .rp-table-head-search-open');
    if (!w) return;
    setTimeout(function () {
      var i = w.querySelector('input');
      if (w.contains(doc.activeElement)) return;
      if (w.classList.contains('rp-table-head-search-open')) w.classList.remove('rp-table-head-search-open'); /* the query stays on the header's second line */
      else if (i && !i.value.trim()) w.classList.remove('rp-toolbar-search-open');
    }, 0);
  });

  /* ═══ KEYBOARD ═══ */
  doc.addEventListener('keydown', function (e) {
    if (closest(e.target, '#dl-tweak-host') || doc.documentElement.classList.contains('dl-tweaking')) return;
    var openMenu_ = innerMenu(), inPopover = !!closest(e.target, '.rp-popover');
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-rp-hover][data-rp-menu][role="button"]:not(button):not(a)')) { e.target.click(); e.preventDefault(); return; }
    var cs = closest(e.target, '.rp-toolbar-search-open, .rp-table-head-search-open');
    if (e.key === 'Escape' && cs && !openMenu_) {
      var ci = cs.querySelector('input'); if (ci && ci.value) { ci.value = ''; fire(ci, 'input'); }
      cs.classList.remove('rp-toolbar-search-open', 'rp-table-head-search-open');
      var back = cs.querySelector('.rp-toolbar-search-toggle, [data-rp-head-search]'); if (back) back.focus();
      e.preventDefault(); return;
    }
    if (e.target.matches && e.target.matches('.rp-table tr.rp-table-row-clickable')) {
      if (e.key === 'Enter' || e.key === ' ') { e.target.click(); e.preventDefault(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var rs = $$('tr.rp-table-row-clickable', closest(e.target, 'tbody')).filter(function (x) { return !x.hidden; }), ri = rs.indexOf(e.target);
        var nr = rs[ri + (e.key === 'ArrowDown' ? 1 : -1)]; if (nr) nr.focus();
        e.preventDefault(); return;
      }
    }
    if (e.key === 'Escape') {
      if (openMenu_) { var tr = openMenu_._trigger; closeMenus(parentMenu(openMenu_)); if (tr) tr.focus(); e.preventDefault(); return; }
      if (ctipFor) { hideChartTip(); e.preventDefault(); return; }
      if (tipFor) { var railTip = closest(tipFor, '.rp-side-bar'); hideTip(); if (railTip) closeSections(); return; }
      var top = topOverlay();
      if (top && !top.hasAttribute('data-rp-static')) { window.rpClose(top); e.preventDefault(); return; }
      if (!top && closeSections()) e.preventDefault();
      return;
    }
    if (openMenu_ && (e.key === 'Enter' || e.key === ' ') && e.target.matches('div.rp-menu-item')) { e.target.click(); e.preventDefault(); return; }
    if (openMenu_ && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && !(inPopover && e.target.matches('input:not([type="search"])')) && !closest(e.target, '.rp-select:not(.open)')) {
      var list = items(openMenu_), i = list.indexOf(doc.activeElement);
      i = e.key === 'ArrowDown' ? (i + 1) % list.length : (i <= 0 ? list.length - 1 : i - 1);
      if (list[i]) list[i].focus();
      e.preventDefault();
      return;
    }
    if (openMenu_ && e.key === 'Tab' && !closest(openMenu_, '.rp-popover') && !inPopover) closeMenus();
    var tab = closest(e.target, '.rp-tab');
    if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      var tabs = $$('.rp-tab', closest(tab, '.rp-tabs')).filter(function (x) { return !x.disabled; }), j = tabs.indexOf(tab);
      var next = tabs[(j + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus(); if (!next.getAttribute('href') || next.getAttribute('href') === '#') selectTab(next);
      e.preventDefault();
      return;
    }
    if (e.key === 'Tab') {
      var o = topOverlay();
      if (!o || o.classList.contains('rp-drawer-overlay-persistent')) return; /* a persistent drawer is not modal */
      var box = o.querySelector('.rp-dialog, .rp-drawer') || o, f = focusables(box);
      if (!f.length) return;
      if (e.shiftKey && doc.activeElement === f[0]) { f[f.length - 1].focus(); e.preventDefault(); }
      else if (!e.shiftKey && doc.activeElement === f[f.length - 1]) { f[0].focus(); e.preventDefault(); }
      else if (!box.contains(doc.activeElement)) { f[0].focus(); e.preventDefault(); }
    }
  });

  /* ═══ TOP BAR — the production overlays: establishment selector (ProductNavigatorNext), date period (DateGroupComparison),
     All Messages (ui-gmh-engine UnreadRoster), help, app launcher (AppLauncher), account menu (MainBarNext) and About.
     Controls carry data-rp-top-bar="establishment | date | notifications | help | apps | account". shared.js builds each overlay
     once with the kit's sample data (runtime, Tweak never saves it); a page that ships an element with the same id keeps its own:
     rp-top-bar-establishment · rp-top-bar-date · rp-top-bar-messages · rp-top-bar-help · rp-top-bar-apps · rp-top-bar-account. ═══ */
  var TB_PRODUCTS = {
    Establishment: { frequent: [['Grand Marina Resort & Spa'], ['Coastal Hotels Group', 5]],
      groups: [['Coastal Hotels Group', 5], ['Mediterranean Collection', 3], ['City Breaks', 2]],
      establishments: [['Grand Marina Resort & Spa'], ['Azure Bay Hotel'], ['Seaside Palace'], ['Harbor View Suites'], ['Cliff Edge Resort'], ['Coral Coast Hotel'], ['Old Town Suites']] },
    Restaurant: { frequent: [['Marina Grill']], groups: [['Coastal Restaurants', 3]],
      establishments: [['Marina Grill'], ['Azure Bay Terrace'], ['Seaside Brasserie']] }
  };
  var TB_PERIODS = [['Day', [['today', 'Today'], ['yesterday', 'Yesterday']]], ['Week', [['thisWeek', 'This week'], ['lastWeek', 'Last week']]],
    ['Month', [['thisMonth', 'This month'], ['lastMonth', 'Last month'], ['last30Days', 'Last 30 days']]],
    ['Quarter', [['thisQuarter', 'This quarter'], ['lastQuarter', 'Last quarter'], ['last90Days', 'Last 90 days']]],
    ['Year', [['thisYear', 'This year'], ['lastYear', 'Last year'], ['last365Days', 'Last 365 days']]], ['Custom', [['custom', 'Custom']]]];
  var TB_COMPARE = [['samePeriodLastYear', 'Same period last year'], ['previousPeriod', 'Previous period'], ['custom', 'Custom']];
  /* [date group, guest, guest hub, establishment, last message, time, channel icon, unread] */
  var TB_MESSAGES = [
    ['Today', 'Maria Lopez', 'Coastal WhatsApp', 'Grand Marina Resort & Spa', 'Hi! Is a late check-out possible tomorrow?', '10:24', 'whatsapp', 1],
    ['Today', 'Tom Becker', 'Web chat', 'Azure Bay Hotel', 'Thank you for your patience. Our staff is currently busy and will answer shortly.', '09:02', 'web-messenger', 1],
    ['Yesterday', 'Yuki Tanaka', 'Messenger', 'Seaside Palace', 'Can we book a table for two at 8 pm?', 'Yesterday', 'fb-messenger', 1],
    ['Last 7 days', 'Liam O\u2019Connor', 'Telegram', 'Harbor View Suites', 'Our staff is currently out of office. We will get back to you soon.', 'Mon', 'telegram', 1],
    ['Last month', 'Guest 1304094497', 'Web chat', 'Cliff Edge Resort', 'We will get back to you as soon as possible.', 'Last month', 'web-messenger', 0],
    ['Last month', 'Sofia Russo', 'Coastal WhatsApp', 'Grand Marina Resort & Spa', 'Perfect, see you on Friday.', 'Last month', 'whatsapp', 0]];
  var TB_CHANNEL = { whatsapp: '#25D366', 'fb-messenger': '#007FFF', telegram: '#0088CC', 'web-messenger': '#3F7BAB' }; /* theme.palette.socialmedia */
  var TB_APPS = ['Reviewpro Reputation', 'Daylight PMS', 'Meridian Experiences', 'Iceportal Content', 'Infrasys\nPOS', 'Horizon Distribution',
    'Digital\nDine', 'Digital\nStay', 'Digital Payby', 'Guest Communication', 'Astral Payments', 'Twilight Data + AI'];
  var TB_LANGUAGES = ['English', 'Fran\u00e7ais', 'Espa\u00f1ol', 'Italiano', 'Portugu\u00eas', 'Deutsch', 'Nederlands', '\u0420\u0443\u0441\u0441\u043a\u0438\u0439', '\u4e2d\u6587', '\u65e5\u672c\u8a9e', 'T\u00fcrk\u00e7e'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmtDate(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  function parseDate(s) {
    var m = /^\s*(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{4})\s*$/.exec(s || ''), mi;
    if (!m) return null;
    mi = MONTHS.indexOf(m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase());
    return mi < 0 ? null : new Date(+m[3], mi, +m[1]);
  }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function periodRange(key, t) {
    var y = t.getFullYear(), m = t.getMonth(), q = Math.floor(m / 3), dow = (t.getDay() + 6) % 7;
    return ({ today: [t, t], yesterday: [addDays(t, -1), addDays(t, -1)], thisWeek: [addDays(t, -dow), t], lastWeek: [addDays(t, -dow - 7), addDays(t, -dow - 1)],
      thisMonth: [new Date(y, m, 1), t], lastMonth: [new Date(y, m - 1, 1), new Date(y, m, 0)], last30Days: [addDays(t, -29), t],
      thisQuarter: [new Date(y, q * 3, 1), t], lastQuarter: [new Date(y, q * 3 - 3, 1), new Date(y, q * 3, 0)], last90Days: [addDays(t, -89), t],
      thisYear: [new Date(y, 0, 1), t], lastYear: [new Date(y - 1, 0, 1), new Date(y - 1, 11, 31)], last365Days: [addDays(t, -364), t] })[key] || null;
  }
  function compareRange(key, from, to) {
    if (key === 'samePeriodLastYear') return [new Date(from.getFullYear() - 1, from.getMonth(), from.getDate()), new Date(to.getFullYear() - 1, to.getMonth(), to.getDate())];
    if (key === 'previousPeriod') {
      /* whole months (a quarter, a month, a year) shift by months; any other range by its number of days */
      if (from.getDate() === 1 && addDays(to, 1).getDate() === 1) { var n = (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth() + 1; return [new Date(from.getFullYear(), from.getMonth() - n, 1), new Date(from.getFullYear(), from.getMonth(), 0)]; }
      var len = Math.round((to - from) / 864e5) + 1; return [addDays(from, -len), addDays(from, -1)];
    }
    return null;
  }
  function tbEl(id, html) {
    var el = doc.getElementById(id);
    if (el) return el;
    var w = doc.createElement('div');
    w.innerHTML = html.trim();
    el = w.firstChild;
    el.setAttribute('data-dl-runtime', '');
    doc.body.appendChild(el);
    return el;
  }
  function tbSelect(key, label, groups, value) {
    var opts = groups.map(function (g) {
      return (g[0] ? '<div class="rp-list-subheader">' + esc(g[0]) + '</div>' : '') + g[1].map(function (o) {
        var on = o[0] === value;
        return '<button type="button" class="rp-menu-item' + (on ? ' rp-menu-item-selected' : '') + '" role="option" aria-selected="' + on + '" data-rp-period="' + o[0] + '">' + esc(o[1]) + '</button>';
      }).join('');
    }).join('');
    return '<div class="rp-select rp-select-full-width" data-rp-date="' + key + '"><span class="rp-field-label">' + esc(label) + '</span>' +
      '<button type="button" class="rp-field-box rp-select-trigger" aria-haspopup="listbox" aria-expanded="false" aria-label="' + esc(label) + '"><span class="rp-select-value"></span></button>' +
      '<div class="rp-menu" role="listbox">' + opts + '</div></div>';
  }
  function tbDateField(key, label, value) {
    return '<div class="rp-date-picker"><span class="rp-field-label">' + label + '</span><div class="rp-field-box"><span class="rp-icon rp-icon-calendar"></span>' +
      '<input class="rp-field-input" data-rp-date="' + key + '" value="' + esc(value) + '" aria-label="' + label + '" /></div></div>';
  }
  function tbEstablishment(trigger) {
    var tabs = Object.keys(TB_PRODUCTS);
    function rows(tab, data) {
      function sec(label, list) {
        if (!list.length) return '';
        return '<div class="rp-list-subheader">' + esc(label) + '</div>' + list.map(function (p) {
          var group = p[1] != null, kind = group ? 'group' : tab === 'Restaurant' ? 'restaurant' : 'establishment';
          return '<div class="rp-menu-item" role="option" tabindex="-1" data-rp-establishment="' + esc(p[0]) + '" data-rp-kind="' + kind + '"><span>' + esc(p[0]) +
            (group ? '<span class="rp-top-bar-establishment-count"> (' + p[1] + ')</span>' : '') + '</span>' +
            '<button type="button" class="rp-top-bar-establishment-pin" aria-pressed="false" aria-label="Set as default" data-rp-tooltip="Set as default"><span class="rp-icon rp-icon-pin"></span></button></div>';
        }).join('');
      }
      var g = data.groups.length, e = data.establishments.length;
      return sec('Most frequent', data.frequent) + sec(g + (g === 1 ? ' Group' : ' Groups'), data.groups) + sec(e + (e === 1 ? ' Establishment' : ' Establishments'), data.establishments) +
        '<div class="rp-top-bar-establishment-empty" data-rp-menu-empty hidden>No products found</div>';
    }
    var pop = tbEl('rp-top-bar-establishment', '<div class="rp-menu rp-popover rp-top-bar-establishment-popover" id="rp-top-bar-establishment" role="dialog" aria-label="Establishments">' +
      '<div class="rp-tabs" role="tablist" aria-label="Product">' + tabs.map(function (t, i) {
        return '<button type="button" class="rp-tab' + (i ? '' : ' rp-tab-selected') + '" role="tab" aria-selected="' + !i + '" aria-controls="rp-top-bar-establishment-' + i + '">' + t + '</button>';
      }).join('') + '</div>' +
      '<div class="rp-top-bar-establishment-search"><div class="rp-search rp-search-size-small rp-search-full-width"><div class="rp-field-box"><span class="rp-icon rp-icon-search"></span>' +
      '<input class="rp-field-input" type="search" placeholder="Search" aria-label="Search establishments" /></div></div></div>' +
      tabs.map(function (t, i) { return '<div class="rp-tab-panel rp-top-bar-establishment-list" id="rp-top-bar-establishment-' + i + '" role="listbox" aria-label="' + t + '"' + (i ? ' hidden' : '') + '>' + rows(t, TB_PRODUCTS[t]) + '</div>'; }).join('') + '</div>');
    var name = trigger.querySelector('.rp-top-bar-establishment-text > strong');
    tbPin(pop, name ? text(name) : '');
    return pop;
  }
  function tbPin(pop, value) {
    $$('[data-rp-establishment]', pop).forEach(function (r) {
      var on = !!value && r.getAttribute('data-rp-establishment') === value, b = r.querySelector('.rp-top-bar-establishment-pin'), l = on ? 'Remove default' : 'Set as default';
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', l); b.setAttribute('data-rp-tooltip', l);
    });
  }
  function tbDate(trigger) {
    var strong = trigger.querySelector('.rp-top-bar-date-text strong'), vs = trigger.querySelector('.rp-top-bar-date-text span');
    var cur = text(strong).split(/\s+-\s+/), prev = text(vs).replace(/^vs\.?\s*/, '').split(/\s+-\s+/);
    var from = parseDate(cur[0]) || new Date(2026, 0, 1), to = parseDate(cur[1]) || new Date(2026, 2, 31);
    var pFrom = parseDate(prev[0]) || addDays(from, -365), pTo = parseDate(prev[1]) || addDays(to, -365);
    var today = parseDate(trigger.getAttribute('data-rp-today')) || to, key = 'custom', cmp = 'custom';
    TB_PERIODS.forEach(function (g) { g[1].forEach(function (o) { var r = periodRange(o[0], today); if (key === 'custom' && r && +r[0] === +from && +r[1] === +to) key = o[0]; }); });
    TB_COMPARE.forEach(function (o) { var r = compareRange(o[0], from, to); if (cmp === 'custom' && r && +r[0] === +pFrom && +r[1] === +pTo) cmp = o[0]; });
    var pop = tbEl('rp-top-bar-date', '<div class="rp-menu rp-popover rp-top-bar-date-popover" id="rp-top-bar-date" role="dialog" aria-label="Select a Date Period">' +
      '<h2 class="rp-top-bar-date-title">Select a Date Period</h2>' + tbSelect('current', 'Current Period', TB_PERIODS, key) +
      '<div class="rp-top-bar-date-row">' + tbDateField('from', 'From', fmtDate(from)) + '<span class="rp-top-bar-date-separator">-</span>' + tbDateField('to', 'To', fmtDate(to)) + '</div>' +
      tbSelect('compare', 'Compare With:', [['', TB_COMPARE]], cmp) +
      '<div class="rp-top-bar-date-row">' + tbDateField('prev-from', 'From', fmtDate(pFrom)) + '<span class="rp-top-bar-date-separator">-</span>' + tbDateField('prev-to', 'To', fmtDate(pTo)) + '</div>' +
      '<label class="rp-form-control-label" data-rp-date="default-row"><input type="checkbox" class="rp-checkbox" data-rp-date="default" /> Set as default</label>' +
      '<button type="button" class="rp-main-button rp-main-button-full-width" data-rp-date="apply">Apply</button></div>');
    pop._rpToday = today;
    $$('.rp-select', pop).forEach(selectValue);
    tbDateDefaultRow(pop);
    return pop;
  }
  function tbDateVal(pop, k) { return pop.querySelector('[data-rp-date="' + k + '"]'); }
  function tbDateKey(pop, k) { var i = tbDateVal(pop, k).querySelector('.rp-menu-item-selected'); return i ? i.getAttribute('data-rp-period') : 'custom'; }
  function tbDateSet(pop, k, period) {
    $$('.rp-menu-item', tbDateVal(pop, k)).forEach(function (i) { var on = i.getAttribute('data-rp-period') === period; i.classList.toggle('rp-menu-item-selected', on); i.setAttribute('aria-selected', on); });
    selectValue(tbDateVal(pop, k));
  }
  function tbDateDefaultRow(pop) { tbDateVal(pop, 'default-row').hidden = tbDateKey(pop, 'current') === 'custom' || tbDateKey(pop, 'compare') === 'custom'; }
  function tbDateCompare(pop) {
    var r = compareRange(tbDateKey(pop, 'compare'), parseDate(tbDateVal(pop, 'from').value), parseDate(tbDateVal(pop, 'to').value));
    if (r && r[0] && !isNaN(r[0])) { tbDateVal(pop, 'prev-from').value = fmtDate(r[0]); tbDateVal(pop, 'prev-to').value = fmtDate(r[1]); }
  }
  function tbMessages() {
    var d = tbEl('rp-top-bar-messages', '<div class="rp-drawer-overlay" id="rp-top-bar-messages"><aside class="rp-drawer rp-drawer-anchor-right rp-drawer-width-medium rp-drawer-below-nav-bar" role="dialog" aria-modal="true" aria-labelledby="rp-top-bar-messages-title">' +
      '<div class="rp-top-bar-messages-title"><h2 id="rp-top-bar-messages-title">All Messages</h2><button type="button" class="rp-icon-button" data-rp-close aria-label="Close"><span class="rp-icon rp-icon-close"></span></button></div>' +
      '<div class="rp-top-bar-messages-actions"><button type="button" class="rp-icon-button" data-rp-menu="rp-top-bar-messages-sort" aria-haspopup="menu" aria-expanded="false" aria-label="Sort messages"><span class="rp-icon rp-icon-size-32 rp-icon-sort-by"></span></button></div>' +
      '<div class="rp-top-bar-messages-list"></div></aside></div>');
    tbEl('rp-top-bar-messages-sort', '<div class="rp-menu" id="rp-top-bar-messages-sort" role="menu" aria-label="Sort messages" data-rp-align-right data-rp-selectable style="min-width: 180px">' +
      [['newest', 'Newest'], ['priority', 'Priority'], ['oldest', 'Oldest']].map(function (s, i) { return '<button type="button" class="rp-menu-item' + (i ? '' : ' rp-menu-item-selected') + '" role="menuitem" data-rp-sort="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>');
    if (d.hasAttribute('data-dl-runtime') && !d._rpMessages) {
      d._rpMessages = TB_MESSAGES.map(function (m, i) { return { i: i, g: m[0], name: m[1], hub: m[2], hotel: m[3], text: m[4], time: m[5], ch: m[6], unread: !!m[7] }; });
      tbRenderMessages(d, 'newest');
    }
    return d;
  }
  function tbRenderMessages(d, sort) {
    var list = d.querySelector('.rp-top-bar-messages-list');
    if (!list || !d._rpMessages) return;
    var rows = d._rpMessages.slice(), html = '', last = null;
    if (sort === 'oldest') rows.reverse();
    if (sort === 'priority') rows.sort(function (a, b) { return (b.unread - a.unread) || (a.i - b.i); });
    rows.forEach(function (m) {
      if (sort !== 'priority' && m.g !== last) { html += '<div class="rp-top-bar-messages-group">' + esc(m.g) + '</div>'; last = m.g; }
      html += '<button type="button" class="rp-top-bar-message' + (m.unread ? '' : ' rp-top-bar-message-read') + '" data-rp-message="' + m.i + '">' +
        '<span class="rp-top-bar-message-avatar"><span class="rp-top-bar-message-unread" aria-label="Unread"></span><span class="rp-top-bar-message-picture"><span class="rp-icon rp-icon-size-32 rp-icon-user"></span>' +
        '<span class="rp-top-bar-message-channel"><span class="rp-icon rp-icon-' + m.ch + '" style="color: ' + (TB_CHANNEL[m.ch] || 'inherit') + '"></span></span></span></span>' +
        '<span class="rp-top-bar-message-body"><span class="rp-top-bar-message-head"><span class="rp-top-bar-message-name"><strong>' + esc(m.name) + '</strong> \u00b7 <span class="rp-top-bar-message-hub">' + esc(m.hub) + '</span></span>' +
        '<span class="rp-top-bar-message-time">' + esc(m.time) + '</span></span><span class="rp-top-bar-message-text">' + esc(m.hotel) + '<i></i><span>' + esc(m.text) + '</span></span></span></button>';
    });
    list.innerHTML = html;
    d._rpSort = sort;
  }
  /* the bell keeps the page's count; reading an unread message lowers it (Badge: dot from 100) */
  function tbCountDown() {
    $$('[data-rp-top-bar="notifications"]').forEach(function (t) {
      var c = t.querySelector('.rp-badge-content'), n = c ? Math.max(0, (parseInt(c.textContent, 10) || 0) - 1) : 0;
      if (c) { c.textContent = n; c.hidden = !n; }
      t.setAttribute('aria-label', 'Notifications, ' + n + ' unread');
    });
  }
  function tbHelp() {
    return tbEl('rp-top-bar-help', '<div class="rp-menu" id="rp-top-bar-help" role="menu" aria-label="Help" data-rp-align-right>' +
      '<button type="button" class="rp-menu-item" role="menuitem" data-rp-snackbar="Opens the Help Center" data-rp-snackbar-variant="info">Help Center</button>' +
      '<button type="button" class="rp-menu-item" role="menuitem" data-rp-snackbar="Opens What\u2019s new" data-rp-snackbar-variant="info">What\u2019s new</button></div>');
  }
  function tbApps() {
    return tbEl('rp-top-bar-apps', '<div class="rp-menu rp-popover rp-top-bar-apps-popover" id="rp-top-bar-apps" role="dialog" aria-label="Explore all Shiji Products" data-rp-align-right>' +
      '<div class="rp-top-bar-apps-block"><div class="rp-top-bar-apps-title">Explore all Shiji Products</div><div class="rp-top-bar-apps-grid">' +
      TB_APPS.map(function (a) { return '<a class="rp-top-bar-apps-item" href="#" data-rp-snackbar="Opens ' + esc(a.replace('\n', ' ')) + '" data-rp-snackbar-variant="info">' + esc(a) + '</a>'; }).join('') +
      '</div></div><div class="rp-top-bar-apps-demo"><p><strong>Want to learn more about how we can help boosting your business? Get a product demo now!</strong></p>' +
      '<button type="button" class="rp-main-button rp-main-button-size-small" data-rp-snackbar="Opens the Shiji demo request" data-rp-snackbar-variant="info">Let\u2019s talk</button></div></div>');
  }
  function tbAccount(trigger) {
    var name = trigger.getAttribute('data-rp-user-name') || 'Gregor Samsa', mail = trigger.getAttribute('data-rp-user-email') || 'gregor.samsa@coastalhotels.com';
    tbEl('rp-top-bar-about', '<div class="rp-dialog-overlay" id="rp-top-bar-about"><div class="rp-dialog rp-dialog-max-width-xs" role="dialog" aria-modal="true" aria-labelledby="rp-top-bar-about-title">' +
      '<div class="rp-dialog-title"><h2 class="rp-dialog-title-label" id="rp-top-bar-about-title">About Reviewpro Reputation</h2><button type="button" class="rp-icon-button" data-rp-close aria-label="Close"><span class="rp-icon rp-icon-close"></span></button></div>' +
      '<div class="rp-dialog-content">' + (function () { var l = doc.querySelector('.rp-side-bar-panel-logo, .kit-settings-nav-logo'); return l ? '<img class="rp-top-bar-about-logo" src="' + esc(l.getAttribute('src')) + '" alt="ReviewPro Reputation" />' : ''; })() +
      '<p>Version 2026.11</p><p><a class="rp-link" href="https://www.shijigroup.com/legal/terms-and-conditions-reviewpro" target="_blank" rel="noopener">Terms and Conditions</a></p>' +
      '<p><a class="rp-link" href="https://www.shijigroup.com/legal/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a></p><p class="rp-text-secondary">\u00a9 2026 Shiji Group. All rights reserved.</p></div>' +
      '<div class="rp-dialog-actions"><button type="button" class="rp-main-button" data-rp-close>Close</button></div></div></div>');
    return tbEl('rp-top-bar-account', '<div class="rp-menu rp-top-bar-account-menu" id="rp-top-bar-account" role="menu" aria-label="Account options" data-rp-align-right>' +
      '<div data-rp-account-view="main"><div class="rp-menu-header"><strong>' + esc(name) + '</strong><span>' + esc(mail) + '</span></div>' +
      '<button type="button" class="rp-menu-item" role="menuitem" data-rp-snackbar="Opens Personal Information" data-rp-snackbar-variant="info"><span class="rp-icon rp-icon-user"></span>Personal Information</button>' +
      '<button type="button" class="rp-menu-item" role="menuitem" data-rp-keep-open data-rp-account-go="language"><span class="rp-icon rp-icon-languages"></span>Language<span class="rp-icon rp-icon-right"></span></button>' +
      '<button type="button" class="rp-menu-item" role="menuitem" data-rp-snackbar="Opens Change Password" data-rp-snackbar-variant="info"><span class="rp-icon rp-icon-password"></span>Change Password</button>' +
      '<div class="rp-menu-divider"></div><button type="button" class="rp-menu-item" role="menuitem" data-rp-open="rp-top-bar-about"><span class="rp-icon rp-icon-about"></span>About Reviewpro Reputation</button>' +
      '<div class="rp-menu-divider"></div><button type="button" class="rp-menu-item" role="menuitem" data-rp-snackbar="Logged out" data-rp-snackbar-variant="info"><span class="rp-icon rp-icon-log-out"></span>Logout</button></div>' +
      '<div data-rp-account-view="language" hidden><button type="button" class="rp-top-bar-account-back" data-rp-account-go="main"><span class="rp-icon rp-icon-left"></span>Back</button>' +
      '<div class="rp-top-bar-account-caption">Select language</div>' +
      TB_LANGUAGES.map(function (l, i) { return '<button type="button" class="rp-menu-item' + (i ? '' : ' rp-menu-item-selected') + '" role="menuitem" data-rp-language>' + esc(l) + '</button>'; }).join('') + '</div></div>');
  }
  function tbView(menu, view) { $$('[data-rp-account-view]', menu).forEach(function (v) { v.hidden = v.getAttribute('data-rp-account-view') !== view; }); }
  function initTopBar() {
    $$('[data-rp-top-bar]').forEach(function (t) {
      var kind = t.getAttribute('data-rp-top-bar'), el = null;
      if (kind === 'establishment') el = tbEstablishment(t);
      else if (kind === 'date') el = tbDate(t);
      else if (kind === 'help') el = tbHelp();
      else if (kind === 'apps') el = tbApps();
      else if (kind === 'account') el = tbAccount(t);
      else if (kind === 'notifications') { el = tbMessages(); if (!t.hasAttribute('data-rp-open')) t.setAttribute('data-rp-open', el.id); t.setAttribute('aria-haspopup', 'dialog'); return; }
      if (el && !t.hasAttribute('data-rp-menu')) { t.setAttribute('data-rp-menu', el.id); t.setAttribute('aria-haspopup', kind === 'account' || kind === 'help' ? 'menu' : 'dialog'); t.setAttribute('aria-expanded', 'false'); }
    });
  }
  /* top bar overlay clicks run first (capture) so the generic menu handler does not close a popover on its own rows */
  doc.addEventListener('click', function (e) {
    var t = e.target, el, pop, trig;
    if (closest(t, '#dl-tweak-host')) return;
    if ((el = closest(t, '[data-rp-top-bar="account"]'))) { var am = doc.getElementById('rp-top-bar-account'); if (am) tbView(am, 'main'); return; }
    if ((el = closest(t, '.rp-top-bar-establishment-pin'))) {
      e.preventDefault(); e.stopPropagation(); hideTip();
      pop = closest(el, '.rp-menu');
      var row = closest(el, '[data-rp-establishment]'), on = el.getAttribute('aria-pressed') !== 'true';
      tbPin(pop, on ? row.getAttribute('data-rp-establishment') : '');
      window.rpSnackbar(on ? row.getAttribute('data-rp-establishment') + ' is now your default' : 'Default removed', 'info');
      return;
    }
    if ((el = closest(t, '#rp-top-bar-establishment [data-rp-establishment]'))) {
      e.preventDefault(); e.stopPropagation();
      pop = closest(el, '.rp-menu'); trig = pop._trigger;
      var nm = trig && trig.querySelector('.rp-top-bar-establishment-text > strong'), sub = trig && trig.querySelector('.rp-top-bar-establishment-text > span'), kind = el.getAttribute('data-rp-kind');
      if (nm) nm.textContent = el.getAttribute('data-rp-establishment');
      if (sub) sub.textContent = kind === 'group' ? 'Group view' : kind === 'restaurant' ? 'Restaurant view' : 'Establishment view';
      closeMenus(); if (trig) trig.focus();
      /* the page can follow the choice: detail = { name, kind: 'establishment' | 'group' | 'restaurant' } */
      doc.dispatchEvent(new CustomEvent('rp-establishment-change', { detail: { name: el.getAttribute('data-rp-establishment'), kind: kind || 'establishment' } }));
      return;
    }
    if ((el = closest(t, '[data-rp-date="apply"]'))) {
      pop = closest(el, '.rp-menu'); trig = pop._trigger;
      if (trig) {
        trig.querySelector('.rp-top-bar-date-text strong').textContent = tbDateVal(pop, 'from').value + ' - ' + tbDateVal(pop, 'to').value;
        trig.querySelector('.rp-top-bar-date-text span').textContent = 'vs. ' + tbDateVal(pop, 'prev-from').value + ' - ' + tbDateVal(pop, 'prev-to').value;
      }
      var def = tbDateVal(pop, 'default');
      closeMenus(); if (trig) trig.focus();
      if (def && def.checked && !tbDateVal(pop, 'default-row').hidden) window.rpSnackbar('Saved as your default date period');
      return;
    }
    if ((el = closest(t, '[data-rp-account-go]'))) { e.preventDefault(); e.stopPropagation(); tbView(closest(el, '.rp-menu'), el.getAttribute('data-rp-account-go')); return; }
    if ((el = closest(t, '[data-rp-language]'))) {
      $$('[data-rp-language]', closest(el, '.rp-menu')).forEach(function (x) { x.classList.toggle('rp-menu-item-selected', x === el); });
      window.rpSnackbar('Language changed to ' + text(el), 'info');
      return;
    }
    if ((el = closest(t, '#rp-top-bar-apps a, #rp-top-bar-apps button'))) { setTimeout(closeMenus, 0); return; }
    if ((el = closest(t, '[data-rp-sort]'))) { var dr = doc.getElementById('rp-top-bar-messages'); if (dr) tbRenderMessages(dr, el.getAttribute('data-rp-sort')); return; }
    if ((el = closest(t, '[data-rp-message]'))) {
      var drw = doc.getElementById('rp-top-bar-messages'), m = drw && drw._rpMessages[+el.getAttribute('data-rp-message')];
      if (m) { if (m.unread) tbCountDown(); m.unread = false; tbRenderMessages(drw, drw._rpSort || 'newest'); window.rpSnackbar('Opens the conversation with ' + m.name, 'info'); }
    }
  }, true);
  doc.addEventListener('change', function (e) {
    var sel = closest(e.target, '[data-rp-date]'), pop = sel && closest(sel, '#rp-top-bar-date');
    if (!pop) return;
    var k = sel.getAttribute('data-rp-date');
    if (k === 'current') {
      var r = periodRange(tbDateKey(pop, 'current'), pop._rpToday);
      if (r) { tbDateVal(pop, 'from').value = fmtDate(r[0]); tbDateVal(pop, 'to').value = fmtDate(r[1]); tbDateCompare(pop); }
    } else if (k === 'compare') tbDateCompare(pop);
    else if (k === 'from' || k === 'to') { tbDateSet(pop, 'current', 'custom'); tbDateCompare(pop); }
    else if (k === 'prev-from' || k === 'prev-to') tbDateSet(pop, 'compare', 'custom');
    tbDateDefaultRow(pop);
  });

  /* ═══ SETTINGS HUB (ui-settings-app AccountSettingsNext) — [data-rp-settings]: a search filters the setting cards and highlights
     the matches, the nav panel counts them per section, chips filter one section; nav items show one section or All Settings ═══ */
  function settingsHub(hub, term, only) {
    var q = (term || '').trim().toLowerCase(), sections = $$('[data-rp-settings-section]', hub), total = 0, counts = {};
    var nav = hub._rpNav || 'all';
    sections.forEach(function (s) {
      var key = s.getAttribute('data-rp-settings-section'), n = 0;
      $$('.kit-setting-card', s).forEach(function (c) {
        var title = c.querySelector('.kit-setting-card-title a') || c.querySelector('.kit-setting-card-title');
        if (title && !title._rpText) title._rpText = title.textContent;
        var hit = !q || text(c).toLowerCase().indexOf(q) >= 0;
        c.hidden = !hit;
        if (title) {
          if (q && hit && title._rpText.toLowerCase().indexOf(q) >= 0) {
            var i = title._rpText.toLowerCase().indexOf(q);
            title.innerHTML = esc(title._rpText.slice(0, i)) + '<mark class="kit-settings-highlight">' + esc(title._rpText.slice(i, i + q.length)) + '</mark>' + esc(title._rpText.slice(i + q.length));
          } else if (title.innerHTML !== esc(title._rpText)) title.textContent = title._rpText;
        }
        if (hit) n++;
      });
      counts[key] = n; total += q ? n : 0;
      s.hidden = q ? (!n || (only && only !== key)) : (nav !== 'all' && nav !== key);
    });
    $$('[data-rp-settings-nav]', hub).forEach(function (b) {
      var key = b.getAttribute('data-rp-settings-nav'), badge = b.querySelector('.rp-badge');
      var n = key === 'all' ? total : counts[key] || 0;
      b.classList.toggle('kit-settings-nav-item-active', !q && key === nav);
      b.classList.toggle('kit-settings-nav-item-no-match', !!q && !n);
      if (!q && key === nav) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      if (q && n && key !== 'all') {
        if (!badge) { badge = doc.createElement('span'); badge.className = 'rp-badge rp-badge-inline rp-badge-size-small'; badge.setAttribute('data-dl-runtime', ''); badge.innerHTML = '<span class="rp-badge-content"></span>'; b.appendChild(badge); }
        badge.firstChild.textContent = n; badge.hidden = false;
      } else if (badge) badge.hidden = true;
    });
    var res = hub.querySelector('[data-rp-settings-results]'), empty = hub.querySelector('[data-rp-settings-empty]');
    if (res) {
      res.hidden = !q || !total;
      if (q && total) res.innerHTML = '<span>' + total + ' results</span>' + sections.filter(function (s) { return counts[s.getAttribute('data-rp-settings-section')]; }).map(function (s) {
        var key = s.getAttribute('data-rp-settings-section'), h = s.querySelector('h2');
        return '<button type="button" class="rp-chip rp-chip-size-small rp-chip-clickable' + (only === key ? '' : ' rp-chip-secondary') + '" data-rp-settings-chip="' + key + '">' + esc(h ? text(h) : key) + ' ' + counts[key] + '</button>';
      }).join('');
    }
    if (empty) empty.hidden = !q || !!total;
    hub._rpOnly = only || null;
  }
  doc.addEventListener('input', function (e) {
    var hub = closest(e.target, '[data-rp-settings]');
    if (hub && e.target.matches('[data-rp-settings-search]')) settingsHub(hub, e.target.value, null);
  });
  doc.addEventListener('click', function (e) {
    var hub = closest(e.target, '[data-rp-settings]'), b, s;
    if (!hub) return;
    s = hub.querySelector('[data-rp-settings-search]');
    if ((b = closest(e.target, '[data-rp-settings-nav]'))) { hub._rpNav = b.getAttribute('data-rp-settings-nav'); history.replaceState(null, '', hub._rpNav === 'all' ? location.pathname : '#' + hub._rpNav); if (s) { s.value = ''; syncClear(closest(s, '.rp-search')); } settingsHub(hub, '', null); window.scrollTo(0, 0); }
    else if ((b = closest(e.target, '[data-rp-settings-chip]'))) { var k = b.getAttribute('data-rp-settings-chip'); settingsHub(hub, s ? s.value : '', hub._rpOnly === k ? null : k); }
    else if (closest(e.target, '.rp-search-clear') && s) setTimeout(function () { settingsHub(hub, '', null); }, 0);
  });

  /* ═══ INIT ═══ */
  function init() {
    initTopBar();
    $$('.rp-side-bar').forEach(decorateRail);
    $$('[data-rp-settings]').forEach(function (h) {
      var k = location.hash.slice(1);
      if (k && h.querySelector('[data-rp-settings-nav="' + k + '"]')) h._rpNav = k;
      settingsHub(h, '', null);
    });
    $$('.rp-select').forEach(function (s) { if (s.querySelector('.rp-menu-item-selected')) selectValue(s); });
    $$('.rp-table thead th[aria-sort]').forEach(function (h) { var b = h.querySelector('.rp-table-sort'); if (b) b.classList.add('rp-table-sort-active'); });
    $$('table.rp-table').forEach(function (t) {
      if (pagerFor(t) || filtersFor(t).length || t.querySelector('.rp-checkbox, [data-rp-parent]')) refreshTable(t);
      if (t.classList.contains('rp-table-resizable')) initResize(t);
      if (t.querySelector('thead .rp-table-cell-pinned')) applyPins(t);
    });
    window.addEventListener('resize', function () { $$('table.rp-table').forEach(function (t) { if (t.querySelector('thead .rp-table-cell-pinned')) applyPins(t); }); });
    $$('.rp-search').forEach(syncClear);
    $$('.rp-tabs').forEach(function (list) {
      var sel = list.querySelector('.rp-tab-selected');
      $$('.rp-tab', list).forEach(function (x) { var pid = x.getAttribute('aria-controls'), p = pid && doc.getElementById(pid); if (p) p.hidden = x !== sel; });
    });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();

/* ═══ MOVABLE KIT TOOLS ═══ */
/* rpKitMove(el, handle, key, o): the kit's floating tools (version switch, Edit button, Tweak toolbar) move out of the
   way like a call toolbar. Drag the handle (a selector inside el) to move el; a click on it (or Enter) sends el to the
   other edge, top or bottom, which is the way to move it without dragging; arrow keys on it nudge el (Shift: bigger
   steps). The spot is saved per browser under `key` as a share of the free room (0 = left or top edge, 1 = right or
   bottom edge), so el stays at the same edge in any window and when its width changes. Until it is moved, el keeps
   the default spot of its own CSS. Options: placed / dragging (classes for those states), narrow (a media query where
   el keeps its default spot and cannot move), onMove (called after each move by the user), dodge (step aside when
   keyboard focus lands on something el covers). */
(function () {
  var EDGE = 8;
  window.rpKitMove = function (el, handle, key, o) {
    o = o || {};
    var narrow = o.narrow ? window.matchMedia(o.narrow) : null, drag = null, dragged = false;
    function isNarrow() { return !!(narrow && narrow.matches); }
    function onHandle(e) { return !!(e.target && e.target.closest && e.target.closest(handle)); }
    function room() { return [Math.max(0, window.innerWidth - el.offsetWidth - 2 * EDGE), Math.max(0, window.innerHeight - el.offsetHeight - 2 * EDGE)]; }
    function placeAt(fx, fy) {
      var r = room();
      fx = Math.min(Math.max(fx, 0), 1); fy = Math.min(Math.max(fy, 0), 1);
      if (o.placed) el.classList.add(o.placed);
      el.style.left = Math.round(EDGE + fx * r[0]) + 'px'; el.style.top = Math.round(EDGE + fy * r[1]) + 'px';
      el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.transform = 'none';
      return [fx, fy];
    }
    function moveTo(left, top) { var r = room(); return placeAt(r[0] ? (left - EDGE) / r[0] : 0, r[1] ? (top - EDGE) / r[1] : 0); }
    function keep(f) {
      try { localStorage.setItem(key, JSON.stringify({ x: f[0], y: f[1] })); } catch (err) { /* storage off */ }
      if (o.onMove) o.onMove();
    }
    function restore() {
      if (drag || !el.offsetWidth) return; /* hidden or not in the page: its size is unknown, it is placed when it shows */
      var s = null;
      try { s = JSON.parse(localStorage.getItem(key)); } catch (err) { /* storage off */ }
      if (s && isFinite(s.x) && isFinite(s.y) && !isNarrow()) { placeAt(s.x, s.y); return; }
      if (o.placed) el.classList.remove(o.placed);
      el.style.left = el.style.top = el.style.right = el.style.bottom = el.style.transform = '';
    }
    el.addEventListener('pointerdown', function (e) {
      if (!onHandle(e) || e.button !== 0 || isNarrow()) return;
      var r = el.getBoundingClientRect();
      drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, moved: false };
      dragged = false;
      try { e.target.closest(handle).setPointerCapture(e.pointerId); } catch (err) { /* not an active pointer */ }
      e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 4) return;
      if (!drag.moved && o.dragging) el.classList.add(o.dragging);
      drag.moved = true;
      drag.f = moveTo(e.clientX - drag.dx, e.clientY - drag.dy);
    });
    function drop(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      if (o.dragging) el.classList.remove(o.dragging);
      if (d.moved) { dragged = true; setTimeout(function () { dragged = false; }, 0); keep(d.f); }
    }
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
    el.addEventListener('lostpointercapture', drop);
    el.addEventListener('click', function (e) {
      if (!onHandle(e)) return;
      if (dragged) { dragged = false; return; } /* the click that ends a drag */
      var r = el.getBoundingClientRect(), f = moveTo(r.left, r.top);
      keep(placeAt(f[0], r.top + r.height / 2 < window.innerHeight / 2 ? 1 : 0));
    });
    el.addEventListener('keydown', function (e) {
      if (!onHandle(e) || isNarrow()) return;
      var step = e.shiftKey ? 64 : 16, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d) return;
      e.preventDefault();
      var r = el.getBoundingClientRect();
      keep(moveTo(r.left + d[0], r.top + d[1]));
    });
    /* o.dodge: when keyboard focus lands on a page control that el covers, el steps to the other edge, so it never hides
       the focused control (WCAG 2.4.11). Not saved: the user's spot comes back on the next load. Checked again after
       the browser has scrolled the control into view. */
    function dodge(t) {
      if (drag || !t.isConnected || !el.offsetWidth) return;
      try { if (!t.matches(':focus-visible')) return; } catch (err) { /* no :focus-visible: always */ }
      var a = t.getBoundingClientRect(), r = el.getBoundingClientRect();
      function cover(top) { return Math.max(0, Math.min(a.right, r.right) - Math.max(a.left, r.left)) * Math.max(0, Math.min(a.bottom, top + r.height) - Math.max(a.top, top)); }
      var now = cover(r.top);
      if (!now) return;
      var rm = room(), fy = r.top + r.height / 2 < window.innerHeight / 2 ? 1 : 0;
      if (cover(EDGE + fy * rm[1]) < now) placeAt(rm[0] ? (r.left - EDGE) / rm[0] : 0, fy);
    }
    if (o.dodge) document.addEventListener('focusin', function (e) {
      var t = e.target;
      if (!t || !t.getBoundingClientRect || el.contains(t) || (e.composedPath && e.composedPath()[0] !== t)) return; /* not inside a shadow root (the Tweak UI) */
      dodge(t);
      requestAnimationFrame(function () { if (document.activeElement === t) dodge(t); });
    }, true);
    restore();
    window.addEventListener('resize', restore);
    if (window.ResizeObserver) new ResizeObserver(function () { restore(); }).observe(el); /* shown again, fonts, a wider label */
    return { restore: restore };
  };
})();

/* ═══ TWEAK MODE (loader) ═══ */
/* The Edit button (bottom left, on pages opened from this computer), #edit in the URL or
   Alt+Shift+E opens the visual editor (Tweak mode; #tweak and Alt+Shift+T still work). It lives in ONE place, the kit
   (design-system/foundation/tweak/), and is not copied into mockups: a mockup inside the kit
   finds it at ../../design-system/foundation/tweak/. Copied out of the kit (Figma Make, zip)
   a mockup simply has no editor. Source: tweak/README.md. */
(function() {
  var me = document.querySelector('script[src$="shared.js"]');
  var src = me ? me.getAttribute('src') : 'shared.js';
  var tries = [src.replace(/shared\.js$/, 'tweak/boot.js'),
    '../../design-system/foundation/tweak/boot.js', '../../../design-system/foundation/tweak/boot.js', '../design-system/foundation/tweak/boot.js']
    .filter(function(v, i, a) { return a.indexOf(v) === i; });
  var loading = false;
  function load() {
    if (window.DLTweak) { window.DLTweak.toggle(); return; }
    if (loading) return;
    loading = true;
    (function attempt(i) {
      if (i >= tries.length) {
        loading = false;
        if (typeof rpSnackbar === 'function') rpSnackbar('Tweak mode runs from the mockup kit. Open this mockup from the kit folder (mockups/…).', 'info');
        return;
      }
      var s = document.createElement('script');
      s.src = tries[i] + '?v=' + Date.now(); /* a kit update must not run a cached editor */
      s.onload = function() { loading = false; };
      s.onerror = function() { s.remove(); attempt(i + 1); };
      document.body.appendChild(s);
    })(0);
  }
  function fromHash() { if (/^#(edit|tweak)$/.test(location.hash) && !(window.DLTweak && document.getElementById('dl-tweak-host'))) load(); }
  window.addEventListener('hashchange', fromHash);
  document.addEventListener('keydown', function(e) {
    if (e.altKey && e.shiftKey && (e.code === 'KeyE' || e.code === 'KeyT')) { e.preventDefault(); load(); }
  });
  /* the Edit button: only where the editor can save (this computer: file://, localhost), never
     inside a frame (DS showcase, Figma Make) or on paper; hidden while the editor is open */
  var local = location.protocol === 'file:' || /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(location.hostname);
  var framed = false; try { framed = window.top !== window; } catch (e) { framed = true; }
  function editButton() {
    if (!local || framed || document.getElementById('dlEditButton')) return;
    /* a pill with two buttons: Edit, and the handle on its right that moves the pill (rpKitMove) */
    var w = document.createElement('div');
    w.id = 'dlEditButton'; w.setAttribute('data-dl-runtime', ''); w.setAttribute('data-h2d-ignore', 'true');
    w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'Edit this page');
    w.innerHTML = '<button type="button" class="dl-edit-go" title="Edit this page: change layout, spacing, text and components, comment for Kiro (Alt+Shift+E)">' +
      '<span class="rp-icon rp-icon-size-16 rp-icon-edit" style="color:inherit" aria-hidden="true"></span>Edit</button>' +
      '<button type="button" class="dl-edit-move" data-kit-move aria-label="Move the Edit button" title="Drag to move it. Click to send it to the other edge. Arrow keys move it too.">' +
      '<span class="rp-icon rp-icon-size-16 rp-icon-drag-handle" style="color:inherit" aria-hidden="true"></span></button>';
    w.querySelector('.dl-edit-go').onclick = function(e) { e.stopPropagation(); load(); };
    document.body.appendChild(w);
    var st = document.createElement('style'); st.setAttribute('data-dl-runtime', '');
    /* bottom left by default, above the items pinned to the bottom of the rail (rp-side-bar-spacer) and above a snackbar;
       once moved, rpKitMove sets its spot */
    st.textContent = '#dlEditButton { position: fixed; left: 16px; bottom: 16px; z-index: 1650; display: flex; align-items: center; box-sizing: border-box; height: 28px; padding: 0 1px 0 0; border: 1px solid var(--neutral-30); border-radius: 14px; background: var(--background-paper); color: var(--text-primary); font: 600 12px var(--font-family); box-shadow: 0 2px 8px rgba(0,0,0,.12); opacity: .75 }' +
      ' #dlEditButton:hover, #dlEditButton:focus-within, #dlEditButton.dl-edit-dragging { opacity: 1 }' +
      ' #dlEditButton > button { display: flex; align-items: center; margin: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer }' +
      ' #dlEditButton .dl-edit-go { gap: 6px; height: 100%; padding: 0 4px 0 12px; border-radius: 13px 0 0 13px }' +
      ' #dlEditButton .dl-edit-move { justify-content: center; width: 24px; height: 24px; padding: 0; border-radius: 12px; color: var(--text-secondary); cursor: grab; touch-action: none }' +
      ' #dlEditButton .dl-edit-move:hover { background: var(--neutral-10); color: var(--text-primary) }' +
      ' #dlEditButton.dl-edit-dragging { box-shadow: 0 6px 18px rgba(0,0,0,.2) } #dlEditButton.dl-edit-dragging, #dlEditButton.dl-edit-dragging .dl-edit-move { cursor: grabbing }' +
      ' @media print { #dlEditButton { display: none !important } } html.dl-tweaking #dlEditButton, html:has(#dl-tweak-host) #dlEditButton { display: none !important }' +
      ' body:has(.rp-side-bar-spacer, .rp-side-bar-knowledge-hub) #dlEditButton { bottom: 64px } body:has(.rp-snackbar) #dlEditButton { bottom: 88px }';
    document.head.appendChild(st);
    window.rpKitMove(w, '[data-kit-move]', 'rp-edit-button-spot', { placed: 'dl-edit-placed', dragging: 'dl-edit-dragging' });
  }
  function ready() { fromHash(); editButton(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
// Partial checkbox (Figma Checkbox Selected=Partial, React indeterminate): <input type="checkbox" class="rp-checkbox" data-rp-indeterminate>
(function () {
  function apply() { Array.prototype.forEach.call(document.querySelectorAll('input[data-rp-indeterminate]'), function (el) { el.indeterminate = true; }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
})();

// Slider (Figma Slider): fill the track up to the value and show it in [data-rp-slider-value]
(function () {
  function paint(el) {
    var min = +el.min || 0, max = +(el.max || 100), v = +el.value;
    el.style.setProperty('--rp-slider-value', ((v - min) / ((max - min) || 1) * 100) + '%');
    var out = el.closest('.rp-slider') && el.closest('.rp-slider').querySelector('[data-rp-slider-value]');
    if (out) out.textContent = (out.getAttribute('data-rp-slider-value') || '{v}').replace('{v}', v);
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('.rp-slider-input'), paint); }
  document.addEventListener('input', function (e) { if (e.target.classList && e.target.classList.contains('rp-slider-input')) paint(e.target); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
// Uploader (Figma Uploader): the Upload button opens the file picker, a file dropped on the zone is taken, drag-over state,
// and chosen files listed under the zone (names only: nothing is uploaded)
(function () {
  function list(up, files) {
    var box = up.querySelector('.rp-uploader-files');
    if (!box) { box = document.createElement('div'); box.className = 'rp-uploader-files'; up.appendChild(box); }
    Array.prototype.forEach.call(files, function (f) {
      var row = document.createElement('div'); row.className = 'rp-uploader-file';
      row.innerHTML = '<span class="rp-icon rp-icon-file"></span><span class="rp-uploader-file-name"></span><span class="rp-uploader-file-size"></span>' +
        '<button type="button" class="rp-icon-button" aria-label="Remove file" data-rp-uploader-remove><span class="rp-icon rp-icon-delete"></span></button>';
      row.querySelector('.rp-uploader-file-name').textContent = f.name;
      row.querySelector('.rp-uploader-file-size').textContent = f.size ? (f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB') : '';
      box.appendChild(row);
    });
  }
  // Optional checks on the input: accept="image/jpeg,image/png,.gif" and data-rp-max-size="20" (MB). A file that fails
  // shows the error state with data-rp-error-type / data-rp-error-size (or the defaults, which follow rules.md § Writing:
  // the constraint, one full string with its number) in the helper text below the zone.
  function invalid(input, files) {
    var accept = (input.getAttribute('accept') || '').split(',').map(function (a) { return a.trim().toLowerCase(); }).filter(Boolean);
    var max = parseFloat(input.getAttribute('data-rp-max-size'));
    for (var i = 0; i < files.length; i++) {
      var f = files[i], name = f.name.toLowerCase(), type = (f.type || '').toLowerCase();
      var ok = !accept.length || accept.some(function (a) {
        return a.charAt(0) === '.' ? name.slice(-a.length) === a : a.slice(-2) === '/*' ? type.indexOf(a.slice(0, -1)) === 0 : type === a;
      });
      if (!ok) return input.getAttribute('data-rp-error-type') || 'Choose a file in a supported format';
      if (max && f.size > max * 1048576) return input.getAttribute('data-rp-error-size') || 'File must be ' + max + ' MB or smaller';
    }
    return '';
  }
  function setError(up, message) {
    var help = up.querySelector(':scope > .rp-field-helper');
    up.classList.toggle('rp-uploader-error', !!message);
    if (!message) { if (help) help.remove(); return; }
    if (!help) { help = document.createElement('span'); help.className = 'rp-field-helper'; help.setAttribute('role', 'alert'); up.appendChild(help); }
    help.textContent = message;
  }
  window.rpUploaderSetError = setError;
  // Image variant: the page gets the files in an rp-upload event (detail.files) and shows them (rp-uploader-thumbnail)
  function handle(up, input, files) {
    if (!files.length) return;
    var message = invalid(input, files);
    setError(up, message);
    if (message) return;
    if (up.classList.contains('rp-uploader-variant-image')) up.dispatchEvent(new CustomEvent('rp-upload', { bubbles: true, detail: { files: files } }));
    else list(up, files);
  }
  document.addEventListener('change', function (e) {
    var up = e.target.closest && e.target.closest('.rp-uploader');
    if (!up || e.target.type !== 'file') return;
    var files = Array.prototype.slice.call(e.target.files || []);
    e.target.value = '';
    handle(up, e.target, files);
  });
  // The input takes no pointer (shared.css), so a file dropped anywhere on the zone, the shown images included, is taken here
  function dropZone(e) {
    var zone = e.target.closest && e.target.closest('.rp-uploader-zone'), up = zone && zone.closest('.rp-uploader');
    var input = up && up.querySelector('input[type="file"]');
    return input && !up.classList.contains('rp-uploader-disabled') ? { up: up, input: input } : null;
  }
  document.addEventListener('dragover', function (e) { if (dropZone(e)) e.preventDefault(); });
  document.addEventListener('drop', function (e) {
    var h = dropZone(e);
    if (!h) return;
    e.preventDefault();
    var files = Array.prototype.slice.call(e.dataTransfer.files || []);
    handle(h.up, h.input, h.input.multiple ? files : files.slice(0, 1));
  });
  document.addEventListener('click', function (e) {
    // the Upload button of the zone, or any data-rp-uploader-browse (Replace image), opens the file picker
    var browse = e.target.closest && e.target.closest('[data-rp-uploader-browse], .rp-uploader-zone > .rp-ghost-button');
    if (browse) {
      var owner = browse.closest('.rp-uploader'), input = owner && !owner.classList.contains('rp-uploader-disabled') && owner.querySelector('input[type="file"]');
      if (input) input.click();
      return;
    }
    var b = e.target.closest && e.target.closest('[data-rp-uploader-remove]');
    if (!b) return;
    var up = b.closest('.rp-uploader'), row = b.closest('.rp-uploader-file, .rp-uploader-thumbnail');
    if (row) row.remove();
    var set = up && up.querySelector('.rp-uploader-images');
    if (set && !set.children.length) set.remove();
    if (up) {
      up.dispatchEvent(new CustomEvent('rp-uploader-remove', { bubbles: true }));
      var input = up.querySelector('input[type="file"]');
      if (input && set && !set.isConnected) input.focus();
    }
  });
  ['dragenter', 'dragover'].forEach(function (t) {
    document.addEventListener(t, function (e) { var up = e.target.closest && e.target.closest('.rp-uploader'); if (up) up.classList.add('rp-uploader-dragover'); });
  });
  ['dragleave', 'drop'].forEach(function (t) {
    document.addEventListener(t, function (e) { var up = e.target.closest && e.target.closest('.rp-uploader'); if (up) up.classList.remove('rp-uploader-dragover'); });
  });
})();

// Image editor (Figma Image editor): zoom 0-100% (0 = the image covers the frame), rotation slider, rotate 90°, flips,
// drag or arrow keys to move the image. rpImageEditorLoad(editor, src, state) shows an image (state: a value of
// rpImageEditorState to edit again); rpImageEditorCrop(editor, width) returns the framed part as a JPEG data URL.
(function () {
  var states = new WeakMap();
  function fresh() { return { x: 0, y: 0, zoom: 0, rotation: 0, turn: 0, fx: 1, fy: 1 }; }
  function st(ed) { if (!states.has(ed)) states.set(ed, fresh()); return states.get(ed); }
  function parts(ed) { return { img: ed.querySelector('.rp-image-editor-image'), frame: ed.querySelector('.rp-image-editor-frame') }; }
  function base(ed) {
    var p = parts(ed), s = st(ed);
    if (!p.img || !p.img.naturalWidth || !p.frame || !p.frame.offsetWidth) return 0;
    var turned = s.turn % 180 !== 0, w = turned ? p.img.naturalHeight : p.img.naturalWidth, h = turned ? p.img.naturalWidth : p.img.naturalHeight;
    return Math.max(p.frame.offsetWidth / w, p.frame.offsetHeight / h);
  }
  function scale(ed) { return base(ed) * (1 + 2 * st(ed).zoom / 100); }
  function paint(ed) {
    var p = parts(ed), s = st(ed), k = scale(ed);
    if (!p.img || !k) return;
    var reach = Math.max(p.img.naturalWidth, p.img.naturalHeight) * k / 2;
    s.x = Math.max(-reach, Math.min(reach, s.x)); s.y = Math.max(-reach, Math.min(reach, s.y));
    p.img.style.transform = 'translate(-50%, -50%) translate(' + s.x + 'px, ' + s.y + 'px) scale(' + s.fx + ', ' + s.fy + ') rotate(' + (s.turn + s.rotation) + 'deg) scale(' + k + ')';
  }
  function setSlider(ed, name, value) {
    var input = ed.querySelector('[data-rp-image-editor="' + name + '"]');
    if (!input) return;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  window.rpImageEditorLoad = function (ed, src, state) {
    var p = parts(ed), s = state ? Object.assign(fresh(), state) : fresh();
    states.set(ed, s);
    setSlider(ed, 'zoom', s.zoom); setSlider(ed, 'rotation', s.rotation);
    p.img.onload = function () { paint(ed); };
    p.img.src = src;
    if (p.img.complete) paint(ed);
    requestAnimationFrame(function () { paint(ed); }); // the dialog may have just opened
  };
  window.rpImageEditorState = function (ed) { return Object.assign({}, st(ed)); };
  window.rpImageEditorCrop = function (ed, width) {
    var p = parts(ed), s = st(ed), k = scale(ed);
    if (!k) return '';
    var fw = p.frame.offsetWidth, fh = p.frame.offsetHeight, out = (width || fw * 2) / fw;
    var c = document.createElement('canvas');
    c.width = Math.round(fw * out); c.height = Math.round(fh * out);
    var ctx = c.getContext('2d');
    ctx.fillStyle = getComputedStyle(ed.querySelector('.rp-image-editor-canvas')).backgroundColor;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.translate(c.width / 2 + s.x * out, c.height / 2 + s.y * out);
    ctx.scale(s.fx, s.fy);
    ctx.rotate((s.turn + s.rotation) * Math.PI / 180);
    ctx.scale(k * out, k * out);
    ctx.drawImage(p.img, -p.img.naturalWidth / 2, -p.img.naturalHeight / 2);
    return c.toDataURL('image/jpeg', 0.92);
  };
  document.addEventListener('input', function (e) {
    var name = e.target.getAttribute && e.target.getAttribute('data-rp-image-editor'), ed = e.target.closest && e.target.closest('.rp-image-editor');
    if (!ed || (name !== 'zoom' && name !== 'rotation')) return;
    st(ed)[name] = +e.target.value;
    paint(ed);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-rp-image-editor]'), ed = b && b.closest('.rp-image-editor');
    if (!ed) return;
    var s = st(ed), what = b.getAttribute('data-rp-image-editor');
    if (what === 'rotate') s.turn = (s.turn + 90) % 360;
    else if (what === 'flip-horizontal') s.fx *= -1;
    else if (what === 'flip-vertical') s.fy *= -1;
    paint(ed);
  });
  var drag = null;
  document.addEventListener('pointerdown', function (e) {
    var cv = e.target.closest && e.target.closest('.rp-image-editor-canvas');
    if (!cv || e.button !== 0) return;
    var s = st(cv.closest('.rp-image-editor'));
    drag = { cv: cv, x: e.clientX - s.x, y: e.clientY - s.y };
    cv.setPointerCapture(e.pointerId);
  });
  document.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var ed = drag.cv.closest('.rp-image-editor'), s = st(ed);
    s.x = e.clientX - drag.x; s.y = e.clientY - drag.y;
    paint(ed);
  });
  ['pointerup', 'pointercancel'].forEach(function (t) { document.addEventListener(t, function () { drag = null; }); });
  function init() { // an editor written with an <img src> in the markup (the showcase) is ready on load
    Array.prototype.forEach.call(document.querySelectorAll('.rp-image-editor'), function (ed) {
      var img = ed.querySelector('.rp-image-editor-image');
      if (img && img.getAttribute('src')) window.rpImageEditorLoad(ed, img.getAttribute('src'));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  document.addEventListener('keydown', function (e) {
    var cv = e.target.closest && e.target.closest('.rp-image-editor-canvas'), step = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
    if (!cv || !step) return;
    e.preventDefault();
    var ed = cv.closest('.rp-image-editor'), s = st(ed);
    s.x += step[0]; s.y += step[1];
    paint(ed);
  });
})();

// Version switch (kit prototype control, not product UI). A page offers it with
//   <link rel="alternate" data-rp-version="v2" href="index-v2.html" title="Modernised">   (in the current page)
//   <link rel="alternate" data-rp-version="current" href="index.html" title="Current UI"> (in the V2 page)
// The pill keeps the scroll position across the two files; on V2 it also switches Light / Dark (saved per browser).
// The handle at its right end moves the pill out of the way (rpKitMove): drag it, click it to send the pill to the other
// edge (top or bottom), or press the arrow keys on it (Shift for bigger steps). The spot is saved per browser. When keyboard
// focus lands on a control the pill covers, the pill steps to the other edge by itself.
(function () {
  var root = document.documentElement, KEY = 'rp-v2-theme';
  if (root.getAttribute('data-rp-version') === 'v2') {
    try { if (localStorage.getItem(KEY) === 'dark') root.setAttribute('data-rp-theme', 'dark'); } catch (e) { /* storage off */ }
  }
  function init() {
    var links = document.querySelectorAll('link[rel="alternate"][data-rp-version]');
    if (!links.length || document.getElementById('kitVersionSwitch')) return;
    var mine = root.getAttribute('data-rp-version') === 'v2' ? 'v2' : 'current';
    var here = location.pathname.split('/').pop() || 'index.html';
    var opts = [{ v: mine, href: here, title: mine === 'v2' ? 'Modernised' : 'Current UI' }];
    Array.prototype.forEach.call(links, function (l) { opts.push({ v: l.getAttribute('data-rp-version'), href: l.getAttribute('href'), title: l.getAttribute('title') || l.getAttribute('data-rp-version') }); });
    opts.sort(function (a, b) { return a.v === 'current' ? -1 : b.v === 'current' ? 1 : 0; });
    var bar = document.createElement('div');
    bar.id = 'kitVersionSwitch'; bar.className = 'kit-version-switch'; bar.setAttribute('data-dl-runtime', ''); bar.setAttribute('data-h2d-ignore', 'true');
    bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'UI version');
    var html = '<span class="kit-version-switch-label">UI</span>';
    opts.forEach(function (o) {
      /* V2 is a design concept, never the library: the switch says so on every page */
      var concept = o.v === 'v2' ? ' <span class="kit-version-switch-tag">Concept</span>' : '';
      html += '<a class="kit-version-switch-option' + (o.v === mine ? ' kit-version-switch-option-selected" aria-current="page' : '') + '" href="' + o.href + '" data-rp-version-go' +
        (o.v === 'v2' ? ' title="A design concept for discussion, not the UI App library"' : '') + '>' + o.title + concept + '</a>';
    });
    if (mine === 'v2') {
      var dark = root.getAttribute('data-rp-theme') === 'dark';
      html += '<span class="kit-version-switch-divider"></span><button type="button" class="kit-version-switch-option' + (dark ? '' : ' kit-version-switch-option-selected') + '" data-rp-theme-set="light" aria-pressed="' + !dark + '">Light</button>' +
        '<button type="button" class="kit-version-switch-option' + (dark ? ' kit-version-switch-option-selected' : '') + '" data-rp-theme-set="dark" aria-pressed="' + dark + '">Dark</button>';
    }
    html += '<button type="button" class="kit-version-switch-handle" data-kit-move aria-label="Move the UI switch"' +
      ' title="Drag to move it. Click to send it to the other edge. Arrow keys move it too.">' +
      '<span class="rp-icon rp-icon-drag-handle rp-icon-size-16" aria-hidden="true"></span></button>';
    bar.innerHTML = html;
    document.body.appendChild(bar);
    window.rpKitMove(bar, '[data-kit-move]', 'rp-version-switch-spot',
      { placed: 'kit-version-switch-placed', dragging: 'kit-version-switch-dragging', narrow: '(max-width: 480px)', dodge: true }); /* narrow: full-width pill at the bottom */
    var saved = sessionStorage.getItem('rp-version-scroll');
    if (saved) { sessionStorage.removeItem('rp-version-scroll'); setTimeout(function () { window.scrollTo(0, +saved); }, 30); }
    bar.addEventListener('click', function (e) {
      var go = e.target.closest('[data-rp-version-go]');
      if (go) {
        e.preventDefault();
        if (go.classList.contains('kit-version-switch-option-selected')) return;
        try { sessionStorage.setItem('rp-version-scroll', String(window.scrollY)); } catch (err) { /* storage off */ }
        location.href = go.getAttribute('href') + location.hash;
        return;
      }
      var t = e.target.closest('[data-rp-theme-set]');
      if (t) {
        var d = t.getAttribute('data-rp-theme-set') === 'dark';
        if (d) root.setAttribute('data-rp-theme', 'dark'); else root.removeAttribute('data-rp-theme');
        try { localStorage.setItem(KEY, d ? 'dark' : 'light'); } catch (err) { /* storage off */ }
        Array.prototype.forEach.call(bar.querySelectorAll('[data-rp-theme-set]'), function (b) {
          var on = b === t; b.classList.toggle('kit-version-switch-option-selected', on); b.setAttribute('aria-pressed', on);
        });
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.altKey && e.shiftKey && (e.key === 'V' || e.key === 'v' || e.code === 'KeyV')) {
        var other = bar.querySelector('[data-rp-version-go]:not(.kit-version-switch-option-selected)');
        if (other) other.click();
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
/* ═══ FIGMA EXTRACT DESIGNS ═══ */
/* Inside Figma (a code layer or a Make preview: the page is framed), or with #figma / ?figma in the URL, load
   rp-figma.js from this folder. It tags each kit component with its UI App library component, so Figma's
   Extract designs can place library instances. Nothing visible changes. data-h2d-ignore="true" (version switch,
   Edit button, tooltip) keeps the kit's own chrome out of the extracted design. Source: design-system/figma/README.md. */
(function () {
  var framed = false; try { framed = window.top !== window; } catch (e) { framed = true; }
  var inFigma = framed || /figma/i.test(location.hostname) || /^https:\/\/([a-z0-9-]+\.)*figma\.(com|site)\//i.test(document.referrer);
  if (!inFigma && !/[?#&](figma\b|figmacapture=)/.test(location.search + location.hash)) return;
  if (document.documentElement.getAttribute('data-rp-version') === 'v2' || window.__rpFigmaTags) return;
  var me = document.querySelector('script[src$="shared.js"]');
  var src = (me ? me.getAttribute('src') : 'shared.js').replace(/shared\.js(\?.*)?$/, 'rp-figma.js');
  var s = document.createElement('script');
  s.src = src; s.setAttribute('data-dl-runtime', ''); s.setAttribute('data-h2d-ignore', 'true');
  s.onerror = function () { s.remove(); }; /* a folder without rp-figma.js: plain layers, as before */
  (document.head || document.documentElement).appendChild(s);
})();

// Cases switch (kit chrome): a pattern page with several cases marks them with data-kit-case="Label" (elements that share a label
// are one case; data-kit-case-detail on one of them gives the option a tooltip). With two cases or more this adds a pill at the
// bottom: one option per case, the current one is the case that is not hidden. A click fires a cancelable kit-case-change on the
// document (detail: label, elements); when the page does not cancel it, shared.js shows that case and hides the others.
// A pattern made of several starter pages (Tables, Drag and Drop) lists all its pages in the head of each one instead:
//   <meta name="kit-case" content="Label" data-kit-case-page="11-accordion-table.html" data-kit-case-group="Tables" data-kit-case-detail="…" />
// The pill then carries the group name, the current option is this page, and a click opens the other page (kit-case-change detail:
// label, page). These metas win over in-page cases; new-mockup leaves them out of a mockup. The label folds the pill (kept for the
// session, for the whole group). Tweak mode never saves it.
(function () {
  function here() { try { return decodeURIComponent(location.pathname.split('/').pop()); } catch (e) { return ''; } }
  function cases() {
    var list = [], by = {}, metas = document.querySelectorAll('meta[name="kit-case"][data-kit-case-page]');
    if (metas.length) {
      Array.prototype.forEach.call(metas, function (m) {
        list.push({ label: m.getAttribute('content') || '', detail: m.getAttribute('data-kit-case-detail') || '', page: m.getAttribute('data-kit-case-page'),
          group: m.getAttribute('data-kit-case-group') || '', elements: [] });
      });
      return list;
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-kit-case]'), function (el) {
      var l = el.getAttribute('data-kit-case');
      if (!by[l]) { by[l] = { label: l, detail: '', elements: [] }; list.push(by[l]); }
      if (!by[l].detail) by[l].detail = el.getAttribute('data-kit-case-detail') || '';
      by[l].elements.push(el);
    });
    return list;
  }
  function init() {
    var list = cases();
    if (list.length < 2 || document.getElementById('kitCaseSwitch')) return;
    var group = list[0].group, KEY = 'kit-case-switch-folded:' + (group || location.pathname);
    var bar = document.createElement('div');
    bar.id = 'kitCaseSwitch'; bar.className = 'kit-case-switch'; bar.setAttribute('data-dl-runtime', '');
    bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', group ? 'Pages of the ' + group + ' pattern' : 'Cases of this pattern');
    var html = '<button type="button" class="kit-case-switch-label" aria-expanded="true" aria-controls="kitCaseSwitch" data-rp-tooltip="Hide the cases" data-rp-tooltip-placement="top"><span class="kit-case-switch-name"></span><span class="rp-icon rp-icon-down"></span></button>';
    list.forEach(function (c, i) {
      html += '<button type="button" class="kit-case-switch-option" aria-pressed="false" data-kit-case-go="' + i + '"' + (c.detail ? ' data-rp-tooltip-placement="top"' : '') + '></button>';
    });
    bar.innerHTML = html;
    bar.querySelector('.kit-case-switch-name').textContent = group || 'Cases';
    list.forEach(function (c, i) {
      var b = bar.querySelector('[data-kit-case-go="' + i + '"]');
      b.textContent = c.label;
      if (c.detail) b.setAttribute('data-rp-tooltip', c.detail);
    });
    document.body.appendChild(bar);
    var label = bar.querySelector('.kit-case-switch-label');
    function fold(on) {
      bar.classList.toggle('kit-case-switch-collapsed', on);
      label.setAttribute('aria-expanded', !on);
      label.setAttribute('data-rp-tooltip', on ? 'Show the cases' : 'Hide the cases');
      try { sessionStorage.setItem(KEY, on ? '1' : ''); } catch (e) { /* storage off */ }
    }
    function sync() {
      list.forEach(function (c, i) {
        var on = c.page ? c.page === here() : c.elements.some(function (el) { return !el.hidden; }), b = bar.querySelector('[data-kit-case-go="' + i + '"]');
        b.classList.toggle('kit-case-switch-option-selected', on); b.setAttribute('aria-pressed', on);
      });
    }
    try { if (sessionStorage.getItem(KEY)) fold(true); } catch (e) { /* storage off */ }
    sync();
    var mo = new MutationObserver(sync);
    list.forEach(function (c) { c.elements.forEach(function (el) { mo.observe(el, { attributes: true, attributeFilter: ['hidden'] }); }); });
    bar.addEventListener('click', function (e) {
      if (e.target.closest('.kit-case-switch-label')) { fold(!bar.classList.contains('kit-case-switch-collapsed')); return; }
      var go = e.target.closest('[data-kit-case-go]');
      if (!go || go.classList.contains('kit-case-switch-option-selected')) return;
      var c = list[+go.getAttribute('data-kit-case-go')];
      var ev = new CustomEvent('kit-case-change', { cancelable: true, detail: c.page ? { label: c.label, page: c.page } : { label: c.label, elements: c.elements } });
      if (!document.dispatchEvent(ev)) return;
      if (c.page) { location.href = c.page; return; }
      list.forEach(function (x) { x.elements.forEach(function (el) { el.hidden = x !== c; }); });
      window.scrollTo(0, 0);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
// Colour field: .rp-text-field.rp-color-field holds a # adornment (.rp-field-adornment), the hex input (six characters, no #) and
// .rp-color-field-swatch > input[type="color"]. Typing a full hex paints the swatch; picking a colour writes the hex; a value that is
// not a hex colour shows the field error when the field is left ("Colour must be a hex code, like 4800FE", or data-rp-error-text).
// Both fire input and change on the text input, so the page listens to one field. rpColorFieldSet(field, "4800FE") sets it from a script.
(function () {
  'use strict';
  var doc = document, HEX = /^[0-9A-F]{6}$/;
  function parts(f) { return { input: f.querySelector('.rp-field-input'), picker: f.querySelector('.rp-color-field-swatch input'), swatch: f.querySelector('.rp-color-field-swatch') }; }
  function clean(v) { return String(v || '').replace(/^#/, '').trim().toUpperCase(); }
  function paint(f) {
    var p = parts(f), v = clean(p.input.value);
    if (!HEX.test(v)) return false;
    if (p.swatch) p.swatch.style.background = '#' + v;
    if (p.picker) p.picker.value = '#' + v.toLowerCase();
    return true;
  }
  function error(f, on) {
    f.classList.toggle('rp-text-field-error', on);
    var h = f.querySelector('.rp-field-helper[data-rp-color-error]');
    if (on && !h) { h = doc.createElement('span'); h.className = 'rp-field-helper'; h.setAttribute('data-rp-color-error', ''); h.setAttribute('data-dl-runtime', ''); f.appendChild(h); }
    if (h) { if (on) h.textContent = f.getAttribute('data-rp-error-text') || 'Colour must be a hex code, like 4800FE'; else h.remove(); }
    var i = parts(f).input; if (i) { if (on) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); }
  }
  function fire(el, name) { el.dispatchEvent(new Event(name, { bubbles: true })); }
  window.rpColorFieldSet = function (f, hex) { var p = parts(f); p.input.value = clean(hex); paint(f); error(f, false); };
  doc.addEventListener('input', function (e) {
    var f = e.target.closest && e.target.closest('.rp-color-field');
    if (!f) return;
    var p = parts(f);
    if (e.target === p.picker) { p.input.value = clean(p.picker.value); paint(f); error(f, false); fire(p.input, 'input'); return; }
    if (e.target === p.input && paint(f)) error(f, false);
  });
  doc.addEventListener('change', function (e) {
    var f = e.target.closest && e.target.closest('.rp-color-field');
    if (!f) return;
    var p = parts(f);
    if (e.target === p.picker) { e.stopPropagation(); fire(p.input, 'change'); return; }
    if (e.target === p.input) { p.input.value = clean(p.input.value); error(f, !paint(f)); }
  }, true);
  function init() { Array.prototype.forEach.call(doc.querySelectorAll('.rp-color-field'), paint); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
// Editable tile (same-page editing): a tile that switches between reading and editing in place (Tile variant="edit").
//   .rp-tile[data-rp-tile-editable]
//     [data-rp-tile-edit]     the pencil (an icon button): opens edit mode; hidden while editing
//     [data-rp-tile-close]    optional X, shown while editing: cancels
//     [data-rp-tile-view]     parts shown while reading (values, TileExpand); hidden while editing
//     [data-rp-tile-form]     parts shown while editing (fields, TileActions); write them with the hidden attribute
//     [data-rp-tile-cancel]   Cancel: the fields go back to what they were when editing started, and the tile to reading
//     [data-rp-tile-save]     Save: checks the required fields (rp-field-label-required), then fires a cancelable rp-tile-save on the
//                             tile; unless the page cancels it, the tile goes back to reading. The page writes the new values into
//                             the view parts in that listener (and shows its snackbar).
// Edit mode = rp-tile-edit on the tile. Several tiles can be in edit mode at once. Focus goes to the first field when editing starts
// and back to the pencil after. Events on the tile: rp-tile-edit-open, rp-tile-save (cancelable), rp-tile-cancel (after the fields
// are put back: re-sync anything that depends on them). rpTileEdit(tile, true | false) opens or cancels from a script.
// Editing on another page (new-page editing) needs none of this: the pencil is a link (<a class="rp-icon-button" href="…">).
(function () {
  'use strict';
  var doc = document;
  function all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function parts(tile, attr) { return all('[' + attr + ']', tile).filter(function (el) { return el.closest('[data-rp-tile-editable]') === tile; }); }
  function snapshot(tile) {
    var s = { inputs: [], selects: [], switches: [] };
    parts(tile, 'data-rp-tile-form').forEach(function (f) {
      all('input, textarea', f).forEach(function (i) { s.inputs.push([i, i.value, i.checked]); });
      all('.rp-select', f).forEach(function (sel) {
        var v = sel.querySelector('.rp-select-value');
        s.selects.push([sel, all('.rp-menu-item', sel).map(function (o) { return o.classList.contains('rp-menu-item-selected'); }), v ? v.textContent : '', v ? v.classList.contains('rp-select-placeholder') : false]);
      });
      all('.rp-switch', f).forEach(function (w) { s.switches.push([w, w.classList.contains('rp-switch-checked')]); });
    });
    return s;
  }
  function restore(s) {
    s.inputs.forEach(function (x) { x[0].value = x[1]; x[0].checked = x[2]; });
    s.selects.forEach(function (x) {
      all('.rp-menu-item', x[0]).forEach(function (o, n) { var on = !!x[1][n]; o.classList.toggle('rp-menu-item-selected', on); o.setAttribute('aria-selected', on); });
      var v = x[0].querySelector('.rp-select-value'); if (v) { v.textContent = x[2]; v.classList.toggle('rp-select-placeholder', x[3]); }
    });
    s.switches.forEach(function (x) { x[0].classList.toggle('rp-switch-checked', x[1]); x[0].setAttribute('aria-checked', x[1]); });
  }
  function clearErrors(tile) {
    all('[class*="-error"]', tile).forEach(function (f) {
      ['rp-text-field', 'rp-select', 'rp-search', 'rp-text-area', 'rp-date-picker'].forEach(function (c) { f.classList.remove(c + '-error'); });
    });
    all('[data-rp-runtime-helper]', tile).forEach(function (h) { h.remove(); });
    all('.rp-field-helper[data-rp-original]', tile).forEach(function (h) { h.textContent = h.getAttribute('data-rp-original'); h.removeAttribute('data-rp-original'); });
  }
  function fire(tile, name, cancelable) { return tile.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable: !!cancelable, detail: { tile: tile } })); }
  function set(tile, on) {
    tile.classList.toggle('rp-tile-edit', on);
    if (on && tile.classList.contains('rp-tile-expanded')) {   /* editing folds TileExpand back */
      tile.classList.remove('rp-tile-expanded');
      all('.rp-tile-expand', tile).forEach(function (x) {
        x.setAttribute('aria-expanded', 'false');
        var l = x.querySelector('.rp-tile-expand-label');
        if (l && x.hasAttribute('data-rp-label-collapsed')) l.textContent = x.getAttribute('data-rp-label-collapsed');
      });
    }
    parts(tile, 'data-rp-tile-view').forEach(function (el) { el.hidden = on; });
    parts(tile, 'data-rp-tile-form').forEach(function (el) { el.hidden = !on; });
    parts(tile, 'data-rp-tile-edit').forEach(function (el) { el.hidden = on; });
    parts(tile, 'data-rp-tile-close').forEach(function (el) { el.hidden = !on; });
  }
  function open(tile) {
    if (tile.classList.contains('rp-tile-edit')) return;
    tile._rpTileSnap = snapshot(tile);
    set(tile, true);
    fire(tile, 'rp-tile-edit-open');
    var first = parts(tile, 'data-rp-tile-form').map(function (f) {
      return f.querySelector('input:not([type="radio"]):not([disabled]), textarea, .rp-select-trigger, input[type="radio"]:checked, .rp-switch, input[type="radio"]');
    }).filter(Boolean)[0];
    if (first) first.focus();
  }
  function close(tile) {
    set(tile, false);
    var pen = parts(tile, 'data-rp-tile-edit')[0];
    if (pen) pen.focus();
  }
  function cancel(tile) {
    if (!tile.classList.contains('rp-tile-edit')) return;
    if (tile._rpTileSnap) restore(tile._rpTileSnap);
    clearErrors(tile);
    close(tile);
    fire(tile, 'rp-tile-cancel');
  }
  function save(tile, btn) {
    if (window.rpValidate && !window.rpValidate(btn)) return;
    if (!fire(tile, 'rp-tile-save', true)) return;
    tile._rpTileSnap = null;
    close(tile);
  }
  window.rpTileEdit = function (tile, on) { if (on) open(tile); else cancel(tile); };
  doc.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-rp-tile-edit], [data-rp-tile-close], [data-rp-tile-cancel], [data-rp-tile-save]');
    var tile = el && el.closest('[data-rp-tile-editable]');
    if (!tile || el.disabled) return;
    if (el.hasAttribute('data-rp-tile-edit')) open(tile);
    else if (el.hasAttribute('data-rp-tile-save')) save(tile, el);
    else cancel(tile);
  });
  function init() { all('[data-rp-tile-editable]').forEach(function (t) { set(t, t.classList.contains('rp-tile-edit')); }); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
// Transfer list (two-list selection): Available on the left, Selected on the right; check items, then Add or Remove moves them.
//   .rp-transfer-list[data-rp-transfer]  the component. data-rp-label-added="{n} topics added" (+ -added-one, -removed, -removed-one):
//                                        what a polite status says after a move
//   .rp-transfer-list-panel[data-rp-transfer-side="available | selected"]
//     .rp-transfer-list-count            "(n)", the items of the panel
//     .rp-search in .rp-transfer-list-toolbar   searches the labels of its panel
//     .rp-select[data-rp-transfer-filter="category"]   keeps the items whose data-category is the chosen value; data-rp-filter-all
//                                        names the option that means no filter
//     input.rp-checkbox[data-rp-transfer-all]   Select all: the visible items (partial = indeterminate); off while none shows
//     .rp-transfer-list-checked[data-rp-label="{n} selected"]
//     ul.rp-transfer-list-items > li.rp-transfer-list-item[data-value]: label.rp-form-control-label > input.rp-checkbox +
//                                        .rp-transfer-list-label, then an optional chip. -positive / -negative: a topic's sentiment
//     .rp-transfer-list-empty[data-rp-transfer-empty]     shown while the panel has no items
//     .rp-transfer-list-empty[data-rp-transfer-no-match]  shown while no item matches the search and the filters
//     .rp-transfer-list-action[data-rp-transfer-tip="…"] > button[data-rp-transfer-move]   off until an item is checked; the tip
//                                        (a tooltip on the wrapper) says why
// A move takes the checked items to the other panel, unchecked, in their first order, and fires rp-transfer-change on the component
// (detail: selected = the data-value of every selected item, moved, to). rpTransferSelected(el) returns the selected values;
// rpTransferSync(el) refreshes counts and states after the page changes the items.
(function () {
  'use strict';
  var doc = document;
  function all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function items(panel) { return all('.rp-transfer-list-item', panel); }
  function side(t, name) { return t.querySelector('[data-rp-transfer-side="' + name + '"]'); }
  function box(item) { return item.querySelector('input.rp-checkbox'); }
  function value(item) { return item.getAttribute('data-value') || (item.querySelector('.rp-transfer-list-label') || item).textContent.trim(); }
  function label(el, n, key) {
    var one = el.getAttribute((key || 'data-rp-label') + '-one');
    return ((n === 1 && one) || el.getAttribute(key || 'data-rp-label') || '{n}').replace('{n}', n);
  }
  function filter(panel) {
    var input = panel.querySelector('.rp-transfer-list-toolbar .rp-search input');
    var q = input ? input.value.trim().toLowerCase() : '';
    var fs = all('.rp-select[data-rp-transfer-filter]', panel).map(function (s) {
      var v = (window.rpSelectValues ? window.rpSelectValues(s) : [])[0] || '';
      return { key: s.getAttribute('data-rp-transfer-filter'), value: v && v !== s.getAttribute('data-rp-filter-all') ? v : '' };
    });
    items(panel).forEach(function (i) {
      var text = (i.querySelector('.rp-transfer-list-label') || i).textContent.toLowerCase();
      i.hidden = !((!q || text.indexOf(q) > -1) && fs.every(function (f) { return !f.value || i.getAttribute('data-' + f.key) === f.value; }));
    });
  }
  function sync(t) {
    ['available', 'selected'].forEach(function (name) {
      var panel = side(t, name);
      if (!panel) return;
      filter(panel);
      var list = items(panel), shown = list.filter(function (i) { return !i.hidden; }), checked = list.filter(function (i) { return box(i).checked; });
      var shownChecked = shown.filter(function (i) { return box(i).checked; }).length;
      list.forEach(function (i) { i.classList.toggle('rp-transfer-list-item-checked', box(i).checked); });
      all('.rp-transfer-list-count', panel).forEach(function (c) { c.textContent = '(' + list.length + ')'; });
      all('.rp-transfer-list-checked', panel).forEach(function (c) { c.textContent = label(c, checked.length); });
      var sa = panel.querySelector('[data-rp-transfer-all]');
      if (sa) { sa.disabled = !shown.length; sa.checked = !!shown.length && shownChecked === shown.length; sa.indeterminate = shownChecked > 0 && shownChecked < shown.length; }
      var empty = panel.querySelector('[data-rp-transfer-empty]'), none = panel.querySelector('[data-rp-transfer-no-match]'), ul = panel.querySelector('.rp-transfer-list-items');
      if (empty) empty.hidden = !!list.length;
      if (none) none.hidden = !list.length || !!shown.length;
      if (ul) ul.hidden = (!list.length && !!empty) || (!!list.length && !shown.length && !!none);
      var btn = panel.querySelector('[data-rp-transfer-move]'), wrap = btn && btn.closest('[data-rp-transfer-tip]');
      if (btn) btn.disabled = !checked.length;
      if (wrap) { if (checked.length) wrap.removeAttribute('data-rp-tooltip'); else wrap.setAttribute('data-rp-tooltip', wrap.getAttribute('data-rp-transfer-tip')); }
    });
  }
  function selected(t) { var p = side(t, 'selected'); return p ? items(p).map(value) : []; }
  function announce(t, key, n) {
    var live = t.querySelector('.rp-transfer-list-status');
    if (!live) { live = doc.createElement('span'); live.className = 'rp-transfer-list-status rp-visually-hidden'; live.setAttribute('aria-live', 'polite'); live.setAttribute('data-dl-runtime', ''); t.appendChild(live); }
    var attr = 'data-rp-label-' + key;
    live.textContent = t.hasAttribute(attr) ? label(t, n, attr) : '';
  }
  function move(t, from) {
    var to = from === 'available' ? 'selected' : 'available', a = side(t, from), b = side(t, to);
    var ul = b && b.querySelector('.rp-transfer-list-items');
    if (!a || !ul) return;
    var moving = items(a).filter(function (i) { return box(i).checked; });
    if (!moving.length) return;
    moving.forEach(function (i) { box(i).checked = false; });
    items(b).concat(moving).sort(function (x, y) { return x._rpOrder - y._rpOrder; }).forEach(function (i) { ul.appendChild(i); });
    sync(t);
    announce(t, from === 'available' ? 'added' : 'removed', moving.length);
    t.dispatchEvent(new CustomEvent('rp-transfer-change', { bubbles: true, detail: { selected: selected(t), moved: moving.map(value), to: to } }));
  }
  function setup(t) {
    if (t._rpTransfer) return;
    t._rpTransfer = true;
    all('.rp-transfer-list-item', t).forEach(function (i, n) { i._rpOrder = n; });
    sync(t);
  }
  window.rpTransferSelected = function (t) { return selected(t); };
  window.rpTransferSync = function (t) { setup(t); all('.rp-transfer-list-item', t).forEach(function (i, n) { if (i._rpOrder === undefined) i._rpOrder = 1e6 + n; }); sync(t); };
  function of(el) { return el && el.closest ? el.closest('[data-rp-transfer]') : null; }
  doc.addEventListener('change', function (e) {
    var t = of(e.target);
    if (!t) return;
    if (e.target.hasAttribute && e.target.hasAttribute('data-rp-transfer-all')) {
      var panel = e.target.closest('.rp-transfer-list-panel'), on = e.target.checked;
      items(panel).forEach(function (i) { if (!i.hidden) box(i).checked = on; });
    }
    sync(t);
  });
  doc.addEventListener('input', function (e) { var t = of(e.target); if (t && e.target.closest('.rp-transfer-list-toolbar')) sync(t); });
  doc.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-rp-transfer-move]'), t = of(btn);
    if (btn && t && !btn.disabled) move(t, btn.closest('.rp-transfer-list-panel').getAttribute('data-rp-transfer-side'));
  });
  function init() { all('[data-rp-transfer]').forEach(setup); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
// Two list (rp-two-list: Storybook TwoList, Figma v19 Two list/Arrows). Markup:
//   .rp-two-list[data-rp-two-list]            data-rp-label-moved="{n} items moved" (+ data-rp-label-moved-one) for the polite status
//     .rp-two-list-panel[data-rp-two-list-side="available | selected"]
//       .rp-two-list-search input             filters the rows of its panel as the user types
//       ul.rp-two-list-items[role="listbox"][aria-multiselectable="true"][aria-label] > li.rp-two-list-item[role="option"][data-value]
//                                             aria-disabled="true": a greyed row that is never selected or moved
//     .rp-two-list-buttons button[data-rp-two-list-move="right | all-right | left | all-left"]
// Click, Space or Enter selects a row (rp-two-list-item-selected + aria-selected); Arrow Up / Down, Home and End move between the rows
// of a list (one tab stop per list). A move takes the selected rows (or all the shown rows) to the other panel in their first order,
// unselected, and fires rp-two-list-change on the component (detail: selected = the data-value of every row of the Selected panel,
// moved, to). rpTwoListSelected(el) returns those values; rpTwoListSync(el) refreshes the rows after the page changes them.
(function () {
  'use strict';
  var doc = document;
  function all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function side(t, name) { return t.querySelector('[data-rp-two-list-side="' + name + '"]'); }
  function rows(panel) { return panel ? all('.rp-two-list-item', panel) : []; }
  function shown(panel) { return rows(panel).filter(function (r) { return !r.hidden; }); }
  function off(r) { return r.getAttribute('aria-disabled') === 'true'; }
  function value(r) { return r.getAttribute('data-value') || r.textContent.trim(); }
  function of(el) { return el && el.closest ? el.closest('[data-rp-two-list]') : null; }
  function filter(panel) {
    var input = panel.querySelector('.rp-two-list-search input'), q = input ? input.value.trim().toLowerCase() : '';
    rows(panel).forEach(function (r) { r.hidden = !!q && r.textContent.toLowerCase().indexOf(q) < 0; });
  }
  function rove(panel, to) {
    var list = shown(panel);
    var cur = to || list.filter(function (r) { return r.tabIndex === 0; })[0] || list[0];
    rows(panel).forEach(function (r) { r.tabIndex = r === cur && !r.hidden ? 0 : -1; });
  }
  function select(r, on) {
    if (off(r)) on = false;
    r.classList.toggle('rp-two-list-item-selected', on);
    r.setAttribute('aria-selected', on ? 'true' : 'false');
  }
  function sync(t) {
    ['available', 'selected'].forEach(function (name) {
      var panel = side(t, name);
      if (!panel) return;
      filter(panel);
      rows(panel).forEach(function (r) {
        if (!r.hasAttribute('role')) r.setAttribute('role', 'option');
        select(r, r.classList.contains('rp-two-list-item-selected'));
      });
      rove(panel);
    });
  }
  function selected(t) { return rows(side(t, 'selected')).map(value); }
  function announce(t, n) {
    var live = t.querySelector('.rp-two-list-status');
    if (!live) { live = doc.createElement('span'); live.className = 'rp-two-list-status rp-visually-hidden'; live.setAttribute('aria-live', 'polite'); live.setAttribute('data-dl-runtime', ''); t.appendChild(live); }
    var one = t.getAttribute('data-rp-label-moved-one');
    live.textContent = ((n === 1 && one) || t.getAttribute('data-rp-label-moved') || (n === 1 ? '{n} item moved' : '{n} items moved')).replace('{n}', n);
  }
  function move(t, how) {
    var from = /right/.test(how) ? 'available' : 'selected', to = from === 'available' ? 'selected' : 'available';
    var a = side(t, from), ul = side(t, to) && side(t, to).querySelector('.rp-two-list-items');
    if (!a || !ul) return;
    var moving = shown(a).filter(function (r) { return !off(r) && (/all/.test(how) || r.classList.contains('rp-two-list-item-selected')); });
    if (!moving.length) return;
    moving.forEach(function (r) { select(r, false); });
    rows(side(t, to)).concat(moving).sort(function (x, y) { return x._rpOrder - y._rpOrder; }).forEach(function (r) { ul.appendChild(r); });
    sync(t);
    announce(t, moving.length);
    t.dispatchEvent(new CustomEvent('rp-two-list-change', { bubbles: true, detail: { selected: selected(t), moved: moving.map(value), to: to } }));
  }
  function setup(t) {
    if (t._rpTwoList) return;
    t._rpTwoList = true;
    rows(t).forEach(function (r, n) { r._rpOrder = n; });
    sync(t);
  }
  window.rpTwoListSelected = function (t) { return selected(t); };
  window.rpTwoListSync = function (t) { setup(t); rows(t).forEach(function (r, n) { if (r._rpOrder === undefined) r._rpOrder = 1e6 + n; }); sync(t); };
  doc.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-rp-two-list-move]'), t = of(btn);
    if (btn && t && !btn.disabled) { move(t, btn.getAttribute('data-rp-two-list-move')); return; }
    var r = e.target.closest && e.target.closest('.rp-two-list-item');
    if (r && of(r) && !off(r)) { select(r, !r.classList.contains('rp-two-list-item-selected')); rove(r.closest('.rp-two-list-panel'), r); }
  });
  doc.addEventListener('keydown', function (e) {
    var r = e.target.closest && e.target.closest('.rp-two-list-item');
    if (!r || !of(r)) return;
    var panel = r.closest('.rp-two-list-panel'), list = shown(panel), i = list.indexOf(r), next = null;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!off(r)) select(r, !r.classList.contains('rp-two-list-item-selected')); return; }
    if (e.key === 'ArrowDown') next = list[Math.min(i + 1, list.length - 1)];
    else if (e.key === 'ArrowUp') next = list[Math.max(i - 1, 0)];
    else if (e.key === 'Home') next = list[0];
    else if (e.key === 'End') next = list[list.length - 1];
    if (next) { e.preventDefault(); rove(panel, next); next.focus(); }
  });
  doc.addEventListener('input', function (e) {
    var t = of(e.target), panel = e.target.closest && e.target.closest('.rp-two-list-search') && e.target.closest('.rp-two-list-panel');
    if (t && panel) { filter(panel); rove(panel); }
  });
  function init() { all('[data-rp-two-list]').forEach(setup); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
// AI insights (rp-ai-insights, the AI Powered Actionable Insights tile). Markup:
//   .rp-toggle-button[data-rp-ai-insights-view="summary"]   an option of the tile's view toggle (the toggle selects itself)
//   [data-rp-ai-insights-panel="summary"]                    the panel that option shows; the other panels of the tile are hidden
//   .rp-icon-button[data-rp-ai-rating="up | down"]           the thumbs of "Is this summary helpful?": one pressed at a time
//                                                            (aria-pressed), a second click releases it; fires rp-ai-rating on the
//                                                            button (detail: rating = "up", "down" or null)
// Loading, the quota and what a rating opens (the feedback dialog) are the page's. JS: rpAiInsightsShow(tile, view).
(function () {
  'use strict';
  var doc = document;
  function all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function show(tile, view) {
    all('[data-rp-ai-insights-view]', tile).forEach(function (b) {
      var on = b.getAttribute('data-rp-ai-insights-view') === view;
      b.classList.toggle('rp-toggle-button-selected', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    all('[data-rp-ai-insights-panel]', tile).forEach(function (p) { p.hidden = p.getAttribute('data-rp-ai-insights-panel') !== view; });
  }
  window.rpAiInsightsShow = show;
  doc.addEventListener('click', function (e) {
    var opt = e.target.closest && e.target.closest('[data-rp-ai-insights-view]'), tile = opt && opt.closest('.rp-ai-insights');
    if (opt && tile && !opt.disabled) { show(tile, opt.getAttribute('data-rp-ai-insights-view')); return; }
    var thumb = e.target.closest && e.target.closest('[data-rp-ai-rating]');
    if (!thumb || thumb.disabled) return;
    var on = thumb.getAttribute('aria-pressed') !== 'true', group = thumb.closest('.rp-ai-insights-rating') || thumb.parentNode;
    all('[data-rp-ai-rating]', group).forEach(function (b) { b.setAttribute('aria-pressed', b === thumb && on ? 'true' : 'false'); });
    thumb.dispatchEvent(new CustomEvent('rp-ai-rating', { bubbles: true, detail: { rating: on ? thumb.getAttribute('data-rp-ai-rating') : null } }));
  });
})();
// Sortable (drag and drop): cards, dashboard widgets and table rows. Pointer based, so the moved item follows the cursor and the
// others move aside with a FLIP animation; the drop settles into place. Markup:
//   .rp-sortable[data-rp-sortable="group"]   a list; its element children are the items. Lists of one group exchange items.
//     data-rp-sortable-accept="widget"       item kinds it takes (item: data-rp-drag-kind). Default: every kind.
//     data-rp-sortable-dwell="2000"          the drop slot shows only after the pointer stays this long over one list (dashboards)
//     data-rp-sortable-label="Reviews"       the list name in announcements (or aria-label)
//   [data-rp-sortable-into="listId"]          an item that holds a list (a widget with child widgets): the pointer over the item
//                                             drops into that list. A list with data-rp-sortable-accept="none" takes nothing.
//   [data-rp-drag-handle] / .rp-table-drag   the handle (an icon button). Arrow Up / Down on it moves the item one place.
//   [data-rp-sortable-move="up | down"]       a menu item (Move up / Move down) that moves the item of its trigger, a kebab inside it
//   [data-rp-drag-source="group"]            a palette entry: dragging it drops a new item (data-rp-drop-label on the slot),
//                                             a click adds it at the end. The page builds the item on rp-sortable-add.
// A table body is a list on its own (no class needed): rows keep their level (a group row moves with its child rows, a child row
// moves between the children of any group), the drop is a line, and the handles are off while the table is filtered or sorted.
// Events: rp-reorder on the list that receives the item (detail: item, from, to, index); rp-sortable-add on the list (detail: source,
// container, before; insert the new item before `before`); rp-sortable-over on the dragged item when the drop area changes (detail:
// ghost, item, list or null) so the page can show the item as it will look there (the slot takes the ghost's height). Escape cancels a drag. Reduced motion: no movement animation.
(function () {
  'use strict';
  var doc = document, EASE = 'cubic-bezier(0.23, 1, 0.32, 1)', SHIFT = 220, SETTLE = 200, THRESHOLD = 4, EDGE = 56;
  var motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function still() { return motion && motion.matches; }
  function $$(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function closest(el, sel) { return el && el.nodeType === 1 ? el.closest(sel) : null; }
  function text(el) { return (el ? el.textContent : '').replace(/\s+/g, ' ').trim(); }
  function emit(el, name, detail) { el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail })); }

  /* ── announcements and the handle hint (screen readers) ── */
  var live = null;
  function say(msg) {
    if (!live) {
      live = doc.createElement('div'); live.className = 'rp-visually-hidden'; live.setAttribute('aria-live', 'assertive'); live.setAttribute('data-dl-runtime', '');
      doc.body.appendChild(live);
    }
    live.textContent = '';
    setTimeout(function () { live.textContent = msg; }, 30);
  }
  doc.addEventListener('focusin', function (e) {
    var h = closest(e.target, '[data-rp-drag-handle], .rp-table-drag');
    if (!h || h.hasAttribute('aria-describedby')) return;
    var hint = doc.getElementById('rpSortableHint');
    if (!hint) {
      hint = doc.createElement('span'); hint.id = 'rpSortableHint'; hint.className = 'rp-visually-hidden'; hint.setAttribute('data-dl-runtime', '');
      hint.textContent = 'Drag to move, or press Arrow Up or Arrow Down.';
      doc.body.appendChild(hint);
    }
    h._dlKb = true; h.setAttribute('aria-describedby', 'rpSortableHint');
  });

  /* ── lists and items ── */
  function isBody(el) { return el && el.tagName === 'TBODY'; }
  function listOf(el) {
    var l = closest(el, '.rp-sortable');
    var b = closest(el, 'tbody');
    if (b && (!l || l.contains(b))) return b;
    return l;
  }
  function groupOf(list) { return list.getAttribute('data-rp-sortable') || (list._rpGroup = list._rpGroup || 'list' + Math.random()); }
  function lists(group) {
    return $$('.rp-sortable, tbody').filter(function (l) { return (isBody(l) ? l.hasAttribute('data-rp-sortable') || l._rpGroup : true) && groupOf(l) === group && !closest(l, '.rp-sortable-ghost'); });
  }
  function accepts(list, kind) {
    var a = list.getAttribute('data-rp-sortable-accept');
    return !a || !kind || a.split(/\s+/).indexOf(kind) > -1;
  }
  function itemsOf(list, skip) {
    return Array.prototype.filter.call(list.children, function (c) {
      return c !== skip && !c.classList.contains('rp-sortable-placeholder') && !c.classList.contains('rp-sortable-source') && !c.hidden && c.offsetParent !== null;
    });
  }
  function itemOf(handle) {
    var list = listOf(handle);
    if (!list) return null;
    var el = handle;
    while (el && el.parentElement !== list) el = el.parentElement;
    return el;
  }
  function nameOf(item) {
    if (item.hasAttribute('data-rp-drag-label')) return item.getAttribute('data-rp-drag-label');
    var h = item.querySelector('[data-rp-drag-handle], .rp-table-drag');
    var l = h && h.getAttribute('aria-label');
    if (l) return l.replace(/^(Move|Reorder)\s+/i, '');
    return text(item.querySelector('h2, h3, .rp-tile-title-label, td:not(.rp-table-cell-control)')).slice(0, 60);
  }
  function listName(list) {
    var l = list.getAttribute('data-rp-sortable-label') || list.getAttribute('aria-label');
    var by = list.getAttribute('aria-labelledby');
    if (!l && by && doc.getElementById(by)) { var t = doc.getElementById(by); l = t.value || text(t); }
    return l || '';
  }

  /* ── table blocks: a group row and its children move together; a child row moves alone among child rows ── */
  function rowKids(row) {
    var id = row.getAttribute('data-rp-row');
    return id ? $$(':scope > tr[data-rp-parent="' + CSS.escape(id) + '"], :scope > tr.rp-table-row-pagination[data-rp-parent="' + CSS.escape(id) + '"]', row.parentNode) : [];
  }
  function isChild(row) { return row.hasAttribute('data-rp-parent'); }
  function blockOf(row) { return isChild(row) ? [row] : [row].concat(rowKids(row)); }
  function visible(row) { return !row.hidden && row.offsetParent !== null && !row.classList.contains('rp-table-row-pagination'); }
  /* the places a row can go: {ref: row to insert before (null = end), parent: group id for child rows, y: line position, row, edge} */
  function after(n, moving) { while (n && (n.nodeType !== 1 || moving.indexOf(n) > -1)) n = n.nextSibling; return n; }
  function edgeY(r, bottom) { var b = r.getBoundingClientRect(); return (bottom ? b.bottom : b.top) - shiftY(r); }
  function rowSlots(body, moving) {
    var slots = [], rows = Array.prototype.slice.call(body.rows).filter(function (r) { return moving.indexOf(r) < 0; });
    if (!isChild(moving[0])) {
      var tops = rows.filter(function (r) { return !isChild(r); });
      tops.forEach(function (r) { if (visible(r)) slots.push({ ref: r, row: r, edge: 'before', y: edgeY(r) }); });
      var last = tops.filter(visible).pop();
      if (last) {
        var lastRow = blockOf(last).filter(function (r) { return visible(r) && moving.indexOf(r) < 0; }).pop() || last;
        slots.push({ ref: null, row: lastRow, edge: 'after', y: edgeY(lastRow, true) });
      }
    } else {
      rows.filter(function (r) { return !isChild(r) && r.hasAttribute('data-rp-row'); }).forEach(function (g) {
        if (!visible(g)) return;
        var id = g.getAttribute('data-rp-row'), kids = rowKids(g).filter(function (k) { return moving.indexOf(k) < 0 && !k.classList.contains('rp-table-row-pagination'); });
        var shown = kids.filter(visible);
        if (!shown.length) { slots.push({ ref: after(kids.length ? kids[0] : g.nextSibling, moving), parent: id, row: g, edge: 'after', y: edgeY(g, true), into: g }); return; }
        shown.forEach(function (k) { slots.push({ ref: k, parent: id, row: k, edge: 'before', y: edgeY(k) }); });
        var end = shown[shown.length - 1];
        slots.push({ ref: after(end.nextSibling, moving), parent: id, row: end, edge: 'after', y: edgeY(end, true) });
      });
    }
    return slots;
  }
  function slotOfRow(body, moving) {
    var first = moving[0], next = after(moving[moving.length - 1].nextSibling, moving), slots = rowSlots(body, moving);
    for (var i = 0; i < slots.length; i++) {
      if ((!isChild(first) || slots[i].parent === first.getAttribute('data-rp-parent')) && slots[i].ref === next) return i;
    }
    return -1;
  }
  function placeRows(body, moving, slot) {
    var ref = after(slot.ref, moving);
    moving.forEach(function (r) { body.insertBefore(r, ref); });
    if (slot.parent && moving[0].getAttribute('data-rp-parent') !== slot.parent) moving[0].setAttribute('data-rp-parent', slot.parent);
    if (slot.into) {
      var exp = slot.into.querySelector('.rp-table-expand[aria-expanded="false"]');
      if (exp) { var keep = suppressClick; suppressClick = false; exp.click(); suppressClick = keep; }
    }
  }
  function clearLine(body) { $$('.rp-table-row-drop-before, .rp-table-row-drop-after', body).forEach(function (x) { x.classList.remove('rp-table-row-drop-before', 'rp-table-row-drop-after'); }); }

  /* ── FLIP: positions are kept relative to each item's list, so nested lists do not move twice ── */
  function shiftY(el) { var m = getComputedStyle(el).transform; if (!m || m === 'none') return 0; var v = m.match(/matrix\(([^)]+)\)/); return v ? parseFloat(v[1].split(',')[5]) || 0 : 0; }
  function snap(els) {
    return els.map(function (el) {
      var r = el.getBoundingClientRect(), p = el.parentElement.getBoundingClientRect();
      return { el: el, x: r.left - p.left, y: r.top - p.top };
    });
  }
  function freeze(els) { els.forEach(function (el) { if (el._rpFlip) { el._rpFlip.cancel(); el._rpFlip = null; } }); }
  function play(shot, ms) {
    if (still()) return;
    shot.forEach(function (s) {
      if (!s.el.isConnected || !s.el.parentElement) return;
      var r = s.el.getBoundingClientRect(), p = s.el.parentElement.getBoundingClientRect();
      var dx = s.x - (r.left - p.left), dy = s.y - (r.top - p.top);
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      s.el._rpFlip = s.el.animate([{ transform: 'translate(' + dx + 'px, ' + dy + 'px)' }, { transform: 'none' }], { duration: ms || SHIFT, easing: EASE });
    });
  }
  function moving(fn, scope) {
    var els = scope(), shot = snap(els);
    freeze(els);
    fn();
    play(shot);
  }
  function flipScope(group, extra) {
    var out = [];
    lists(group).forEach(function (l) { Array.prototype.forEach.call(l.children, function (c) { if (!c.classList.contains('rp-sortable-source') && c.offsetParent !== null && out.indexOf(c) < 0) out.push(c); }); });
    (extra || []).forEach(function (c) { if (c.parentElement && out.indexOf(c) < 0) out.push(c); });
    return out;
  }
  function layoutTop(el) { var r = el.getBoundingClientRect(); return { left: r.left, top: r.top - shiftY(el), width: r.width, height: r.height }; }

  /* ── scrolling near the edges ── */
  function scroller(el) {
    for (var n = el && el.parentElement; n && n !== doc.body; n = n.parentElement) {
      var o = getComputedStyle(n).overflowY;
      if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight) return n;
    }
    return null;
  }
  function autoScroll(d) {
    var box = d.scroll ? d.scroll.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
    var top = Math.max(box.top, d.scroll ? box.top : 64), v = 0;
    if (d.y < top + EDGE) v = -Math.ceil((top + EDGE - d.y) / 4);
    else if (d.y > box.bottom - EDGE) v = Math.ceil((d.y - (box.bottom - EDGE)) / 4);
    if (!v) return false;
    v = Math.max(-18, Math.min(18, v));
    if (d.scroll) d.scroll.scrollTop += v; else window.scrollBy(0, v);
    return true;
  }

  /* ── the drag ── */
  var d = null, suppressClick = false;
  function start(e, el, kind) {
    d = { el: el, kind: kind, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
  }
  doc.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || d) return;
    var h = closest(e.target, '[data-rp-drag-handle], .rp-table-drag');
    if (h && !h.disabled && h.getAttribute('aria-disabled') !== 'true') { start(e, h, 'handle'); return; }
    var s = closest(e.target, '[data-rp-drag-source]');
    if (s && !s.disabled && !closest(e.target, '[data-rp-drag-source] button:not([data-rp-drag-source])')) start(e, s, 'source');
  });
  doc.addEventListener('pointermove', function (e) {
    if (!d || e.pointerId !== d.id) return;
    d.x = e.clientX; d.y = e.clientY;
    if (!d.on) {
      if (Math.abs(d.x - d.x0) + Math.abs(d.y - d.y0) < THRESHOLD) return;
      if (!begin()) { d = null; return; }
    }
    e.preventDefault();
    if (!d.raf) d.raf = requestAnimationFrame(frame);
  });
  doc.addEventListener('pointerup', function (e) { if (d && e.pointerId === d.id) { if (d.on) finish(true); else d = null; } });
  doc.addEventListener('pointercancel', function (e) { if (d && e.pointerId === d.id) { if (d.on) finish(false); else d = null; } });
  doc.addEventListener('keydown', function (e) { if (d && d.on && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); } }, true);
  doc.addEventListener('click', function (e) { if (suppressClick) { suppressClick = false; e.preventDefault(); e.stopPropagation(); } }, true);
  doc.addEventListener('dragstart', function (e) { if (d || closest(e.target, '[data-rp-drag-handle], .rp-table-drag, [data-rp-drag-source]')) e.preventDefault(); });

  function begin() {
    if (d.kind === 'source') {
      var g = d.el.getAttribute('data-rp-drag-source'), ls = lists(g);
      if (!ls.length) return false;
      d.group = g; d.mode = 'gap'; d.item = null; d.itemKind = d.el.getAttribute('data-rp-drag-kind') || '';
      d.ghost = doc.createElement('div'); d.ghost.className = 'rp-sortable-ghost rp-sortable-ghost-chip';
      var icon = d.el.querySelector('.rp-icon'); if (icon) d.ghost.appendChild(icon.cloneNode(true));
      d.ghost.appendChild(doc.createTextNode(d.el.getAttribute('data-rp-drag-label') || text(d.el)));
      d.ox = -12; d.oy = -18; d.dwell = 0;
      d.ph = doc.createElement('div'); d.ph.className = 'rp-sortable-placeholder rp-sortable-placeholder-add';
      d.ph.innerHTML = '<span class="rp-icon rp-icon-add"></span><span></span>';
      d.ph.lastChild.textContent = d.el.getAttribute('data-rp-drop-label') || 'Drop here';
    } else {
      var item = itemOf(d.el), list = item && listOf(item);
      if (!item || !list) return false;
      d.item = item; d.from = list; d.group = groupOf(list); d.itemKind = item.getAttribute('data-rp-drag-kind') || '';
      d.fromNext = item.nextElementSibling;
      var r = item.getBoundingClientRect();
      d.ox = d.x0 - r.left; d.oy = d.y0 - r.top;
      d.dwell = parseInt(list.getAttribute('data-rp-sortable-dwell'), 10) || 0;
      if (isBody(list)) {
        d.mode = 'line'; d.rows = blockOf(item);
        d.ghost = doc.createElement('div'); d.ghost.className = 'rp-sortable-ghost rp-sortable-ghost-row';
        var cell = item.querySelector('[data-rp-drag-preview]') || Array.prototype.filter.call(item.cells, function (c) { return !c.classList.contains('rp-table-cell-control') && text(c); })[0];
        if (cell) Array.prototype.forEach.call(cell.childNodes, function (n) { d.ghost.appendChild(n.cloneNode(true)); });
        d.ox = Math.min(d.ox, 24); d.oy = 18;
        d.rows.forEach(function (x) { x.classList.add('rp-table-row-dragging'); });
        d.slot = slotOfRow(list, d.rows); d.startSlot = d.slot;
      } else {
        d.mode = list.getAttribute('data-rp-sortable-indicator') === 'line' ? 'line' : 'gap';
        d.ghost = item.cloneNode(true);
        $$('[id]', d.ghost).concat([d.ghost]).forEach(function (x) { x.removeAttribute('id'); });
        $$('input[name], select[name], textarea[name]', d.ghost).forEach(function (x) { x.removeAttribute('name'); });
        d.ghost.classList.add('rp-sortable-ghost');
        d.ghost.style.width = r.width + 'px';
        d.ph = doc.createElement(item.tagName === 'LI' ? 'li' : 'div');
        d.ph.className = 'rp-sortable-placeholder' + (d.dwell ? ' rp-sortable-placeholder-target' : '');
        d.ph.style.height = r.height + 'px';
        d.ph.setAttribute('aria-hidden', 'true');
      }
    }
    d.ghost.setAttribute('aria-hidden', 'true'); d.ghost.setAttribute('data-dl-runtime', ''); d.ghost.inert = true;
    if (d.dwell) {
      d.circle = doc.createElement('span'); d.circle.className = 'rp-sortable-dwell';
      d.ghost.appendChild(d.circle);
    }
    doc.body.appendChild(d.ghost);
    /* a row handle at the end of the row: the ghost sits to the left of the pointer, inside the table */
    if (d.rows && d.x0 > d.item.getBoundingClientRect().left + d.item.getBoundingClientRect().width / 2) d.ox = d.ghost.offsetWidth - 16;
    if (d.dwell) {
      var gr = d.ghost.getBoundingClientRect();
      d.ghost.style.setProperty('--rp-sortable-dwell-size', Math.ceil(Math.hypot(gr.width, gr.height)) + 'px');
    }
    d.scroll = scroller(d.item || lists(d.group)[0]);
    if (d.item && d.mode === 'gap') {
      moving(function () {
        d.item.classList.add('rp-sortable-source');
        if (!d.dwell) d.from.insertBefore(d.ph, d.item);
      }, function () { return flipScope(d.group); });
      d.to = d.dwell ? null : d.from;
    }
    d.el.setAttribute('data-rp-dragging', '');
    try { d.el.setPointerCapture(d.id); } catch (err) { /* the pointer is gone */ }
    d.on = true; suppressClick = false;
    doc.documentElement.classList.add('rp-sortable-active');
    place();
    say((d.item ? nameOf(d.item) : d.ghost.textContent) + ', picked up.');
    return true;
  }

  function frame() {
    d.raf = 0;
    if (!d || !d.on) return;
    place();
    if (autoScroll(d)) d.raf = requestAnimationFrame(frame);
  }
  function place() {
    d.ghost.style.transform = 'translate3d(' + Math.round(d.x - d.ox) + 'px, ' + Math.round(d.y - d.oy) + 'px, 0)';
    if (d.mode === 'line' && isBody(d.from || {})) return placeLine();
    var target = targetList();
    if (d.dwell) return dwell(target);
    if (target) { overList(target); placeGap(target); }
  }
  function targetList() {
    var hits = doc.elementsFromPoint(Math.max(0, Math.min(window.innerWidth - 1, d.x)), Math.max(0, Math.min(window.innerHeight - 1, d.y)));
    for (var i = 0; i < hits.length; i++) {
      for (var n = hits[i]; n && n !== doc.documentElement; n = n.parentElement) {
        var into = n.getAttribute('data-rp-sortable-into'), host = into && doc.getElementById(into);
        if (host && fits(host)) return host;
        if (n.classList.contains('rp-sortable') && fits(n)) return n;
      }
    }
    return null;
  }
  function fits(l) { return groupOf(l) === d.group && accepts(l, d.itemKind) && !(d.item && d.item.contains(l)); }
  function indexIn(list) {
    var items = itemsOf(list, d.item), i;
    for (i = 0; i < items.length; i++) {
      var r = items[i].getBoundingClientRect(), mid = r.top - shiftY(items[i]) + r.height / 2;
      if (d.y < mid) return items[i];
    }
    return null;
  }
  function placeGap(list) {
    var before = indexIn(list);
    if (d.item && d.ph && !d.ph.classList.contains('rp-sortable-placeholder-add')) d.ph.style.height = d.ghost.offsetHeight + 'px';
    if (d.ph.parentNode === list && (d.ph.nextSibling === before || (before === null && !nextItem(d.ph)))) return;
    if (before && before.previousSibling === d.ph) return;
    moving(function () { list.insertBefore(d.ph, before); }, function () { return flipScope(d.group, [d.ph]); });
    d.to = list;
  }
  /* the drop area changed: the page may restyle the ghost (rp-sortable-over), then the circle and the slot follow its size */
  function overList(list) {
    if (list === d.over) return;
    d.over = list;
    emit(d.item || d.el, 'rp-sortable-over', { ghost: d.ghost, item: d.item, list: list });
    if (d.circle) { var gr = d.ghost.getBoundingClientRect(); d.ghost.style.setProperty('--rp-sortable-dwell-size', Math.ceil(Math.hypot(gr.width, gr.height)) + 'px'); }
  }
  function nextItem(el) { for (var n = el.nextSibling; n; n = n.nextSibling) if (n.nodeType === 1 && !n.classList.contains('rp-sortable-source')) return n; return null; }
  function dwell(list) {
    if (list === d.candidate) { if (d.armed) placeGap(list); return; }
    d.candidate = list; d.armed = false;
    overList(list);
    d.ghost.classList.remove('rp-sortable-ghost-armed');
    if (d.ph.parentNode) moving(function () { d.ph.remove(); }, function () { return flipScope(d.group); });
    d.to = null;
    if (d.timer) clearTimeout(d.timer);
    if (d.grow) d.grow.cancel();
    d.circle.style.transform = 'scale(0)';
    if (!list) return;
    d.grow = d.circle.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: d.dwell, easing: 'linear', fill: 'forwards' });
    d.timer = setTimeout(function () {
      if (!d || d.candidate !== list) return;
      d.armed = true; d.ghost.classList.add('rp-sortable-ghost-armed');
      placeGap(list);
      say('Drop area: ' + (listName(list) || 'here') + '.');
    }, d.dwell);
  }
  function placeLine() {
    var body = d.from, slots = rowSlots(body, d.rows), best = -1, dist = Infinity;
    slots.forEach(function (s, i) { var k = Math.abs(s.y - d.y); if (k < dist) { dist = k; best = i; } });
    clearLine(body);
    d.slot = best; d.slots = slots;
    if (best < 0 || best === d.startSlot) return;
    slots[best].row.classList.add(slots[best].edge === 'before' ? 'rp-table-row-drop-before' : 'rp-table-row-drop-after');
  }

  function finish(drop) {
    if (d.raf) cancelAnimationFrame(d.raf);
    if (d.timer) clearTimeout(d.timer);
    if (d.grow) d.grow.cancel();
    var x = d, ghost = x.ghost;
    d = null; suppressClick = x.kind === 'handle' || x.kind === 'source';
    setTimeout(function () { suppressClick = false; }, 0);
    doc.documentElement.classList.remove('rp-sortable-active');
    x.el.removeAttribute('data-rp-dragging');
    if (x.kind === 'source') {
      var list = x.ph.parentNode;
      if (drop && list) {
        var before = x.ph.nextSibling, at = layoutTop(x.ph);
        x.ph.remove();
        settle(ghost, at, true);
        emit(list, 'rp-sortable-add', { source: x.el, container: list, before: before });
        say((x.el.getAttribute('data-rp-drag-label') || text(x.el)) + ' added.');
      } else {
        if (x.ph.parentNode) moving(function () { x.ph.remove(); }, function () { return flipScope(x.group); });
        settle(ghost, x.el.getBoundingClientRect(), true);
        say('Cancelled.');
      }
      return;
    }
    if (x.mode === 'line' && isBody(x.from)) return finishRows(x, drop);
    var to = drop && x.ph.parentNode ? x.ph.parentNode : null;
    if (!to) {
      /* no drop: back to where it was */
      if (!x.ph.parentNode || x.ph.parentNode !== x.from || x.ph.nextSibling !== x.item) moving(function () { x.from.insertBefore(x.ph, x.item); }, function () { return flipScope(x.group, [x.ph]); });
    }
    var target = layoutTop(x.ph);
    settle(ghost, target, false, function () {
      var shot = snap(flipScope(x.group));
      (to || x.from).insertBefore(x.item, x.ph);
      x.ph.remove();
      x.item.classList.remove('rp-sortable-source');
      play(shot.filter(function (s) { return s.el !== x.item; }));
      if (to && (to !== x.from || x.item.nextElementSibling !== x.fromNext)) {
        var idx = itemsOf(to).indexOf(x.item);
        announceMove(x.item, to); // first: a page that changes more on rp-reorder can announce that instead
        emit(to, 'rp-reorder', { item: x.item, from: x.from, to: to, index: idx });
      } else say(to ? nameOf(x.item) + ', dropped in the same place.' : 'Cancelled. ' + nameOf(x.item) + ' is back in its place.');
    });
  }
  function finishRows(x, drop) {
    var body = x.from;
    clearLine(body);
    var slot = drop && x.slots && x.slot > -1 ? x.slots[x.slot] : null;
    var all = Array.prototype.slice.call(body.rows), shot = snap(all);
    freeze(all);
    var moved = !!slot && x.slot !== x.startSlot;
    if (moved) placeRows(body, x.rows, slot);
    x.rows.forEach(function (r) { r.classList.remove('rp-table-row-dragging'); });
    var end = x.rows[0].getBoundingClientRect();
    play(shot);
    settle(x.ghost, { left: end.left + 8, top: end.top + 4 }, true);
    if (moved) {
      announceMove(x.rows[0], body);
      emit(body, 'rp-reorder', { item: x.rows[0], from: body, to: body, index: Array.prototype.indexOf.call(body.rows, x.rows[0]) });
    } else say(slot ? nameOf(x.rows[0]) + ', dropped in the same place.' : 'Cancelled.');
  }
  function settle(ghost, to, fade, done) {
    var from = ghost.getBoundingClientRect();
    if (still() || !ghost.animate) { ghost.remove(); if (done) done(); return; }
    var dx = to.left - from.left, dy = to.top - from.top;
    var m = (ghost.style.transform.match(/translate3d\(([-\d.]+)px, ([-\d.]+)px/) || [0, 0, 0]);
    var x0 = parseFloat(m[1]), y0 = parseFloat(m[2]);
    var a = ghost.animate([{ transform: 'translate3d(' + x0 + 'px, ' + y0 + 'px, 0)', opacity: 1 },
                           { transform: 'translate3d(' + (x0 + dx) + 'px, ' + (y0 + dy) + 'px, 0)', opacity: fade ? 0 : 1 }],
                          { duration: SETTLE, easing: EASE, fill: 'forwards' });
    ghost.style.boxShadow = 'none';
    a.onfinish = function () { ghost.remove(); if (done) done(); };
  }
  function announceMove(item, list) {
    if (isBody(list)) {
      var row = item, peers = isChild(row) ? $$(':scope > tr[data-rp-parent="' + CSS.escape(row.getAttribute('data-rp-parent')) + '"]', list) : $$(':scope > tr:not([data-rp-parent])', list);
      var g = isChild(row) ? list.querySelector('tr[data-rp-row="' + CSS.escape(row.getAttribute('data-rp-parent')) + '"]') : null;
      say(nameOf(row) + ' moved' + (g ? ' to ' + nameOf(g) : '') + ', position ' + (peers.indexOf(row) + 1) + ' of ' + peers.length + '.');
      return;
    }
    var items = itemsOf(list), name = listName(list);
    say(nameOf(item) + ' moved' + (name ? ' to ' + name : '') + ', position ' + (items.indexOf(item) + 1) + ' of ' + items.length + '.');
  }

  /* ── keyboard: Arrow Up / Down on a handle moves the item one place (no animation, rows keep their level) ── */
  function points(group, item, kind) {
    var pts = [];
    lists(group).forEach(function (l) {
      if (!accepts(l, kind) || item.contains(l)) return;
      var its = itemsOf(l, item);
      its.forEach(function (it) { pts.push({ list: l, before: it }); });
      pts.push({ list: l, before: null });
    });
    function pos(p) { return p.before || p.list; }
    pts.sort(function (a, b) {
      if (a.list === b.list) return a.before === b.before ? 0 : !a.before ? 1 : !b.before ? -1 : (a.before.compareDocumentPosition(b.before) & 4 ? -1 : 1);
      var na = pos(a), nb = pos(b);
      if (!a.before && a.list.contains(nb)) return 1;
      if (!b.before && b.list.contains(na)) return -1;
      if (!a.before) return a.list.compareDocumentPosition(nb) & 4 ? -1 : 1;
      if (!b.before) return na.compareDocumentPosition(b.list) & 4 ? -1 : 1;
      return na.compareDocumentPosition(nb) & 4 ? -1 : 1;
    });
    return pts;
  }
  /* the place one step up or down: null at the top / bottom, or while its handle is off (filtered or sorted) */
  function step(el, up) {
    var item = itemOf(el), list = item && listOf(item);
    if (!item || !list) return null;
    var h = item.querySelector('[data-rp-drag-handle], .rp-table-drag');
    if (h && (h.disabled || h.getAttribute('aria-disabled') === 'true')) return null;
    if (isBody(list)) {
      var rows = blockOf(item), slots = rowSlots(list, rows), cur = slotOfRow(list, rows), to = cur + (up ? -1 : 1);
      return cur < 0 || to < 0 || to >= slots.length ? null : { item: item, list: list, rows: rows, slot: slots[to] };
    }
    var kind = item.getAttribute('data-rp-drag-kind') || '', pts = points(groupOf(list), item, kind), next = item.nextElementSibling;
    while (next && (next.hidden || next.offsetParent === null)) next = next.nextElementSibling;
    var at = -1;
    pts.forEach(function (p, i) { if (p.list === list && p.before === next) at = i; });
    var go = at < 0 ? null : pts[at + (up ? -1 : 1)];
    return go ? { item: item, list: list, go: go } : null;
  }
  /* move one place: Arrow Up / Down on a handle (no animation), or Move up / Move down in a menu (animated) */
  function moveOne(el, up, animate) {
    var s = step(el, up);
    if (!s) return false;
    var scope = isBody(s.list) ? Array.prototype.slice.call(s.list.rows) : flipScope(groupOf(s.list)), shot = animate ? snap(scope) : null;
    if (animate) freeze(scope);
    var list = s.list;
    if (s.rows) placeRows(list, s.rows, s.slot);
    else { s.go.list.insertBefore(s.item, s.go.before); list = s.go.list; }
    if (shot) play(shot);
    announceMove(s.item, list);
    emit(list, 'rp-reorder', { item: s.item, from: s.list, to: list, index: isBody(list) ? Array.prototype.indexOf.call(list.rows, s.item) : itemsOf(list).indexOf(s.item) });
    return true;
  }
  function keyMove(handle, up) { if (moveOne(handle, up, false)) handle.focus(); }
  /* menu items with data-rp-sortable-move="up | down" move the item of the menu's trigger (a kebab in the row or card).
     Capture phase: the items are set before shared.js opens the menu, and the trigger is read before it closes. */
  doc.addEventListener('click', function (e) {
    var trig = closest(e.target, '[data-rp-menu]');
    if (trig && !closest(trig, '.rp-menu')) {
      var m = doc.getElementById(trig.getAttribute('data-rp-menu'));
      if (m) $$('[data-rp-sortable-move]', m).forEach(function (b) { b.disabled = !step(trig, b.getAttribute('data-rp-sortable-move') === 'up'); });
      return;
    }
    var b = closest(e.target, '.rp-menu [data-rp-sortable-move]');
    if (!b || b.disabled) return;
    var owner = closest(b, '.rp-menu')._trigger;
    if (!owner || !moveOne(owner, b.getAttribute('data-rp-sortable-move') === 'up', true)) return;
    setTimeout(function () { if (owner.isConnected) owner.focus(); }, 0);
  }, true);
  doc.addEventListener('keydown', function (e) {
    if (d || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || e.altKey || e.ctrlKey || e.metaKey) return;
    var h = e.target.matches && e.target.matches('[data-rp-drag-handle], .rp-table-drag') ? e.target : null;
    if (!h || h.disabled || h.getAttribute('aria-disabled') === 'true') return;
    e.preventDefault();
    keyMove(h, e.key === 'ArrowUp');
  });
  /* a click (or Enter) on a palette entry adds the item at the end of the first list of its group */
  doc.addEventListener('click', function (e) {
    var s = closest(e.target, '[data-rp-drag-source]');
    if (!s || s.disabled || closest(e.target, '[data-rp-drag-source] button:not([data-rp-drag-source])')) return;
    var list = lists(s.getAttribute('data-rp-drag-source'))[0];
    if (!list) return;
    emit(list, 'rp-sortable-add', { source: s, container: list, before: null });
    say((s.getAttribute('data-rp-drag-label') || text(s)) + ' added at the end.');
  });
  window.rpSortableAnnounce = say;
})();
