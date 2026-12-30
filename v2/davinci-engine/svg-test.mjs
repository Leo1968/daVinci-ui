import { chromium } from 'playwright';
import { readFileSync, globSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { loadDesign, px } from './scripts/lib/design.mjs';

const source = readFileSync(new URL('./scripts/lib/inspect.js', import.meta.url), 'utf8');
const inspect = eval('(' + source.slice(source.indexOf('(cfg)')) + ')');
const D = loadDesign('DESIGN.md');
function config(width, theme) {
  const touch = width < 600 ? 'phone' : width < 1100 ? 'tablet' : '';
  return {
    lang: 'zh', dark: theme === 'dark', touch, target: px(D.components['touch-target']?.size ?? 44),
    margin: D.breakpoints.filter(b => b.from <= width).at(-1).margin,
    primary: D.colors[theme]?.primary ?? D.colors.light.primary, maxPrimary: 1,
    fontSizes: [...Object.values(D.typography).map(t => px(t.fontSize)), ...(touch ? [16] : [])],
    spaces: [...new Set([0, ...Object.values(D.spacing), ...D.breakpoints.flatMap(b => [b.margin, b.gutter]), ...Object.values(D.components).map(c => px(c.padding ?? 0))])],
    radii: Object.values(D.rounded).map(px),
  };
}
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const svg = content => `<svg viewBox="0 0 200 120" width="400" height="240">
    <g transform="translate(10 10)" font-family="Arial" font-size="28" fill="white">${content}</g></svg>`;
  const panel = '<rect width="160" height="90" fill="black"/>';
  const text = '<text x="10" y="36">ABC<tspan x="85" font-size="14">unit</tspan></text>';
  const checks = [
    ['scaled adjacent lines', svg(panel + text + '<text x="10" y="61">ABC</text>'), []],
    ['transformed path', svg('<path transform="translate(5 0)" fill="black" d="M0 0H140V60H0Z"/>' + text), []],
    ['low contrast over rect', svg(panel + text.replace('<text ', '<text fill="#222" ')), ['contrast:error','contrast:error']],
    ['overlap', svg(panel + text + '<text x="10" y="33">ABC</text>'), ['overlap:error']],
    ['tspan collision', svg(panel + text.replace('x="85"', 'x="10"')), ['overlap:error']],
    ['gradient', svg('<defs><linearGradient id="g"><stop stop-color="black"/></linearGradient></defs>' +
      panel.replace('black','url(#g)') + text), ['contrast:warn','contrast:warn']],
    ['nonrectangular shape misses text', svg('<circle cx="100" cy="100" r="100" fill="black"/><text x="1" y="21">I</text>'), ['contrast:error']],
    ['HTML', '<div style="position:absolute;color:#eee">Check</div><div style="position:absolute">Check</div>', ['contrast:error','overlap:error']],
  ];
  for (const [label, html, expected] of checks) {
    await page.setContent('<!doctype html><body style="background:white">' + html);
    const issues = await page.evaluate(inspect, config(1280, 'light'));
    const hits = issues.filter(i => ['contrast','overlap'].includes(i.rule));
    assert.deepEqual(hits.map(i => i.rule + ':' + i.level).sort(), expected, label + JSON.stringify(hits));
    console.log('PASS', label);
  }
  const [file] = globSync('validation-c/evidence/landing-1/bc*/vault/*/source/index.html');
  assert(file, 'Missing C landing fixture');
  for (const [width, height] of [[1440,900],[834,1112],[390,844]]) for (const theme of ['light','dark']) {
    await page.setViewportSize({width,height});
    await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
    await page.goto(pathToFileURL(file).href);
    await page.evaluate(async theme => {
      document.documentElement.dataset.theme = theme;
      document.documentElement.classList.toggle('dark', theme === 'dark');
      await document.fonts.ready;
    }, theme);
    assert.equal(await page.locator('svg .screen text').count(), 2);
    const issues = await page.evaluate(inspect, config(width, theme));
    assert.deepEqual(issues.filter(i => ['contrast','overlap'].includes(i.rule)), []);
    console.log('PASS', width, theme, 'contrast/overlap=0');
  }
} finally {
  await browser.close();
}
