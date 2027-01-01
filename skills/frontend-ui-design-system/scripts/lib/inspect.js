// Runs inside the page. Returns [{rule, level, msg, el, rect}]. cfg comes from DESIGN.md.
(cfg) => {
  const T = (en, zh) => (cfg.lang === 'zh' ? zh : en);
  const out = [];
  const vw = document.documentElement.clientWidth;
  const sx = window.scrollX, sy = window.scrollY;
  const rtl = getComputedStyle(document.documentElement).direction === 'rtl' || getComputedStyle(document.body).direction === 'rtl';
  const css = new WeakMap();
  const S = (e) => { let s = css.get(e); if (!s) css.set(e, (s = getComputedStyle(e))); return s; };
  const P = (v) => parseFloat(v) || 0;
  const skipSel = '[data-audit-ignore], [data-audit-ignore] *, script, style, template, noscript, head, head *';
  const name = (e) => {
    const one = (n) => n.tagName.toLowerCase() + (n.id ? `#${n.id}` : [...n.classList].slice(0, 2).map((c) => `.${c}`).join(''));
    const txt = (e.innerText || e.textContent || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 18);
    return `${e.parentElement && e.parentElement !== document.body ? one(e.parentElement) + ' > ' : ''}${one(e)}${txt ? T(` "${txt}"`, `「${txt}」`) : ''}`;
  };
  const R = (r) => ({ x: r.left + sx, y: r.top + sy, w: r.width ?? r.right - r.left, h: r.height ?? r.bottom - r.top });
  const add = (rule, level, msg, e, r) => out.push({ rule, level, msg, el: e ? name(e) : '', rect: r ? R(r) : e ? R(e.getBoundingClientRect()) : null });

  // Resolve all colors through canvas, so oklch and color() work too
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const memo = new Map();
  const rgba = (c) => {
    if (memo.has(c)) return memo.get(c);
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data; const v = [d[0], d[1], d[2], d[3] / 255]; memo.set(c, v); return v;
  };
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

  // An <svg> inside another one. Its computed width is auto, so its size comes from the attributes
  const nested = (p) => p.localName === 'svg' && p.parentElement instanceof SVGElement && p.parentElement.localName !== 'foreignObject';
  const empty = (p) => p.width.animVal.value <= 0 || p.height.animVal.value <= 0;
  const visible = (e) => {
    if (e.matches(skipSel) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || (r.width <= 2 && r.height <= 2)) return false;
    // Above or left of the page, where nobody can scroll to: skip links before they get focus, closed drawers, earlier slides
    if (r.bottom + sy <= 0 || (!rtl && r.right + sx <= 0)) return false;
    for (let p = e; p && p !== document.body; p = p.parentElement) {
      const s = S(p);
      if (s.position === 'fixed' && (r.left >= vw || r.right <= 0 || r.top >= innerHeight)) return false;
      if (s.clipPath !== 'none' && s.position === 'absolute' && P(s.width) <= 1) return false;
      // Text in a nested SVG is checked, and cut to the area that the SVG shows further down
      if (nested(p) && e.matches('text, tspan')) { if (empty(p)) return false; continue; }
      // A width of auto means an inline element, which ignores overflow. Other SVG elements also have it, but do clip
      if (P(s.width) <= 1 && s.overflow === 'hidden' && (s.width !== 'auto' || p instanceof SVGElement)) return false;
      // Older visually hidden styles only set an empty clip rectangle, such as rect(1px, 1px, 1px, 1px)
      const c = /absolute|fixed/.test(s.position) && s.clip.match(/^rect\(([\d.]+)px, ([\d.]+)px, ([\d.]+)px, ([\d.]+)px\)$/);
      if (c && (+c[2] <= +c[4] || +c[3] <= +c[1])) return false;
    }
    return true;
  };
  const all = [...document.body.querySelectorAll('*')].filter(visible);
  const ancestors = (e) => { const a = []; for (let p = e.parentElement; p; p = p.parentElement) a.push(p); return a; };
  const scrollerX = (e) => ancestors(e).find((p) => p !== document.body && p !== document.documentElement && /auto|scroll|hidden|clip/.test(S(p).overflowX));
  const layered = (e) => [e, ...ancestors(e)].some((p) => /fixed|sticky/.test(S(p).position));
  // Drawings of an interface, animated copies of a text: hidden from screen readers, so nobody has to read them.
  // An open dialog may hide the whole page in the same way, and that part still counts
  const decor = (e) => {
    const root = !(e instanceof SVGElement) && e.closest('[aria-hidden=true], [inert]');
    return !!root && !root.querySelector('h1, main') && !root.matches('main, body') && root.getBoundingClientRect().height < document.documentElement.scrollHeight / 2;
  };
  const ownText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
  const union = (l) => {
    if (!l.length) return null;
    const u = { left: Math.min(...l.map((r) => r.left)), top: Math.min(...l.map((r) => r.top)), right: Math.max(...l.map((r) => r.right)), bottom: Math.max(...l.map((r) => r.bottom)) };
    return { ...u, width: u.right - u.left, height: u.bottom - u.top };
  };
  // Inline boxes include space above and below the glyphs. Shrink them to 1em so that normal leading is not taken for overlap
  const toEm = (r, z) => { const k = Math.max(0, (r.height - z) / 2); return { left: r.left, top: r.top + k, right: r.right, bottom: r.bottom - k }; };
  // One box per rendered line. The box around a wrapped inline element also covers its neighbors
  const textLines = (e) => {
    const z = P(S(e).fontSize), l = [];
    for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) {
      const g = document.createRange(); g.selectNodeContents(n);
      for (const r of g.getClientRects()) if (r.width > 0) l.push(toEm(r, z));
    }
    return l;
  };
  const textRect = (e) => union(textLines(e));
  const boxLines = (e) => {
    const s = S(e), z = P(s.fontSize);
    // A taller box holds padding or a block, so it is not a plain line of text
    // Padding on an inline link reaches into the lines above and below without moving them, so it only counts if it is painted.
    // An icon in that padding is a background image too, but one that doesn't repeat
    const painted = hasBox(e) && !(rgba(s.backgroundColor)[3] <= 0.02 && s.backgroundRepeat === 'no-repeat' && !P(s.borderLeftWidth));
    return [...e.getClientRects()].filter((r) => r.width > 0).map((r) => (s.display === 'inline' && (r.height <= z * 1.6 || !painted) ? toEm(r, z) : r));
  };
  // Image replacement: a negative indent or a clipping box with a background image puts every line of the text out of sight
  const replaced = (e, lines) => {
    const out = (test) => lines.every(test);
    let block = e; while (S(block).display === 'inline' && block.parentElement) block = block.parentElement;
    const left = block.getBoundingClientRect().left;
    const indented = P(S(e).textIndent) < 0 && out((r) => r.right <= left + 1);
    if (indented && out((r) => r.right + sx <= 0)) return true;
    for (let p = e; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      const s = S(p), b = p.getBoundingClientRect(), x = /hidden|clip/.test(s.overflowX), y = /hidden|clip/.test(s.overflowY);
      if ((x || y) && (indented || s.backgroundImage !== 'none') && out((r) => (x && (r.right <= b.left + 1 || r.left >= b.right - 1)) || (y && (r.bottom <= b.top + 1 || r.top >= b.bottom - 1)))) return true;
    }
    return false;
  };
  const intersect = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });
  // The area in which an element's own overflow lets its text show. Inline elements and SVG text ignore overflow
  const ownClip = (e) => {
    const s = S(e), b = e.getBoundingClientRect(), box = s.display !== 'inline' && !(e instanceof SVGElement);
    const x = box && s.overflowX !== 'visible', y = box && s.overflowY !== 'visible';
    return { left: x ? b.left : -Infinity, top: y ? b.top : -Infinity, right: x ? b.right : Infinity, bottom: y ? b.bottom : Infinity };
  };
  // The area that the nested SVGs around an element let show
  const svgClip = (e) => ancestors(e).filter((p) => nested(p) && (S(p).overflowX !== 'visible' || empty(p))).map((p) => {
    const m = p.parentElement.getScreenCTM(), [x, y, w, h] = [p.x, p.y, p.width, p.height].map((v) => v.animVal.value);
    return union([[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => { const q = new DOMPoint(a, b).matrixTransform(m); return { left: q.x, right: q.x, top: q.y, bottom: q.y }; }));
  }).reduce(intersect, { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity });
  // SVG layout boxes include the font's full ascent/descent and descendant tspans.
  // Measure only direct glyphs at their browser-provided baselines in SVG units.
  const glyphs = new WeakMap();
  const svgRect = (e) => {
    const s = S(e), matrix = e.getScreenCTM(), boxes = [];
    const count = e.getNumberOfChars();
    const runs = [...e.childNodes].map(n => n.nodeType === 3 ? n.data : n.getNumberOfChars?.() || 0);
    const length = () => runs.reduce((a, v) => a + (typeof v === 'string' ? v.length : v), 0);
    if (length() !== count) runs.forEach((v, i) => {
      if (typeof v === 'string') runs[i] = v.trim().replace(/\s+/g, ' ');
    });
    if (!matrix || length() !== count) return e.getBoundingClientRect();
    cx.font = s.font || `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    let index = 0;
    for (const run of runs) {
      if (typeof run === 'number') { index += run; continue; }
      for (const char of run) {
        const i = index;
        index += char.length;
        if (!char.trim()) continue;
        const m = cx.measureText(char), start = e.getStartPositionOfChar(i);
        const transform = matrix.translate(start.x, start.y).rotate(e.getRotationOfChar(i));
        const points = [-m.actualBoundingBoxLeft, m.actualBoundingBoxRight].flatMap(x =>
          [-m.actualBoundingBoxAscent, m.actualBoundingBoxDescent].map(y => new DOMPoint(x, y).matrixTransform(transform)));
        const xs = points.map(p => p.x), ys = points.map(p => p.y);
        boxes.push({left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys)});
      }
    }
    if (!boxes.length) return e.getBoundingClientRect();
    glyphs.set(e, boxes);
    return union(boxes);
  };
  // Walk previous paint in reverse. null means transparent down to CSS, undefined
  // means that contrast cannot be established reliably from a single solid fill.
  const complex = e => {
    const s = S(e);
    return P(s.opacity) < 1 || s.filter !== 'none' || s.clipPath !== 'none' ||
      s.maskImage !== 'none' || s.mixBlendMode !== 'normal';
  };
  const svgBackground = (e, r) => {
    let root = e.ownerSVGElement;
    while (root && nested(root)) root = root.parentElement.closest('svg');
    if (!root || [e, ...ancestors(e)].some(p => p instanceof SVGElement && complex(p))) return;
    const layers = [...root.querySelectorAll('rect,path,circle,ellipse,line,polygon,polyline,image,use,foreignObject')]
      .reverse().filter(p => (e.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_PRECEDING) &&
        !p.closest('defs,clipPath,mask,pattern,symbol,marker') && p.checkVisibility({opacityProperty:true, visibilityProperty:true}))
      .map(p => ({p, bounds:p.getBoundingClientRect(), inverse:p.getScreenCTM()?.inverse()}));
    const sample = (x, y) => {
      for (const {p, bounds, inverse} of layers) {
        const s = S(p), pad = s.stroke === 'none' ? 0 : P(s.strokeWidth);
        if (x < bounds.left-pad || x > bounds.right+pad || y < bounds.top-pad || y > bounds.bottom+pad) continue;
        const c = svgClip(p);
        if (x < c.left || x > c.right || y < c.top || y > c.bottom) continue;
        if (!inverse || !(p instanceof SVGGeometryElement)) return;
        const point = new DOMPoint(x, y).matrixTransform(inverse);
        if (s.stroke !== 'none' && p.isPointInStroke(point)) return;
        if (s.fill === 'none' || !p.isPointInFill(point)) continue;
        if (s.fill.includes('url(') || P(s.fillOpacity) < 1 || rgba(s.fill)[3] < 1 ||
          [p, ...ancestors(p)].some(a => a instanceof SVGElement && complex(a))) return;
        return s.fill;
      }
      return null;
    };
    const colors = new Set();
    for (const b of glyphs.get(e) || [r]) for (const u of [0.2, 0.5, 0.8]) for (const v of [0.2, 0.5, 0.8]) {
      colors.add(sample(b.left + (b.right-b.left)*u, b.top + (b.bottom-b.top)*v));
      if (colors.size > 1) return;
    }
    return colors.values().next().value;
  };
  const texts = all.filter((e) => ownText(e) && !(e instanceof SVGElement && !['text', 'tspan'].includes(e.tagName))).map((e) => {
    if (e instanceof SVGElement) {
      const r = svgRect(e);
      if (!ancestors(e).some(nested)) return { e, r, lines: [r] };
      const c = svgClip(e), shown = (glyphs.get(e) || [r]).map((g) => intersect(g, c)).filter((g) => g.right > g.left && g.bottom > g.top);
      if (glyphs.has(e)) glyphs.set(e, shown);
      const u = union(shown); return { e, r: u, lines: [u] };
    }
    const lines = textLines(e); return { e, r: union(lines), lines };
  }).filter((t) => t.r && t.r.width > 0 && (t.e instanceof SVGElement || !replaced(t.e, t.lines)));
  const hasBox = (e) => { const s = S(e); return s.display !== 'contents' && ((s.backgroundClip !== 'text' && (rgba(s.backgroundColor)[3] > 0.02 || s.backgroundImage !== 'none')) || (P(s.borderLeftWidth) && P(s.borderRightWidth) && rgba(s.borderLeftColor)[3] > 0.02)); };
  // A box in the same color as what is around it, or one that a mask fades out, has no edge to see, so text can't be too close to it or stick out of it
  const seenBox = new WeakMap();
  const distinct = (e) => {
    if (seenBox.has(e)) return seenBox.get(e);
    const s = S(e), c = rgba(s.backgroundColor); let is = hasBox(e) && s.maskImage === 'none'; const r = e.getBoundingClientRect();
    if (is && c[3] > 0.99 && s.backgroundImage === 'none' && s.boxShadow === 'none' && !(P(s.borderLeftWidth) && P(s.borderRightWidth) && rgba(s.borderLeftColor)[3] > 0.02)) {
      let around = cfg.dark ? [0, 0, 0] : [255, 255, 255];
      for (const p of ancestors(e)) { const ps = S(p), b = rgba(ps.backgroundColor); const o = p.getBoundingClientRect(); if (ps.display === 'contents' || (p !== document.body && p !== document.documentElement && (o.top > r.top + 1 || o.bottom < r.bottom - 1 || o.left > r.left + 1 || o.right < r.right - 1))) continue; if (ps.backgroundImage !== 'none' || (b[3] > 0 && b[3] <= 0.99)) { around = null; break; } if (b[3] > 0.99) { around = b; break; } }
      is = !around || [0, 1, 2].some((i) => Math.abs(around[i] - c[i]) > 1);
    }
    seenBox.set(e, is); return is;
  };
  const controls = all.filter((e) => e.matches('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=checkbox], [role=switch], [role=menuitem], [role=link], [role=option]'));

  // 1 Overflow past the viewport
  {
    const scrollW = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
    const off = all.filter((e) => { const r = e.getBoundingClientRect(); return r.right + sx > vw + 1 && !scrollerX(e) && S(e).position !== 'fixed'; });
    // The element that really widens the page extends further right than its parent
    const deepest = off.filter((e) => e.parentElement === document.body || e.getBoundingClientRect().right > e.parentElement.getBoundingClientRect().right + 1);
    if (scrollW > vw + 1 || deepest.length) {
      const list = deepest.length ? deepest : [document.body];
      for (const e of list.slice(0, 6)) add('overflow', 'error', T(`Extends ${Math.round(e.getBoundingClientRect().right + sx - vw)}px past the right edge (viewport ${vw}px)`, `超出视口右侧 ${Math.round(e.getBoundingClientRect().right + sx - vw)}px（视口 ${vw}px）`), e);
      if (!deepest.length) out.at(-1).msg = T(`Page scrolls sideways by ${scrollW - vw}px, but no single element causes it. Check negative margins and pseudo-elements`, `页面可横向滚动 ${scrollW - vw}px，但找不到具体元素，检查负外边距或伪元素`);
    }
    if (cfg.sweep) return out;
  }

  // What is painted at nine points of an area, from top to bottom. Decorative layers often ignore the pointer, which would
  // also hide them from elementsFromPoint, so this sheet turns that off until the overlap check is done
  const sheet = new CSSStyleSheet(); sheet.replaceSync('* { pointer-events: auto !important; }');
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  const stacks = (r) => {
    scrollTo({ left: sx, top: sy + (r.top + r.bottom) / 2 - innerHeight / 2, behavior: 'instant' });
    const dx = scrollX - sx, dy = scrollY - sy;
    return [0.1, 0.5, 0.9].flatMap((u) => [0.2, 0.5, 0.8].map((v) => document.elementsFromPoint(r.left + (r.right - r.left) * u - dx, r.top + (r.bottom - r.top) * v - dy)));
  };
  // scrollIntoView also moves inner scrollers, so remember them and put them back before screenshots
  const moved = all.filter((e) => e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight).map((e) => [e, e.scrollLeft, e.scrollTop]);
  const putBack = () => { for (const [e, l, t] of moved) { if (e.scrollLeft !== l) e.scrollLeft = l; if (e.scrollTop !== t) e.scrollTop = t; } scrollTo({ left: sx, top: sy, behavior: 'instant' }); };
  // The background colors of the elements around a text say nothing about a picture or a panel that lies behind it.
  // Returns the color of such a panel, null if the background can't be known, or undefined if there is nothing in between
  const media = 'img, svg, canvas, video, iframe, table, textarea';
  const covers = (p, r) => ['::before', '::after'].some((k) => { const s = getComputedStyle(p, k); return s.content !== 'none' && s.position === 'absolute' && (s.backgroundImage !== 'none' || rgba(s.backgroundColor)[3] > 0.02) && P(s.width) >= r.width && P(s.height) >= r.height; });
  const behind = (e) => {
    e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const line = textLines(e).sort((a, b) => b.right - b.left - a.right + a.left)[0];
    const at = !line ? [] : [0.1, 0.5, 0.9].flatMap((u) => [0.2, 0.5, 0.8].map((v) => document.elementsFromPoint(line.left + (line.right - line.left) * u, line.top + (line.bottom - line.top) * v)));
    putBack();
    let seen = false, found;
    for (const stack of at) {
      const i = stack.indexOf(e); if (i < 0) continue; seen = true;
      if (stack.slice(0, i).some((p) => !p.contains(e) && !e.contains(p) && p.textContent.trim() === e.textContent.trim())) return null; // a copy in other colors lies on top
      for (const p of stack.slice(i)) {
        const s = S(p), own = p.contains(e), c = rgba(s.backgroundColor);
        if (!own && !p.checkVisibility({ opacityProperty: true })) continue;
        if (covers(p, line)) return null;
        if (own ? s.backgroundImage !== 'none' : p instanceof SVGElement || p.matches('img, canvas, video, iframe') || s.backgroundImage !== 'none' || (c[3] > 0.02 && c[3] <= 0.99)) return null;
        if (c[3] > 0.99) { if (!own) { if (found && found.join() !== c.join()) return null; found = c; } break; }
      }
    }
    return seen ? found : null;
  };
  // line-height: normal has no number, so measure the distance between two lines
  const lineHeight = (e, lines) => P(S(e).lineHeight) || (([a, b]) => (b ? b - a : P(S(e).fontSize) * 1.2))([...new Set(lines.map((l) => Math.round(l.top)))].sort((a, b) => a - b));

  for (const { e, r, lines } of texts) {
    const s = S(e), eb = e.getBoundingClientRect(), drawn = decor(e), tall = Math.min(r.bottom, ownClip(e).bottom) - r.top; // without lines that a clamp hides
    // 2 Clipped text. Only the letters count: a tight line height or a menu inside the element also makes it scrollable
    if (/hidden|clip/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1 && (r.right > eb.right + 1 || r.left < eb.left - 1)) {
      if (s.textOverflow === 'ellipsis') { if (!e.title && !e.getAttribute('aria-label')) add('clip', 'warn', T('Truncated with an ellipsis, with no title or aria-label for the full text', '省略号截断，但没有 title 或 aria-label 给出全文'), e); }
      else add('clip', 'error', T(`Text is cut off by ${e.scrollWidth - e.clientWidth}px horizontally`, `文字被横向裁掉 ${e.scrollWidth - e.clientWidth}px`), e);
    }
    if (/hidden|clip/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2 && (r.bottom > eb.bottom + 1 || r.top < eb.top - 1) && (s.webkitLineClamp === 'none' || !s.webkitLineClamp)) add('clip', 'error', T(`Text is cut off by ${e.scrollHeight - e.clientHeight}px vertically`, `文字被纵向裁掉 ${e.scrollHeight - e.clientHeight}px`), e);
    // 3 Text outside its container or too close to its edge
    let box = e; while (box && !distinct(box) && !/auto|scroll/.test(S(box).overflowX)) box = box.parentElement;
    if (!drawn && box && box !== document.body && box !== document.documentElement && !(e instanceof SVGElement) && !/auto|scroll/.test(S(box).overflowX)) {
      const b = box.getBoundingClientRect();
      const chain = [e, ...ancestors(e).filter((p) => box.contains(p))];
      const hid = chain.some((p) => p !== e && /auto|scroll|hidden|clip/.test(S(p).overflowX)) || (s.display !== 'inline' && /hidden|clip/.test(s.overflowX) && s.textOverflow === 'ellipsis');
      // Text hidden by clipping, such as a line clamp, is not outside the container, but clipping can leave one axis visible.
      // Text in a scroller can be reached, so it never counts, unless the text element is the scroller and sticks out itself
      const v = chain.reduce((a, p) => intersect(a, ownClip(p)), r);
      if (v.right > v.left && v.bottom > v.top) {
        const spill = chain.some((p) => p !== e && /auto|scroll/.test(S(p).overflowX + S(p).overflowY)) ? 0 : Math.max(b.left - v.left, v.right - b.right, b.top - v.top, v.bottom - b.bottom);
        const pill = S(box).display === 'inline'; // inline code and highlights have little padding on purpose
        if (spill > 1) add('spill', 'error', T(`Text spills ${Math.round(spill)}px out of its container`, `文字超出所在容器 ${Math.round(spill)}px`), e, v);
        else if (!hid && !pill && b.width >= 120 && b.width < vw - 1 && v.left - b.left < 6 && s.textAlign !== 'center') add('tight', 'error', T(`Text is only ${Math.round(v.left - b.left)}px from the left edge of its container`, `文字距容器左边只有 ${Math.round(v.left - b.left)}px`), e, v);
        else if (!hid && !pill && b.width >= 120 && b.height >= 48 && v.top - b.top < 2 && b.width < vw - 1) add('tight', 'warn', T(`Text is only ${Math.round(v.top - b.top)}px from the top edge of its container`, `文字距容器上边只有 ${Math.round(v.top - b.top)}px`), e, v);
      }
    }
    // 4 Contrast
    const dis = e.closest(':disabled, [aria-disabled=true]');
    if (!dis && !drawn) {
      const chain = []; let img = false;
      const svg = e instanceof SVGElement;
      const paint = svg ? svgBackground(e, r) : null;
      if (paint) chain.push(rgba(paint));
      else if (paint === null) for (let p = e; p; p = p.parentElement) {
        if (p instanceof SVGElement && (p.tagName !== 'svg' || nested(p))) continue;
        const ps = S(p);
        if (ps.backgroundImage !== 'none') { img = true; break; }
        const c = rgba(ps.backgroundColor);
        if (c[3] > 0) { chain.push(c); if (c[3] === 1) break; }
      }
      if (svg && (paint === undefined || img || s.fill.includes('url(') || s.fill === 'none')) {
        add('contrast', 'warn', T('Complex SVG paint, review contrast manually', 'SVG 绘制复杂，请人工复核对比度'), e, r);
        img = true;
      }
      if (!img) {
        const base = chain.length && chain.at(-1)[3] === 1 ? chain.pop() : rgba(cfg.dark ? '#000' : '#fff');
        const bg = chain.reverse().reduce((b, c) => over(c, b), base);
        const color = rgba(svg ? s.fill : s.color).slice();
        if (svg) color[3] *= P(s.fillOpacity);
        let k = ratio(over(color, bg), bg); const z = P(s.fontSize), w = P(s.fontWeight), min = z >= 24 || (z >= 18.66 && w >= 700) ? 3 : 4.5;
        const under = k < min - 0.01 && !svg ? behind(e) : undefined;
        if (under) k = ratio(over(color, under), under);
        if (under !== null && k < min - 0.01) add('contrast', 'error', T(`Contrast is ${k.toFixed(2)}:1, needs ${min}:1`, `对比度 ${k.toFixed(2)}:1，需要 ${min}:1`), e, r);
      }
    }
    // 5 Font size and page margin
    const z = Math.round(P(s.fontSize) * 100) / 100;
    if (!cfg.fontSizes.some((f) => Math.abs(f - z) < 0.3)) add('type-scale', 'warn', T(`Font size ${z}px is not on the type scale`, `字号 ${z}px 不在字阶内`), e, r);
    if (!layered(e) && r.left + sx < cfg.margin - 1 && r.left + sx >= 0 && !scrollerX(e) && r.width > 8 && vw < 1000) add('page-margin', 'error', T(`Text is ${Math.round(r.left + sx)}px from the screen edge. The page margin is ${cfg.margin}px`, `文字距屏幕左边 ${Math.round(r.left + sx)}px，页边距应为 ${cfg.margin}px`), e, r);
    // 6 Line length
    if (e.matches('p, li, dd, blockquote') && tall > lineHeight(e, lines) * 1.6) {
      const lh = lineHeight(e, lines);
      const t = e.innerText || ''; const cjk = (t.match(/[\u3400-\u9fff]/g) || []).length > t.length * 0.3;
      const n = r.width / (z * (cjk ? 1 : 0.5)); if (n > (cjk ? 46 : 90)) add('measure', 'warn', T(`About ${Math.round(n)} characters per line. Keep it under ${cjk ? '45 for Chinese, Japanese or Korean' : '80'}`, `每行约 ${Math.round(n)} 字，${cjk ? '中文宜在 45 字内' : '西文宜在 80 字符内'}`), e, r);
      if (cjk && tall > lh * 2.6 && lh / z < 1.45) add('measure', 'warn', T(`Three or more lines of Chinese, Japanese or Korean text with a line height of only ${(lh / z).toFixed(2)}. Use the reading role`, `三行以上的中文行高只有 ${(lh / z).toFixed(2)}，用 reading 角色`), e, r);
    }
    // Numbers broken in the middle, so that $9,482.50 reads as $9,482.5. Codes, URLs and numbers with hyphens may break
    if (!(e instanceof SVGElement)) for (const n of e.childNodes) {
      if (n.nodeType !== 3) continue;
      for (const m of n.data.matchAll(/(?<![\w.,:/@#-])[#$€£¥₩₹+−-]*\d[\d.,:]*\d%?(?![\w/@-])/g)) {
        if (m[0].length > 20) continue;
        const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length);
        const q = [...g.getClientRects()].filter((x) => x.width > 0.5); if (q.length < 2 || Math.max(...q.map((x) => x.top)) - Math.min(...q.map((x) => x.top)) < q[0].height / 2) continue;
        add('number-wrap', e.innerText.trim() === m[0] ? 'error' : 'warn', T(`The number ${m[0]} is broken across lines`, `数字 ${m[0]} 被拆成了几行`), e, r); break;
      }
    }
  }

  // 7 Overlap
  // own: also cut the text by the element's own box, which hides truncated text
  const clipTo = (e, lines, own) => {
    let c = own ? ownClip(e) : { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
    const cut = (b) => intersect(c, b);
    for (const p of ancestors(e)) { if (p === document.body || p === document.documentElement) break; const s = S(p); if (/auto|scroll|hidden|clip/.test(s.overflowX + s.overflowY)) c = cut(p.getBoundingClientRect()); }
    return lines.map(cut).filter((r) => r.right - r.left > 1 && r.bottom - r.top > 1);
  };
  const item = (e, lines, own) => { const l = clipTo(e, lines, own); return { e, lines: l, r: union(l) }; };
  const items = [...texts.map((t) => item(t.e, t.lines, true)), ...controls.map((e) => item(e, boxLines(e)))].filter((i) => i.r && !layered(i.e) && !decor(i.e)).slice(0, 1800).sort((a, b) => a.r.top - b.r.top);
  const common = (a, b) => ({ w: Math.min(a.right, b.right) - Math.max(a.left, b.left), h: Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) });
  const meets = (o) => o.w > 2 && o.h > 4;
  const parts = (x) => glyphs.get(x.e) || x.lines;
  // Before/after sliders and stacked slides put two versions in the same place and show one of them at each point.
  // Boxes alone can't tell, so ask the browser what is painted there. This also covers every clip-path shape
  const sliced = (e) => [e, ...ancestors(e)].some((p) => S(p).clipPath !== 'none');
  const branch = (e, other) => { while (e.parentElement && !e.parentElement.contains(other)) e = e.parentElement; return e; };
  const solid = (p, top) => {
    if (!(p.matches('img, video, canvas') || rgba(S(p).backgroundColor)[3] > 0.99 || S(p).backgroundImage.includes('url('))) return false;
    for (let q = p; q && q !== top.parentElement; q = q.parentElement) if (P(S(q).opacity) < 0.99) return false;
    return true;
  };
  // A layer made to replace the other one has the same box, or is cut off along one side of it.
  // Anything else that covers text, such as a card in the wrong place, is still a fault
  const replaces = (upper, lower) => {
    const u = upper.getBoundingClientRect(), l = lower.getBoundingClientRect();
    const same = ['left', 'top', 'right', 'bottom'].filter((k) => Math.abs(u[k] - l[k]) <= 2).length;
    return same === 4 || (same === 3 && /hidden|clip/.test(S(upper).overflowX + S(upper).overflowY));
  };
  const collides = (a, b, r) => {
    for (const stack of stacks(r)) {
      const i = stack.indexOf(a), j = stack.indexOf(b);
      if (i < 0 || j < 0) { if ((i < 0 && sliced(a)) || (j < 0 && sliced(b))) continue; return true; }
      const [top, under] = i < j ? [a, b] : [b, a], upper = branch(top, under);
      if (stack.slice(Math.min(i, j), Math.max(i, j)).some((p) => upper.contains(p) && solid(p, upper)) && replaces(upper, branch(under, top))) continue;
      return true;
    }
    return false;
  };
  // A link without text that is stretched over a card, a picture link with a button in its corner, a field with a button inside:
  // the small item lies within the large one on purpose, as long as it can be seen and, if it is a control, used
  const holds = (big, small) => {
    if (!controls.includes(big.e) || texts.some((t) => big.e.contains(t.e))) return false;
    if (small.r.left < big.r.left - 1 || small.r.right > big.r.right + 1 || small.r.top < big.r.top - 1 || small.r.bottom > big.r.bottom + 1) return false;
    return stacks(small.r).every((stack) => {
      const i = stack.indexOf(big.e), j = stack.indexOf(small.e); if (i < 0 || j < 0 || j < i) return true;
      return !controls.includes(small.e) && !stack.slice(0, j).some((p) => big.e.contains(p) && S(p).mixBlendMode === 'normal' && p.checkVisibility({ opacityProperty: true }) && (p.matches('img, video, canvas') || rgba(S(p).backgroundColor)[3] > 0.5 || S(p).backgroundImage !== 'none'));
    });
  };
  const block = (e) => { while (e.parentElement && S(e).display === 'inline') e = e.parentElement; return e; };
  // Neighbors in one line of text touch, and a copy of a text in exactly the same place changes nothing for the reader
  const flows = (a, b, o) => o.w <= 4 && S(a.e).display === 'inline' && S(b.e).display === 'inline' && block(a.e) === block(b.e);
  const copy = (a, b) => ['left', 'top', 'right', 'bottom'].every((k) => Math.abs(a.r[k] - b.r[k]) <= 1) && a.e.textContent.trim() === b.e.textContent.trim();
  let hits = 0;
  for (let i = 0; i < items.length && hits < 12; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    if (b.r.top >= a.r.bottom) break;
    if (a.e === b.e || ((a.e.contains(b.e) || b.e.contains(a.e)) && !(glyphs.has(a.e) && glyphs.has(b.e)))) continue;
    const whole = common(a.r, b.r);
    if (meets(whole)) {
      const svg = glyphs.has(a.e) || glyphs.has(b.e);
      const shared = parts(a).flatMap((x) => parts(b).map((y) => ({ ...common(x, y), r: intersect(x, y) }))).filter(meets).sort((p, q) => q.w * q.h - p.w * p.h).find((o) => svg || collides(a.e, b.e, o.r));
      if (!shared || (!svg && (flows(a, b, shared) || copy(a, b) || holds(a, b) || holds(b, a)))) continue;
      const { w, h } = svg ? whole : shared;
      const label = (x) => x.e.closest('label'); if (label(a) && label(a) === label(b)) continue;
      add('overlap', 'error', T(`Overlaps ${name(b.e)} by ${Math.round(w)}×${Math.round(h)}px`, `与 ${name(b.e)} 重叠 ${Math.round(w)}×${Math.round(h)}px`), a.e, a.r); hits++; break;
    }
  }
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter((x) => x !== sheet);
  scrollTo({ left: sx, top: sy, behavior: 'instant' });

  // 8 Hit areas
  // An inline link around a picture is only one line high, but the whole picture can be clicked
  const hit = (e) => { const own = e.getBoundingClientRect(); return S(e).display !== 'inline' ? own : union([own, ...[...e.querySelectorAll('*')].filter((c) => (c.matches('img, svg, video, canvas') || !/inline$|contents|none/.test(S(c).display)) && visible(c)).map((c) => c.getBoundingClientRect())]); };
  // With a mouse, a small link is fine if a 24px circle around its center touches no other control, nor the circle of another small one
  // (the spacing exception of WCAG 2.5.8). Measure everything before the loop below starts to scroll
  const spots = cfg.touch ? [] : controls.map((e) => {
    const r = hit(e);
    return { e, r, x: r.left + r.width / 2, y: r.top + r.height / 2, small: r.width < 23.5 || r.height < 23.5, up: layered(e),
      shown: clipTo(e, [r]).length > 0, pane: ancestors(e).find((p) => /auto|scroll/.test(S(p).overflowY)) };
  });
  const spaced = (e) => {
    const a = e.matches('a[href], [role=link]') && spots.find((p) => p.e === e);
    return !!a && spots.every((b) => {
      if (b === a || b.up !== a.up || a.e.contains(b.e) || b.e.contains(a.e)) return true;
      if (!b.shown && !(a.pane && b.pane === a.pane)) return true; // cut off here, and no scrolling brings the two together
      const gap = Math.hypot(Math.max(b.r.left - a.x, 0, a.x - b.r.right), Math.max(b.r.top - a.y, 0, a.y - b.r.bottom));
      return gap >= 11.5 && (!b.small || Math.hypot(a.x - b.x, a.y - b.y) >= 23.5);
    });
  };
  for (const e of controls) {
    if (e.matches(':disabled')) continue;
    const s = S(e);
    if (e.tagName === 'A' && s.display === 'inline' && e.closest('p, li, td, dd, span') && (e.closest('p, li, td, dd, span').innerText || '').trim() !== e.innerText.trim()) continue;
    const lab = e.matches('input[type=checkbox], input[type=radio]') && (e.closest('label') || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)));
    let r = hit(lab || e); const need = cfg.touch ? cfg.target : 24;
    if ((r.width >= need - 0.5 && r.height >= need - 0.5) || spaced(e)) continue;
    e.scrollIntoView({ block: 'center', inline: 'nearest' }); r = hit(lab || e);
    const X = r.left + r.width / 2, Y = r.top + r.height / 2, d = need / 2 - 1;
    const ok = [[d, 0], [-d, 0], [0, d], [0, -d]].every(([dx, dy]) => { const x = X + (Math.abs(dx) < r.width / 2 ? 0 : dx), y = Y + (Math.abs(dy) < r.height / 2 ? 0 : dy); if (x < 0 || x > innerWidth) return true; const h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h) || (lab && lab.contains(h)) || h.contains(e) && h.matches('label')); });
    if (!ok) { const hard = r.height < 24 || r.width < 24 || cfg.touch === 'phone'; out.push({ rule: 'target', level: hard ? 'error' : 'warn', msg: T(`Hit area is ${Math.round(r.width)}×${Math.round(r.height)}px, needs ${need}×${need}px`, `点按区域 ${Math.round(r.width)}×${Math.round(r.height)}px，需要 ${need}×${need}px`), el: name(e), rect: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } }); }
  }
  putBack();

  // Content hidden to the right of a sideways-scrolling container
  for (const e of all) {
    if (e instanceof SVGElement || !/auto|scroll/.test(S(e).overflowX)) continue;
    const hid = e.scrollWidth - e.clientWidth; if (hid <= 3) continue;
    const right = e.getBoundingClientRect().right;
    const cols = [...e.querySelectorAll('th')].filter((t) => t.getBoundingClientRect().right > right + 4).map((t) => t.innerText.trim()).filter(Boolean);
    add('hidden-scroll', 'warn', hid <= 24 ? T(`Content is ${Math.round(hid)}px wider than its container, so the right edge is cut off`, `内容比容器宽 ${Math.round(hid)}px，右边缘被切掉`) : T(`${Math.round(hid)}px can only be seen by scrolling sideways${cols.length ? `. Hidden columns: ${cols.join(', ')}` : ''}`, `要横向滚动才能看到 ${Math.round(hid)}px${cols.length ? `，被藏住的列：${cols.join('、')}` : ''}`), e);
  }

  // 9 Alignment: siblings whose left or top edges are a few pixels apart, if anyone can see those edges.
  // Links and code in running text sit wherever the text puts them
  const edge = (c) => { const l = texts.filter((t) => c.contains(t.e)).map((t) => t.r); return { box: distinct(c) || c.matches(media), text: l.length ? Math.min(...l.map((x) => x.left)) : null, end: l.length ? Math.max(...l.map((x) => x.right)) : null }; };
  // Placed against the right edge: the box is no wider than its content needs. A box that only starts too far in has room left after its text
  const hugs = (x, g) => g.end === null || x.r.right - g.end <= g.text - x.r.left + 2;
  const apart = (a, b, max) => {
    if (Math.abs(a.r.left + a.r.right - b.r.left - b.r.right) <= 2) return false; // both centered
    const p = edge(a.c), q = edge(b.c), d = p.text === null || q.text === null ? null : Math.abs(p.text - q.text);
    if (d !== null && d <= 0.75) return false; // a highlighted line reaches further out, but its text lines up
    if (Math.abs(a.r.right - b.r.right) <= 0.75 && hugs(a, p) && hugs(b, q)) return false; // both right-aligned
    return p.box || q.box || (d !== null && d < max);
  };
  const level = (a, b) => Math.abs(a.r.top + a.r.bottom - b.r.top - b.r.bottom) <= 2;
  for (const p of [document.body, ...all]) {
    const kids = [...p.children].filter((c) => all.includes(c) && !/absolute|fixed/.test(S(c).position) && S(c).display !== 'inline' && !(c instanceof SVGElement) && !decor(c));
    if (kids.length < 2 || /table-row|table|inline/.test(S(p).display)) continue;
    const rects = kids.map((c) => ({ c, r: c.getBoundingClientRect(), sig: c.tagName + '.' + (c.classList[0] || '') }));
    const ps = S(p), center = /center|baseline|end/.test(ps.alignItems);
    for (let i = 1; i < rects.length; i++) {
      const a = rects[i - 1], b = rects[i], same = a.sig === b.sig;
      const stacked = b.r.top >= a.r.bottom - 1, side = b.r.left >= a.r.right - 1 && b.r.top < a.r.bottom;
      const dx = Math.abs(a.r.left - b.r.left), dy = Math.abs(a.r.top - b.r.top);
      if (stacked && dx > 0.75 && dx < (same ? 24 : 4) && !(/flex/.test(ps.display) && center) && apart(a, b, same ? 24 : 4)) add('align', 'error', T(`Left edge is ${dx.toFixed(1)}px off from the item above`, `左缘与上一项相差 ${dx.toFixed(1)}px`), b.c);
      if (side && !center && !/center|end/.test(S(b.c).alignSelf) && dy > 0.75 && dy < (same ? 16 : 4) && !level(a, b)) add('align', 'error', T(`Top edge is ${dy.toFixed(1)}px off from the item to its left`, `顶边与左侧一项相差 ${dy.toFixed(1)}px`), b.c);
      if (side && same && hasBox(a.c) && hasBox(b.c) && dy <= 0.75) { const dh = Math.abs(a.r.height - b.r.height); if (dh > 0.75 && dh < 24) add('align', 'warn', T(`Height differs by ${dh.toFixed(1)}px from the similar container beside it`, `同排同类容器高度相差 ${dh.toFixed(1)}px`), b.c); }
    }
  }

  // Tables: amounts line up on the right, and the first line of each top-aligned cell sits level across the row
  const amount = /^[-−+]?\s*([¥$€£₹₩]\s*[\d.,]+|[\d.,]+\s*(%|°[CF]|[¥$€£₹₩]|元))$/;
  for (const t of all.filter((e) => e.tagName === 'TABLE')) {
    const cols = new Map(), seen = new Set();
    for (const tr of [...t.tBodies].flatMap((b) => [...b.rows]).filter((r) => all.includes(r) && ![...r.cells].some((c) => c.colSpan > 1)).slice(0, 40)) {
      const cells = [...tr.cells].map((c) => ({ c, t: texts.find((x) => c.contains(x.e)) })).filter((x) => x.t);
      for (const x of cells) { if (!cols.has(x.c.cellIndex)) cols.set(x.c.cellIndex, []); cols.get(x.c.cellIndex).push(x); }
      const tops = cells.filter((x) => S(x.c).verticalAlign === 'top').map((x) => ({ ...x, mid: (x.t.r.top + x.t.r.bottom) / 2 }));
      if (tops.length < 3) continue;
      const mid = tops.map((x) => x.mid).sort((a, b) => a - b)[Math.floor((tops.length - 1) / 2)];
      for (const x of tops) { const d = x.mid - mid; if (Math.abs(d) > 4 && Math.abs(d) < 32 && !seen.has(x.c.cellIndex)) { seen.add(x.c.cellIndex); add('table-align', 'warn', T(`First line sits ${Math.round(Math.abs(d))}px ${d > 0 ? 'below' : 'above'} the rest of the row`, `首行文字比同行其他列${d > 0 ? '低' : '高'} ${Math.round(Math.abs(d))}px`), x.t.e, x.t.r); } }
    }
    for (const list of cols.values()) {
      const nums = list.filter((x) => amount.test((x.t.e.textContent || '').trim()));
      if (nums.length < 3 || nums.length < list.length * 0.8) continue;
      const span = (k) => Math.max(...nums.map((x) => x.t.r[k])) - Math.min(...nums.map((x) => x.t.r[k]));
      if (span('right') > 4) add('table-align', 'warn', T('Amounts in this column are not right-aligned, so they are hard to compare', '这一列的金额或数值没有右对齐，不便比较大小'), nums[0].t.e, nums[0].t.r);
    }
  }

  // 10 Spacing and radii must come from tokens
  const okSpace = (v) => v < 1.6 || cfg.spaces.some((s) => Math.abs(s - v) < 0.6 || Math.abs(s - 1 - v) < 0.1);
  for (const e of all) {
    if (e instanceof SVGElement || e.matches('option, input[type=range], input[type=checkbox], input[type=radio]')) continue;
    const s = S(e); const bad = new Set();
    for (const k of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'rowGap', 'columnGap', 'marginTop', 'marginBottom']) { const v = P(s[k]); if (v > 0 && v < 200 && !okSpace(v)) bad.add(`${k} ${Math.round(v * 10) / 10}px`); }
    if (bad.size) add('space-scale', 'warn', T(`Not on the spacing scale: ${[...bad].slice(0, 3).join(', ')}`, `${[...bad].slice(0, 3).join('，')} 不在间距阶内`), e);
    const rad = P(s.borderTopLeftRadius), rr = e.getBoundingClientRect();
    if (rad && !s.borderTopLeftRadius.includes('%') && rad < Math.min(rr.width, rr.height) / 2 && !cfg.radii.some((x) => Math.abs(x - rad) < 0.6 || Math.abs(x - 1 - rad) < 0.1)) add('radius', 'warn', T(`Corner radius ${rad}px is not on the scale`, `圆角 ${rad}px 不在圆角阶内`), e);
  }

  // innerText is empty while content-visibility:auto skips an element, so fall back to the text that is not hidden
  const spoken = (e) => {
    const t = (e.innerText || '').trim(); if (t) return t;
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.data.trim() && !n.parentElement.matches('script, style') && n.parentElement.checkVisibility({ visibilityProperty: true })) return n.data.trim();
    return '';
  };

  // 11 Hierarchy
  // Headings for screen readers only are part of the outline too, but they have no size to compare
  const hs = [...document.body.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('[aria-hidden=true]')).map((e) => ({ e, l: +e.tagName[1], z: P(S(e).fontSize), seen: texts.some((t) => e.contains(t.e)) }));
  const h1 = hs.filter((h) => h.l === 1);
  if (h1.length !== 1) add('hierarchy', 'error', T(`The page needs exactly one h1. Found: ${h1.length}`, `页面有 ${h1.length} 个 h1，应当只有 1 个`), h1[1]?.e);
  for (let i = 1; i < hs.length; i++) if (hs[i].l > hs[i - 1].l + 1) add('hierarchy', 'warn', T(`Headings jump from h${hs[i - 1].l} to h${hs[i].l}`, `标题从 h${hs[i - 1].l} 跳到 h${hs[i].l}`), hs[i].e);
  // Compare a heading with the one it belongs to. A small section label elsewhere on the page says nothing about it
  for (const [i, h] of hs.entries()) { const up = hs.slice(0, i).findLast((o) => o.l < h.l); if (up?.seen && h.seen && h.z > up.z + 0.5) add('hierarchy', 'error', T(`h${h.l} (${h.z}px) is larger than h${up.l} (${up.z}px)`, `h${h.l}（${h.z}px）比 h${up.l}（${up.z}px）还大`), h.e); }
  const prim = rgba(cfg.primary).join();
  // A switch or checkbox in the primary color shows its state. It isn't a button
  const pri = controls.filter((e) => rgba(S(e).backgroundColor).join() === prim && !e.closest('dialog, [role=dialog]') && !e.matches('[role=tab], [aria-current], [aria-pressed], [aria-selected], [aria-checked], [role=switch], [role=checkbox], input:not([type=submit], [type=button], [type=reset], [type=image])'));
  if (pri.length > cfg.maxPrimary) add('hierarchy', 'warn', T(`Primary buttons on the page: ${pri.length}. Maximum: ${cfg.maxPrimary}`, `同一页有 ${pri.length} 个主按钮，最多 ${cfg.maxPrimary} 个`), pri[1]);
  const combos = new Set(texts.map((t) => `${S(t.e).fontSize}/${S(t.e).fontWeight}`));
  if (combos.size > 9) add('hierarchy', 'warn', T(`${combos.size} combinations of font size and weight blur the hierarchy`, `用了 ${combos.size} 种字号与字重组合，层级会变乱`), null);

  // 12 White space
  for (const e of all) {
    if (e instanceof SVGElement || !distinct(e) || decor(e) || e.matches(`${media}, input, select, button, a, tr, td, th, nav, aside, header`)) continue;
    const r = e.getBoundingClientRect(); if (r.width < 160 || r.height < 160 || r.width > vw * 0.98) continue;
    const inner = [...e.querySelectorAll('*')].filter((c) => (ownText(c) || c.matches(`${media}, input, select, button`)) && all.includes(c)).map((c) => (c.matches(media) || !ownText(c) ? c.getBoundingClientRect() : textRect(c))).filter(Boolean);
    if (!inner.length) continue;
    const void_ = r.bottom - Math.max(...inner.map((i) => i.bottom)) - P(S(e).paddingBottom);
    if (void_ > 96 && void_ > r.height * 0.3) add('whitespace', 'warn', T(`Bottom ${Math.round(void_)}px of the container is empty (${Math.round((void_ / r.height) * 100)}% of its height)`, `容器底部空着 ${Math.round(void_)}px（占高度 ${Math.round((void_ / r.height) * 100)}%）`), e);
    const g = P(S(e).rowGap), pad = P(S(e).paddingTop); if (pad > 0 && g > pad * 1.6) add('whitespace', 'warn', T(`The ${g}px gap inside the group is larger than the ${pad}px padding around it, which breaks the grouping`, `组内间距 ${g}px 大于容器内边距 ${pad}px，分组关系会反`), e);
  }
  if (vw >= 1000) {
    const xs = [...texts.map((t) => t.r), ...all.filter((e) => e.matches(media)).map((e) => e.getBoundingClientRect())].filter((r) => r.right <= vw + 1 && r.left >= -1);
    if (xs.length) { const L = Math.min(...xs.map((r) => r.left)), Rr = vw - Math.max(...xs.map((r) => r.right)); if (Math.abs(Rr - L) > vw * 0.22) add('whitespace', 'warn', T(`Empty space is ${Math.round(L)}px on the left and ${Math.round(Rr)}px on the right, so the page leans to one side`, `内容左侧留白 ${Math.round(L)}px、右侧 ${Math.round(Rr)}px，重心偏向一边`), null); }
  }

  // 13 Images and accessible names
  for (const i of document.images) if (visible(i) && i.complete && !i.naturalWidth) add('broken', 'error', T('Image did not load', '图片加载失败'), i);
  const told = (e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('[aria-hidden=true]');
  const pixel = (i) => { const r = i.getBoundingClientRect(); return r.width <= 2 && r.height <= 2; };
  for (const i of document.images) if (!i.hasAttribute('alt') && told(i) && !pixel(i) && !i.matches('[aria-label], [aria-labelledby], [title], [role=presentation], [role=none]')) add('a11y', 'error', T('Image has no alt', '图片缺少 alt'), i);
  for (const e of controls.filter(told)) {
    const t = spoken(e) || e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.title || e.value && e.matches('[type=submit],[type=button]') || e.querySelector('img[alt]:not([alt=""]), svg title, [aria-label]:not([aria-label=""])') || (e.labels && e.labels.length) || e.closest('label');
    if (!t) add('a11y', 'error', e.matches('input, select, textarea') ? T('Input has no label', '输入控件没有标签') : T('Control has no accessible name', '控件没有可访问名称'), e);
  }

  // 14 Language of the page. Screen readers choose the voice by it, and browsers the font for Chinese, Japanese and Korean
  if (!document.documentElement.lang.trim()) add('a11y', 'error', T('The html element has no lang attribute', 'html 元素没有 lang 属性'), document.documentElement, { left: 0, top: 0, right: 1, bottom: 1 });

  // 15 Headings: each belongs to the text below it, and its last line shouldn't hold a single word
  const heads = hs.filter((h) => h.seen && h.l > 1 && !layered(h.e)).map((h) => h.e);
  const crowded = heads.map((e) => {
    const near = (k) => { let n = e[k]; while (n && (!all.includes(n) || /absolute|fixed/.test(S(n).position))) n = n[k]; return n; };
    const a = near('previousElementSibling'), b = near('nextElementSibling'); if (!a || !b || a.matches(media)) return null;
    const ra = textRect(a) ?? a.getBoundingClientRect(), r = textRect(e), rb = textRect(b) ?? b.getBoundingClientRect(); if (!r) return null;
    const above = r.top - ra.bottom, below = rb.top - r.bottom;
    return ra.bottom <= r.top && below > 0 && above >= 0 && ownText(a) && below - above >= 12 && above < below * 0.75 ? { e, r, above, below } : null;
  }).filter(Boolean);
  if (crowded.length > 1) for (const { e, r, above, below } of crowded.slice(0, 6)) add('whitespace', 'warn', T(`The heading is ${Math.round(above)}px from the text above it but ${Math.round(below)}px from its own text, so it seems to belong to the block before`, `标题离上一段 ${Math.round(above)}px，离自己的正文却有 ${Math.round(below)}px，看起来像属于上一段`), e, r);
  for (const { e, lines } of texts) {
    if (!e.matches('h1, h2, h3, h4') || lines.length < 2 || e.children.length || layered(e)) continue;
    const last = lines.at(-1), widest = Math.max(...lines.map((l) => l.width ?? l.right - l.left)), w = last.right - last.left, t = e.innerText.trim(), z = P(S(e).fontSize);
    const cjk = /[\u3040-\u30ff\u3400-\u9fff]/.test(t);
    if (cjk ? w < z * 2.4 && widest > z * 6 : w < widest * 0.25) add('heading-wrap', 'warn', T('The last line of this heading holds almost nothing', '标题最后一行只剩一两个字'), e);
  }

  // 16 Safari on iPhone zooms in when a field with small text gets the focus, and doesn't zoom back out
  if (cfg.touch === 'phone') for (const e of controls) if (e.matches('textarea, select, input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit], [type=reset], [type=color], [type=file], [type=image])') && P(S(e).fontSize) < 15.9) add('input-zoom', 'warn', T(`Field text is ${Math.round(P(S(e).fontSize) * 10) / 10}px, so Safari on iPhone zooms the page when it gets the focus`, `输入框字号 ${Math.round(P(S(e).fontSize) * 10) / 10}px，iPhone 上的 Safari 会在聚焦时放大页面`), e);

  // 17 Dummy text that was never replaced
  for (const { e, r } of texts) if (/\blorem ipsum\b|\bdolor sit amet\b/i.test(e.textContent)) add('placeholder', 'warn', T('Dummy text was left in the page', '页面里还留着占位假文'), e, r);

  // 18 Habits of generated pages. No guideline forbids them, so they are notes, and each kind is reported once per page with its count
  {
    const note = (list, en, zh) => { if (list.length) add('template', 'warn', T(en, zh) + (list.length > 1 ? T(` (${list.length} places)`, `（共 ${list.length} 处）`) : ''), list[0]); };
    const html = all.filter((e) => !(e instanceof SVGElement) && !decor(e));
    const split = (v) => v.split(/,(?![^(]*\))/); // commas between layers, not those inside a color
    const hue = (c) => { const [r, g, b, a] = rgba(c), hi = Math.max(r, g, b), d = hi - Math.min(r, g, b); if (a < 0.1 || d < 60) return null; return Math.round(((hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60)); };
    const stops = (v) => (v.match(/(?:rgba?|hsla?|oklch|oklab|lch|lab|color)\([^()]*\)|#[\da-f]{3,8}\b/gi) ?? []);
    note(texts.map((t) => t.e).filter((e) => { const s = S(e); return s.backgroundClip === 'text' && s.backgroundImage.includes('gradient') && rgba(s.webkitTextFillColor)[3] < 0.1; }),
      'Text filled with a gradient. A solid color reads better and looks less like a template', '渐变色文字。纯色更易读，也没那么像模板');
    note(html.filter((e) => { const s = S(e), r = e.getBoundingClientRect(); if (s.backgroundClip === 'text' || !s.backgroundImage.includes('gradient') || r.width < 240 || r.height < 120) return false; const h = stops(s.backgroundImage).map(hue).filter((x) => x !== null); return h.length > 1 && h.every((x) => x >= 225 && x <= 335) && h.some((x) => x >= 250 && x <= 300); }),
      'A large gradient from blue or violet to purple or pink, the most common look of generated pages', '大面积蓝紫或粉紫渐变，这是生成页面最常见的样子');
    note(html.filter((e) => e !== document.activeElement && [S(e).boxShadow, S(e).textShadow].some((v) => v !== 'none' && split(v).some((one) => { const c = stops(one)[0], n = (one.replace(c ?? '', '').match(/-?[\d.]+px/g) ?? []).map(parseFloat); return c && !/inset/.test(one) && Math.abs(n[0]) < 1 && Math.abs(n[1]) < 1 && n[2] >= 12 && hue(c) !== null; }))),
      'A colored glow. Use a neutral shadow, and only for things that lie above the page', '彩色发光效果。改用中性阴影，而且只给浮在页面上的元素用');
    // A card groups content: an edge that can be seen, and more than one text inside
    const inside = (e) => texts.filter((t) => t.e !== e && e.contains(t.e));
    const cards = html.filter((e) => { if (e.matches('a, button, input, select, textarea, table, table *, pre, code, dialog, [role=dialog], nav, header, footer, main, form, fieldset, body') || controls.includes(e)) return false; const s = S(e), r = e.getBoundingClientRect(); return r.width >= 120 && r.height >= 64 && r.width < vw * 0.98 && distinct(e) && (s.boxShadow !== 'none' || P(s.borderTopLeftRadius) >= 4 || (P(s.borderTopWidth) && P(s.borderBottomWidth) && P(s.borderLeftWidth) && P(s.borderRightWidth))) && inside(e).length > 1; });
    note(cards.filter((e) => cards.filter((c) => c !== e && e.contains(c) && c.querySelector('h2, h3, h4, h5, h6')).length > 1),
      'Cards inside a card. Group with space and headings, and keep one layer of boxes', '卡片里又套卡片。用留白和标题分组，只保留一层框');
    const kicker = hs.filter((h) => h.seen).map((h) => { let p = h.e.previousElementSibling; while (p && !all.includes(p)) p = p.previousElementSibling; return [p, h]; }).filter(([p, h]) => {
      if (!p || p.children.length > 1 || p.matches('a, button, nav, time, [role=alert], [role=status]')) return false; const t = texts.find((x) => p.contains(x.e)); if (!t) return false;
      const s = S(t.e), z = P(s.fontSize), v = t.e.textContent.trim(), caps = /[a-z]{3}/i.test(v) && (s.textTransform === 'uppercase' || v === v.toUpperCase());
      const r = h.e.getBoundingClientRect(); return v.length <= 40 && z <= 14.5 && z < h.z * 0.75 && (caps || P(s.letterSpacing) > z * 0.05) && r.top - t.r.bottom < 32 && r.top >= t.r.bottom - 2;
    }).map(([p]) => p);
    if (kicker.length > 1) note(kicker, 'Small labels in capitals above the headings. Let the heading say it', '标题上方反复出现大写小标签。让标题自己说清楚');
    // Siblings of one kind in a row
    const rows = html.map((p) => [...p.children].filter((c) => html.includes(c))).filter((k) => k.length > 2 && k.length < 7 && k.every((c) => c.tagName === k[0].tagName && c.classList[0] === k[0].classList[0]));
    const first = (e) => { let c = e; while (c && !c.matches('svg, img') && !ownText(c)) { const n = [...c.children].find((x) => all.includes(x)); if (!n) break; c = n; } return c; };
    note(rows.filter((k) => k.every((c) => { const i = first(c), h = c.querySelector('h2, h3, h4, h5, h6'); if (!i || !h || i === h || h.contains(i) || !(i.matches('svg, img') || /^\p{Extended_Pictographic}/u.test(i.textContent.trim()))) return false; const r = i.getBoundingClientRect(); return r.width <= 80 && r.height <= 80 && r.bottom <= h.getBoundingClientRect().top + 2; })).map((k) => k[0].parentElement),
      'Every item in this group has an icon above its heading. Keep icons that help to tell the items apart', '这一组每项都是图标加标题。只保留有助于区分内容的图标');
    const metric = (c) => { const t = inside(c), big = t.filter((x) => P(S(x.e).fontSize) >= 20); return distinct(c) && t.length > 1 && t.length < 6 && big.length === 1 && /^[^\d\s]{0,3}\s?\d[\d.,:\s]*\s?\S{0,4}$/.test(big[0].e.textContent.trim()); };
    note(vw >= 1000 ? rows.filter((k) => { const r = k.map((c) => c.getBoundingClientRect()); return r[0].top + sy < 600 && r.every((x) => Math.abs(x.top - r[0].top) < 2 && Math.abs(x.width - r[0].width) < 2) && k.every(metric); }).map((k) => k[0].parentElement) : [],
      'A row of equal metric cards at the top. Make the number that matters most the largest, and say the rest in one line', '页面顶部是一排一样大的指标卡。放大最重要的那个数，其余并成一行');
  }
  return out;
}
