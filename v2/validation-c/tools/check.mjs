import assert from 'node:assert/strict';
import { realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [kind, root, revision] = process.argv.slice(2);
const result = { kind, revision, status: 'failed', assertions: 0, cases: [] };
const viewports = [[1440, 900], [834, 1112], [390, 844]];
const roles = ['primary', 'on-primary', 'surface', 'on-surface', 'background', 'outline'];
const skill = process.env.DS || '/private/tmp/od-dv-review.TS5pCHsA/skill';

function check(condition, message) {
  result.assertions++;
  assert.ok(condition, message);
}

function localFile(source, filename) {
  const file = realpathSync(filename);
  if (!file.startsWith(source + path.sep) || !statSync(file).isFile()) {
    throw Error('Not a file within the candidate directory');
  }
  return file;
}

function allowed(source, url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'file:' || parsed.host) return false;
    localFile(source, fileURLToPath(parsed));
    return true;
  } catch {
    return false;
  }
}

async function colors(page, theme, design, record) {
  await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
  const primary = page.locator('.ds-btn--primary, .ds-btn-primary, [data-primary]').filter({ visible: true }).first();
  await primary.waitFor({ state: 'visible' });
  const expected = design.colors[theme];
  const values = await primary.evaluate(async (button, names) => {
    // Let any theme transition finish without moving the pointer over a control.
    await new Promise(r => requestAnimationFrame(r));
    await Promise.allSettled(button.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished));
    const rootStyle = getComputedStyle(document.documentElement);
    const variables = Object.fromEntries(names.map(name =>
      [name, rootStyle.getPropertyValue('--ds-color-' + name).trim().toLowerCase()]));
    return { variables, button: getComputedStyle(button).backgroundColor,
      dark: matchMedia('(prefers-color-scheme: dark)').matches };
  }, roles);
  record.colors[theme] = values;
  check(values.dark === (record.theme === 'dark'), 'Unexpected prefers-color-scheme');
  for (const name of roles) {
    check(values.variables[name] === expected[name].toLowerCase(),
      `${theme} --ds-color-${name} expected ${expected[name]}, got ${values.variables[name]}`);
  }
  const hex = expected.primary;
  check(/^#[\da-f]{6}$/i.test(hex), 'Expected a six-digit primary color');
  const rgb = 'rgb(' + hex.slice(1).match(/../g).map(n => parseInt(n, 16)).join(', ') + ')';
  check(values.button === rgb, `${theme} button expected ${rgb}, got ${values.button}`);
}

async function exercise(page, record) {
  const visible = async (value, state = 'visible') => {
    record.step = value + ' ' + state;
    const text = page.getByText(value).filter({ visible: true }).first();
    await text.waitFor({ state });
    check(await text.isVisible() === (state === 'visible'), record.step);
    record.observed.push(record.step);
  };
  const content = async (selector, value, exact = true) => {
    record.step = selector + ' → ' + value;
    const el = page.locator(selector);
    await el.waitFor({ state: 'visible' });
    await page.waitForFunction(({ selector, value, exact }) => {
      const text = document.querySelector(selector)?.innerText.trim();
      return exact ? text === value : text?.includes(value);
    }, { selector, value, exact });
    const text = (await el.innerText()).trim();
    check(await el.isVisible() && (exact ? text === value : text.includes(value)), record.step);
    record.observed.push([selector, text.slice(0, 80)]);
  };
  const click = async selector => {
    record.step = 'click ' + selector;
    await page.locator(selector).click();
  };
  if (kind === 'orders') {
    const search = page.locator('#search');
    await visible('OD-1001');
    await visible('OD-1002');
    const first=page.locator('tr').filter({hasText:'OD-1001'});
    const second=page.locator('tr').filter({hasText:'OD-1002'});
    const other=await second.innerText();
    check(!/加急|今日发货/.test(other),'Other order changed');
    const body=await page.locator('body').innerText();
    check(body.includes('加急')===(Number(revision)>=2) && body.includes('今日发货')===(Number(revision)>=3),'Incorrect revision content');
    check((await first.innerText()).includes('加急')===(Number(revision)>=2),'Urgency on wrong order');
    if (Number(revision) >= 2) await visible('加急');
    if (Number(revision) >= 3) await visible('今日发货');
    await search.fill('OD-1001');
    await visible('OD-1002', 'hidden');
    await visible('OD-1001');
    await search.clear();
    await visible('OD-1002');
    await search.fill('NONE-999');
    await visible('暂无订单');
    await visible('OD-1001', 'hidden');
    await visible('OD-1002', 'hidden');
    await search.clear();
    await visible('OD-1001');
    await content('#status', '待发货');
    await click('#process');
    await content('#status', '已发货');
    check(await second.innerText()===other,'Second order modified');
  } else if (kind === 'landing') {
    const before = await page.evaluate(() => document.querySelector('#feedback')?.innerText.trim() ?? '');
    check(before !== '预约成功', 'Feedback already says 预约成功 before reservation');
    await click('#reserve');
    await content('#feedback', '预约成功');
  } else {
    for (const [button,total] of [[null,128],['#week',896],['#day',128]]) {
      if(button) await click(button);
      await content('#total', String(total));
      const counts=await page.locator('.channel .count').allInnerTexts();
      const shares=await page.locator('.channel .share').allInnerTexts();
      check(counts.length===3 && counts.reduce((s,n)=>s+Number(n),0)===total,'Channel sum');
      check(shares.length===3 && shares.every((s,i)=>Math.abs(parseFloat(s)-100*Number(counts[i])/total)<0.1),'Channel shares');
      record.observed.push({counts,shares});
    }
  }
}

async function runCase(browser, source, design, width, height, theme) {
  const record = { width, height, theme, step: 'load', observed: [], colors: {}, errors: [] };
  result.cases.push(record);
  const context = await browser.newContext({
    viewport: { width, height }, colorScheme: theme, isMobile: width < 1100,
    hasTouch: width < 1100, reducedMotion: 'reduce', offline: true, serviceWorkers: 'block',
    acceptDownloads: false,
  });
  context.setDefaultTimeout(4000);
  const fault = message => record.errors.push(message.slice(0, 400));
  try {
    await context.route('**/*', route => {
      const url = route.request().url();
      if (allowed(source, url)) return route.continue();
      fault('Blocked nonlocal or missing resource ' + url.split(/[?#]/)[0]);
      return route.abort('blockedbyclient');
    });
    await context.routeWebSocket('**/*', socket => {
      fault('Blocked WebSocket');
      return socket.close();
    });
    context.on('request', req => {
      if (!allowed(source, req.url())) fault('Resource outside candidate or missing ' + req.url().split(/[?#]/)[0]);
    });
    context.on('requestfailed', req => fault('Request failed ' + req.failure()?.errorText));
    context.on('weberror', event => fault('Script error ' + event.error().message));
    context.on('console', msg => { if (msg.type() === 'error') fault('Console error ' + msg.text()); });
    const page = await context.newPage();
    context.on('page', () => fault('Unexpected additional window'));
    await page.goto(pathToFileURL(path.join(source, 'index.html')).href);
    record.step = 'switch themes';
    await colors(page, theme === 'light' ? 'dark' : 'light', design, record);
    await colors(page, theme, design, record);
    await exercise(page, record);
    await page.waitForLoadState('networkidle');
    check(record.errors.length === 0, 'Resource or runtime errors');
    record.step = 'complete';
  } catch (error) {
    fault(error.message);
  } finally {
    await context.close();
  }
}

let browser;
try {
  check(['orders', 'landing', 'dashboard'].includes(kind) && path.isAbsolute(root || '') &&
    ['1', '2', '3'].includes(revision), 'Usage: check.mjs orders|landing|dashboard /absolute/source 1|2|3');
  const source = realpathSync(root);
  for (const name of ['index.html', 'design/tokens.css', 'design/base.css', 'DESIGN.md']) {
    localFile(source, path.join(source, name));
  }
  const { loadDesign } = await import(pathToFileURL(path.resolve(skill, 'scripts/lib/design.mjs')).href);
  const design = loadDesign(path.join(source, 'DESIGN.md'));
  browser = await chromium.launch({ args: ['--disable-background-networking'] });
  for (const [width, height] of viewports) {
    for (const theme of ['light', 'dark']) await runCase(browser, source, design, width, height, theme);
  }
  check(result.cases.length === 6 && result.cases.every(c => c.step === 'complete' && !c.errors.length),
    'At least one viewport or theme failed');
  result.status = 'passed';
} catch (error) {
  result.error = error.message;
} finally {
  try { await browser?.close(); } catch (error) { result.status = 'failed'; result.error = error.message; }
  console.log(JSON.stringify(result));
  if (result.status !== 'passed') process.exitCode = 1;
}
