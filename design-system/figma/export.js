/* Kit -> Figma exporter, the page side. GENERATED? no: hand-written, maintained with the kit.
   .kiro/scripts/figma-export.py loads a mockup page in headless Chrome, injects design-system/figma/library.json as
   window.__RP_FIGMA_LIBRARY and this file, then calls window.__rpFigmaExport(). The result is a scene (JSON) that the
   Figma plugin (figma-plugin/) rebuilds on the canvas:
     - kit components become instances of the Figma UI App library (buttons, chips, fields, checkboxes, tabs, top bar,
       side bar, pagination, icons...), with their texts, icons and variants set from the page;
     - tiles, dialogs and drawers become auto-layout frames with the library State component as their background;
     - every other box becomes an auto-layout frame (flex and grid -> auto layout, block flow -> vertical auto layout),
       named after its kit class; charts become vectors (SVG), images become image fills.
   Every instance carries a fallback (the same element drawn as frames) that the plugin uses when the library component
   cannot be imported. Nothing here changes the page. */
(function () {
  'use strict';
  var W = window, D = document;

  // ---------- small helpers ----------
  function round(v) { return Math.round(v * 100) / 100; }
  function px(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function cls(el, c) { return el.classList && el.classList.contains(c); }
  function rectOf(el) {
    var r = el.getBoundingClientRect();
    return { x: round(r.left + W.scrollX), y: round(r.top + W.scrollY), w: round(r.width), h: round(r.height) };
  }
  function union(rects) {
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    rects.forEach(function (r) { if (!r) return; x1 = Math.min(x1, r.x); y1 = Math.min(y1, r.y); x2 = Math.max(x2, r.x + r.w); y2 = Math.max(y2, r.y + r.h); });
    return x1 === Infinity ? null : { x: round(x1), y: round(y1), w: round(x2 - x1), h: round(y2 - y1) };
  }
  function cleanText(s) { return (s || '').replace(/\u200b/g, '').replace(/[ \t\r\f]+/g, ' ').replace(/ *\n */g, '\n').trim(); }
  function humanize(c) {
    var s = c.replace(/^(rp|kit)-/, '').replace(/-/g, ' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  var canvasCtx = null;
  function color(str) {
    if (!str) return null;
    str = String(str).trim();
    if (str === 'transparent' || str === 'none' || str === 'currentcolor') return null;
    var m = str.match(/^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
    if (!m) {
      var s = str.match(/^color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)(?:\s*\/\s*([\d.]+%?))?\)$/);
      if (s) return { r: round(+s[1]), g: round(+s[2]), b: round(+s[3]), a: alpha(s[4]) };
      if (!canvasCtx) canvasCtx = D.createElement('canvas').getContext('2d');
      canvasCtx.fillStyle = '#000'; canvasCtx.fillStyle = str;
      var v = canvasCtx.fillStyle;
      if (v.charAt(0) === '#') return { r: round(parseInt(v.substr(1, 2), 16) / 255), g: round(parseInt(v.substr(3, 2), 16) / 255), b: round(parseInt(v.substr(5, 2), 16) / 255), a: 1 };
      m = v.match(/^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
      if (!m) return null;
    }
    return { r: round(+m[1] / 255), g: round(+m[2] / 255), b: round(+m[3] / 255), a: alpha(m[4]) };
  }
  function alpha(a) { if (a == null) return 1; return round(/%$/.test(a) ? parseFloat(a) / 100 : +a); }
  function hex(c) {
    function h(v) { var s = Math.round(v * 255).toString(16); return s.length < 2 ? '0' + s : s; }
    return '#' + h(c.r) + h(c.g) + h(c.b);
  }
  function splitTop(s) { // split on commas that are not inside parentheses
    var out = [], depth = 0, cur = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  // ---------- library ----------
  function parseVariant(name) {
    var o = {};
    String(name).split(',').forEach(function (p) {
      var i = p.indexOf('=');
      if (i > 0) o[p.slice(0, i).trim()] = p.slice(i + 1).trim();
    });
    return o;
  }

  function Ctx(lib, opts) {
    this.lib = lib || { sets: {}, components: {}, icons: {} };
    this.opts = opts || {};
    this.consumed = new Set();
    this.fonts = {};
    this.report = { approx: [], missingSets: {}, iconsMissing: {}, plainClasses: {} };
    this.fallbackDepth = 0;
  }
  Ctx.prototype.variant = function (setName, want) {
    var s = this.lib.sets[setName];
    if (!s) { this.report.missingSets[setName] = (this.report.missingSets[setName] || 0) + 1; return null; }
    var best = null, bestScore = -1e9, bestMiss = null;
    Object.keys(s.variants).forEach(function (vname) {
      var p = parseVariant(vname), score = 0, miss = [];
      // every matching property counts; the first ones asked for break ties
      Object.keys(want).forEach(function (k, i) { if (p[k] === want[k]) score += 100 - i; else miss.push(k + '=' + want[k]); });
      if (/test/i.test(vname)) score -= 50;
      if (score > bestScore) { bestScore = score; best = vname; bestMiss = miss; }
    });
    if (bestMiss && bestMiss.length) {
      var key = setName + ': wanted ' + bestMiss.join(', ') + ' -> ' + best;
      if (this.report.approx.indexOf(key) < 0) this.report.approx.push(key);
    }
    return { set: setName, setKey: s.key, variant: best, key: s.variants[best] };
  };
  Ctx.prototype.single = function (name) {
    var c = this.lib.components[name];
    if (!c) { this.report.missingSets[name] = (this.report.missingSets[name] || 0) + 1; return null; }
    return { component: name, key: c.key };
  };
  Ctx.prototype.useFont = function (f) { this.fonts[f.family + '|' + f.style] = { family: f.family, style: f.style }; };

  // ---------- what to skip ----------
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TEMPLATE: 1, NOSCRIPT: 1, TITLE: 1, HEAD: 1, OPTION: 1, DATALIST: 1 };
  function skipEl(el, cs) {
    if (SKIP_TAGS[el.tagName]) return true;
    if (el.id === 'dl-tweak-host' || el.id === 'dlEditButton' || el.id === 'kitVersionSwitch' || cls(el, 'kit-version-switch')) return true;
    if (cls(el, 'rp-visually-hidden') || cls(el, 'rp-tooltip')) return true;
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return true;
    if (parseFloat(cs.opacity) === 0) return true;
    if (cs.position === 'absolute' && cs.clip === 'rect(0px, 0px, 0px, 0px)') return true;
    return false;
  }
  function rendered(el) {
    if (!el || !el.getClientRects().length) return false;
    var cs = getComputedStyle(el);
    return !(cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0);
  }

  // ---------- names ----------
  var NAMES = {
    'rp-top-bar': 'Top bar', 'rp-shell-body': 'Shell', 'rp-side-bar': 'Side bar', 'rp-side-bar-panel': 'Side bar panel',
    'rp-content': 'Content', 'rp-content-wrapper': 'Page', 'rp-page-header': 'Page header', 'rp-page-header-title': 'Page title',
    'rp-page-header-actions': 'Actions', 'rp-page-title': 'Page title', 'rp-tile-title': 'Tile title', 'rp-tile-title-text': 'Title',
    'rp-tile-title-label': 'Title', 'rp-tile-title-secondary': 'Description', 'rp-tile-title-actions': 'Actions',
    'rp-tile-content': 'Tile content', 'rp-tile-table': 'Table container', 'rp-table': 'Table', 'kit-stack': 'Stack',
    'kit-grid': 'Grid', 'kit-row': 'Row', 'rp-toolbar': 'Toolbar', 'rp-toolbar-left': 'Left', 'rp-toolbar-right': 'Right',
    'rp-disclaimer': 'Disclaimer', 'rp-table-pagination': 'Pagination', 'rp-dialog-overlay': 'Dialog backdrop',
    'rp-drawer-overlay': 'Drawer backdrop', 'rp-dialog': 'Dialog', 'rp-drawer': 'Drawer', 'rp-menu': 'Menu',
    'rp-form-control-label': 'Form control', 'rp-breadcrumbs': 'Breadcrumbs', 'rp-volume-bar': 'Volume bar',
    'rp-progress-bar': 'Progress bar', 'rp-progress-bar-track': 'Track', 'rp-progress-bar-value': 'Value'
  };
  var TAGS = { HEADER: 'Header', MAIN: 'Main', NAV: 'Navigation', SECTION: 'Section', ASIDE: 'Aside', FOOTER: 'Footer', UL: 'List',
    OL: 'List', LI: 'List item', TABLE: 'Table', THEAD: 'Head', TBODY: 'Body', TFOOT: 'Foot', TR: 'Row', TH: 'Header cell',
    TD: 'Cell', FORM: 'Form', FIELDSET: 'Fieldset', LABEL: 'Label', P: 'Paragraph', H1: 'Heading', H2: 'Heading', H3: 'Heading',
    H4: 'Heading', H5: 'Heading', H6: 'Heading', BUTTON: 'Button', A: 'Link', BODY: 'Page' };
  function nameFor(el) {
    if (el.tagName === 'TD') return 'Cell';
    if (el.tagName === 'TH') return 'Header cell';
    if (el.tagName === 'TR') return cls(el, 'rp-table-row-total') ? 'Total row' : 'Row';
    var list = el.classList ? Array.prototype.slice.call(el.classList) : [];
    for (var i = 0; i < list.length; i++) if (NAMES[list[i]]) return NAMES[list[i]];
    for (var j = 0; j < list.length; j++) if (/^(rp|kit)-/.test(list[j]) && !/^rp-text-/.test(list[j])) return humanize(list[j]);
    for (var k = 0; k < list.length; k++) if (list[k].length > 2) return humanize(list[k]);
    return TAGS[el.tagName] || 'Frame';
  }

  // ---------- box styles ----------
  function shadows(v) {
    if (!v || v === 'none') return [];
    return splitTop(v).map(function (s) {
      var inset = /\binset\b/.test(s);
      var cm = s.match(/(rgba?\([^)]*\)|color\([^)]*\)|#[0-9a-f]{3,8})/i);
      var c = color(cm ? cm[1] : 'rgba(0,0,0,0.25)') || { r: 0, g: 0, b: 0, a: 0 };
      var nums = s.replace(cm ? cm[1] : '', '').match(/-?[\d.]+px/g) || [];
      return { type: inset ? 'INNER_SHADOW' : 'DROP_SHADOW', color: c, x: px(nums[0]), y: px(nums[1]), blur: px(nums[2]), spread: px(nums[3]) };
    }).filter(function (e) { return e.color.a > 0; });
  }
  function gradient(v, w, h) {
    var m = v.match(/^linear-gradient\((.*)\)$/);
    if (!m) return null;
    var parts = splitTop(m[1]), angle = 180;
    if (/deg$/.test(parts[0])) angle = parseFloat(parts.shift());
    else if (/^to /.test(parts[0])) {
      var d = parts.shift();
      angle = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270, 'to top right': 45, 'to bottom right': 135, 'to bottom left': 225, 'to top left': 315 }[d] || 180;
    }
    var stops = parts.map(function (p, i) {
      var pm = p.match(/^(.*?)(?:\s+(-?[\d.]+)%)?$/);
      return { color: color(pm[1]), position: pm[2] != null ? +pm[2] / 100 : null, i: i };
    }).filter(function (s) { return s.color; });
    if (stops.length < 2) return null;
    stops.forEach(function (s, i) { if (s.position == null) s.position = i / (stops.length - 1); });
    return { type: 'GRADIENT_LINEAR', angle: angle, stops: stops.map(function (s) { return { color: s.color, position: round(s.position) }; }) };
  }
  function boxStyle(el, cs, r) {
    var st = {};
    var fills = [];
    var bg = color(cs.backgroundColor);
    if (bg && bg.a > 0) fills.push({ type: 'SOLID', color: bg });
    if (cs.backgroundImage && cs.backgroundImage !== 'none') {
      splitTop(cs.backgroundImage).forEach(function (img) {
        var g = gradient(img, r.w, r.h);
        if (g) fills.push(g);
      });
    }
    if (fills.length) st.fills = fills;
    var sides = ['Top', 'Right', 'Bottom', 'Left'].map(function (s) {
      var w = cs.getPropertyValue('border-' + s.toLowerCase() + '-style') === 'none' ? 0 : px(cs.getPropertyValue('border-' + s.toLowerCase() + '-width'));
      return { w: w, c: color(cs.getPropertyValue('border-' + s.toLowerCase() + '-color')), dashed: /dash|dot/.test(cs.getPropertyValue('border-' + s.toLowerCase() + '-style')) };
    });
    var withBorder = sides.filter(function (s) { return s.w > 0 && s.c && s.c.a > 0; });
    if (withBorder.length) {
      st.strokes = { color: withBorder[0].c, weights: sides.map(function (s) { return s.c && s.c.a > 0 ? s.w : 0; }), dashed: withBorder[0].dashed };
    }
    var radii = ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map(function (c) {
      var v = cs.getPropertyValue('border-' + c + '-radius');
      if (/%/.test(v)) return round(Math.min(r.w, r.h) * parseFloat(v) / 100);
      return Math.min(px(v), Math.min(r.w, r.h) / 2);
    });
    if (radii.some(function (v) { return v > 0; })) st.radius = radii;
    var fx = shadows(cs.boxShadow);
    if (fx.length) st.effects = fx;
    var op = parseFloat(cs.opacity);
    if (op < 1) st.opacity = round(op);
    if (/hidden|clip|auto|scroll/.test(cs.overflowX + cs.overflowY)) st.clip = true;
    return st;
  }
  function borders(cs) {
    return ['top', 'right', 'bottom', 'left'].map(function (s) {
      return cs.getPropertyValue('border-' + s + '-style') === 'none' ? 0 : px(cs.getPropertyValue('border-' + s + '-width'));
    });
  }
  function paddings(cs) {
    var b = borders(cs);
    return [px(cs.paddingTop) + b[0], px(cs.paddingRight) + b[1], px(cs.paddingBottom) + b[2], px(cs.paddingLeft) + b[3]].map(round);
  }

  // ---------- text ----------
  var WEIGHTS = [[900, 'Black'], [800, 'ExtraBold'], [700, 'Bold'], [600, 'SemiBold'], [500, 'Medium'], [400, 'Regular'], [300, 'Light'], [200, 'ExtraLight'], [1, 'Thin']];
  function fontOf(cs, ctx) {
    var fam = (cs.fontFamily || '').split(',')[0].replace(/["']/g, '').trim();
    if (!fam || /^(sans-serif|serif|system-ui|-apple-system|Helvetica|Arial|inherit)$/i.test(fam)) fam = 'Noto Sans';
    if (/^(monospace|ui-monospace|SFMono-Regular|SF Mono|Menlo|Consolas|Courier New|Courier)$/i.test(fam)) fam = 'Roboto Mono';
    var w = parseInt(cs.fontWeight, 10) || 400, style = 'Regular';
    for (var i = 0; i < WEIGHTS.length; i++) if (w >= WEIGHTS[i][0]) { style = WEIGHTS[i][1]; break; }
    if (cs.fontStyle === 'italic' || cs.fontStyle === 'oblique') style = style === 'Regular' ? 'Italic' : style + ' Italic';
    var f = { family: fam, style: style };
    if (ctx) ctx.useFont(f);
    return f;
  }
  function textStyle(cs, ctx) {
    var deco = cs.textDecorationLine || cs.textDecoration || '';
    return {
      font: fontOf(cs, ctx), size: round(px(cs.fontSize)), color: color(cs.color) || { r: 0, g: 0, b: 0, a: 1 },
      decoration: /underline/.test(deco) ? 'UNDERLINE' : /line-through/.test(deco) ? 'STRIKETHROUGH' : 'NONE'
    };
  }
  function sameStyle(a, b) {
    return a.font.family === b.font.family && a.font.style === b.font.style && a.size === b.size && a.decoration === b.decoration &&
      a.color.r === b.color.r && a.color.g === b.color.g && a.color.b === b.color.b && a.color.a === b.color.a;
  }
  function pseudoText(el, which) {
    var c = getComputedStyle(el, which).content;
    if (!c || c === 'none' || c === 'normal') return '';
    var m = c.match(/^"(.*)"$/);
    return m ? m[1] : '';
  }
  // a TEXT node for an element whose content is only text and plain inline elements
  function textNode(el, cs, ctx, r, name) {
    var chars = (el.innerText != null ? el.innerText : el.textContent) || '';
    chars = chars.replace(/\u200b/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n');
    if (cs.whiteSpace.indexOf('pre') < 0) chars = chars.replace(/[ \t]+/g, ' ').trim();
    var before = pseudoText(el, '::before'), after = pseudoText(el, '::after');
    var base = textStyle(cs, ctx);
    var runs = [], low = chars.toLowerCase(), cursor = 0;
    var tw = D.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    for (var t = tw.nextNode(); t; t = tw.nextNode()) {
      var piece = t.data.replace(/\s+/g, ' ').trim().toLowerCase();
      if (!piece || !t.parentElement || !rendered(t.parentElement)) continue;
      var at = low.indexOf(piece, cursor);
      if (at < 0) continue;
      var st = textStyle(getComputedStyle(t.parentElement), ctx);
      runs.push({ s: at, e: at + piece.length, style: st });
      cursor = at + piece.length;
    }
    if (before) { chars = before + chars; runs.forEach(function (x) { x.s += before.length; x.e += before.length; }); runs.unshift({ s: 0, e: before.length, style: textStyle(getComputedStyle(el, '::before'), ctx) }); }
    if (after) { runs.push({ s: chars.length, e: chars.length + after.length, style: textStyle(getComputedStyle(el, '::after'), ctx) }); chars += after; }
    if (!chars) return null;
    var lh = cs.lineHeight === 'normal' ? null : round(px(cs.lineHeight));
    var lines = lh ? Math.round(r.h / lh) : 1;
    var nowrap = /nowrap|pre/.test(cs.whiteSpace) && chars.indexOf('\n') < 0;
    var trunc = cs.textOverflow === 'ellipsis' && /hidden|clip/.test(cs.overflowX);
    var node = {
      type: 'TEXT', name: name || chars.slice(0, 40).replace(/\n/g, ' '), x: r.x, y: r.y, w: r.w, h: r.h, chars: chars,
      font: base.font, size: base.size, color: base.color, decoration: base.decoration, lh: lh,
      ls: cs.letterSpacing === 'normal' ? 0 : round(px(cs.letterSpacing)),
      align: { center: 'CENTER', right: 'RIGHT', end: 'RIGHT', justify: 'JUSTIFIED' }[cs.textAlign] || 'LEFT',
      auto: trunc ? 'NONE' : (lines <= 1 || nowrap) ? 'WIDTH_AND_HEIGHT' : 'HEIGHT', trunc: trunc || undefined,
      sizing: { h: (lines <= 1 || nowrap) && !trunc ? 'HUG' : 'FIXED', v: 'HUG' }
    };
    if (cs.textTransform === 'uppercase') node.textCase = 'UPPER';
    var distinct = runs.filter(function (x) { return !sameStyle(x.style, base); });
    if (distinct.length) node.runs = runs.map(function (x) { return { s: x.s, e: x.e, font: x.style.font, size: x.style.size, color: x.style.color, decoration: x.style.decoration }; });
    return node;
  }
  // text node for a bare DOM text node (text mixed with elements)
  function looseText(t, ctx) {
    var range = D.createRange();
    range.selectNodeContents(t);
    var rr = range.getBoundingClientRect();
    if (!rr.width || !rr.height) return null;
    var r = { x: round(rr.left + W.scrollX), y: round(rr.top + W.scrollY), w: round(rr.width), h: round(rr.height) };
    var cs = getComputedStyle(t.parentElement);
    var chars = cleanText(t.data);
    if (!chars) return null;
    var st = textStyle(cs, ctx);
    var lh = cs.lineHeight === 'normal' ? null : round(px(cs.lineHeight));
    var lines = lh ? Math.round(r.h / lh) : 1;
    return {
      type: 'TEXT', name: chars.slice(0, 40), x: r.x, y: r.y, w: r.w, h: r.h, chars: cs.textTransform === 'uppercase' ? chars.toUpperCase() : chars,
      font: st.font, size: st.size, color: st.color, decoration: st.decoration, lh: lh,
      ls: cs.letterSpacing === 'normal' ? 0 : round(px(cs.letterSpacing)), align: 'LEFT',
      auto: lines <= 1 ? 'WIDTH_AND_HEIGHT' : 'HEIGHT', sizing: { h: lines <= 1 ? 'HUG' : 'FIXED', v: 'HUG' }
    };
  }
  var ATOMIC = { IMG: 1, SVG: 1, INPUT: 1, TEXTAREA: 1, SELECT: 1, BUTTON: 1, CANVAS: 1, VIDEO: 1, IFRAME: 1, HR: 1 };
  function inlineTextOnly(el, ctx) {
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) continue;
      if (n.nodeType !== 1) continue;
      if (n.tagName === 'BR') continue;
      var cs = getComputedStyle(n);
      if (skipEl(n, cs)) continue;
      if (cs.display !== 'inline' || ATOMIC[n.tagName.toUpperCase()] || ctx.matcher(n) || hasBoxPaint(cs)) return false;
      if (!inlineTextOnly(n, ctx)) return false;
    }
    return true;
  }
  function hasBoxPaint(cs) {
    var bg = color(cs.backgroundColor);
    return (bg && bg.a > 0) || (cs.borderTopStyle !== 'none' && px(cs.borderTopWidth) > 0) || (cs.borderBottomStyle !== 'none' && px(cs.borderBottomWidth) > 0) || cs.boxShadow !== 'none';
  }
  function hasText(el) { return cleanText(el.textContent).length > 0 || !!pseudoText(el, '::before') || !!pseudoText(el, '::after'); }

  // ---------- svg and images ----------
  var SVG_PROPS = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset',
    'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline'];
  function bakeSvg(svg, r) {
    var clone = svg.cloneNode(true);
    var src = [svg].concat(Array.prototype.slice.call(svg.querySelectorAll('*')));
    var dst = [clone].concat(Array.prototype.slice.call(clone.querySelectorAll('*')));
    var drop = [];
    for (var i = 0; i < src.length; i++) {
      var s = src[i], d = dst[i], cs = getComputedStyle(s);
      if (cs.display === 'none' || cs.visibility === 'hidden') { drop.push(d); continue; }
      SVG_PROPS.forEach(function (p) {
        var v = cs.getPropertyValue(p);
        if (!v) return;
        if (p === 'fill' || p === 'stroke') {
          var c = color(v);
          if (v === 'none') { d.setAttribute(p, 'none'); return; }
          if (!c) return;
          d.setAttribute(p, hex(c));
          if (c.a < 1) d.setAttribute(p + '-opacity', String(c.a));
          return;
        }
        if (p === 'opacity' && v === '1') return;
        if (p === 'stroke-dasharray' && v === 'none') return;
        if (p === 'font-size' && s.tagName.toLowerCase() !== 'text' && s.tagName.toLowerCase() !== 'tspan') return;
        d.setAttribute(p, v.replace(/px/g, ''));
      });
      if (/^(text|tspan)$/i.test(s.tagName)) d.setAttribute('font-family', fontOf(cs).family);
      var pl = s.getAttribute && s.getAttribute('pathLength');
      if (pl && s.getTotalLength) {
        var f = s.getTotalLength() / parseFloat(pl);
        var da = cs.getPropertyValue('stroke-dasharray');
        if (da && da !== 'none') d.setAttribute('stroke-dasharray', da.split(/[ ,]+/).map(function (x) { return round(px(x) * f); }).join(' '));
        var off = px(cs.getPropertyValue('stroke-dashoffset'));
        if (off) d.setAttribute('stroke-dashoffset', String(round(off * f)));
        d.removeAttribute('pathLength');
      }
      d.removeAttribute('class'); d.removeAttribute('style'); d.removeAttribute('role'); d.removeAttribute('aria-label'); d.removeAttribute('aria-hidden');
    }
    drop.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(r.w));
    clone.setAttribute('height', String(r.h));
    return new XMLSerializer().serializeToString(clone);
  }
  function svgFromData(url, tint) {
    var raw = String(url).trim();
    var m = raw.match(/^url\((["']?)([\s\S]*)\1\)$/);
    var data = m ? m[2] : raw;
    if (!/^data:image\/svg\+xml/.test(data)) return null;
    var comma = data.indexOf(',');
    if (comma < 0) return null;
    var meta = data.slice(0, comma), body = data.slice(comma + 1);
    var text;
    try { text = /;base64/.test(meta) ? atob(body) : decodeURIComponent(body); } catch (e) { return null; }
    if (!tint) return text;
    var doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    var root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== 'svg') return null;
    var col = hex(tint);
    (function paint(n, fill, stroke) {
      var f = n.getAttribute && n.getAttribute('fill'), s = n.getAttribute && n.getAttribute('stroke');
      if (f != null) fill = f;
      if (s != null) stroke = s;
      if (/^(path|circle|rect|ellipse|polygon|polyline|line)$/i.test(n.nodeName)) {
        if (fill !== 'none') n.setAttribute('fill', col);
        if (stroke && stroke !== 'none') n.setAttribute('stroke', col);
      }
      for (var c = n.firstElementChild; c; c = c.nextElementSibling) paint(c, fill, stroke);
    })(root, 'black', null);
    if (tint.a < 1) root.setAttribute('opacity', String(tint.a));
    return new XMLSerializer().serializeToString(root);
  }
  function sizedSvg(text, w, h) { // an SVG document with the drawn size as its width and height
    var doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    var root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) return null;
    if (!root.getAttribute('viewBox') && root.getAttribute('width') && root.getAttribute('height')) {
      root.setAttribute('viewBox', '0 0 ' + parseFloat(root.getAttribute('width')) + ' ' + parseFloat(root.getAttribute('height')));
    }
    root.setAttribute('width', String(w));
    root.setAttribute('height', String(h));
    Array.prototype.forEach.call(root.querySelectorAll('script, foreignObject'), function (n) { n.remove(); });
    return new XMLSerializer().serializeToString(root);
  }
  function fetchData(src) {
    return fetch(src).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.blob();
    }).then(function (blob) {
      return new Promise(function (resolve) {
        var fr = new FileReader();
        fr.onload = function () { resolve(fr.result); };
        fr.onerror = function () { resolve(null); };
        fr.readAsDataURL(blob);
      });
    }).catch(function () { return null; });
  }

  // ---------- the walker ----------
  Ctx.prototype.matcher = function (el) {
    if (!el.classList) return null;
    for (var i = 0; i < MATCHERS.length; i++) {
      var m = MATCHERS[i];
      if (m.test(el)) return m;
    }
    return null;
  };
  Ctx.prototype.build = function (el, flags) {
    if (this.consumed.has(el)) return null;
    var cs = getComputedStyle(el);
    if (skipEl(el, cs)) return null;
    if (cs.display === 'contents') return { type: 'CONTENTS', kids: this.kids(el) };
    var r = rectOf(el);
    // off the page (closed off-canvas panels, parked snackbars)
    if (this.page && (r.x >= this.page.w || r.x + r.w < 0 || (r.y >= this.page.h && !el.children.length))) return null;
    var tag = el.tagName.toUpperCase();
    if (!(flags && flags.noComponent)) {
      var m = this.matcher(el);
      if (m) {
        var node = m.build(el, cs, this, r);
        if (node) return node;
      }
    }
    if ((!r.w || !r.h) && cs.overflow !== 'visible') return null;
    if (tag === 'SVG') {
      if (!r.w || !r.h) return null;
      return { type: 'SVG', name: el.getAttribute('aria-label') || nameFor(el) || 'Chart', x: r.x, y: r.y, w: r.w, h: r.h, svg: bakeSvg(el, r), sizing: { h: 'FIXED', v: 'FIXED' } };
    }
    if (tag === 'IMG') {
      if (!r.w || !r.h) return null;
      return { type: 'IMAGE', name: el.getAttribute('alt') || 'Image', x: r.x, y: r.y, w: r.w, h: r.h, src: el.currentSrc || el.src,
        fit: { contain: 'FIT', cover: 'FILL', fill: 'FILL' }[cs.objectFit] || 'FILL', sizing: { h: 'FIXED', v: 'FIXED' } };
    }
    if (tag === 'BR' || tag === 'WBR') return null;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return this.field(el, cs, r);
    return this.box(el, cs, r, flags);
  };
  Ctx.prototype.kids = function (el) {
    var out = [];
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) {
        if (cleanText(n.data)) { var t = looseText(n, this); if (t) out.push(t); }
      } else if (n.nodeType === 1) {
        var k = this.build(n);
        if (!k) continue;
        if (k.type === 'CONTENTS') out = out.concat(k.kids); else out.push(k);
      }
    }
    return out;
  };
  Ctx.prototype.field = function (el, cs, r) {
    var type = (el.getAttribute('type') || '').toLowerCase();
    if (type === 'hidden' || !r.w || !r.h) return null;
    var st = boxStyle(el, cs, r);
    var node = { type: 'FRAME', name: el.getAttribute('aria-label') || 'Input', x: r.x, y: r.y, w: r.w, h: r.h, sizing: { h: 'FIXED', v: 'FIXED' } };
    Object.keys(st).forEach(function (k) { node[k] = st[k]; });
    var value = el.tagName === 'SELECT' ? (el.selectedOptions[0] ? el.selectedOptions[0].text : '') : el.value;
    var ph = !value && el.getAttribute('placeholder');
    if (value || ph) {
      var pad = paddings(cs);
      var tcs = ph ? getComputedStyle(el, '::placeholder') : cs;
      var t = textStyle(tcs, this);
      var lh = cs.lineHeight === 'normal' ? round(t.size * 1.4) : round(px(cs.lineHeight));
      var ty = el.tagName === 'TEXTAREA' ? r.y + pad[0] : r.y + (r.h - lh) / 2;
      node.layout = { mode: el.tagName === 'TEXTAREA' ? 'VERTICAL' : 'HORIZONTAL', gap: 0, padding: pad, main: 'MIN', cross: el.tagName === 'TEXTAREA' ? 'MIN' : 'CENTER' };
      node.kids = [{ type: 'TEXT', name: ph ? 'Placeholder' : 'Value', x: r.x + pad[3], y: round(ty), w: round(r.w - pad[1] - pad[3]), h: lh,
        chars: value || ph, font: t.font, size: t.size, color: t.color, decoration: 'NONE', lh: lh, ls: 0, align: 'LEFT',
        auto: el.tagName === 'TEXTAREA' ? 'HEIGHT' : 'NONE', trunc: el.tagName !== 'TEXTAREA' || undefined, sizing: { h: 'FILL', v: el.tagName === 'TEXTAREA' ? 'HUG' : 'FIXED' } }];
    }
    return node;
  };

  // a generic box: a frame with auto layout inferred from CSS, or a text node
  Ctx.prototype.box = function (el, cs, r, flags) {
    var st = boxStyle(el, cs, r);
    var name = (flags && flags.name) || nameFor(el);
    var paint = !!(st.fills || st.strokes || st.effects);
    var pad = paddings(cs);
    var padded = pad.some(function (v) { return v > 0; });
    if (hasText(el) && inlineTextOnly(el, this)) {
      var inner = { x: r.x + pad[3], y: r.y + pad[0], w: round(r.w - pad[1] - pad[3]), h: round(r.h - pad[0] - pad[2]) };
      if (!paint && !padded && cs.display === 'inline') return textNode(el, cs, this, r, null);
      var t = textNode(el, cs, this, paint || padded ? inner : r, null);
      if (!t) return null;
      if (!paint && !padded) return t;
      var frame = { type: 'FRAME', name: name, x: r.x, y: r.y, w: r.w, h: r.h, kids: [t] };
      Object.keys(st).forEach(function (k) { frame[k] = st[k]; });
      var flex = /flex/.test(cs.display);
      frame.layout = { mode: 'HORIZONTAL', gap: 0, padding: pad,
        main: flex ? mainAlign(cs.justifyContent) : ({ CENTER: 'CENTER', RIGHT: 'MAX' }[t.align] || 'MIN'),
        cross: flex ? crossAlign(cs.alignItems, true) : cs.display === 'table-cell' ? ({ top: 'MIN', bottom: 'MAX' }[cs.verticalAlign] || 'CENTER') : 'CENTER' };
      if (t.sizing.h === 'FIXED') t.sizing.h = 'FILL';
      frame.sizing = { h: 'FIXED', v: 'FIXED' };
      return frame;
    }
    var kids = this.kids(el);
    if (!kids.length && !paint) return null;
    var node = { type: 'FRAME', name: name, x: r.x, y: r.y, w: r.w, h: r.h, kids: kids };
    Object.keys(st).forEach(function (k) { node[k] = st[k]; });
    layout(node, el, cs, pad, this);
    // collapse an unpainted wrapper around a single child that covers it exactly
    if (!paint && !st.radius && !st.clip && !st.opacity && kids.length === 1 && !node.kids[0].abs) {
      var k = node.kids[0];
      if (Math.abs(k.x - r.x) < 0.6 && Math.abs(k.y - r.y) < 0.6 && Math.abs(k.w - r.w) < 0.6 && Math.abs(k.h - r.h) < 0.6) {
        if (k.type === 'FRAME' && (k.name === 'Frame' || /^(Container|Section|Body|Row|List)$/.test(k.name)) && name !== 'Frame') k.name = name;
        return k;
      }
    }
    if (!paint && kids.length === 0) return null;
    if (el.classList && el.classList.length && !this.fallbackDepth) {
      var self = this;
      Array.prototype.forEach.call(el.classList, function (c) { if (/^rp-/.test(c)) self.report.plainClasses[c] = (self.report.plainClasses[c] || 0) + 1; });
    }
    return node;
  };

  // ---------- layout inference ----------
  function mainAlign(v) {
    return { 'flex-end': 'MAX', end: 'MAX', right: 'MAX', center: 'CENTER', 'space-between': 'SPACE_BETWEEN', 'space-around': 'CENTER', 'space-evenly': 'CENTER' }[v] || 'MIN';
  }
  function crossAlign(v, row) {
    var a = { center: 'CENTER', 'flex-end': 'MAX', end: 'MAX', 'self-end': 'MAX' }[v];
    if (v === 'baseline' || v === 'first baseline' || v === 'last baseline') a = row ? 'BASELINE' : 'MIN';
    return a || 'MIN';
  }
  function inFlow(k) { return !k.abs; }
  function bleed(node, pad, ctx) {
    // a child pulled over the padding by negative margins (a full-width banner): the padding moves into the other
    // children, so auto layout can place every child where the page draws it
    var flow = node.kids.filter(inFlow);
    if (!flow.length) return;
    var cx = node.x + pad[3], cr = node.x + node.w - pad[1], cy = node.y + pad[0];
    var outL = Math.max(0, round(cx - Math.min.apply(null, flow.map(function (k) { return k.x; }))));
    var outR = Math.max(0, round(Math.max.apply(null, flow.map(function (k) { return k.x + k.w; })) - cr));
    var outT = Math.max(0, round(cy - flow[0].y));
    if (outL < 0.6 && outR < 0.6 && outT < 0.6) return;
    if (outL > pad[3] + 0.6 || outR > pad[1] + 0.6 || outT > pad[0] + 0.6) return;
    pad[3] = round(pad[3] - outL); pad[1] = round(pad[1] - outR); pad[0] = round(pad[0] - outT);
    var nx = node.x + pad[3], nr = node.x + node.w - pad[1];
    node.kids = node.kids.map(function (k) {
      if (k.abs) return k;
      var L = round(k.x - nx), R = round(nr - (k.x + k.w));
      if (L < 0.6 && R < 0.6) return k;
      if (!absorbable(k)) {
        var w = { type: 'FRAME', name: k.name, x: k.x, y: k.y, w: k.w, h: k.h, kids: [k], sizing: { h: 'FILL', v: 'HUG' }, _cs: k._cs,
          layout: { mode: 'VERTICAL', gap: 0, padding: [0, 0, 0, 0], main: 'MIN', cross: 'MIN' } };
        if (k.sizing && k.sizing.h === 'FILL') { /* keeps filling inside the wrapper */ } else setSizing(k, 'h', 'FIXED');
        delete k._cs;
        k = w;
      }
      if (L > 0.6) grow(k, 3, L);
      if (R > 0.6) grow(k, 1, R);
      return k;
    });
  }
  function layout(node, el, cs, pad, ctx) {
    var kids = node.kids;
    // out-of-flow children (position absolute / fixed) keep their place
    kids.forEach(function (k) { if (k._abs) { k.abs = true; delete k._abs; } });
    var d = cs.display;
    var vertical = (/flex/.test(d) && cs.flexDirection.indexOf('column') === 0) || /^(block|flow-root|list-item|table|inline-block|table-row-group|table-header-group|table-footer-group)$/.test(d);
    if (vertical) bleed(node, pad, ctx);
    var flow = node.kids.filter(inFlow);
    var content = { x: node.x + pad[3], y: node.y + pad[0], w: node.w - pad[1] - pad[3], h: node.h - pad[0] - pad[2] };
    if (/flex/.test(d)) return flexLayout(node, cs, pad, flow, content, ctx);
    if (/grid/.test(d)) return gridLayout(node, cs, pad, flow, content, ctx);
    if (d === 'table' || d === 'inline-table') return stack(node, pad, flow, content, 'VERTICAL', 0, ctx, true);
    if (d === 'table-row-group' || d === 'table-header-group' || d === 'table-footer-group') return stack(node, pad, flow, content, 'VERTICAL', 0, ctx, true);
    if (d === 'table-row') return rowLayout(node, pad, flow, content, ctx);
    return flowLayout(node, cs, pad, flow, content, ctx);
  }
  function arranged(flow) { // 'row' when side by side, 'column' when stacked, else null
    if (flow.length < 2) return 'column';
    var col = true, row = true;
    for (var i = 1; i < flow.length; i++) {
      var a = flow[i - 1], b = flow[i];
      if (b.y < a.y + a.h - 1.5) col = false;
      if (b.x < a.x + a.w - 1.5 || Math.abs((b.y + b.h / 2) - (a.y + a.h / 2)) > Math.max(a.h, b.h) / 2 + 1) row = false;
    }
    return col ? 'column' : row ? 'row' : null;
  }
  function gaps(flow, row) {
    var out = [];
    for (var i = 1; i < flow.length; i++) {
      var a = flow[i - 1], b = flow[i];
      out.push(round(row ? b.x - (a.x + a.w) : b.y - (a.y + a.h)));
    }
    return out;
  }
  function uniform(list) {
    if (!list.length) return 0;
    for (var i = 1; i < list.length; i++) if (Math.abs(list[i] - list[0]) > 1.01) return null;
    return Math.max(0, round(list.reduce(function (s, v) { return s + v; }, 0) / list.length));
  }
  function setSizing(k, axis, value) { k.sizing = k.sizing || { h: 'FIXED', v: 'FIXED' }; k.sizing[axis] = value; }
  function flexLayout(node, cs, pad, flow, content, ctx) {
    var row = cs.flexDirection.indexOf('row') === 0;
    if (/reverse/.test(cs.flexDirection)) { flow.reverse(); node.kids = flow.concat(node.kids.filter(function (k) { return k.abs; })); }
    var wrap = row && cs.flexWrap !== 'nowrap';
    var main = mainAlign(cs.justifyContent), cross = crossAlign(cs.alignItems, row);
    var gapCss = px(row ? cs.columnGap : cs.rowGap);
    var gap = gapCss;
    if (!wrap && main !== 'SPACE_BETWEEN' && flow.length > 1) {
      var g = gaps(flow, row), u = uniform(g);
      if (u == null) return spaced(node, pad, flow, content, row ? 'HORIZONTAL' : 'VERTICAL', g, ctx, main, cross);
      gap = u;
    }
    var p = pad.slice();
    if (flow.length && main === 'MIN') { // a leading margin on the first child becomes padding
      var lead = row ? flow[0].x - content.x : flow[0].y - content.y;
      if (lead > 0.5) p[row ? 3 : 0] = round(p[row ? 3 : 0] + lead);
    }
    node.layout = { mode: row ? 'HORIZONTAL' : 'VERTICAL', gap: Math.max(0, round(gap)), padding: p, main: main, cross: cross };
    if (wrap) { node.layout.wrap = true; node.layout.crossGap = round(px(cs.rowGap)); }
    flow.forEach(function (k) {
      var kcs = k._cs;
      var grow = kcs ? parseFloat(kcs.flexGrow) > 0 : false;
      var self = kcs ? kcs.alignSelf : 'auto';
      var stretch = (self === 'stretch' || (self === 'auto' && (cs.alignItems === 'stretch' || cs.alignItems === 'normal')));
      if (grow && !wrap) setSizing(k, row ? 'h' : 'v', 'FILL');
      var crossSize = row ? k.h : k.w, crossAvail = row ? content.h : content.w;
      if (stretch && Math.abs(crossSize - crossAvail) < 1.5 && (row ? k.type === 'FRAME' : k.type !== 'TEXT')) setSizing(k, row ? 'v' : 'h', 'FILL');
      else if (k.type === 'TEXT' && !row && Math.abs(k.w - content.w) < 1.5 && k.auto === 'HEIGHT') setSizing(k, 'h', 'FILL');
      else if (!row && stretch && fillCross(k, content, false)) setSizing(k, 'h', 'FILL');
    });
    if (!grownMain(flow, row)) trail(node, flow, row, content);
    hug(node, flow, row, gap, p);
  }
  function trail(node, flow, row, content) {
    // space after the last child (its margin) becomes end padding, so the frame can hug its content
    if (!flow.length || !node.layout || node.layout.main !== 'MIN') return;
    var last = flow[flow.length - 1];
    var t = round(row ? content.x + content.w - (last.x + last.w) : content.y + content.h - (last.y + last.h));
    if (t > 0.6 && t < 200) node.layout.padding[row ? 1 : 2] = round(node.layout.padding[row ? 1 : 2] + t);
  }
  function grownMain(flow, row) { return flow.some(function (k) { return k.sizing && k.sizing[row ? 'h' : 'v'] === 'FILL'; }); }
  function hug(node, flow, row, gap, p) {
    // a frame whose size is its content hugs it, so it grows when content is added in Figma
    if (!flow.length) return;
    node.sizing = node.sizing || { h: 'FIXED', v: 'FIXED' };
    var mainSum = flow.reduce(function (s, k) { return s + (row ? k.w : k.h); }, 0) + gap * (flow.length - 1);
    var crossMax = flow.reduce(function (s, k) { return Math.max(s, row ? k.h : k.w); }, 0);
    var mainBox = row ? node.w - p[1] - p[3] : node.h - p[0] - p[2];
    var crossBox = row ? node.h - p[0] - p[2] : node.w - p[1] - p[3];
    var fillsMain = flow.some(function (k) { return k.sizing && k.sizing[row ? 'h' : 'v'] === 'FILL'; });
    if (!fillsMain && Math.abs(mainSum - mainBox) < 1.5) node.sizing[row ? 'h' : 'v'] = 'HUG';
    if (Math.abs(crossMax - crossBox) < 1.5) {
      var fillsCross = flow.some(function (k) { return k.sizing && k.sizing[row ? 'v' : 'h'] === 'FILL'; });
      if (!fillsCross) node.sizing[row ? 'v' : 'h'] = 'HUG';
    }
  }
  // margins: a frame without paint can take its margin as padding and look the same, so the gaps stay even
  function absorbable(k) { return k.type === 'FRAME' && !k.fills && !k.strokes && !k.effects && !k.bg && !k.spacer && !k.abs && !k.clip && !k.radius; }
  function grow(k, side, amount) { // side: 0 top, 1 right, 2 bottom, 3 left
    if (side === 0) { k.y = round(k.y - amount); k.h = round(k.h + amount); }
    if (side === 2) k.h = round(k.h + amount);
    if (side === 3) { k.x = round(k.x - amount); k.w = round(k.w + amount); }
    if (side === 1) k.w = round(k.w + amount);
    if (k.layout) k.layout.padding[side] = round(k.layout.padding[side] + amount);
  }
  function margin(k, side) { return k._cs ? px(k._cs[['marginTop', 'marginRight', 'marginBottom', 'marginLeft'][side]]) : 0; }
  function evenGaps(flow, row, base) {
    // moves the extra space of uneven gaps into the neighbouring frames; true when every gap is now `base`
    var ok = true;
    for (var i = 1; i < flow.length; i++) {
      var a = flow[i - 1], b = flow[i];
      var extra = round((row ? b.x - (a.x + a.w) : b.y - (a.y + a.h)) - base);
      if (extra < 0.6) continue;
      var sa = row ? 1 : 2, sb = row ? 3 : 0;
      if (absorbable(a) && (margin(a, sa) >= extra - 0.6 || !absorbable(b))) grow(a, sa, extra);
      else if (absorbable(b)) grow(b, sb, extra);
      else ok = false;
    }
    return ok;
  }
  function fillCross(k, content, row) {
    // a frame that is narrower than its column only because of its side margins fills the column
    if (row || !absorbable(k)) return false;
    var L = round(k.x - content.x), R = round(content.x + content.w - (k.x + k.w));
    if (L < -0.6 || R < -0.6 || (L < 0.6 && R < 0.6)) return L < 0.6 && R < 0.6;
    if (Math.abs(L + R - (margin(k, 3) + margin(k, 1))) > 1) return false;
    if (L > 0.6) grow(k, 3, L);
    if (R > 0.6) grow(k, 1, R);
    return true;
  }
  function spaced(node, pad, flow, content, mode, g, ctx, main, cross) {
    var row = mode === 'HORIZONTAL';
    var base = Math.max(0, Math.min.apply(null, g));
    if (evenGaps(flow, row, base)) {
      var u = uniform(gaps(flow, row));
      if (u != null) {
        var p0 = pad.slice();
        var lead0 = row ? flow[0].x - content.x : flow[0].y - content.y;
        if (lead0 > 0.5 && (main || 'MIN') === 'MIN') p0[row ? 3 : 0] = round(p0[row ? 3 : 0] + lead0);
        node.layout = { mode: mode, gap: u, padding: p0, main: main || 'MIN', cross: cross || 'MIN' };
        flow.forEach(function (k) {
          if (row) return;
          if (k.type !== 'TEXT' && Math.abs(k.w - content.w) < 1.5) setSizing(k, 'h', 'FILL');
          else if (fillCross(k, content, row) || (k.type === 'TEXT' && k.auto === 'HEIGHT' && Math.abs(k.w - content.w) < 1.5)) setSizing(k, 'h', 'FILL');
        });
        trail(node, flow, row, content);
        hug(node, flow, row, u, node.layout.padding);
        return;
      }
    }
    // uneven gaps that no frame can take: keep auto layout and put fixed spacers between the children
    g = gaps(flow, row);
    var p = pad.slice();
    var lead = row ? flow[0].x - content.x : flow[0].y - content.y;
    if (lead > 0.5) p[row ? 3 : 0] = round(p[row ? 3 : 0] + lead);
    var min = Math.max(0, Math.min.apply(null, g));
    var out = [flow[0]];
    for (var i = 1; i < flow.length; i++) {
      var extra = round(g[i - 1] - min);
      if (extra > 0.5) {
        var a = flow[i - 1];
        out.push({ type: 'FRAME', name: 'Spacer ' + Math.round(extra), spacer: true, x: row ? a.x + a.w : a.x, y: row ? a.y : a.y + a.h,
          w: row ? extra : 1, h: row ? 1 : extra, sizing: { h: 'FIXED', v: 'FIXED' }, kids: [] });
      }
      out.push(flow[i]);
    }
    node.kids = out.concat(node.kids.filter(function (k) { return k.abs; }));
    node.layout = { mode: mode, gap: round(min), padding: p, main: main || 'MIN', cross: cross || 'MIN' };
    flow.forEach(function (k) {
      if (!row && Math.abs(k.w - content.w) < 1.5 && k.type !== 'TEXT') setSizing(k, 'h', 'FILL');
      if (!row && k.type === 'TEXT' && k.auto === 'HEIGHT' && Math.abs(k.w - content.w) < 1.5) setSizing(k, 'h', 'FILL');
    });
    var total = flow.reduce(function (s, k) { return s + (row ? k.w : k.h); }, 0) + g.reduce(function (s, v) { return s + Math.max(0, v); }, 0);
    hug(node, flow, row, 0, p);
    if (Math.abs(total - (row ? content.w : content.h)) < 1.5 && !(node.sizing && node.sizing[row ? 'h' : 'v'] === 'HUG')) {
      node.sizing = node.sizing || { h: 'FIXED', v: 'FIXED' };
      node.sizing[row ? 'h' : 'v'] = 'HUG';
    }
  }
  function stack(node, pad, flow, content, mode, gapCss, ctx, table) {
    var row = mode === 'HORIZONTAL';
    var g = gaps(flow, row), u = uniform(g);
    if (u == null) return spaced(node, pad, flow, content, mode, g, ctx);
    var p = pad.slice();
    if (flow.length) {
      var lead = row ? flow[0].x - content.x : flow[0].y - content.y;
      if (lead > 0.5) p[row ? 3 : 0] = round(p[row ? 3 : 0] + lead);
    }
    node.layout = { mode: mode, gap: round(u), padding: p, main: 'MIN', cross: 'MIN' };
    flow.forEach(function (k) {
      if (!row && Math.abs(k.w - content.w) < 1.5 && (k.type !== 'TEXT' || k.auto === 'HEIGHT')) setSizing(k, 'h', 'FILL');
      else if (!row && fillCross(k, content, false)) setSizing(k, 'h', 'FILL');
    });
    trail(node, flow, row, content);
    hug(node, flow, row, u, p);
  }
  function rowLayout(node, pad, flow, content, ctx) {
    // a table row: cells side by side, all as tall as the row
    node.layout = { mode: 'HORIZONTAL', gap: 0, padding: pad, main: 'MIN', cross: 'MIN' };
    flow.forEach(function (k) { setSizing(k, 'v', 'FILL'); setSizing(k, 'h', 'FIXED'); });
    node.sizing = { h: 'FILL', v: 'HUG' };
  }
  function gridLayout(node, cs, pad, flow, content, ctx) {
    if (!flow.length) return flowLayout(node, cs, pad, flow, content, ctx);
    var rows = [];
    flow.forEach(function (k) {
      var r = rows.filter(function (x) { return Math.abs(x.y - k.y) < 2; })[0];
      if (!r) { r = { y: k.y, kids: [] }; rows.push(r); }
      r.kids.push(k);
    });
    var colGap = px(cs.columnGap), rowGap = px(cs.rowGap);
    function rowFrame(kids) {
      var u = union(kids);
      var f = { type: 'FRAME', name: 'Row', x: content.x, y: u.y, w: content.w, h: u.h, kids: kids, sizing: { h: 'FILL', v: 'HUG' } };
      var equal = kids.every(function (k) { return Math.abs(k.w - kids[0].w) < 1.5; });
      var g = gaps(kids, true), gu = uniform(g);
      f.layout = { mode: 'HORIZONTAL', gap: gu == null ? colGap : gu, padding: [0, 0, 0, round(kids[0].x - content.x)], main: 'MIN', cross: crossAlign(cs.alignItems, true) };
      // equal columns share the row; only frames stretch to the row height (components keep their own height)
      kids.forEach(function (k) { if (equal && kids.length > 1) setSizing(k, 'h', 'FILL'); });
      if (cs.alignItems === 'stretch' || cs.alignItems === 'normal') kids.forEach(function (k) { if (k.type === 'FRAME' && Math.abs(k.h - u.h) < 1.5) setSizing(k, 'v', 'FILL'); });
      if (kids.some(function (k) { return k.sizing && k.sizing.v === 'FILL'; }) && kids.every(function (k) { return k.sizing && k.sizing.v === 'FILL'; })) f.sizing.v = 'FIXED';
      return f;
    }
    if (rows.length === 1) {
      var only = rowFrame(rows[0].kids);
      node.layout = only.layout;
      node.layout.padding = [pad[0], pad[1], pad[2], round(pad[3] + only.layout.padding[3])];
      node.kids = rows[0].kids.concat(node.kids.filter(function (k) { return k.abs; }));
      hug(node, rows[0].kids, true, node.layout.gap, node.layout.padding);
      return;
    }
    var frames = rows.map(function (r) { return rowFrame(r.kids); });
    node.kids = frames.concat(node.kids.filter(function (k) { return k.abs; }));
    var g = gaps(frames, false), u = uniform(g);
    node.layout = { mode: 'VERTICAL', gap: u == null ? rowGap : u, padding: pad, main: 'MIN', cross: 'MIN' };
    hug(node, frames, false, node.layout.gap, pad);
  }
  function flowLayout(node, cs, pad, flow, content, ctx) {
    var how = arranged(flow);
    var ta = { center: 'CENTER', right: 'MAX', end: 'MAX' }[cs.textAlign] || 'MIN';
    var cell = cs.display === 'table-cell';
    var va = { top: 'MIN', bottom: 'MAX' }[cs.verticalAlign] || 'CENTER';
    if (how === 'column') {
      if (cell && va !== 'MIN' && flow.length) {
        // a cell centres its content in the row: no leading padding from the offset
        var g0 = gaps(flow, false), u0 = uniform(g0);
        if (u0 != null) {
          node.layout = { mode: 'VERTICAL', gap: u0, padding: pad.slice(), main: va, cross: ta };
          flow.forEach(function (k) { if (Math.abs(k.w - content.w) < 1.5 && (k.type !== 'TEXT' || k.auto === 'HEIGHT')) setSizing(k, 'h', 'FILL'); });
          return;
        }
      }
      stack(node, pad, flow, content, 'VERTICAL', 0, ctx);
      if (node.layout && ta !== 'MIN' && flow.every(function (k) { return k.w < content.w - 1.5; })) node.layout.cross = ta;
      return;
    }
    if (how === 'row') {
      var g = gaps(flow, true), u = uniform(g);
      if (u == null) return spaced(node, pad, flow, content, 'HORIZONTAL', g, ctx, ta, 'CENTER');
      var p = pad.slice();
      var lead = flow[0].x - content.x;
      if (lead > 0.5 && ta === 'MIN') p[3] = round(p[3] + lead);
      node.layout = { mode: 'HORIZONTAL', gap: u, padding: p, main: ta, cross: cell ? va : 'CENTER' };
      hug(node, flow, true, u, p);
      return;
    }
    // anything else keeps exact positions
    node.layout = null;
    flow.forEach(function (k) { k.sizing = k.sizing || {}; });
  }

  // ---------- component builders ----------
  function iconName(el) {
    var list = Array.prototype.slice.call(el.classList);
    for (var i = 0; i < list.length; i++) {
      var m = list[i].match(/^rp-icon-(.+)$/);
      if (m && !/^size-\d+$/.test(m[1]) && m[1] !== 'multicolor') return m[1];
    }
    return null;
  }
  function iconOf(el) { // the leading or only icon inside a component
    var i = el.querySelector('.rp-icon');
    return i && rendered(i) ? i : null;
  }
  function iconRef(ctx, iel) {
    var name = iconName(iel);
    var key = name && ctx.lib.icons[name];
    return key ? { icon: name, key: key } : null;
  }
  function ownText(el) { // text of a component without its icons, badges and hidden parts
    var clone = el.cloneNode(true);
    Array.prototype.forEach.call(clone.querySelectorAll('.rp-icon, .rp-badge-content, .rp-visually-hidden, .rp-menu, [hidden]'), function (n) { n.remove(); });
    var t = cleanText(clone.textContent);
    return t;
  }
  function plainText(el) { // the words of a title, without its chips, badges and icons
    var clone = el.cloneNode(true);
    Array.prototype.forEach.call(clone.querySelectorAll('.rp-chip, .rp-badge, .rp-icon, .rp-visually-hidden'), function (n) { n.remove(); });
    return cleanText(clone.textContent);
  }
  function textLines(el) {
    var out = [];
    Array.prototype.forEach.call(el.childNodes, function (n) {
      var t = cleanText(n.textContent);
      if (t) out.push(t);
    });
    return out;
  }
  // an instance node: the library component, its overrides and the fallback drawing
  function stamp(ctx, el, ref) { // --check-tags: which library component the export picked for this element
    if (ctx.opts.stamp && el.setAttribute) el.setAttribute('data-rp-export-key', ref.key);
  }
  function instance(ctx, el, r, ref, props, nested, sizing, extra) {
    if (!ref || !ref.key) return null;
    stamp(ctx, el, ref);
    ctx.fallbackDepth++;
    var fb = ctx.build(el, { noComponent: true });
    ctx.fallbackDepth--;
    var node = { type: 'INSTANCE', name: ref.set || ref.component || ref.icon, x: r.x, y: r.y, w: r.w, h: r.h, ref: ref,
      props: props || {}, nested: nested || [], sizing: sizing || { h: 'HUG', v: 'HUG' }, fallback: fb && fb.type !== 'CONTENTS' ? fb : null };
    if (extra) Object.keys(extra).forEach(function (k) { node[k] = extra[k]; });
    return node;
  }

  var MATCHERS = [];
  function match(test, build) { MATCHERS.push({ test: test, build: build }); }

  // icons: an instance of the icon library, tinted with the page colour
  match(function (el) { return cls(el, 'rp-icon'); }, function (el, cs, ctx, r) {
    if (!r.w || !r.h) return null;
    var name = iconName(el);
    var multi = cls(el, 'rp-icon-multicolor');
    var tint = multi ? null : color(cs.backgroundColor);
    var data = cs.getPropertyValue('--rp-icon');
    var fb = data ? svgFromData(data, tint) : null;
    var fbSvg = fb && sizedSvg(fb, r.w, r.h);
    var fallback = fbSvg ? { type: 'SVG', name: name || 'Icon', x: r.x, y: r.y, w: r.w, h: r.h, svg: fbSvg, sizing: { h: 'FIXED', v: 'FIXED' } } : null;
    var key = name && ctx.lib.icons[name];
    if (!key) {
      if (!ctx.fallbackDepth) ctx.report.iconsMissing[name || '?'] = (ctx.report.iconsMissing[name || '?'] || 0) + 1;
      return fallback; // the drawing, or nothing when there is none
    }
    stamp(ctx, el, { key: key });
    return { type: 'INSTANCE', name: name, x: r.x, y: r.y, w: r.w, h: r.h, ref: { icon: name, key: key }, tint: tint, props: {}, nested: [],
      sizing: { h: 'FIXED', v: 'FIXED' }, fallback: fallback };
  });

  // buttons: Button (Variant Filled / Outlined / Ghost)
  match(function (el) { return cls(el, 'rp-main-button') || cls(el, 'rp-default-button') || cls(el, 'rp-ghost-button'); }, function (el, cs, ctx, r) {
    var variant = cls(el, 'rp-main-button') ? 'Filled' : cls(el, 'rp-default-button') ? 'Outlined' : 'Ghost';
    var base = { Filled: 'rp-main-button', Outlined: 'rp-default-button', Ghost: 'rp-ghost-button' }[variant];
    var style;
    if (variant === 'Filled') style = cls(el, base + '-danger') ? 'Danger' : cls(el, base + '-secondary') ? 'Secondary' : 'Primary';
    else if (variant === 'Outlined') style = cls(el, base + '-danger') ? 'Danger' : cls(el, base + '-primary') ? 'Primary' : 'Secondary';
    else style = cls(el, base + '-inherit') ? 'Secondary' : 'Primary';
    var disabled = el.disabled || cls(el, base + '-disabled') || el.getAttribute('aria-disabled') === 'true';
    // the library draws disabled Filled and Ghost buttons; a disabled Outlined button is the grey (Secondary) one
    if (disabled) style = variant === 'Outlined' ? 'Secondary' : 'Disabled';
    var size = variant === 'Ghost' ? (cls(el, 'rp-ghost-button-size-medium') ? 'Large' : 'Small') : (cls(el, base + '-size-small') ? 'Small' : 'Large');
    var ref = ctx.variant('Button', { Variant: variant, Style: style, Size: size });
    var icon = iconOf(el);
    var nested = [];
    var ir = icon && iconRef(ctx, icon);
    if (ir) nested.push({ find: '@icon', swap: ir.key, icon: ir.icon });
    return instance(ctx, el, r, ref, { Text: ownText(el), Icon: !!icon }, nested, { h: cls(el, base + '-full-width') ? 'FILL' : 'HUG', v: 'HUG' });
  });

  // icon buttons
  match(function (el) { return cls(el, 'rp-icon-button') && !el.querySelector('.rp-badge, .rp-avatar'); }, function (el, cs, ctx, r) {
    var squared = cls(el, 'rp-icon-button-squared');
    var state = el.disabled ? 'Disabled' : el.getAttribute('aria-expanded') === 'true' ? 'Active' : 'Default';
    var ref = ctx.variant(squared ? 'IconButton_Squared' : 'IconButton', { State: state });
    var icon = iconOf(el), ir = icon && iconRef(ctx, icon);
    var node = instance(ctx, el, r, ref, {}, ir ? [{ find: '@icon', swap: ir.key, icon: ir.icon }] : [], { h: 'FIXED', v: 'FIXED' });
    if (node && Math.abs(r.w - 32) > 1) node.scale = round(r.w / 32);
    return node;
  });

  // floating action button
  match(function (el) { return cls(el, 'rp-floating-button'); }, function (el, cs, ctx, r) {
    var ref = ctx.variant('FAB', { Size: r.w >= 56 ? 'Large' : r.w >= 48 ? 'Medium' : 'Small', Style: el.disabled ? 'Disabled' : 'Primary' });
    var icon = iconOf(el), ir = icon && iconRef(ctx, icon);
    return instance(ctx, el, r, ref, {}, ir ? [{ find: '@icon', swap: ir.key, icon: ir.icon }] : [], { h: 'FIXED', v: 'FIXED' });
  });

  // chips
  var CHIP_STYLE = [['rp-chip-secondary', 'Outlined'], ['rp-chip-confirmation', 'Success'], ['rp-chip-warning', 'Warning'], ['rp-chip-error', 'Error'],
    ['rp-chip-info', 'Info'], ['rp-chip-deactivated', 'Neutral'], ['rp-chip-brand', 'Brand'], ['rp-chip-disabled', 'Disabled'], ['rp-chip-neon', 'Neon'],
    ['rp-chip-topic-positive', 'TopicPositive'], ['rp-chip-topic-negative', 'TopicNegative']];
  match(function (el) { return cls(el, 'rp-chip'); }, function (el, cs, ctx, r) {
    if (cls(el, 'rp-chip-squared') && cls(el, 'rp-chip-brand')) {
      var nw = ctx.single('Chip/New');
      return nw ? instance(ctx, el, r, nw, {}, [{ find: 'Value', text: ownText(el) }], { h: 'HUG', v: 'HUG' }) : null;
    }
    var style = 'Primary';
    CHIP_STYLE.forEach(function (p) { if (cls(el, p[0])) style = p[1]; });
    var size = cls(el, 'rp-chip-size-small') ? 'Small' : cls(el, 'rp-chip-size-large') ? 'Large' : 'Medium';
    var ref = ctx.variant('Chip', { Size: size, Style: style });
    var icons = Array.prototype.filter.call(el.querySelectorAll('.rp-icon'), rendered);
    var text = ownText(el);
    var first = icons[0], last = icons[icons.length - 1];
    var lead = first && (!text || first.getBoundingClientRect().left < r.x + r.w / 2) ? first : null;
    var trail = last && last !== lead ? last : null;
    var nested = [];
    var lr = lead && iconRef(ctx, lead), tr = trail && iconRef(ctx, trail);
    if (lr) nested.push({ find: 'State', swap: lr.key, icon: lr.icon });
    if (tr) nested.push({ find: 'Chevon', swap: tr.key, icon: tr.icon });
    return instance(ctx, el, r, ref, { Text: text, 'Icon-Left': !!lead, 'Icon-Right': !!trail }, nested, { h: 'HUG', v: 'HUG' });
  });

  // badges: a badge on its own, or an icon / avatar with a badge on its corner
  match(function (el) { return cls(el, 'rp-badge'); }, function (el, cs, ctx, r) {
    var content = el.querySelector('.rp-badge-content');
    var dot = cls(el, 'rp-badge-dot');
    var size = cls(el, 'rp-badge-size-small') ? 'Small' : cls(el, 'rp-badge-size-large') ? 'Large' : 'Medium';
    var label = content ? cleanText(content.textContent) : '';
    var type = dot ? 'Dot' : label.length > 1 ? 'Multiple digit' : 'Digit';
    if (dot) size = 'Small';
    var state = cls(el, 'rp-badge-error') ? 'Error' : cls(el, 'rp-badge-info') ? 'Informative' : cls(el, 'rp-badge-success') ? 'Success' : null;
    var ref = ctx.variant('Badge', { Size: size, Type: type, Border: 'True' });
    var props = {};
    if (type === 'Digit') props['Badge label (single digit)'] = label;
    if (type === 'Multiple digit') props['Badge label (multiple digits)'] = label;
    var nested = state ? [{ find: 'BadState', props: { State: state } }] : [];
    var inline = cls(el, 'rp-badge-inline') || !el.querySelector(':scope > :not(.rp-badge-content)');
    if (inline) return instance(ctx, el, r, ref, props, nested, { h: 'HUG', v: 'HUG' });
    // container: the child as it is, the badge on top
    var bubbleEl = content || el;
    var br = content ? rectOf(content) : null;
    if (dot && !content) {
      var after = getComputedStyle(el, '::after');
      var aw = px(after.width) || 8;
      br = { x: round(r.x + r.w - aw), y: r.y, w: aw, h: aw };
    }
    if (!br || !br.w) return null;
    var kids = [];
    Array.prototype.forEach.call(el.children, function (c) { if (c !== content) { var k = ctx.build(c); if (k && k.type !== 'CONTENTS') kids.push(k); } });
    var bubble = { type: 'INSTANCE', name: 'Badge', x: br.x, y: br.y, w: br.w, h: br.h, ref: ref, props: props, nested: nested, abs: true,
      sizing: { h: 'HUG', v: 'HUG' }, fallback: content ? ctx.build(content, { noComponent: true }) : null };
    var frame = { type: 'FRAME', name: 'Badge container', x: r.x, y: r.y, w: r.w, h: r.h, kids: kids.concat([bubble]), sizing: { h: 'FIXED', v: 'FIXED' } };
    frame.layout = { mode: 'HORIZONTAL', gap: 0, padding: [0, 0, 0, 0], main: 'CENTER', cross: 'CENTER' };
    return frame;
  });

  // avatars
  match(function (el) { return cls(el, 'rp-avatar'); }, function (el, cs, ctx, r) {
    var size = r.w >= 44 ? 'Large' : r.w <= 26 ? 'Small' : 'Medium';
    var photo = el.querySelector('img');
    var inTop = !!el.closest('.rp-top-bar');
    var ref = ctx.variant('Avatar', { Size: size, Style: photo ? 'Photo' : inTop ? 'TopNav' : 'Acronym' });
    var node = instance(ctx, el, r, ref, { Acronym: cleanText(el.textContent), 'Show Channel': false }, [], { h: 'FIXED', v: 'FIXED' });
    if (node && size === 'Large' && r.w > 52) node.scale = round(r.w / 50);
    return node;
  });

  // checkbox and radio
  match(function (el) { return el.tagName === 'INPUT' && (cls(el, 'rp-checkbox') || cls(el, 'rp-radio')); }, function (el, cs, ctx, r) {
    var radio = el.type === 'radio' || cls(el, 'rp-radio');
    var selected = (el.indeterminate || el.hasAttribute('data-rp-indeterminate')) ? 'Partial' : el.checked ? 'True' : 'False';
    var state = el.disabled ? 'Disabled' : cls(el, 'rp-checkbox-error') ? 'Error' : 'Active';
    var ref = ctx.variant('Checkbox', { Selected: selected, Radio: radio ? 'True' : 'False', State: state });
    return instance(ctx, el, r, ref, {}, [], { h: 'FIXED', v: 'FIXED' });
  });

  // switch
  match(function (el) { return cls(el, 'rp-switch'); }, function (el, cs, ctx, r) {
    var on = el.getAttribute('aria-checked') === 'true' || cls(el, 'rp-switch-checked');
    var ref = ctx.variant('Switch', { State: el.disabled ? 'Disabled' : 'Default', Active: on ? 'On' : 'Off', Size: cls(el, 'rp-switch-size-small') ? 'Small' : 'Medium' });
    return instance(ctx, el, r, ref, { 'Show Error': false, 'Show Helper': false }, [], { h: 'HUG', v: 'HUG' });
  });

  // text fields and selects: NewField (a select is the field with the chevron on the right)
  function fieldParts(el) {
    var label = el.querySelector(':scope > .rp-field-label, :scope > label');
    var box = el.querySelector('.rp-field-box');
    var input = el.querySelector('input, textarea');
    var valueEl = el.querySelector('.rp-select-value');
    var helper = el.querySelector('.rp-field-helper');
    var placeholder = false, value = '';
    if (valueEl) { value = cleanText(valueEl.textContent); placeholder = cls(valueEl, 'rp-select-placeholder'); }
    else if (input) { value = input.value; if (!value) { value = input.getAttribute('placeholder') || ''; placeholder = true; } }
    var icons = box ? Array.prototype.filter.call(box.querySelectorAll(':scope > .rp-icon'), rendered) : [];
    return { label: label && rendered(label) ? cleanText(label.textContent) : '', required: label && cls(label, 'rp-field-label-required'),
      value: value, placeholder: placeholder, helper: helper && rendered(helper) ? cleanText(helper.textContent) : '', icons: icons, box: box };
  }
  function fieldState(el, base, p) {
    if (cls(el, base + '-disabled') || el.querySelector('input:disabled, button:disabled')) return 'Disabled';
    if (cls(el, base + '-error')) return 'Error';
    if (cls(el, base + '-warning')) return 'Warning';
    return p.placeholder || !p.value ? 'Default' : 'Filled';
  }
  match(function (el) { return (cls(el, 'rp-text-field') || cls(el, 'rp-select') || cls(el, 'rp-date-picker')) && !cls(el, 'rp-select-inline'); }, function (el, cs, ctx, r) {
    var base = cls(el, 'rp-select') ? 'rp-select' : cls(el, 'rp-date-picker') ? 'rp-date-picker' : 'rp-text-field';
    var p = fieldParts(el);
    if (!p.box) return null;
    var ref = ctx.variant('NewField', { Size: cls(el, base + '-size-small') ? 'Small' : 'Large', Style: 'Outlined', State: fieldState(el, base, p) });
    var lead = p.icons[0] && p.icons[0].getBoundingClientRect().left < rectOf(p.box).x + 40 ? p.icons[0] : null;
    var trail = base !== 'rp-text-field' ? (base === 'rp-select' ? 'down' : 'calendar') : null;
    var props = { 'Label': !!p.label, 'Label text': p.label + (p.required ? ' *' : ''), 'Query': p.value, 'Helper': !!p.helper, 'Helper text': p.helper || '',
      'Icon Left': !!lead, 'Icons Right': !!trail };
    var nested = [];
    var lr = lead && iconRef(ctx, lead);
    if (lr) nested.push({ find: 'Icon-left', swap: lr.key, icon: lr.icon });
    if (trail && ctx.lib.icons[trail]) nested.push({ find: 'Icon-right', swap: ctx.lib.icons[trail], icon: trail });
    var full = cls(el, base + '-full-width');
    return instance(ctx, el, r, ref, props, nested, { h: full ? 'FILL' : 'FIXED', v: 'HUG' });
  });

  // search
  match(function (el) { return cls(el, 'rp-search'); }, function (el, cs, ctx, r) {
    var input = el.querySelector('input');
    var value = input ? input.value || input.getAttribute('placeholder') || '' : '';
    var ref = ctx.variant('Searcher', { Size: 'Large', Style: 'Outlined', State: input && input.value ? 'Filled' : 'Default' });
    return instance(ctx, el, r, ref, { Query: value, Shortcut: '' }, [{ find: '/', visible: false }], { h: cls(el, 'rp-search-full-width') ? 'FILL' : 'FIXED', v: 'FIXED' });
  });

  // alerts
  match(function (el) { return cls(el, 'rp-alert'); }, function (el, cs, ctx, r) {
    var fb = cls(el, 'rp-alert-info') ? 'Info' : cls(el, 'rp-alert-confirmation') ? 'Success' : cls(el, 'rp-alert-error') ? 'Error' : 'Warning';
    var ref = ctx.variant('Alert', { Feedback: fb, Lines: cls(el, 'rp-alert-multiline') ? 'CTAs bellow' : 'Inline CTA' });
    var content = el.querySelector('.rp-alert-content') || el;
    var buttons = el.querySelectorAll('.rp-alert-actions button, .rp-alert-content button');
    var close = el.querySelector('.rp-alert-close, [aria-label="Close"]');
    var props = { 'Show CTAS': buttons.length > 0, 'Show Close': !!close, 'Show Swap': false, 'Icon': true };
    ['Show Action01 Right', 'Show Action02 Right', 'Show Action03 Right', 'Show Action01 Left', 'Show Action02 Left', 'Show Action03 Left'].forEach(function (k, i) { props[k] = i < buttons.length; });
    return instance(ctx, el, r, ref, props, [{ find: 'Label', text: ownText(content) }], { h: 'FILL', v: 'HUG' });
  });

  // divider
  match(function (el) { return cls(el, 'rp-divider'); }, function (el, cs, ctx, r) {
    var vertical = cls(el, 'rp-divider-vertical') || r.h > r.w;
    var ref = ctx.variant('Divider-Line', { Orientation: vertical ? 'Vertical' : 'Horizontal', Colour: 'Secondary' });
    return instance(ctx, el, r, ref, {}, [], vertical ? { h: 'FIXED', v: 'FILL' } : { h: 'FILL', v: 'FIXED' });
  });

  // tabs (each tab is a library tab item; the tab bar stays a frame)
  match(function (el) { return cls(el, 'rp-tab'); }, function (el, cs, ctx, r) {
    var size = cls(el, 'rp-tab-size-small') ? 'Small' : cls(el, 'rp-tab-size-large') ? 'Large' : 'Medium';
    var selected = cls(el, 'rp-tab-selected') || el.getAttribute('aria-selected') === 'true';
    var ref = ctx.variant('Tab-item-Desktop', { State: selected ? 'Selected' : 'Default', Size: size, Orientation: 'Horizontal', Device: 'Desktop' });
    var badge = el.querySelector('.rp-badge-content');
    var icon = iconOf(el), ir = icon && iconRef(ctx, icon);
    var props = { 'Tab label': ownText(el), 'Show Badge': false, 'Show Counter': !!badge, 'Counter': badge ? cleanText(badge.textContent) : '', 'Show Icon Left': !!ir, 'Show lcon-Right': false };
    return instance(ctx, el, r, ref, props, ir ? [{ find: '@icon', swap: ir.key, icon: ir.icon }] : [], { h: 'HUG', v: 'HUG' });
  });

  // pagination: the summary stays text, rows per page + range + arrows become the library Paginator
  match(function (el) { return cls(el, 'rp-table-pagination'); }, function (el, cs, ctx, r) {
    var rows = el.querySelector('.rp-table-pagination-rows'), range = el.querySelector('.rp-table-pagination-range'), actions = el.querySelector('.rp-table-pagination-actions');
    var comp = ctx.single('Paginator');
    if (!range || !comp) return null;
    var parts = [rows, range, actions].filter(rendered);
    var pr = union(parts.map(rectOf));
    var buttons = actions ? actions.querySelectorAll('button') : [];
    var rowsLabel = rows ? cleanText((rows.querySelector(':scope > span') || {}).textContent || 'Rows per page:') : '';
    var rowsValue = rows ? cleanText((rows.querySelector('.rp-select-value') || {}).textContent || '') : '';
    var group = { type: 'FRAME', name: 'Paginator', x: pr.x, y: pr.y, w: pr.w, h: pr.h, kids: parts.map(function (p) { return ctx.build(p); }).filter(Boolean), sizing: { h: 'HUG', v: 'HUG' } };
    group.layout = { mode: 'HORIZONTAL', gap: uniform(gaps(group.kids, true)) || 0, padding: [0, 0, 0, 0], main: 'MIN', cross: 'CENTER' };
    var pag = { type: 'INSTANCE', name: 'Paginator', x: pr.x, y: pr.y, w: pr.w, h: pr.h, ref: comp,
      props: { 'Rows per page:': rowsLabel, 'Rows': rowsValue, 'Result': cleanText(range.textContent), 'Show Fast-Forward': buttons.length >= 4, 'Show Rewind': buttons.length >= 4 },
      nested: [], sizing: { h: 'HUG', v: 'HUG' }, fallback: group };
    var kids = [];
    var summary = el.querySelector('.rp-table-pagination-summary');
    if (summary && rendered(summary)) { var s = ctx.build(summary); if (s) kids.push(s); }
    kids.push(pag);
    var st = boxStyle(el, cs, r);
    var node = { type: 'FRAME', name: 'Pagination', x: r.x, y: r.y, w: r.w, h: r.h, kids: kids, sizing: { h: 'FILL', v: 'HUG' } };
    Object.keys(st).forEach(function (k) { node[k] = st[k]; });
    node.layout = { mode: 'HORIZONTAL', gap: 16, padding: paddings(cs), main: kids.length > 1 ? 'SPACE_BETWEEN' : 'MAX', cross: 'CENTER' };
    return node;
  });

  // top bar: TopNav with the establishment, the dates and the account initials of the page
  match(function (el) { return cls(el, 'rp-top-bar'); }, function (el, cs, ctx, r) {
    var ref = ctx.variant('TopNav', { Device: cls(el, 'rp-top-bar-corporate') ? 'Corporate' : 'Desktop' });
    var nested = [];
    var est = el.querySelector('.rp-top-bar-establishment-text');
    if (est) {
      var el1 = textLines(est);
      nested.push({ find: 'selectorEstablishment', props: { 'hasDescription?': el1.length > 1 } });
      if (el1[0]) nested.push({ find: 'selectorEstablishment > Value#0', text: el1[0] });
      if (el1[1]) nested.push({ find: 'selectorEstablishment > Value#1', text: el1[1] });
    }
    var date = el.querySelector('.rp-top-bar-date-text');
    if (date) {
      var dl = textLines(date);
      if (dl[0]) nested.push({ find: 'selectorDate > Value#0', text: dl[0] });
      if (dl[1]) nested.push({ find: 'selectorDate > Value#1', text: dl[1] });
    }
    var av = el.querySelector('.rp-top-bar-right .rp-avatar');
    if (av) nested.push({ find: 'Right > State', props: { Acronym: cleanText(av.textContent), Style: 'TopNav' } });
    return instance(ctx, el, r, ref, {}, nested, { h: 'FILL', v: 'FIXED' });
  });

  // side bar: SideNav/Desktop on the page's section; the sections the account does not have are hidden
  var SECTION_PAGE = { dashboard: 'Dynamic Dashboard', home: 'My page', reviews: 'Reviews', surveys: 'Surveys', semantic: 'Semantic', cases: 'Cases',
    messaging: 'Messaging', guests: 'Guests', revenue: 'Revenue Optimizer', analytics: 'Analytics', manage: 'Manage', settings: 'Settings' };
  var SECTION_ICON = { dashboard: 'Dashboard', home: 'Home', reviews: 'Reviews', surveys: 'Survey', semantic: 'Semantics', cases: 'Case',
    messaging: 'Messaging', guests: 'Guest', revenue: 'Revenue Optimizer', analytics: 'Analytics', manage: 'Manage', settings: 'Settings - outline' };
  match(function (el) { return cls(el, 'rp-side-bar'); }, function (el, cs, ctx, r) {
    var items = Array.prototype.filter.call(el.querySelectorAll('.rp-side-bar-item[data-rp-section]'), rendered);
    var have = {};
    items.forEach(function (i) { have[i.getAttribute('data-rp-section')] = true; });
    var active = el.querySelector('.rp-side-bar-item-active[data-rp-section]');
    var section = active ? active.getAttribute('data-rp-section') : null;
    var panel = el.parentElement && el.parentElement.querySelector(':scope > .rp-side-bar-panel');
    var open = panel && rendered(panel) && panel.getBoundingClientRect().width > 0 && (cls(panel, 'open') || cls(panel, 'rp-side-bar-panel-pinned') || getComputedStyle(panel).position !== 'absolute');
    var ref = ctx.variant('SideNav/Desktop', { Page: SECTION_PAGE[section] || 'Reviews' });
    var nested = [];
    Object.keys(SECTION_ICON).forEach(function (s) { if (!have[s]) nested.push({ find: 'Item-Icon@' + SECTION_ICON[s], visible: false }); });
    if (!el.querySelector('.rp-side-bar-knowledge-hub')) nested.push({ find: 'Item-Icon@Learning', visible: false });
    var rr = r;
    if (open) {
      ctx.consumed.add(panel);
      rr = union([r, rectOf(panel)]);
      var header = panel.querySelector('.rp-side-bar-panel-header');
      if (header) nested.push({ find: 'panel > Item-Title > Title', text: cleanText(header.textContent) });
      var links = Array.prototype.filter.call(panel.querySelectorAll('.rp-side-bar-panel-item'), rendered);
      links.forEach(function (a, i) { nested.push({ find: 'panel > Item-Text#' + i + ' > Text item', text: cleanText(a.textContent) }); });
      for (var i = links.length; i < 12; i++) nested.push({ find: 'panel > Item-Text#' + i, visible: false, optional: true });
    }
    var node = instance(ctx, el, rr, ref, { withPanel: !!open }, nested, { h: 'HUG', v: 'FILL' });
    if (node && open && node.fallback) {
      var pf = ctx.build(panel, { noComponent: true });
      node.fallback = { type: 'FRAME', name: 'Side bar', x: rr.x, y: rr.y, w: rr.w, h: rr.h, kids: [node.fallback, pf].filter(Boolean), sizing: { h: 'HUG', v: 'FILL' },
        layout: { mode: 'HORIZONTAL', gap: 0, padding: [0, 0, 0, 0], main: 'MIN', cross: 'MIN' } };
    }
    return node;
  });

  // breadcrumbs: the library Breadcrumbs has six items (bc-item01 first, bc-item06 the current page); the page's are shown
  match(function (el) { return cls(el, 'rp-breadcrumbs'); }, function (el, cs, ctx, r) {
    var items = Array.prototype.filter.call(el.querySelectorAll('.rp-breadcrumb-link, .rp-breadcrumb-text'), rendered).map(function (i) { return cleanText(i.textContent); });
    if (!items.length || items.length > 6) return null;
    var ref = ctx.variant('Breadcrumbs', { Size: 'Desktop' });
    var n = items.length, props = {}, nested = [];
    for (var i = 1; i <= 6; i++) props['bc-item0' + i] = i === 6 || (i === 1 && n > 1) || (i > 1 && i < n);
    items.forEach(function (t, j) {
      var slot = j === n - 1 ? 5 : j; // DFS order of the six items: 01 ... 06
      nested.push({ find: 'bc-item0' + (slot + 1), alt: 'bc-item*#' + slot, props: { Breadcrumb: t, 'Show Icon': false } });
    });
    return instance(ctx, el, r, ref, props, nested, { h: 'HUG', v: 'HUG' });
  });

  // tiles, dialogs, drawers: auto-layout frames on the library State component (the library builds them the same way)
  function onState(setName, state) {
    return function (el, cs, ctx, r) {
      var node = ctx.build(el, { noComponent: true });
      if (!node || node.type !== 'FRAME') return node;
      var ref = ctx.variant(setName, { State: state(el) });
      if (!ref) return node;
      node.bg = { ref: ref, fills: node.fills, strokes: node.strokes, effects: node.effects };
      delete node.fills; delete node.strokes; delete node.effects;
      var title = el.querySelector('.rp-tile-title-label, .rp-dialog-title-label, .rp-drawer-title-label');
      if (title) node.name = node.name + ' · ' + plainText(title).slice(0, 40);
      return node;
    };
  }
  match(function (el) { return cls(el, 'rp-tile'); }, onState('TileState', function (el) { return cls(el, 'rp-tile-edit') ? 'Edit' : 'Default'; }));
  match(function (el) { return cls(el, 'rp-dialog'); }, onState('DialogState', function () { return 'Default'; }));
  match(function (el) { return cls(el, 'rp-drawer'); }, onState('SidebarState', function () { return 'Default'; }));

  // ---------- after the walk ----------
  function relative(node, px0, py0) {
    // page coordinates -> coordinates inside the parent; drops build-only fields
    var ax = node.x, ay = node.y;
    node.x = round(ax - px0); node.y = round(ay - py0);
    delete node._cs;
    if (node.kids) node.kids.forEach(function (k) { relative(k, ax, ay); });
    if (node.fallback) relative(node.fallback, px0, py0);
    if (node.fallback) { node.fallback.x = node.x; node.fallback.y = node.y; }
  }
  function markAbsolute(ctx, el, node) {
    if (!node || node.type === 'CONTENTS') return;
    var cs = getComputedStyle(el);
    if (cs.position === 'absolute' || cs.position === 'fixed') node._abs = true;
    node._cs = cs;
  }
  // wrap build so every node knows its element's computed style and positioning
  var rawBuild = Ctx.prototype.build;
  Ctx.prototype.build = function (el, flags) {
    var n = rawBuild.call(this, el, flags);
    if (n && n.type !== 'CONTENTS') markAbsolute(this, el, n);
    return n;
  };
  function collectImages(node, list) {
    if (node.type === 'IMAGE') list.push(node);
    if (node.kids) node.kids.forEach(function (k) { collectImages(k, list); });
    if (node.fallback) collectImages(node.fallback, list);
    return list;
  }
  function tally(node, t) {
    // what the plugin will build (fallbacks not included)
    if (node.type === 'INSTANCE') {
      var n = node.ref.icon ? 'Icon' : (node.ref.set || node.ref.component);
      t.instances[n] = (t.instances[n] || 0) + 1;
    } else if (node.type === 'FRAME') {
      if (node.spacer) t.spacers++; else t.frames++;
      if (node.bg) t.instances[node.bg.ref.set] = (t.instances[node.bg.ref.set] || 0) + 1;
      if (node.layout === null && node.kids && node.kids.length) t.absoluteFrames++;
    } else if (node.type === 'TEXT') t.texts++;
    else if (node.type === 'SVG') t.vectors++;
    else if (node.type === 'IMAGE') t.images++;
    if (node.abs) t.absoluteChildren++;
    if (node.kids) node.kids.forEach(function (k) { tally(k, t); });
    return t;
  }
  function strip(node) {
    delete node._cs; delete node._abs;
    if (node.kids) node.kids.forEach(strip);
    if (node.fallback) strip(node.fallback);
  }

  W.__rpFigmaExport = function (opts) {
    opts = opts || {};
    var lib = opts.library || W.__RP_FIGMA_LIBRARY;
    var ctx = new Ctx(lib, opts);
    var body = D.body;
    var bcs = getComputedStyle(body);
    var width = D.documentElement.clientWidth;
    var height = Math.max(D.documentElement.scrollHeight, body.scrollHeight);
    ctx.page = { w: width, h: height };
    var root = ctx.box(body, bcs, { x: 0, y: 0, w: width, h: height }, { name: 'Page' }) || { type: 'FRAME', kids: [] };
    if (root.type !== 'FRAME') root = { type: 'FRAME', x: 0, y: 0, w: width, h: height, kids: [root] };
    var title = (opts.title || D.title || 'Mockup').replace(/\s*[·|-]\s*Review[Pp]ro\s*$/, '');
    root.name = title;
    root.x = 0; root.y = 0; root.w = width; root.h = height;
    root.sizing = { h: 'FIXED', v: 'FIXED' };
    var bg = color(bcs.backgroundColor) || color(getComputedStyle(D.documentElement).backgroundColor) || { r: 1, g: 1, b: 1, a: 1 };
    if (!root.fills) root.fills = [{ type: 'SOLID', color: bg.a ? bg : { r: 1, g: 1, b: 1, a: 1 } }];
    root.clip = true;
    strip(root);
    relative(root, 0, 0);
    var images = collectImages(root, []);
    return Promise.all(images.map(function (img) {
      if (/\.svg(\?|$)/i.test(img.src)) {
        return fetch(img.src).then(function (res) { return res.ok ? res.text() : null; }).catch(function () { return null; }).then(function (txt) {
          var svg = txt && /<svg[\s>]/i.test(txt) ? sizedSvg(txt, img.w, img.h) : null;
          if (svg) { img.type = 'SVG'; img.svg = svg; delete img.src; delete img.fit; }
          else return fetchData(img.src).then(function (data) { img.src = data; });
        });
      }
      return fetchData(img.src).then(function (data) { img.src = data; });
    })).then(function () {
      var fonts = Object.keys(ctx.fonts).map(function (k) { return ctx.fonts[k]; });
      return {
        format: 'rp-kit-figma/1',
        source: { title: title, url: location.pathname, width: width, height: height, exported: new Date().toISOString() },
        libraries: lib.files || {},
        fonts: fonts,
        iconKeys: Object.keys(lib.icons || {}).map(function (k) { return lib.icons[k]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }),
        root: root,
        report: Object.assign(tally(root, { instances: {}, frames: 0, spacers: 0, texts: 0, vectors: 0, images: 0, absoluteFrames: 0, absoluteChildren: 0 }), ctx.report)
      };
    });
  };
})();
