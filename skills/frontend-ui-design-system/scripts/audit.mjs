#!/usr/bin/env node
// 渲染页面，在桌面 / 平板 / 手机 × 明暗主题下截图并自动检查。
// 用法：node audit.mjs <文件或 URL>... [--design DESIGN.md] [--out design/review] [--themes light,dark]
//       [--viewports desktop=1440x900,tablet=834x1112,phone=390x844] [--wait 选择器] [--storage state.json]
//       [--ignore 规则,规则] [--max-primary 1]
// 退出码：0 无错误；1 有错误；2 环境或参数问题。
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findDesign, loadDesign, px, checkPairs } from './lib/design.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = {}; const targets = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i]; else targets.push(argv[i]);
const die = (m) => { console.error(m); process.exit(2); };
if (!targets.length) die('用法：node audit.mjs <文件或 URL>... [--design DESIGN.md] [--out design/review]');

async function loadPlaywright() {
  const roots = [process.cwd(), here];
  try { roots.push(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() + '/x'); } catch {}
  for (const r of roots) for (const n of ['playwright', 'playwright-core', '@playwright/test']) {
    try { const m = createRequire(path.join(r, 'x.js'))(n); if (m.chromium) return m; } catch {}
  }
  die('没有找到 Playwright。在项目里运行：npm i -D playwright@1.66.1 && node node_modules/playwright/cli.js install chromium');
}
async function launch(pw) {
  for (const o of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) { try { return await pw.chromium.launch(o); } catch (e) { launch.err = e; } }
  die(`浏览器启动失败。在项目里运行：node node_modules/playwright/cli.js install chromium\n${String(launch.err?.message).split('\n')[0]}`);
}

const designFile = opt.design ?? findDesign();
if (!designFile) die('找不到 DESIGN.md。先运行 init.mjs。');
let D; try { D = loadDesign(designFile); } catch (e) { die(e.message); }
const outDir = path.resolve(opt.out ?? path.join(path.dirname(path.resolve(designFile)), 'design/review'));
fs.mkdirSync(outDir, { recursive: true });
// 只清掉上一轮自己生成的文件，不动目录里的其他内容
for (const f of fs.readdirSync(outDir)) if (/^sheet-.+\.png$|-(light|dark)(-marked)?\.png$|^report\.(json|md)$/.test(f)) fs.rmSync(path.join(outDir, f));
const themes = (opt.themes ?? (D.colors.dark ? 'light,dark' : 'light')).split(',');
const viewports = (opt.viewports ?? 'desktop=1440x900,tablet=834x1112,phone=390x844').split(',').map((v) => { const [, n, w, h] = v.match(/^(\w+)=(\d+)x(\d+)$/) ?? die(`视口格式不对：${v}`); return { name: n, width: +w, height: +h, touch: +w < 600 ? 'phone' : +w < 1100 ? 'tablet' : '' }; });
const ignore = new Set((opt.ignore ?? '').split(',').filter(Boolean));
const inspect = (() => { const s = fs.readFileSync(path.join(here, 'lib/inspect.js'), 'utf8'); return s.slice(s.indexOf('(cfg)')).trim(); })();

const bpAt = (w) => D.breakpoints.filter((b) => b.from <= w).at(-1);
const cfgFor = (w, theme, touch) => ({
  dark: theme === 'dark', touch, target: px(D.components['touch-target']?.size ?? 44),
  margin: bpAt(w).margin, primary: D.colors[theme]?.primary ?? D.colors.light.primary, maxPrimary: +(opt['max-primary'] ?? 1),
  fontSizes: [...Object.values(D.typography).map((t) => px(t.fontSize)), ...(touch ? [16] : [])],
  spaces: [...new Set([0, ...Object.values(D.spacing), ...D.breakpoints.flatMap((b) => [b.margin, b.gutter]), ...Object.values(D.components).map((c) => px(c.padding ?? 0))])],
  radii: Object.values(D.rounded).map(px),
});
const HINT = {
  overflow: '给网格子项 min-width:0；宽表格放进 overflow-x:auto 的容器或在窄屏改成列表；固定宽度改成 max-width。',
  clip: '去掉固定高度，允许换行；确实要截断时用省略号并在 title 或 aria-label 给出全文。',
  spill: '容器改用 min-height 和 padding 撑开；长词加 overflow-wrap:anywhere。',
  tight: '给容器补 --ds-space-inset 内边距。',
  contrast: '换成 on-* 文字色；不要在 muted 或透明度上再减淡。',
  'type-scale': '用 --ds-text-* 角色，不写自定字号。',
  'page-margin': '页面容器用 padding-inline: var(--ds-margin)。',
  measure: '长段落用 .ds-reading（限制行宽，行高已放宽）。',
  overlap: '改用 grid/flex 排版，去掉绝对定位或负边距；图表标签错开或减少。',
  target: '触屏下把控件高度提到 touch-target，或用 .ds-btn 的伪元素扩大点按区域。',
  'hidden-scroll': '窄屏只留关键列，其余并进同一格的第二行或详情；不要让状态、操作这类关键列被藏住。',
  'nav-lost': '窄屏加菜单按钮（带 aria-expanded）或底部导航。',
  align: '让同组元素共用一个 grid，不用逐个 margin 调位置；同排容器用 align-items:stretch。',
  'space-scale': '换成最近的 --ds-space-*。',
  radius: '换成 --ds-radius-control / card / overlay。',
  hierarchy: '每页一个 h1，字号随标题级别递减；只留一个主按钮，其余改次要或文字按钮。',
  whitespace: '让容器按内容收缩，或把内容分到相邻列；组内间距小于组间间距。',
  broken: '检查资源路径与网络。', a11y: '补 alt、label 或 aria-label。',
  focus: '不要写 outline:none；用 :focus-visible 保留 2px 焦点环。', runtime: '看浏览器控制台里的报错。',
  viewport: '在 <head> 加 <meta name="viewport" content="width=device-width, initial-scale=1">。',
};

const findings = []; const navSeen = new Map();
const pw = await loadPlaywright();
const browser = await launch(pw);
const slugs = new Map();
const slug = (t) => { if (slugs.has(t)) return slugs.get(t); let s = (/^https?:/.test(t) ? new URL(t).pathname + new URL(t).search : path.basename(t).replace(/\.html?$/, '')).replace(/[^\w\u4e00-\u9fff]+/g, '-').replace(/^-|-$/g, '') || 'home'; while ([...slugs.values()].includes(s)) s += '-2'; slugs.set(t, s); return s; };
const toUrl = (t) => (/^https?:/.test(t) ? t : fs.existsSync(t) ? pathToFileURL(path.resolve(t)).href : die(`文件不存在：${t}`));

async function open(t, vp, theme) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: theme, isMobile: !!vp.touch, hasTouch: !!vp.touch, reducedMotion: 'reduce', ...(opt.storage ? { storageState: opt.storage } : {}) });
  const page = await ctx.newPage(); const errs = new Set();
  page.on('pageerror', (e) => errs.add(`脚本报错：${e.message.split('\n')[0]}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text() + m.location().url)) errs.add(`控制台报错：${m.text().slice(0, 140)}`); });
  try { await page.goto(toUrl(t), { waitUntil: 'load', timeout: 30000 }); } catch (e) { await browser.close(); die(`打不开 ${t}：${e.message.split('\n')[0]}`); }
  await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
  if (opt.wait) await page.waitForSelector(opt.wait, { timeout: 15000 }).catch(() => errs.add(`等不到 ${opt.wait}`));
  await page.evaluate(async (th) => {
    document.documentElement.dataset.theme = th; document.documentElement.classList.toggle('dark', th === 'dark');
    for (let y = 0; y < Math.min(document.body.scrollHeight, 20000); y += innerHeight) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 20)); }
    scrollTo(0, 0); await document.fonts.ready; await new Promise((r) => setTimeout(r, 120));
  }, theme);
  return { ctx, page, errs };
}
const run = (page, cfg) => page.evaluate(([src, c]) => (0, eval)(`(${src})`)(c), [inspect, cfg]);

for (const t of targets) {
  const id = slug(t); const shots = {};
  for (const theme of themes) for (const vp of viewports) {
    const { ctx, page, errs } = await open(t, vp, theme);
    const where = { page: id, viewport: vp.name, theme };
    const real = await page.evaluate(() => document.documentElement.clientWidth);
    if (Math.abs(real - vp.width) > 20) findings.push({ rule: 'viewport', level: 'error', msg: `页面按 ${real}px 排版，没有适配 ${vp.width}px 视口`, el: 'head', ...where });
    const list = (await run(page, cfgFor(vp.width, theme, vp.touch))).filter((f) => !ignore.has(f.rule));
    // 桌面有导航、窄屏没有，也没有菜单按钮
    const nav = await page.evaluate(() => { const v = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().width > 2; return { links: [...document.querySelectorAll('nav a, [role=navigation] a')].filter(v).length, menu: [...document.querySelectorAll('[aria-expanded], [aria-haspopup], [popovertarget], summary')].some(v) }; });
    if (!vp.touch) navSeen.set(id, nav.links); else if ((navSeen.get(id) ?? 0) > 1 && !nav.links && !nav.menu) list.push({ rule: 'nav-lost', level: 'error', msg: `桌面有 ${navSeen.get(id)} 个导航入口，这里一个都没有，也没有菜单按钮`, el: 'nav' });
    for (const e of errs) list.push({ rule: 'runtime', level: 'error', msg: e, el: '' });
    if (!vp.touch && theme === themes[0]) {
      const seen = new Set();
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press('Tab');
        const r = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1) || s.boxShadow !== 'none'; const b = e.getBoundingClientRect(); return { ring, el: `${e.tagName.toLowerCase()}「${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 14)}」`, rect: { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height } }; });
        if (r && !r.ring && !seen.has(r.el)) { seen.add(r.el); list.push({ rule: 'focus', level: 'error', msg: '键盘聚焦时看不到焦点样式', el: r.el, rect: r.rect }); }
      }
      await page.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); });
    }
    findings.push(...list.map((f) => ({ ...f, ...where })));
    const base = `${id}-${vp.name}-${theme}`;
    const H = Math.min(await page.evaluate(() => document.documentElement.scrollHeight), 7000);
    const clip = { x: 0, y: 0, width: vp.width, height: H };
    await page.screenshot({ path: path.join(outDir, `${base}.png`), fullPage: true, clip });
    (shots[theme] ??= []).push({ file: `${base}.png`, w: vp.width, h: H, name: vp.name });
    const marks = list.filter((f) => f.rect);
    if (marks.length) {
      await page.evaluate((ms) => { for (const [i, m] of ms.entries()) { const d = document.createElement('div'); const c = m.level === 'error' ? '#e00' : '#d08700'; d.style.cssText = `all:initial;position:absolute;z-index:2147483647;pointer-events:none;left:${m.rect.x - 2}px;top:${m.rect.y - 2}px;width:${m.rect.w + 4}px;height:${m.rect.h + 4}px;outline:2px solid ${c}`; const n = document.createElement('span'); n.textContent = `${i + 1} ${m.rule}`; n.style.cssText = `all:initial;position:absolute;left:0;top:-15px;font:11px/14px sans-serif;background:${c};color:#fff;padding:0 3px;white-space:nowrap`; d.append(n); document.body.append(d); } }, marks.slice(0, 40));
      await page.screenshot({ path: path.join(outDir, `${base}-marked.png`), fullPage: true, clip });
    }
    await ctx.close();
  }
  // 断点两侧与 320px 只查溢出
  const widths = [...new Set([320, ...D.breakpoints.slice(1).flatMap((b) => [b.from - 1, b.from])])];
  const { ctx, page } = await open(t, { width: 320, height: 800, touch: '' }, themes[0]);
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(60);
    for (const f of await run(page, { ...cfgFor(w, themes[0], ''), sweep: true })) if (!ignore.has(f.rule)) findings.push({ ...f, page: id, viewport: `${w}px`, theme: themes[0] });
  }
  await ctx.close();
  // 拼图：一张图看完三个视口
  for (const [theme, list] of Object.entries(shots)) {
    const colW = { desktop: 860, tablet: 440, phone: 240 };
    const c = await browser.newContext({ viewport: { width: 1640, height: 900 } }); const p = await c.newPage();
    const cells = list.map((s) => { const w = colW[s.name] ?? 400; return `<figure style="margin:0;width:${w}px"><figcaption style="font:12px sans-serif;color:#444;margin-bottom:6px">${s.name} ${s.w}px</figcaption><div style="max-height:1500px;overflow:hidden;border:1px solid #bbb"><img style="width:100%;display:block" src="data:image/png;base64,${fs.readFileSync(path.join(outDir, s.file)).toString('base64')}"></div></figure>`; }).join('');
    await p.setContent(`<body style="margin:0;padding:16px;background:#ddd;display:inline-flex;gap:16px;align-items:flex-start">${cells}</body>`);
    await p.waitForTimeout(100);
    const b = await p.locator('body').boundingBox();
    await p.screenshot({ path: path.join(outDir, `sheet-${id}-${theme}.png`), fullPage: true, clip: { x: 0, y: 0, width: Math.min(1640, b.width), height: b.height } });
    await c.close();
  }
}
const fam = D.typography.body.fontFamily;
const c = await browser.newContext(); const p = await c.newPage();
const hasFont = await p.evaluate((f) => { const m = (ff) => { const s = document.createElement('span'); s.style.cssText = `font:40px ${ff};position:absolute`; s.textContent = 'mmmMWil10'; document.body.append(s); return s.offsetWidth; }; return m(`"${f}", monospace`) !== m('monospace'); }, fam);
await browser.close();
for (const x of checkPairs(D)) if (x.kind === 'text') findings.push({ rule: 'contrast', level: 'error', msg: `DESIGN.md ${x.mode} ${x.pair} 只有 ${x.ratio}:1`, el: 'DESIGN.md', page: '-', viewport: '-', theme: x.mode });

// 合并同一元素在多个视口、主题下的同一问题
const groups = new Map();
for (const f of findings) { const k = [f.page, f.rule, f.level, f.el, f.msg.replace(/-?\d+(\.\d+)?/g, '#')].join('|'); const g = groups.get(k) ?? groups.set(k, { ...f, at: new Set() }).get(k); g.at.add(`${f.viewport}/${f.theme}`); }
const gs = [...groups.values()].sort((a, b) => (a.level === b.level ? a.rule.localeCompare(b.rule) : a.level === 'error' ? -1 : 1));
const E = gs.filter((g) => g.level === 'error'), W = gs.filter((g) => g.level === 'warn');
const line = (g) => `- [${g.rule}] ${g.msg} — ${g.el || '整页'}（${[...g.at].slice(0, 3).join('，')}${g.at.size > 3 ? ` 等 ${g.at.size} 处` : ''}）`;
const sum = `错误 ${E.length}，提醒 ${W.length}；${targets.length} 个页面 × ${viewports.length} 个视口 × ${themes.length} 个主题`;
const rel = path.relative(process.cwd(), outDir) || '.';
const notes = [hasFont ? '' : `本机没有安装 ${fam}，截图用的是后备字体，字宽可能与线上不同。`, ignore.size ? `已跳过规则：${[...ignore].join('、')}` : ''].filter(Boolean);
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify({ design: path.basename(designFile), errors: E.length, warnings: W.length, findings: gs.map((g) => ({ ...g, at: [...g.at] })) }, null, 1));
fs.writeFileSync(path.join(outDir, 'report.md'), `# 视觉检查报告\n\n${sum}\n\n${notes.map((n) => `> ${n}\n`).join('')}\n## 错误\n\n${E.map(line).join('\n') || '无'}\n\n## 提醒\n\n${W.map(line).join('\n') || '无'}\n\n## 修法\n\n${[...new Set(gs.map((g) => g.rule))].map((r) => `- ${r}：${HINT[r] ?? ''}`).join('\n') || '无'}\n`);
console.log(sum); notes.forEach((n) => console.log(n));
for (const [l, max] of [[E, 25], [W, 12]]) { l.slice(0, max).forEach((g) => console.log(`${g.level === 'error' ? '错误' : '提醒'} ${line(g).slice(2)}`)); if (l.length > max) console.log(`  另有 ${l.length - max} 条，见 ${rel}/report.md`); }
if (gs.length) { console.log('修法：'); for (const r of new Set(gs.map((g) => g.rule))) console.log(`  ${r}：${HINT[r] ?? ''}`); }
console.log(`看图：${[...slugs.values()].flatMap((s) => themes.map((t) => `${rel}/sheet-${s}-${t}.png`)).join('  ')}${gs.length ? `\n标注图：${rel}/*-marked.png` : ''}`);
process.exit(E.length ? 1 : 0);
