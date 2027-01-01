// Faults that one still picture of a page can't show: text that never appears, and controls that push their neighbors when the mouse is over them.
// Both functions take a Playwright page and return plain data. audit.mjs turns it into findings.

/**
 * Text that takes up space but stays at opacity 0, mostly because an entrance animation never ran. Scrolls to each place and
 * waits there, so that content which appears in its own time is not reported. Returns [{ el, rect }], one per hidden block.
 */
export const neverShown = (page) => page.evaluate(async () => {
  const S = getComputedStyle, wait = (ms) => new Promise((r) => setTimeout(r, ms)), x0 = scrollX, y0 = scrollY;
  const up = (e) => { const a = []; for (let p = e; p && p !== document.body && p !== document.documentElement; p = p.parentElement) a.push(p); return a; };
  const clear = (e) => up(e).some((p) => parseFloat(S(p).opacity) < 0.02);
  // Text on controls doesn't count: buttons that appear when the mouse is over a row are common, and a keyboard can reach them
  const words = (e) => {
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let t = '';
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.data.trim() && !n.parentElement.closest('a, button, select, textarea, label, [role=button], script, style, template, noscript, svg') && n.parentElement.checkVisibility({ visibilityProperty: true })) t += `${n.data.trim()} `;
    return t.trim();
  };
  const enough = (t) => t.length >= 20 || (t.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g) || []).length >= 8;
  // Closed accordions and slides beside the current one are cut off by a container
  const cut = (e, r) => up(e.parentElement).some((p) => { const s = S(p), b = p.getBoundingClientRect(); return (s.overflowX !== 'visible' && (r.left >= b.right - 1 || r.right <= b.left + 1)) || (s.overflowY !== 'visible' && (r.top >= b.bottom - 1 || r.bottom <= b.top + 1)); });
  const list = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (e instanceof SVGElement || parseFloat(S(e).opacity) >= 0.02 || list.some((p) => p.contains(e))) continue;
    // Layers outside the normal flow, such as tooltips and menus, leave no gap in the page while they are closed
    if (e.closest('[aria-hidden=true], [inert], [data-audit-ignore]') || up(e).some((p) => /absolute|fixed/.test(S(p).position))) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 80 || r.height < 16 || r.right + scrollX <= 0 || r.bottom + scrollY <= 0 || cut(e, r) || !enough(words(e))) continue;
    list.push(e);
  }
  const go = (e) => { const r = e.getBoundingClientRect(); scrollTo({ left: x0, top: scrollY + r.top - Math.max(0, (innerHeight - r.height) / 2), behavior: 'instant' }); };
  const back = () => scrollTo({ left: x0, top: y0, behavior: 'instant' });
  if (!list.length) return [];
  for (const e of list.slice(0, 60)) { go(e); await wait(60); }
  await wait(900);
  // Some pages hide a block again when it leaves the screen, so look at what is left once more, one screen at a time
  const left = list.filter(clear), hidden = [];
  for (let n = 0; left.length && n < 5; n++) {
    go(left[0]); await wait(900);
    const near = left.filter((e, i) => { const r = e.getBoundingClientRect(); return !i || (r.top >= 0 && r.bottom <= innerHeight); });
    for (const e of near) {
      left.splice(left.indexOf(e), 1); if (!clear(e)) continue;
      // Slides and tabs that fade lie on top of each other, and another one shows in this place
      const r = e.getBoundingClientRect(), other = document.elementsFromPoint(r.left + r.width / 2, Math.min(Math.max(r.top + r.height / 2, 1), innerHeight - 1)).some((p) => !p.contains(e) && !e.contains(p) && !clear(p) && (p.textContent.trim() || p.matches('img, video, canvas')));
      if (!other) hidden.push(e);
    }
  }
  back(); await wait(50);
  const one = (n) => n.tagName.toLowerCase() + (n.id ? `#${n.id}` : [...n.classList].slice(0, 2).map((c) => `.${c}`).join(''));
  return hidden.map((e) => { const r = e.getBoundingClientRect(); return { el: `${one(e)} "${words(e).slice(0, 18)}"`, rect: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } }; });
});

/**
 * Controls that grow under the mouse and push what is around them. Tries one control of each kind, 16 at most.
 * Returns [{ el, px, rect }]. A menu that opens may move things too, so a control only counts if its own box changes size.
 */
export async function hoverShifts(page) {
  // Without transitions, the final size is there at once
  const kit = await page.evaluateHandle(() => {
    const sheet = new CSSStyleSheet(); sheet.replaceSync('*, *::before, *::after { transition: none !important; }');
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    const kinds = new Map();
    for (const e of document.querySelectorAll('a[href], button, [role=button], [role=tab], summary, input:not([type=hidden]), select')) {
      if (e.matches(':disabled') || e.closest('[data-audit-ignore], [aria-hidden=true], [inert]') || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue;
      const kind = [e.tagName, e.className, e.parentElement?.tagName, e.parentElement?.className].join('|'); if (!kinds.has(kind)) kinds.set(kind, e);
    }
    return { sheet, list: [...kinds.values()].slice(0, 16), x: scrollX, y: scrollY };
  });
  const count = await kit.evaluate((k) => k.list.length), found = [];
  for (let i = 0; i < count; i++) {
    await page.mouse.move(-1, -1);
    const at = await kit.evaluate((k, n) => {
      const e = k.list[n], b = e.getBoundingClientRect(); scrollTo({ left: k.x, top: scrollY + b.top + b.height / 2 - innerHeight / 2, behavior: 'instant' });
      const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);
      if (!h || !(h === e || e.contains(h))) return null; // covered, or an inline link whose center lies between two lines
      k.near = []; for (let p = e, d = 0; p && p !== document.body && d < 4; p = p.parentElement, d++) for (const s of p.parentElement?.children ?? []) if (s !== p && s.getClientRects().length) k.near.push([s, s.getBoundingClientRect()]);
      k.size = [e.offsetWidth, e.offsetHeight]; return { x, y };
    }, i);
    if (!at) continue;
    await page.mouse.move(at.x, at.y);
    const hit = await kit.evaluate(async (k, n) => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const e = k.list[n]; if (!e.matches(':hover') || (Math.abs(e.offsetWidth - k.size[0]) < 1 && Math.abs(e.offsetHeight - k.size[1]) < 1)) return null;
      const px = Math.max(0, ...k.near.map(([s, a]) => { const b = s.getBoundingClientRect(); return b.width ? Math.max(Math.abs(b.left - a.left), Math.abs(b.top - a.top)) : 0; }));
      if (px < 1) return null;
      const r = e.getBoundingClientRect(), one = e.tagName.toLowerCase() + [...e.classList].slice(0, 2).map((c) => `.${c}`).join('');
      return { el: `${one} "${(e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 18)}"`, px: Math.round(px), rect: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } };
    }, i);
    if (hit) found.push(hit);
  }
  await page.mouse.move(-1, -1);
  await kit.evaluate((k) => { document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== k.sheet); scrollTo({ left: k.x, top: k.y, behavior: 'instant' }); });
  await kit.dispose();
  return found;
}
