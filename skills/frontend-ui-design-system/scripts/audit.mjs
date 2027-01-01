#!/usr/bin/env node
// Renders pages at desktop, tablet and phone widths in light and dark, takes screenshots and checks them.
// Usage: node audit.mjs <file or URL>... [--design DESIGN.md] [--out design/review] [--themes light,dark]
//       [--viewports desktop=1440x900,tablet=834x1112,phone=390x844] [--wait selector] [--storage state.json]
//       [--ignore rule,rule] [--max-primary 1]
// Or: node audit.mjs check <file or URL>... scores any page, with no DESIGN.md needed. See lib/check.mjs
// Exit codes: 0 no errors, 1 errors found, 2 bad environment or arguments.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { lang, T } from './lib/lang.mjs';
import { findDesign, loadDesign, px, checkPairs } from './lib/design.mjs';
import { USAGE, badOption, baseline, hints, isLocal, isWall, look, normalize, places, report } from './lib/check.mjs';
import { hoverShifts, neverShown } from './lib/states.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const check = argv[0] === 'check' && !!argv.shift();
const progressEnd = () => { if (check && process.stderr.isTTY) process.stderr.write('\r\x1b[K'); }; // removes the progress line
if (check && (!argv.length || argv.includes('--help') || argv.includes('-h'))) { console.log(USAGE); process.exit(argv.length ? 0 : 2); }
const opt = {}; const targets = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i]; else targets.push(argv[i]);
const die = (m) => { progressEnd(); console.error(m); process.exit(2); };
if (check) {
  const bad = badOption(opt); if (bad) die(bad);
  targets.forEach((t, i) => { targets[i] = normalize(t); });
  for (const t of targets) {
    if (fs.statSync(t, { throwIfNoEntry: false })?.isDirectory()) die(T(`${t} is a folder. Name an HTML file or a URL`, `${t} 是目录，请给出 HTML 文件或网址`));
    if (!/^https?:/i.test(t) && !fs.existsSync(t)) die(T(`File not found: ${t}`, `文件不存在：${t}`)); // before any page is opened
  }
}
if (!targets.length) die(T('Usage: node audit.mjs <file or URL>... [--design DESIGN.md] [--out design/review] [--lang en|zh]', 'Usage: node audit.mjs <file or URL>... [--design DESIGN.md] [--out design/review]'));

// A check takes a while, so say what is going on. This goes to stderr, which keeps the result clean when it is piped
let named;
const progress = (t, step, of) => {
  if (!check) return;
  const m = T(`Checking ${t}`, `正在检查 ${t}`);
  if (process.stderr.isTTY) process.stderr.write(`\r\x1b[K${`${m} (${step + 1}/${of})`.slice(0, (process.stderr.columns || 80) - 1)}`);
  else if (named !== t) process.stderr.write(`${m}\n`);
  named = t;
};

async function loadPlaywright() {
  const roots = check ? [here, process.cwd()] : [process.cwd(), here]; // npx installs the version that check was tested with
  try { roots.push(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() + '/x'); } catch {}
  for (const r of roots) for (const n of ['playwright', 'playwright-core', '@playwright/test']) {
    try { const m = createRequire(path.join(r, 'x.js'))(n); if (m.chromium) return m; } catch {}
  }
  if (check) die(T('Playwright not found. Use Node.js 20 or later with npx, or run: npm i -D playwright@1.66.1', '没有找到 Playwright。请用 Node.js 20 或更新版本运行 npx，或先运行：npm i -D playwright@1.66.1'));
  die(T('Playwright not found. In your project, run: npm i -D playwright@1.66.1 && node node_modules/playwright/cli.js install chromium', '没有找到 Playwright。在项目里运行：npm i -D playwright@1.66.1 && node node_modules/playwright/cli.js install chromium'));
}
async function launch(pw) {
  for (const o of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) { try { return await pw.chromium.launch(o); } catch (e) { launch.err = e; } }
  if (check) die(T(`No browser could be started. Install Google Chrome or Microsoft Edge, or run: npx playwright-core@1.66.1 install chromium\n${String(launch.err?.message).split('\n')[0]}`, `没有能启动的浏览器。请安装 Google Chrome 或 Microsoft Edge，或运行：npx playwright-core@1.66.1 install chromium\n${String(launch.err?.message).split('\n')[0]}`));
  die(T(`The browser did not start. In your project, run: node node_modules/playwright/cli.js install chromium\n${String(launch.err?.message).split('\n')[0]}`, `浏览器启动失败。在项目里运行：node node_modules/playwright/cli.js install chromium\n${String(launch.err?.message).split('\n')[0]}`));
}

const designFile = check ? null : opt.design ?? findDesign();
if (!check && !designFile) die(T('DESIGN.md not found. Run init.mjs first.', '找不到 DESIGN.md。先运行 init.mjs。'));
let D; try { D = check ? baseline(opt, targets) : loadDesign(designFile); } catch (e) { die(e.message); }
const outDir = path.resolve(opt.out ?? (check ? 'davinci-check' : path.join(path.dirname(path.resolve(designFile)), 'design/review')));
fs.mkdirSync(outDir, { recursive: true });
// Delete only files from the previous run and leave everything else in the folder
for (const f of fs.readdirSync(outDir)) if (/^sheet-.+\.png$|-(light|dark)(-marked)?\.png$|^report\.(json|md)$/.test(f)) fs.rmSync(path.join(outDir, f));
const themes = (opt.themes ?? (D.colors.dark ? 'light,dark' : 'light')).split(',');
const viewports = (opt.viewports ?? 'desktop=1440x900,tablet=834x1112,phone=390x844').split(',').map((v) => { const [, n, w, h] = v.match(/^(\w+)=(\d+)x(\d+)$/) ?? die(T(`Bad viewport format: ${v}`, `视口格式不对：${v}`)); return { name: n, width: +w, height: +h, touch: +w < 600 ? 'phone' : +w < 1100 ? 'tablet' : '' }; });
const ignore = new Set((opt.ignore ?? '').split(',').filter(Boolean));
const inspect = (() => { const s = fs.readFileSync(path.join(here, 'lib/inspect.js'), 'utf8'); return s.slice(s.indexOf('(cfg)')).trim(); })();

const bpAt = (w) => D.breakpoints.filter((b) => b.from <= w).at(-1);
const cfgFor = (w, theme, touch) => ({
  lang, dark: theme === 'dark', touch, target: px(D.components['touch-target']?.size ?? 44),
  margin: bpAt(w).margin, primary: D.colors[theme]?.primary ?? D.colors.light.primary, maxPrimary: D.official ? Infinity : +(opt['max-primary'] ?? 1), // the four systems don't know the page's primary color
  fontSizes: [...Object.values(D.typography).map((t) => px(t.fontSize)), ...(touch ? [16] : [])],
  spaces: [...new Set([0, ...Object.values(D.spacing), ...D.breakpoints.flatMap((b) => [b.margin, b.gutter]), ...Object.values(D.components).map((c) => px(c.padding ?? 0))])],
  radii: Object.values(D.rounded).map(px),
});
const HINT = {
  overflow: T('Give grid items min-width:0. Put wide tables in an overflow-x:auto container, or turn them into lists on narrow screens. Replace fixed widths with max-width.', '给网格子项 min-width:0；宽表格放进 overflow-x:auto 的容器或在窄屏改成列表；固定宽度改成 max-width。'),
  clip: T('Remove fixed heights and allow wrapping. If you must truncate, use an ellipsis and give the full text in title or aria-label.', '去掉固定高度，允许换行；确实要截断时用省略号并在 title 或 aria-label 给出全文。'),
  spill: T('Size the container with min-height and padding. Add overflow-wrap:anywhere for long words.', '容器改用 min-height 和 padding 撑开；长词加 overflow-wrap:anywhere。'),
  tight: T('Add --ds-space-inset padding to the container.', '给容器补 --ds-space-inset 内边距。'),
  contrast: T('Use an on-* text color. Do not lighten muted text further or with opacity.', '换成 on-* 文字色；不要在 muted 或透明度上再减淡。'),
  'type-scale': T('Use a --ds-text-* role instead of a custom size.', '用 --ds-text-* 角色，不写自定字号。'),
  'page-margin': T('Give the page container padding-inline: var(--ds-margin).', '页面容器用 padding-inline: var(--ds-margin)。'),
  measure: T('Use .ds-reading for long text. It limits line length and has looser leading.', '长段落用 .ds-reading（限制行宽，行高已放宽）。'),
  'number-wrap': T('Add white-space:nowrap to the number, then give it more room or a smaller size on narrow screens.', '给数字加 white-space:nowrap，窄屏上再给它更多宽度或换小一号字。'),
  overlap: T('Lay out with grid or flex, without absolute positioning or negative margins. Stagger or thin out chart labels.', '改用 grid/flex 排版，去掉绝对定位或负边距；图表标签错开或减少。'),
  target: T('On touch screens, raise the control height to touch-target, or enlarge the hit area with the .ds-btn pseudo-element.', '触屏下把控件高度提到 touch-target，或用 .ds-btn 的伪元素扩大点按区域。'),
  'table-align': T('Right-align amounts and their column header. In top-aligned rows, give buttons and chips the same first-line height as the text beside them.', '金额列连同表头一起右对齐；行内容顶对齐时，按钮和标签的首行要与旁边文字齐平。'),
  'hidden-scroll': T('Keep only key columns on narrow screens and move the rest to a second line or a detail view. Never hide columns such as status or actions.', '窄屏只留关键列，其余并进同一格的第二行或详情；不要让状态、操作这类关键列被藏住。'),
  'nav-lost': T('Add a menu button with aria-expanded, or bottom navigation, on narrow screens.', '窄屏加菜单按钮（带 aria-expanded）或底部导航。'),
  align: T('Put the group in one grid instead of nudging items with margins. Use align-items:stretch for containers in a row.', '让同组元素共用一个 grid，不用逐个 margin 调位置；同排容器用 align-items:stretch。'),
  'space-scale': T('Use the nearest --ds-space-*.', '换成最近的 --ds-space-*。'),
  radius: T('Use --ds-radius-control, card or overlay.', '换成 --ds-radius-control / card / overlay。'),
  hierarchy: T('One h1 per page, with sizes that shrink by heading level. Keep one primary button and make the others secondary or text buttons.', '每页一个 h1，字号随标题级别递减；只留一个主按钮，其余改次要或文字按钮。'),
  whitespace: T('Let the container shrink to its content, or share content with the next column. Keep gaps within a group smaller than gaps between groups.', '让容器按内容收缩，或把内容分到相邻列；组内间距小于组间间距。'),
  broken: T('Check the file path and the network.', '检查资源路径与网络。'), a11y: T('Give each image an alt, each control a label or aria-label, and the html element its language, such as lang="en".', '图片补 alt，控件补 label 或 aria-label，html 元素写明页面语言，例如 lang="zh-CN"。'),
  focus: T('Do not set outline:none. Keep a 2px focus ring with :focus-visible.', '不要写 outline:none；用 :focus-visible 保留 2px 焦点环。'), runtime: T('See the errors in the browser console.', '看浏览器控制台里的报错。'),
  'hidden-text': T('Show content by default and let the animation only add to it. Reveal it without JavaScript and with reduced motion too.', '内容默认就要显示，动画只做点缀；没有 JavaScript 或系统要求减少动态效果时也要能看到。'),
  'hover-shift': T('Keep the size the same in every state. Reserve the border with a transparent one, and change color, shadow, outline or transform instead of padding, border width or font weight.', '各个状态保持同样大小：边框先用透明色占位；悬停时改颜色、阴影、outline 或 transform，不改内边距、边框粗细或字重。'),
  'heading-wrap': T('Add text-wrap: balance to headings, or shorten the heading.', '给标题加 text-wrap: balance，或把标题改短。'),
  'input-zoom': T('Use a font size of at least 16px for fields on phones.', '手机上输入框的字号至少用 16px。'),
  placeholder: T('Replace it with real text of realistic length.', '换成真实内容，长度也要接近实际情况。'),
  template: T('Keep it only if it says something about this product. Otherwise let size, spacing and order carry the page. These notes are about habit, not about a guideline.', '只有在它能说明这个产品时才保留，否则用大小、间距和顺序来组织页面。这类提醒针对的是套路，不是违反规范。'),
  viewport: T('Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>.', '在 <head> 加 <meta name="viewport" content="width=device-width, initial-scale=1">。'),
};

const findings = []; const pages = []; const failed = []; const navSeen = new Map();
const steps = themes.length * viewports.length + 1; progress(targets[0], 0, steps);
const pw = await loadPlaywright();
const browser = await launch(pw);
const slugs = new Map();
const slug = (t) => { if (slugs.has(t)) return slugs.get(t); let s = (/^https?:/.test(t) ? (check && !isLocal(t) ? new URL(t).host : '') + new URL(t).pathname + new URL(t).search : path.basename(t).replace(/\.html?$/, '')).replace(/[^\w\u4e00-\u9fff]+/g, '-').replace(/^-|-$/g, '') || 'home'; while ([...slugs.values()].includes(s)) s += '-2'; slugs.set(t, s); return s; };
const toUrl = (t) => (/^https?:/.test(t) ? t : fs.existsSync(t) ? pathToFileURL(path.resolve(t)).href : die(T(`File not found: ${t}`, `文件不存在：${t}`)));

// check only: gives a page that builds itself late more time, and refuses one that has nothing to score
async function settle(page, info, waitFor) {
  const refuse = (m) => { throw new Error(m); };
  let seen = await page.evaluate(look);
  if (!/html/.test(seen.type)) refuse(T(`this is ${seen.type}, not a web page`, `这是 ${seen.type}，不是网页`));
  // --wait says which content matters, so there is nothing to guess
  if (opt.wait && await waitFor()) return;
  for (const end = Date.now() + (info.loading ? 3000 : 10000); (seen.empty || seen.loading) && Date.now() < end;) { await page.waitForTimeout(250); seen = await page.evaluate(look); }
  if (seen.empty) refuse(T('the page shows no text or controls, so there is nothing to score. If its content loads late, add --wait with a selector for it', '页面上没有文字，也没有控件，没有可评分的内容。如果内容加载较晚，请加 --wait，后面写内容的选择器'));
  if (isWall(seen)) refuse(T('the site shows a bot check or an "access denied" page, so there is nothing to score. If this is the page you meant, add --wait body', '网站显示的是人机验证或拒绝访问页面，没有可评分的内容。如果要检查的就是这一页，请加 --wait body'));
  info.loading ||= seen.loading;
}
// A bar that slides away on the way back to the top would be caught halfway. Endless and paused motion is not worth waiting for
const still = (page) => page.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 1000)), Promise.allSettled(document.getAnimations().filter((a) => a.playState === 'running' && a.timeline === document.timeline && a.effect?.getComputedTiming().endTime < 1000).map((a) => a.finished))]).then(() => {}));
async function open(t, vp, theme, info) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: theme, isMobile: !!vp.touch, hasTouch: !!vp.touch, reducedMotion: 'reduce', bypassCSP: check, ...(opt.storage ? { storageState: opt.storage } : {}) });
  const page = await ctx.newPage(); const errs = new Set();
  page.on('pageerror', (e) => errs.add(T(`Script error: ${e.message.split('\n')[0]}`, `脚本报错：${e.message.split('\n')[0]}`)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text() + m.location().url)) errs.add(T(`Console error: ${m.text().slice(0, 140)}`, `控制台报错：${m.text().slice(0, 140)}`)); });
  try {
    // Public pages may never finish loading an ad or a tracker, so check waits for the content and gives the rest 10 seconds
    const res = await page.goto(toUrl(t), { waitUntil: check ? 'domcontentloaded' : 'load', timeout: 30000 });
    if (check) await page.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
    // An error page or a bot wall would get a score that says nothing about the site
    if (check && res && res.status() >= 400) throw new Error(T(`the server answered ${res.status()}, so there is no page to score`, `服务器返回 ${res.status()}，没有可评分的页面`));
  } catch (e) { if (check) throw e; await browser.close(); die(T(`Cannot open ${t}: ${e.message.split('\n')[0]}`, `打不开 ${t}：${e.message.split('\n')[0]}`)); }
  await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
  const waitFor = () => page.waitForSelector(opt.wait, { timeout: 15000 }).then(() => true, () => { errs.add(T(`Timed out waiting for ${opt.wait}`, `等不到 ${opt.wait}`)); return false; });
  if (check) await settle(page, info, waitFor); else if (opt.wait) await waitFor();
  await page.evaluate(async ([th, force]) => {
    // Pages without a daVinci DESIGN.md follow prefers-color-scheme only, because forcing a class could mix two themes
    if (force) { document.documentElement.dataset.theme = th; document.documentElement.classList.toggle('dark', th === 'dark'); }
    // Instant, because a page with scroll-behavior: smooth would otherwise still be on its way when the picture is taken
    for (let y = 0; y < Math.min(document.body.scrollHeight, 20000); y += innerHeight) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 20)); }
    scrollTo({ top: 0, behavior: 'instant' }); await document.fonts.ready; await new Promise((r) => setTimeout(r, 120));
  }, [theme, !D.official]);
  await still(page);
  return { ctx, page, errs };
}
// A border, a pseudo-element or a wrapper can show the focus too. Compare the pixels around the element with and without focus.
// Unsure, as in a moving picture, counts as shown
async function focusShows(page, r) {
  const { x, y, w, h } = await page.evaluate(() => ({ x: scrollX, y: scrollY, w: innerWidth, h: innerHeight }));
  const left = Math.max(0, r.x - x - 8), top = Math.max(0, r.y - y - 8);
  const clip = { x: left, y: top, width: Math.min(w, r.x - x + r.w + 8) - left, height: Math.min(h, r.y - y + r.h + 8) - top };
  if (clip.width < 1 || clip.height < 1) return false;
  const shot = async () => { await page.waitForTimeout(200); return page.screenshot({ clip }); };
  const on = await shot();
  await page.evaluate(() => { let e = document.activeElement; while (e?.shadowRoot?.activeElement) e = e.shadowRoot.activeElement; e?.blur(); });
  const off = await shot();
  return !on.equals(off) || !off.equals(await shot());
}
const run = (page, cfg) => page.evaluate(([src, c]) => (0, eval)(`(${src})`)(c), [inspect, cfg]);

async function auditPage(t) {
  const id = slug(t); const shots = {}; const info = { id, target: t, title: '', shots: [] }; pages.push(info); let step = 0;
  for (const theme of themes) for (const vp of viewports) {
    progress(t, step++, steps);
    const { ctx, page, errs } = await open(t, vp, theme, info);
    const where = { page: id, viewport: vp.name, theme };
    const real = await page.evaluate(() => document.documentElement.clientWidth);
    if (Math.abs(real - vp.width) > 20 && !ignore.has('viewport')) findings.push({ rule: 'viewport', level: 'error', msg: T(`Page is laid out at ${real}px and does not adapt to the ${vp.width}px viewport`, `页面按 ${real}px 排版，没有适配 ${vp.width}px 视口`), el: 'head', ...where });
    // How a page reveals its content doesn't depend on the color scheme. This comes first, because scrolling there may still bring some of it up
    const unseen = theme === themes[0] && !ignore.has('hidden-text') ? await neverShown(page) : [];
    let list = (await run(page, cfgFor(vp.width, theme, vp.touch))).filter((f) => !ignore.has(f.rule));
    // Desktop has navigation, but the narrow screen has none and no menu button
    const nav = await page.evaluate(() => { const v = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().width > 2;
      // Many menu buttons have no aria-expanded. Their name, class or id gives them away, if they are the size of a button
      const word = /menu|hamburger|burger|nav-?(toggle|button|btn)|菜单|导航|メニュー|menú/i, size = (e) => { const r = e.getBoundingClientRect(); return r.width >= 12 && r.width <= 160 && r.height >= 12 && r.height <= 80; };
      const named = (e) => word.test([e.getAttribute('aria-label'), e.title, e.id, e.getAttribute('class'), e.matches('button, [role=button]') ? e.textContent.slice(0, 40) : ''].join(' '));
      return { links: [...document.querySelectorAll('nav a, [role=navigation] a')].filter(v).length, menu: [...document.querySelectorAll('[aria-expanded], [aria-haspopup], [popovertarget], summary')].some(v) || [...document.querySelectorAll('button, [role=button], a, label, div, span, i')].some((e) => named(e) && size(e) && v(e)) }; });
    if (!vp.touch) navSeen.set(id, nav.links); else if ((navSeen.get(id) ?? 0) > 1 && !nav.links && !nav.menu) list.push({ rule: 'nav-lost', level: 'error', msg: T(`Desktop shows ${navSeen.get(id)} navigation links. Here there are none, and no menu button`, `桌面有 ${navSeen.get(id)} 个导航入口，这里一个都没有，也没有菜单按钮`), el: 'nav' });
    for (const u of unseen) list.push({ rule: 'hidden-text', level: 'error', msg: T('This text takes up space but stays invisible, even after scrolling to it', '这段文字占着位置却一直看不见，滚动到这里也不出现'), ...u });
    info.title ||= (await page.title()).slice(0, 100);
    // On someone else's page, these often come from ads, trackers or a blocked request
    for (const e of errs) list.push({ rule: 'runtime', level: check ? 'warn' : 'error', msg: e, el: '' });
    if (!vp.touch && theme === themes[0]) {
      const seen = new Set();
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press('Tab');
        const r = await page.evaluate(() => { let e = document.activeElement; if (!e || e === document.body) return null; while (e.shadowRoot?.activeElement) e = e.shadowRoot.activeElement; const s = getComputedStyle(e); const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1) || s.boxShadow !== 'none'; const b = e.getBoundingClientRect(); return { ring, el: `${e.tagName.toLowerCase()} "${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 14)}"`, rect: { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height } }; });
        if (r && !r.ring && !seen.has(r.el) && !(await focusShows(page, r.rect))) { seen.add(r.el); list.push({ rule: 'focus', level: 'error', msg: T('No visible focus style with the keyboard', '键盘聚焦时看不到焦点样式'), el: r.el, rect: r.rect }); }
      }
      await page.evaluate(() => { document.activeElement?.blur(); scrollTo({ top: 0, behavior: 'instant' }); });
    }
    const base = `${id}-${vp.name}-${theme}`;
    await still(page);
    const H = Math.min(await page.evaluate(() => document.documentElement.scrollHeight), 7000);
    const clip = { x: 0, y: 0, width: vp.width, height: H };
    await page.screenshot({ path: path.join(outDir, `${base}.png`), fullPage: true, clip });
    // After the clean screenshot, because a menu that opens under the mouse may stay open
    if (!vp.touch && theme === themes[0] && !ignore.has('hover-shift')) for (const { px: by, ...h } of await hoverShifts(page)) list.push({ rule: 'hover-shift', level: 'error', msg: T(`Grows under the mouse and moves what is around it by ${by}px`, `鼠标移上去会变大，把周围内容挤开 ${by}px`), ...h });
    // The rules added above skip the first filter
    list = list.filter((f) => !ignore.has(f.rule));
    // Only 40 boxes fit in a readable picture, so errors come first
    const marks = list.filter((f) => f.rect).sort((a, b) => (b.level === 'error') - (a.level === 'error'));
    marks.slice(0, 40).forEach((f, i) => { f.mark = i + 1; });
    findings.push(...list.map((f) => ({ ...f, ...where })));
    (shots[theme] ??= []).push({ file: `${base}.png`, w: vp.width, h: H, name: vp.name });
    info.shots.push({ name: vp.name, theme, file: `${base}.png`, marked: marks.length ? `${base}-marked.png` : null });
    if (marks.length) {
      await page.evaluate((ms) => { for (const m of ms) { const d = document.createElement('div'); const c = m.level === 'error' ? '#e00' : '#d08700'; d.style.cssText = `all:initial;position:absolute;z-index:2147483647;pointer-events:none;left:${m.rect.x - 2}px;top:${m.rect.y - 2}px;width:${m.rect.w + 4}px;height:${m.rect.h + 4}px;outline:2px solid ${c}`; const n = document.createElement('span'); n.textContent = `${m.mark} ${m.rule}`; n.style.cssText = `all:initial;position:absolute;left:0;top:-15px;font:11px/14px sans-serif;background:${c};color:#fff;padding:0 3px;white-space:nowrap`; d.append(n); document.documentElement.append(d); } }, marks.slice(0, 40));
      await page.screenshot({ path: path.join(outDir, `${base}-marked.png`), fullPage: true, clip });
    }
    await ctx.close();
  }
  // On both sides of each breakpoint and at 320px, check overflow only
  const widths = [...new Set([320, ...D.breakpoints.slice(1).flatMap((b) => [b.from - 1, b.from])])];
  progress(t, step, steps);
  const { ctx, page } = await open(t, { width: 320, height: 800, touch: '' }, themes[0], info);
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(60);
    for (const f of await run(page, { ...cfgFor(w, themes[0], ''), sweep: true })) if (!ignore.has(f.rule)) findings.push({ ...f, page: id, viewport: `${w}px`, theme: themes[0] });
  }
  await ctx.close();
  // Contact sheet: all three viewports in one image. check has no use for it
  for (const [theme, list] of Object.entries(check ? {} : shots)) {
    const colW = { desktop: 860, tablet: 440, phone: 240 };
    const c = await browser.newContext({ viewport: { width: 1640, height: 900 } }); const p = await c.newPage();
    const cells = list.map((s) => { const w = colW[s.name] ?? 400; return `<figure style="margin:0;width:${w}px"><figcaption style="font:12px sans-serif;color:#444;margin-bottom:6px">${s.name} ${s.w}px${s.h * w / s.w > 1500 ? T(`, cut off. All of it: ${s.file}`, `，下面被截掉，完整图：${s.file}`) : ''}</figcaption><div style="max-height:1500px;overflow:hidden;border:1px solid #bbb"><img style="width:100%;display:block" src="data:image/png;base64,${fs.readFileSync(path.join(outDir, s.file)).toString('base64')}"></div></figure>`; }).join('');
    await p.setContent(`<body style="margin:0;padding:16px;background:#ddd;display:inline-flex;gap:16px;align-items:flex-start">${cells}</body>`);
    await p.waitForTimeout(100);
    const b = await p.locator('body').boundingBox();
    await p.screenshot({ path: path.join(outDir, `sheet-${id}-${theme}.png`), fullPage: true, clip: { x: 0, y: 0, width: Math.min(1640, b.width), height: b.height } });
    await c.close();
  }
}
for (const t of targets) {
  try { await auditPage(t); } catch (e) {
    if (!check) throw e;
    // One page that can't be checked must not cost the results of the others
    const { id, shots } = pages.pop(); for (const c of browser.contexts()) await c.close();
    for (const s of shots) for (const f of [s.file, s.marked]) if (f) fs.rmSync(path.join(outDir, f), { force: true });
    for (let i = findings.length; i--;) if (findings[i].page === id) findings.splice(i, 1);
    failed.push({ target: t, reason: e.message.split('\n')[0] });
  }
}
progressEnd();
if (!pages.length) { await browser.close(); die(failed.map((f) => T(`Cannot check ${f.target}: ${f.reason}`, `没能检查 ${f.target}：${f.reason}`)).join('\n')); }
const fam = D.typography.body?.fontFamily;
const c = await browser.newContext(); const p = await c.newPage();
const hasFont = !fam || await p.evaluate((f) => { const m = (ff) => { const s = document.createElement('span'); s.style.cssText = `font:40px ${ff};position:absolute`; s.textContent = 'mmmMWil10'; document.body.append(s); return s.offsetWidth; }; return m(`"${f}", monospace`) !== m('monospace'); }, fam);
await browser.close();
for (const x of checkPairs(D)) if (x.kind === 'text') findings.push({ rule: 'contrast', level: 'error', msg: T(`DESIGN.md ${x.mode} ${x.pair} is only ${x.ratio}:1`, `DESIGN.md ${x.mode} ${x.pair} 只有 ${x.ratio}:1`), el: 'DESIGN.md', page: '-', viewport: '-', theme: x.mode });

// Merge the same problem on the same element across viewports and themes
const groups = new Map();
for (const f of findings) { const k = [f.page, f.rule, f.level, f.el, f.msg.replace(/-?\d+(\.\d+)?/g, '#')].join('|'); const g = groups.get(k) ?? groups.set(k, { ...f, at: new Set() }).get(k); const at = `${f.viewport}/${f.theme}`; g.at.add(at); if (f.mark) ((g.marks ??= {})[at] ??= []).push(f.mark); delete g.mark; }
const gs = [...groups.values()].sort((a, b) => (a.level === b.level ? a.rule.localeCompare(b.rule) : a.level === 'error' ? -1 : 1));
const E = gs.filter((g) => g.level === 'error'), W = gs.filter((g) => g.level === 'warn');
const line = (g) => T(`- [${g.rule}] ${g.msg} — ${g.el || 'whole page'} (${places(g).slice(0, 3).join(', ')}${g.at.size > 3 ? `, ${g.at.size} in total` : ''})`, `- [${g.rule}] ${g.msg} — ${g.el || '整页'}（${places(g).slice(0, 3).join('，')}${g.at.size > 3 ? ` 等 ${g.at.size} 处` : ''}）`);
if (check) process.exit(report({ pages, failed, groups: gs, design: D, outDir, hint: hints(D, HINT), notes: [D.note, ignore.size ? T(`Skipped rules: ${[...ignore].join(', ')}`, `已跳过规则：${[...ignore].join('、')}`) : ''].filter(Boolean) }));
const sum = T(`Errors: ${E.length}, warnings: ${W.length} (pages: ${targets.length}, viewports: ${viewports.length}, themes: ${themes.length})`, `错误 ${E.length}，提醒 ${W.length}；${targets.length} 个页面 × ${viewports.length} 个视口 × ${themes.length} 个主题`);
const rel = path.relative(process.cwd(), outDir) || '.';
const notes = [hasFont ? '' : T(`${fam} is not installed here, so screenshots use a fallback font. Text widths may differ in production.`, `本机没有安装 ${fam}，截图用的是后备字体，字宽可能与线上不同。`), ignore.size ? T(`Skipped rules: ${[...ignore].join(', ')}`, `已跳过规则：${[...ignore].join('、')}`) : ''].filter(Boolean);
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify({ design: path.basename(designFile), errors: E.length, warnings: W.length, findings: gs.map((g) => ({ ...g, at: [...g.at] })) }, null, 1));
fs.writeFileSync(path.join(outDir, 'report.md'), `# ${T('Visual check report', '视觉检查报告')}\n\n${sum}\n\n${notes.map((n) => `> ${n}\n`).join('')}\n## ${T('Errors', '错误')}\n\n${E.map(line).join('\n') || T('None', '无')}\n\n## ${T('Warnings', '提醒')}\n\n${W.map(line).join('\n') || T('None', '无')}\n\n## ${T('How to fix', '修法')}\n\n${[...new Set(gs.map((g) => g.rule))].map((r) => `- ${r}: ${HINT[r] ?? ''}`).join('\n') || T('None', '无')}\n`);
console.log(sum); notes.forEach((n) => console.log(n));
for (const [l, max] of [[E, 25], [W, 12]]) { l.slice(0, max).forEach((g) => console.log(`${g.level === 'error' ? T('Error', '错误') : T('Warning', '提醒')} ${line(g).slice(2)}`)); if (l.length > max) console.log(T(`  ${l.length - max} more in ${rel}/report.md`, `  另有 ${l.length - max} 条，见 ${rel}/report.md`)); }
if (gs.length) { console.log(T('How to fix:', '修法：')); for (const r of new Set(gs.map((g) => g.rule))) console.log(`  ${r}: ${HINT[r] ?? ''}`); }
console.log(`${T('Look at:', '看图：')} ${[...slugs.values()].flatMap((s) => themes.map((t) => `${rel}/sheet-${s}-${t}.png`)).join('  ')}${gs.length ? `\n${T('Marked up:', '标注图：')} ${rel}/*-marked.png` : ''}`);
process.exit(E.length ? 1 : 0);
