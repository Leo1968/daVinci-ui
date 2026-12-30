#!/usr/bin/env node
// 内容压测：把默认、空状态、加载、错误、最长内容、自定义区间、带清除按钮等状态各渲染一遍，
// 用 skill 里同一套 inspect 规则检查（溢出、裁切、重叠、对比度、点按区等），并截图到 design/review/stress-*.png。
// 用法：node scripts/stress.mjs        退出码：0 没有错误级发现，1 有。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const SKILL = process.env.DS_SKILL ?? fileURLToPath(new URL('../davinci-engine/',import.meta.url));
const { loadDesign, px } = await import(pathToFileURL(path.join(SKILL, 'scripts/lib/design.mjs')).href);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = loadDesign(path.join(root, 'DESIGN.md'));
const outDir = path.join(root, 'design/review');
const url = pathToFileURL(path.join(root, 'index.html')).href;

// 与 audit.mjs 相同的配置和检查函数
const inspectSrc = (() => { const s = fs.readFileSync(path.join(SKILL, 'scripts/lib/inspect.js'), 'utf8'); return s.slice(s.indexOf('(cfg)')).trim(); })();
const bpAt = (w) => D.breakpoints.filter((b) => b.from <= w).at(-1);
const cfgFor = (w, theme, touch) => ({
  lang: 'zh', dark: theme === 'dark', touch, target: px(D.components['touch-target']?.size ?? 44),
  margin: bpAt(w).margin, primary: D.colors[theme]?.primary ?? D.colors.light.primary, maxPrimary: 1,
  fontSizes: [...Object.values(D.typography).map((t) => px(t.fontSize)), ...(touch ? [16] : [])],
  spaces: [...new Set([0, ...Object.values(D.spacing), ...D.breakpoints.flatMap((b) => [b.margin, b.gutter]), ...Object.values(D.components).map((c) => px(c.padding ?? 0))])],
  radii: Object.values(D.rounded).map(px),
});
const run = (page, cfg) => page.evaluate(([src, c]) => (0, eval)(`(${src})`)(c), [inspectSrc, cfg]);
const settle = async (page) => { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(150); };

// 场景：name 唯一；hash 是打开时带的地址锚点；setup 在页面加载后操作
const pickLongest = () => {
  // 最长内容：商品件数最多、标题最长、金额最大、带备注和加急的订单各取一单，用订单号搜出来
  const score = (o) => o.items.length * 1000 + Math.max(...o.items.map((i) => i.title.length)) + (o.note ? 500 : 0) + (o.urgent ? 300 : 0);
  const list = window.ORDERS.slice().sort((a, b) => score(b) - score(a));
  return list[0].id;
};
const scenarios = [
  { name: 'default', hash: '' },
  { name: 'empty', hash: '', setup: async (p) => { await p.fill('#q', 'ZZZ不存在的订单号0000'); await p.waitForTimeout(400); } },
  { name: 'empty-status', hash: '', setup: async (p) => { const id = await p.$eval('#rows tr', (tr) => tr.dataset.id); await p.fill('#q', id); await p.waitForTimeout(400); await p.click('#tab-1'); } },
  { name: 'loading', hash: '#state=loading' },
  { name: 'error', hash: '#state=error' },
  { name: 'longest', hash: '', setup: async (p) => { await p.fill('#q', await p.evaluate(pickLongest)); await p.waitForTimeout(400); } },
  { name: 'longtitle', hash: '', setup: async (p) => { const id = await p.evaluate(() => { const len = (o) => Math.max(...o.items.map((i) => i.title.length)); return window.ORDERS.slice().sort((a, b) => len(b) - len(a))[0].id; }); await p.fill('#q', id); await p.waitForTimeout(400); } },
  { name: 'bigamount', hash: '', setup: async (p) => { const id = await p.evaluate(() => window.ORDERS.slice().sort((a, b) => b.amount - a.amount)[0].id); await p.fill('#q', id); await p.waitForTimeout(400); } },
  { name: 'custom', hash: '', setup: async (p) => { await p.selectOption('#range', 'custom'); await p.waitForTimeout(200); } },
  { name: 'withtext', hash: '', setup: async (p) => { await p.fill('#q', '张'); await p.waitForTimeout(400); } },
  { name: 'page100', hash: '', setup: async (p) => { await p.selectOption('#size', '100'); await p.waitForTimeout(400); } },
];
const viewports = [{ w: 1440, h: 900 }, { w: 834, h: 1112 }, { w: 390, h: 844 }];
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
let errors = 0, warnings = 0;
for (const sc of scenarios) {
  for (const vp of viewports) {
    for (const theme of (sc.name === 'default' || sc.name === 'empty' ? ['light', 'dark'] : ['light'])) {
      const touch = vp.w < 600 ? 'phone' : vp.w < 1100 ? 'tablet' : '';
      const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, colorScheme: theme, isMobile: !!touch, hasTouch: !!touch, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text() + m.location().url)) errs.push(m.text()); });
      await page.goto(url + sc.hash, { waitUntil: 'load' });
      if (sc.setup) await sc.setup(page);
      await page.evaluate(async (th) => { document.documentElement.dataset.theme = th; document.documentElement.classList.toggle('dark', th === 'dark'); await new Promise((r) => setTimeout(r, 100)); }, theme);
      await settle(page);
      const found = await run(page, cfgFor(vp.w, theme, touch));
      const pageScroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      for (const e of errs) found.push({ rule: 'runtime', level: 'error', msg: e, el: '' });
      if (pageScroll > 1) found.push({ rule: 'overflow', level: 'error', msg: `页面横向多出 ${pageScroll}px`, el: 'html' });
      const E = found.filter((f) => f.level === 'error'), W = found.filter((f) => f.level === 'warn');
      errors += E.length; warnings += W.length;
      const file = `stress-${sc.name}-${vp.w}-${theme}.png`;
      const fullPage = vp.w >= 1056 ? false : true;
      await page.screenshot({ path: path.join(outDir, file), fullPage });
      console.log(`[${sc.name} ${vp.w} ${theme}] 错误 ${E.length} 提醒 ${W.length}  → design/review/${file}`);
      for (const f of [...E, ...W]) console.log(`  ${f.level === 'error' ? '错误' : '提醒'} [${f.rule}] ${f.msg} — ${f.el || '整页'}`);
      await ctx.close();
    }
  }
}
await browser.close();
console.log(`\n合计：错误 ${errors}，提醒 ${warnings}`);
process.exit(errors ? 1 : 0);
