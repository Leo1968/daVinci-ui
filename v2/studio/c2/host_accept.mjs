/**
 * C2 宿主界面验收：在一次性 OpenDesign 宿主里驱动已安装的工作台覆盖层。
 *
 * 前置（由验收者另行启动，脚本只连接不启动）：
 *   daemon  127.0.0.1:17548  —— Node 24.24.0（SHA-256 对照官方 SHASUMS 校验后解压）
 *   bridge  127.0.0.1:17547  —— studio/integration/serve.py，带已签 ZIP、C5 issuer、
 *                               工作区与 C3 报告，--host-run imported
 *   web     127.0.0.1:17549  —— apps/web next dev，DAVINCI_BRIDGE_PORT=17547，
 *                               NEXT_PUBLIC_DAVINCI_PROJECT=demo-orders
 *
 * 产物（validation-c/release/c2/）：
 *   dialog-<档位>-<主题>.png        六态工作台对话框截图
 *   host-trigger-context.png        宿主页面上的「方向与验收」入口（无对话框）
 *   host-workbench-context.png      宿主页面中打开的工作台（桌面浅色）
 *   dialog-desktop-light-pending.png 改稿后下载停用态
 *   sheet-index-light.png / sheet-index-dark.png  三档拼图
 *   result.json                     六态机械检查、交互断言、下载与 409 证据
 *
 * 机械规则与 davinci-engine audit 同源：加载同一份 inspect.js，仅把元素范围
 * 收敛到打开的对话框（cfg.scope），溢出规则改为「工作台元素越出视口才算」。
 * 宿主自身界面不在检查范围；宿主平台端点的控制台噪音单独归类披露。
 */
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(ROOT, 'x.js'));
const { chromium } = require('playwright');

const WEB = 'http://127.0.0.1:17549';
const PROJECT = 'demo-orders';
const NEUTRAL = 'demo-orders-plain';
const DAEMON = 'http://127.0.0.1:17548';
const OUT = path.join(ROOT, 'validation-c/release/c2');
const WORKSPACE = '/private/tmp/dvc-c2-live/state/projects/demo-orders';
const REPORT = 'validation-c/release/c4/c4-batch-r1/live-orders-breakpoints/repair/round-02/c3/result.json';
const ARCHIVE = '/tmp/dvc-final-issue.yaklV5BW/repaired-orders.zip';
const ARCHIVE_SHA = '92a9e88ad832e9f0331c5a094de64811e54e65fd066d6073d1ce4fa00bb276b7';
const REPORT_DIGEST = '4a864795924843743ba4cca9a52533b1589429f68863f8ef7d360900687fae5b';
const MARKER = '\n<!-- subsequent local revision -->\n';
const VIEWS = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };

const sha256 = (blob) => createHash('sha256').update(blob).digest('hex');
const check = (name, passed, detail) => ({ name, passed, detail: detail ?? '' });

const design = await import(pathToFileURL(path.join(ROOT, 'davinci-engine/scripts/lib/design.mjs')));
const D = design.loadDesign(path.join(ROOT, 'DESIGN.md'));
const bpAt = (w) => D.breakpoints.filter((b) => b.from <= w).at(-1);
const cfgFor = (w, theme, touch) => ({
  lang: 'zh', dark: theme === 'dark', touch, target: design.px(D.components['touch-target']?.size ?? 44),
  margin: bpAt(w).margin, primary: D.colors[theme]?.primary ?? D.colors.light.primary, maxPrimary: 1,
  fontSizes: [...Object.values(D.typography).map((t) => design.px(t.fontSize)), ...(touch ? [16] : [])],
  spaces: [...new Set([0, ...Object.values(D.spacing), ...D.breakpoints.flatMap((b) => [b.margin, b.gutter]),
    ...Object.values(D.components).map((c) => design.px(c.padding ?? 0))])],
  radii: Object.values(D.rounded).map(design.px),
});

// 同一份 inspect.js，仅两处机械替换：元素范围收敛到 cfg.scope；溢出只报工作台自身越界。
const inspectSrc = fs.readFileSync(path.join(ROOT, 'davinci-engine/scripts/lib/inspect.js'), 'utf8');
const once = (text, before, after) => {
  if (text.split(before).length !== 2) throw new Error('inspect patch anchor missing or ambiguous: ' + before.slice(0, 60));
  return text.replace(before, after);
};
const inspect = once(once(inspectSrc.slice(inspectSrc.indexOf('(cfg)')).trim(),
  'const all = [...document.body.querySelectorAll(\'*\')].filter(visible);',
  'const scopeEl = cfg.scope ? document.querySelector(cfg.scope) : document.body;\n' +
  '  const all = [...(cfg.scope ? [scopeEl] : []), ...scopeEl.querySelectorAll(\'*\')].filter(visible);'),
  'if (scrollW > vw + 1 || deepest.length) {',
  'if (cfg.scope ? deepest.length : (scrollW > vw + 1 || deepest.length)) {');

const run = (page, cfg) => page.evaluate(([src, c]) => (0, eval)(`(${src})`)(c), [inspect, cfg]);

const setTheme = (page, theme) => page.evaluate(async (th) => {
  document.documentElement.dataset.theme = th;
  document.documentElement.classList.toggle('dark', th === 'dark');
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 120));
}, theme);

async function newPage(browser, vp, theme) {
  const touch = vp.width < 600 ? 'phone' : vp.width < 1100 ? 'tablet' : '';
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height }, colorScheme: theme,
    isMobile: !!touch, hasTouch: !!touch, reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  const consoleLog = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const url = m.location().url || '';
    consoleLog.push({ url, text: m.text().slice(0, 160) });
  });
  const previews = [];
  page.on('response', (r) => { if (r.url().includes('/api/davinci/preview/')) previews.push({ url: r.url(), status: r.status() }); });
  return { ctx, page, consoleLog, previews };
}

async function openDialog(page) {
  await page.goto(`${WEB}/projects/${PROJECT}`, { waitUntil: 'load', timeout: 90000 });
  await page.waitForSelector('button:has-text("方向与验收")', { timeout: 60000 });
  await page.click('button:has-text("方向与验收")');
  await page.waitForSelector('dialog[open] .dvc-panel', { timeout: 30000 });
  await page.waitForSelector('.dvc-panel[data-state="loaded"]', { timeout: 30000 });
  await page.waitForSelector('.dvc-preview[src]', { timeout: 30000 });
}

async function closeDialog(page) {
  await page.evaluate(() => document.querySelector('dialog[open]')?.close());
  await page.waitForSelector('dialog[open]', { state: 'detached', timeout: 10000 });
}

const consoleScope = (entries) => entries.map((e) => ({
  ...e,
  scope: e.url.includes('/api/davinci/') ? (e.url.includes('/preview/') ? 'preview' : 'workbench') : 'host',
}));

fs.mkdirSync(OUT, { recursive: true });
const result = {
  generatedAt: new Date().toISOString(),
  environment: {
    web: WEB, bridge: 'http://127.0.0.1:17547', daemon: DAEMON, project: PROJECT,
    c3Report: REPORT, reportDigest: REPORT_DIGEST,
    archive: ARCHIVE, archiveSha256: sha256(fs.readFileSync(ARCHIVE)),
    nodeRuntime: 'v24.24.0 (nodejs.org official tarball, SHASUMS256 verified b44dda7ea8b483f634fc68905757ce3f75f20a52467d748a12dfc364eb605960)',
    tokensMatchDesign: null, overlayFiles: {},
  },
  sixStates: [], interactions: [], gate: [], console: { workbench: [], preview: [], host: [], expectedRejections: [] },
  verdict: null,
};

result.environment.tokensMatchDesign = (() => {
  try {
    execFileSync(process.execPath, [path.join(ROOT, 'studio/c2/build-tokens.mjs'), '--check'], { cwd: ROOT, stdio: 'pipe' });
    return true;
  } catch { return false; }
})();
for (const name of ['WorkbenchMount.tsx', 'workbench.mjs', 'workbench.css', 'workbench.tokens.css']) {
  const a = fs.readFileSync(path.join(ROOT, 'studio/c2/web', name));
  const b = fs.readFileSync(`/tmp/dvc-c2-od.izi1OIod/apps/web/src/components/davinci-workbench/${name}`);
  result.environment.overlayFiles[name] = { source: sha256(a), installed: sha256(b), identical: sha256(a) === sha256(b) };
}

const browser = await chromium.launch();
try {
  // 六态：themes 外层、档位内层，与 audit.mjs 相同的遍历顺序。
  for (const theme of ['light', 'dark']) {
    for (const [name, size] of Object.entries(VIEWS)) {
      const vp = { name, width: size[0], height: size[1] };
      const { ctx, page, consoleLog } = await newPage(browser, vp, theme);
      await openDialog(page);
      await setTheme(page, theme);
      await page.waitForTimeout(500);
      const cfg = cfgFor(vp.width, theme, vp.width < 600 ? 'phone' : vp.width < 1100 ? 'tablet' : '');
      const findings = await run(page, { ...cfg, scope: 'dialog[open]' });
      await page.locator('dialog[open]').screenshot({ path: path.join(OUT, `dialog-${name}-${theme}.png`) });
      if (name === 'desktop' && theme === 'light') {
        await page.screenshot({ path: path.join(OUT, 'host-workbench-context.png'), clip: { x: 0, y: 0, width: vp.width, height: vp.height } });
      }
      result.sixStates.push({
        viewport: name, width: vp.width, theme, scope: 'dialog[open]',
        errors: findings.filter((f) => f.level === 'error'),
        warnings: findings.filter((f) => f.level === 'warn'),
        console: consoleScope(consoleLog),
      });
      await ctx.close();
    }
  }

  // 断点两侧 + 320px 溢出扫查（与 audit 的 sweep 同口径，只查溢出）。
  {
    const widths = [...new Set([320, ...D.breakpoints.slice(1).flatMap((b) => [b.from - 1, b.from])])];
    const { ctx, page } = await newPage(browser, { width: 1440, height: 900 }, 'light');
    await openDialog(page);
    await setTheme(page, 'light');
    const sweepFindings = [];
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.waitForTimeout(80);
      for (const f of await run(page, { ...cfgFor(w, 'light', ''), scope: 'dialog[open]', sweep: true })) {
        sweepFindings.push({ width: w, ...f });
      }
    }
    result.sweep = sweepFindings;
    await ctx.close();
  }

  // 宿主入口上下文：无对话框时的「方向与验收」按钮。
  {
    const { ctx, page } = await newPage(browser, { width: 1440, height: 900 }, 'light');
    await page.goto(`${WEB}/projects/${PROJECT}`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForSelector('button:has-text("方向与验收")', { timeout: 60000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(OUT, 'host-trigger-context.png'), clip: { x: 0, y: 0, width: 1440, height: 900 } });
    await ctx.close();
  }

  // 交互验收：桌面浅色。
  {
    const { ctx, page, consoleLog, previews } = await newPage(browser, { width: 1440, height: 900 }, 'light');
    await openDialog(page);
    await setTheme(page, 'light');
    await page.waitForTimeout(500);

    result.interactions.push(check('dialog 加载完成', true,
      await page.evaluate(() => document.querySelector('.dvc-panel').dataset.state)));
    result.interactions.push(check('预览 iframe 全锁定 sandbox', await page.evaluate(() => {
      const view = document.querySelector('.dvc-preview');
      return view.getAttribute('sandbox') === '' && view.referrerPolicy === 'no-referrer';
    })));
    const carbonOk = previews.some((p) => p.url.includes('/preview/demo-orders/carbon/index.html') && p.status === 200);
    result.interactions.push(check('Carbon 方向预览经代理返回 200', carbonOk, JSON.stringify(previews)));

    // 方向切换保留内容：evidence 与 brief 是同一批 DOM 节点，选中态互换，预览地址切换。
    const before = await page.evaluate(() => ({
      src: document.querySelector('.dvc-preview').src,
      pressed: [...document.querySelectorAll('.dvc-picker button')].map((b) => b.getAttribute('aria-pressed')),
    }));
    const keep = await page.evaluate(() => {
      window.__dvcKeep = { delivery: document.querySelector('.dvc-delivery'), brief: document.querySelector('.dvc-brief') };
      return true;
    });
    const [fluentResponse] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/preview/demo-orders/fluent/index.html') && r.status() === 200, { timeout: 15000 }),
      page.click('.dvc-picker button:nth-child(2)'),
    ]);
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => ({
      src: document.querySelector('.dvc-preview').src,
      pressed: [...document.querySelectorAll('.dvc-picker button')].map((b) => b.getAttribute('aria-pressed')),
      sameNodes: window.__dvcKeep.delivery === document.querySelector('.dvc-delivery')
        && window.__dvcKeep.brief === document.querySelector('.dvc-brief'),
    }));
    result.interactions.push(check('切换到 Fluent 方向：预览地址切换', after.src.endsWith('/api/davinci/preview/demo-orders/fluent/index.html'), `${before.src} → ${after.src}`));
    result.interactions.push(check('切换方向：aria-pressed 互换', JSON.stringify(after.pressed) === '["false","true"]', JSON.stringify(before.pressed) + ' → ' + JSON.stringify(after.pressed)));
    result.interactions.push(check('切换方向：验收清单与简报节点原样保留', keep && after.sameNodes));
    await page.locator('dialog[open]').screenshot({ path: path.join(OUT, 'dialog-desktop-light-fluent.png') });
    await page.click('.dvc-picker button:nth-child(1)');
    await page.waitForTimeout(400);
    result.interactions.push(check('切回 Carbon 方向', await page.evaluate(() => document.querySelector('.dvc-preview').src.endsWith('/carbon/index.html'))));

    // 键盘焦点环：对话框内 Tab 走查（与 audit 的焦点判定一致）。
    const focusWalk = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      focusWalk.push(await page.evaluate(() => {
        const e = document.activeElement;
        if (!e || e === document.body) return { inDialog: false };
        const s = getComputedStyle(e);
        return {
          inDialog: !!e.closest('dialog[open]'),
          ring: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1) || s.boxShadow !== 'none',
          el: `${e.tagName.toLowerCase()} "${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 14)}"`,
        };
      }));
    }
    result.interactions.push(check('键盘 Tab 停留在对话框内', focusWalk.every((f) => f.inDialog), JSON.stringify(focusWalk)));
    result.interactions.push(check('键盘焦点全部可见', focusWalk.every((f) => f.ring), focusWalk.filter((f) => !f.ring).length + ' 处无焦点环'));

    // 下载：点击「下载正式包」，逐字节比对已签 ZIP。
    const download = await Promise.all([
      page.waitForEvent('download', { timeout: 30000 }),
      page.locator('a.dvc-primary').click(),
    ]).then(([event]) => event).catch(() => null);
    if (download) {
      const target = '/private/tmp/dvc-c2-live/accepted-download.zip';
      await download.saveAs(target);
      const got = sha256(fs.readFileSync(target));
      const wanted = sha256(fs.readFileSync(ARCHIVE));
      result.interactions.push(check('下载正式包返回已签 ZIP', got === wanted && got === ARCHIVE_SHA, `sha256=${got.slice(0, 16)}…`));
    } else {
      result.interactions.push(check('下载正式包返回已签 ZIP', false, '未捕获下载事件'));
    }

    // 改稿停发：工作区候选追加注释后，刷新变待复核、按钮停用、直取 409；还原后恢复。
    const refresh = async (page) => {
      await page.click('.dvc-toolbar button');
      await page.waitForSelector('.dvc-panel[data-state="loading"]', { timeout: 5000 }).catch(() => {});
      await page.waitForSelector('.dvc-panel[data-state="loaded"]', { timeout: 30000 });
      await page.waitForTimeout(300);
    };
    const indexHtml = path.join(WORKSPACE, 'index.html');
    const original = fs.readFileSync(indexHtml);
    fs.appendFileSync(indexHtml, MARKER);
    await refresh(page);
    const pending = await page.evaluate(() => ({
      disabled: !!document.querySelector('.dvc-button[disabled].dvc-primary'),
      link: !!document.querySelector('a.dvc-primary'),
      note: [...document.querySelectorAll('.dvc-muted')].map((n) => n.textContent).find((t) => t.includes('下载')),
      states: [...document.querySelectorAll('.dvc-check')].map((n) => n.textContent.trim()).join('|'),
    }));
    result.interactions.push(check('改稿后刷新：正式下载按钮停用', pending.disabled && !pending.link, pending.note ?? ''));
    const blocked = await page.evaluate(async (url) => (await fetch(url)).status,
      `/api/davinci/download?projectId=${PROJECT}&version=1`);
    result.interactions.push(check('改稿后旧下载链接返回 409', blocked === 409, `status=${blocked}`));
    await page.locator('dialog[open]').screenshot({ path: path.join(OUT, 'dialog-desktop-light-pending.png') });
    fs.writeFileSync(indexHtml, original);
    await refresh(page);
    result.interactions.push(check('还原候选后下载恢复可用', await page.evaluate(() => !!document.querySelector('a.dvc-primary'))));
    const workbenchConsole = consoleScope(consoleLog).filter((e) => e.scope === 'workbench');
    result.console.expectedRejections = workbenchConsole.filter((e) =>
      e.url.includes('/api/davinci/download?') && e.text.includes('409 (Conflict)'));
    result.console.workbench = workbenchConsole.filter((e) => !result.console.expectedRejections.includes(e));
    await ctx.close();
  }

  // 门禁：未授权项目不出现工作台入口。
  {
    let created = await fetch(`${DAEMON}/api/projects/${NEUTRAL}`);
    if (created.status === 404) {
      created = await fetch(`${DAEMON}/api/projects`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: DAEMON },
        body: JSON.stringify({ id: NEUTRAL, name: 'C2 门禁对照（未授权）', skipDiscoveryBrief: true }),
      });
    }
    const { ctx, page } = await newPage(browser, { width: 1440, height: 900 }, 'light');
    await page.goto(`${WEB}/projects/${NEUTRAL}`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(5000);
    const leaked = await page.evaluate(() => [...document.querySelectorAll('button')].some((b) => b.textContent.includes('方向与验收')));
    result.gate.push(check('未授权项目不渲染工作台入口', created.ok && !leaked, `created=${created.status} leaked=${leaked}`));
    await ctx.close();
  }

  // 三档拼图（与 C3/C4 的 sheet 同形式：桌面/平板/手机并排）。
  const colW = { desktop: 860, tablet: 440, phone: 240 };
  for (const theme of ['light', 'dark']) {
    const cols = Object.entries(VIEWS).map(([name]) => {
      const b64 = fs.readFileSync(path.join(OUT, `dialog-${name}-${theme}.png`)).toString('base64');
      return `<figure style="margin:0;width:${colW[name]}px"><figcaption style="font:12px sans-serif;color:#444;margin-bottom:6px">${PROJECT} 工作台 ${name} ${theme}</figcaption><div style="max-height:1500px;overflow:hidden;border:1px solid #bbb"><img style="width:100%;display:block" src="data:image/png;base64,${b64}"></div></figure>`;
    }).join('');
    const sheet = await browser.newPage({ viewport: { width: 1700, height: 1200 } });
    await sheet.setContent(`<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff"><div style="display:flex;gap:16px;padding:16px">${cols}</div>`);
    const h = await sheet.evaluate(() => document.body.scrollHeight);
    await sheet.screenshot({ path: path.join(OUT, `sheet-index-${theme}.png`), clip: { x: 0, y: 0, width: 1700, height: Math.min(1540, h) } });
    await sheet.close();
  }

  // 汇总控制台归属（六态各态已在 result.sixStates 里，交互态在上面）。
  for (const state of result.sixStates) {
    for (const entry of state.console) result.console[entry.scope].push({ viewport: state.viewport, theme: state.theme, ...entry });
    delete state.console;
  }

  const errors = [...result.sixStates.flatMap((s) => s.errors), ...result.sweep.filter((f) => f.level === 'error')];
  const warnings = result.sixStates.flatMap((s) => s.warnings);
  const failedChecks = [...result.interactions, ...result.gate].filter((c) => !c.passed);
  result.verdict = {
    sixStateErrors: result.sixStates.flatMap((s) => s.errors).length,
    sweepOverflowFindings: result.sweep.length,
    sixStateWarnings: warnings.length,
    interactionFailures: failedChecks.length,
    workbenchConsoleErrors: result.console.workbench.length,
    hostConsoleErrors: result.console.host.length,
    status: errors.length === 0 && failedChecks.length === 0 && result.console.workbench.length === 0
      ? (warnings.length === 0 ? 'passed' : 'passed-with-warnings') : 'failed',
  };
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result.verdict));
  if (errors.length) console.log('ERRORS', JSON.stringify(errors, null, 1));
  if (warnings.length) console.log('WARNINGS', JSON.stringify(warnings, null, 1));
  for (const c of failedChecks) console.log('FAILED-CHECK', c.name, c.detail);
  if (result.verdict.status === 'failed') process.exitCode = 1;
} finally {
  await browser.close();
}
