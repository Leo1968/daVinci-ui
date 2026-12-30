#!/usr/bin/env node
// 冒烟测试：用项目里的 Playwright 以 file:// 绝对路径打开 index.html（1440 宽），
// 逐条断言工单的 6 个功能点。每条打印 PASS / FAIL，任一 FAIL 退出码为 1。
// 用法：node scripts/smoke.mjs
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = pathToFileURL(path.join(root, 'index.html')).href;
const STATUSES = ['待付款', '待发货', '已发货', '已完成', '已取消', '售后中'];
const DAY = 86400000;

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : '　—— ' + detail}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
// 桌面：鼠标键盘环境，宽度 1440
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const consoleErrors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text() + m.location().url)) consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push(e.message));

const rowIds = () => page.$$eval('#rows tr', (rs) => rs.map((r) => r.dataset.id));
const rowStatuses = () => page.$$eval('#rows tr', (rs) => rs.map((r) => r.querySelector('.col-status').textContent.trim()));
const waitSearch = async () => { await sleep(350); }; // 大于 200ms 的输入防抖
const waitPage = async () => { await page.waitForFunction(() => document.getElementById('results').getAttribute('aria-busy') === 'false', null, { timeout: 3000 }); };

await page.goto(url, { waitUntil: 'load' });
await page.waitForSelector('#rows tr');

/* ---------- 1 搜索 ---------- */
check('1 搜索 · 桌面宽度加载后焦点自动落在搜索框', await page.evaluate(() => document.activeElement?.id === 'q'));

const firstId = (await rowIds())[0];
await page.fill('#q', firstId); await waitSearch();
let ids = await rowIds();
check('1 搜索 · 按订单号', ids.length === 1 && ids[0] === firstId, `得到 ${ids.length} 行`);

// 取一条默认「近 7 天」范围内、已发货且有运单号的订单做样本
const sample = await page.evaluate(() => {
  const o = window.ORDERS.find((x) => x.minutesAgo < 8000 && x.logistics && x.status === '已发货');
  return { id: o.id, name: o.customer.name, phone: o.customer.phone, track: o.logistics.trackingNo, title: o.items[0].title };
});
await page.fill('#q', sample.name); await waitSearch();
ids = await rowIds();
check('1 搜索 · 按客户姓名', ids.includes(sample.id), `样本 ${sample.id} 不在结果里`);

await page.fill('#q', sample.phone); await waitSearch();
const phoneHit = await page.$$eval('#rows tr', (rs) => rs.map((r) => ({ id: r.dataset.id, text: r.textContent })));
const phoneOk = await page.evaluate(({ phone, rows }) => rows.length > 0 && rows.every((r) => window.ORDERS.find((o) => o.id === r.id).customer.phone === phone && r.text.includes(phone.slice(0, 3) + '****' + phone.slice(-4)) && !r.text.includes(phone)), { phone: sample.phone, rows: phoneHit });
check('1 搜索 · 按完整手机号匹配（同一客户多单都命中），展示时脱敏', phoneOk && phoneHit.some((r) => r.id === sample.id), `${phoneHit.length} 行`);

await page.fill('#q', sample.track); await waitSearch();
ids = await rowIds();
check('1 搜索 · 按运单号', ids.includes(sample.id), `样本 ${sample.id} 不在结果里`);

await page.fill('#q', sample.title.slice(0, 6)); await waitSearch();
ids = await rowIds();
check('1 搜索 · 按商品标题', ids.includes(sample.id), `样本 ${sample.id} 不在结果里`);

await page.press('#q', 'Escape'); await waitSearch();
check('1 搜索 · Esc 清空关键词', (await page.$eval('#q', (i) => i.value)) === '' && (await rowIds()).length === 20);

await page.focus('#tab-0');
await page.keyboard.press('/');
check('1 搜索 · 任意位置按 / 聚焦搜索框', await page.evaluate(() => document.activeElement?.id === 'q'));

await page.fill('#q', '张'); await waitSearch();
const clearVisible = await page.$eval('#q-clear', (b) => !b.hidden);
await page.click('#q-clear'); await waitSearch();
check('1 搜索 · 清空按钮', clearVisible && (await page.$eval('#q', (i) => i.value)) === '');

// 触屏宽度下不自动聚焦（避免弹出键盘）
const touchCtx = await browser.newContext({ viewport: { width: 834, height: 1112 }, hasTouch: true, isMobile: true });
const touchPage = await touchCtx.newPage();
await touchPage.goto(url, { waitUntil: 'load' });
await touchPage.waitForSelector('#rows tr');
check('1 搜索 · 触屏宽度下不自动聚焦', await touchPage.evaluate(() => document.activeElement?.id !== 'q'));
await touchCtx.close();

/* ---------- 2 状态页签 ---------- */
const tabCounts = () => page.$$eval('[role=tab]', (ts) => ts.map((t) => +t.querySelector('.tab-count').textContent));
let counts = await tabCounts();
check('2 页签 · 七个页签，各状态数量之和等于「全部」', counts.length === 7 && counts.slice(1).reduce((a, b) => a + b, 0) === counts[0], JSON.stringify(counts));

const expect = await page.evaluate(({ STATUSES, DAY }) => {
  const now = Date.now(); const start = new Date(); start.setHours(0, 0, 0, 0);
  const lo = start.getTime() - 6 * DAY; const c = { all: 0 };
  for (const o of window.ORDERS) { if (now - o.minutesAgo * 60000 >= lo) { c.all++; c[o.status] = (c[o.status] || 0) + 1; } }
  return [c.all, ...STATUSES.map((s) => c[s] || 0)];
}, { STATUSES, DAY });
check('2 页签 · 数量与数据独立重算一致（近 7 天）', JSON.stringify(counts) === JSON.stringify(expect), `页面 ${JSON.stringify(counts)} / 重算 ${JSON.stringify(expect)}`);

await page.click('#tab-1'); await sleep(80);
let st = await rowStatuses();
counts = await tabCounts();
check('2 页签 · 点击页签只看该状态，行数等于数量（不超过每页）', st.every((s) => s === '待付款') && st.length === Math.min(20, counts[1]), `${st.length} 行`);
check('2 页签 · 页签自身不影响数量', JSON.stringify(counts) === JSON.stringify(expect), JSON.stringify(counts));

await page.focus('#tab-1');
await page.keyboard.press('ArrowRight'); await sleep(80);
st = await rowStatuses();
check('2 页签 · 方向键右移并选中下一个页签', (await page.getAttribute('#tab-2', 'aria-selected')) === 'true' && await page.evaluate(() => document.activeElement?.id === 'tab-2') && st.every((s) => s === '待发货'));
await page.keyboard.press('Home'); await sleep(80);
check('2 页签 · Home 回到「全部」', (await page.getAttribute('#tab-0', 'aria-selected')) === 'true');

// 窄屏下页签可横向滚动
const narrow = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const np = await narrow.newPage();
await np.goto(url, { waitUntil: 'load' }); await np.waitForSelector('#rows tr');
const scrollable = await np.$eval('.tabs-scroll', (e) => e.scrollWidth > e.clientWidth);
await np.$eval('#tab-6', (t) => t.scrollIntoView({ inline: 'end' }));
const tabVisible = await np.$eval('#tab-6', (t) => { const r = t.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
check('2 页签 · 手机宽度下页签可横向滚动且仍可操作', scrollable && tabVisible);
await narrow.close();

/* ---------- 3 时间范围 ---------- */
await page.goto(url, { waitUntil: 'load' }); await page.waitForSelector('#rows tr');
check('3 时间范围 · 默认近 7 天', (await page.$eval('#range', (s) => s.value)) === '7d');
check('3 时间范围 · 五个选项', JSON.stringify(await page.$$eval('#range option', (os) => os.map((o) => o.textContent))) === JSON.stringify(['今天', '昨天', '近 7 天', '近 30 天', '自定义区间']));

const minutesSinceMidnight = await page.evaluate(() => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); });
await page.selectOption('#range', 'today'); await sleep(80);
let minutes = await page.evaluate((ids) => ids.map((id) => window.ORDERS.find((o) => o.id === id).minutesAgo), await rowIds());
check('3 时间范围 · 今天', minutes.length > 0 && minutes.every((m) => m <= minutesSinceMidnight), `${minutes.length} 行`);
await page.selectOption('#range', 'yesterday'); await sleep(80);
minutes = await page.evaluate((ids) => ids.map((id) => window.ORDERS.find((o) => o.id === id).minutesAgo), await rowIds());
check('3 时间范围 · 昨天', minutes.length > 0 && minutes.every((m) => m > minutesSinceMidnight && m <= minutesSinceMidnight + 1440), `${minutes.length} 行`);
await page.selectOption('#range', '30d'); await sleep(80);
const total30 = await tabCounts();
check('3 时间范围 · 近 30 天不少于近 7 天', total30[0] > expect[0], `${total30[0]} / ${expect[0]}`);
await page.selectOption('#range', 'custom'); await sleep(80);
check('3 时间范围 · 自定义区间出现起止日期', await page.$eval('#custom-range', (d) => !d.hidden) && (await page.$$('#custom-range input[type=date]')).length === 2);

/* ---------- 4 排序 ---------- */
await page.goto(url, { waitUntil: 'load' }); await page.waitForSelector('#rows tr');
const minutesOf = () => page.evaluate((ids) => ids.map((id) => window.ORDERS.find((o) => o.id === id).minutesAgo), rowIdsList);
const amountsOf = () => page.evaluate((ids) => ids.map((id) => window.ORDERS.find((o) => o.id === id).amount), rowIdsList);
let rowIdsList = await rowIds();
let ms = await minutesOf();
const nonDecreasing = (a) => a.every((v, i) => i === 0 || a[i - 1] <= v);
const nonIncreasing = (a) => a.every((v, i) => i === 0 || a[i - 1] >= v);
check('4 排序 · 默认按下单时间倒序', nonDecreasing(ms), JSON.stringify(ms.slice(0, 4)));
check('4 排序 · 默认 aria-sort=descending', (await page.getAttribute('#th-time', 'aria-sort')) === 'descending');

await page.click('#sort-time'); await sleep(80);
rowIdsList = await rowIds(); ms = await minutesOf();
check('4 排序 · 再点下单时间变升序', (await page.getAttribute('#th-time', 'aria-sort')) === 'ascending' && nonIncreasing(ms));

await page.click('#sort-amount'); await sleep(80);
rowIdsList = await rowIds();
let amounts = await amountsOf();
check('4 排序 · 点订单金额按金额倒序，时间列取消排序', (await page.getAttribute('#th-amount', 'aria-sort')) === 'descending' && (await page.getAttribute('#th-time', 'aria-sort')) === null && nonIncreasing(amounts), JSON.stringify(amounts.slice(0, 4)));
await page.click('#sort-amount'); await sleep(80);
rowIdsList = await rowIds(); amounts = await amountsOf();
check('4 排序 · 再点订单金额变升序', (await page.getAttribute('#th-amount', 'aria-sort')) === 'ascending' && nonDecreasing(amounts));

/* ---------- 5 分页 ---------- */
await page.goto(url, { waitUntil: 'load' }); await page.waitForSelector('#rows tr');
const total = (await tabCounts())[0];
const pages = Math.ceil(total / 20);
check('5 分页 · 每页默认 20 条，显示总数', (await rowIds()).length === 20 && (await page.textContent('#page-info')).includes(`共 ${total} 单`), await page.textContent('#page-info'));
check('5 分页 · 第一页时「上一页」禁用', await page.$eval('#prev', (b) => b.disabled));

await page.click('#next');
const busyRightAfter = await page.getAttribute('#results', 'aria-busy');
const skeletonShown = await page.$$eval('#rows .skeleton-row', (rs) => rs.length > 0);
await waitPage();
check('5 分页 · 下一页', (await page.$eval('#jump', (i) => i.value)) === '2' && (await rowIds()).length === 20);
check('6 状态 · 翻页时出现加载态', busyRightAfter === 'true' && skeletonShown);

await page.click('#prev'); await waitPage();
check('5 分页 · 上一页', (await page.$eval('#jump', (i) => i.value)) === '1');

await page.fill('#jump', String(pages)); await page.click('#go'); await waitPage();
check('5 分页 · 跳到末页', (await rowIds()).length === total - (pages - 1) * 20 && await page.$eval('#next', (b) => b.disabled));
await page.fill('#jump', String(pages + 5)); await page.click('#go'); await sleep(250);
check('5 分页 · 超出范围的页码不跳', (await page.$eval('#jump', (i) => i.value)) === String(pages));

await page.selectOption('#size', '50'); await waitPage();
check('5 分页 · 每页 50 条', (await rowIds()).length === Math.min(50, total));
await page.selectOption('#size', '100'); await waitPage();
check('5 分页 · 每页 100 条', (await rowIds()).length === Math.min(100, total));

// 翻页保留筛选条件：先带关键词翻页，再带页签翻页
await page.selectOption('#size', '20'); await waitPage();
const kw = '黑色';
await page.fill('#q', kw); await waitSearch();
const countsKw = await tabCounts();
const expectKw = await page.evaluate(({ kw, DAY }) => {
  const now = Date.now(); const start = new Date(); start.setHours(0, 0, 0, 0);
  const lo = start.getTime() - 6 * DAY; let n = 0;
  for (const o of window.ORDERS) { if (now - o.minutesAgo * 60000 >= lo && o.items.some((i) => (i.title + ' ' + i.spec).toLowerCase().includes(kw))) n++; }
  return n;
}, { kw, DAY });
check('2 页签 · 带关键词时各页签数量随之变化', countsKw[0] === expectKw && expectKw > 20, `${countsKw[0]} / ${expectKw}`);
const beforePage = { q: await page.$eval('#q', (i) => i.value), range: await page.$eval('#range', (s) => s.value) };
await page.click('#next'); await waitPage();
const afterPage = { q: await page.$eval('#q', (i) => i.value), range: await page.$eval('#range', (s) => s.value) };
const stillMatch = await page.$$eval('#rows tr', (rs, kw) => rs.length > 0 && rs.every((r) => r.textContent.includes(kw)), kw);
check('5 分页 · 翻页保留关键词和时间范围', JSON.stringify(beforePage) === JSON.stringify(afterPage) && stillMatch && (await page.$eval('#jump', (i) => i.value)) === '2');

await page.press('#q', 'Escape'); await waitSearch();
await page.click('#tab-4'); await sleep(80);
await page.click('#next'); await waitPage();
check('5 分页 · 翻页保留页签', (await page.getAttribute('#tab-4', 'aria-selected')) === 'true' && (await rowStatuses()).every((s) => s === '已完成') && (await page.$eval('#jump', (i) => i.value)) === '2');

/* ---------- 6 状态 ---------- */
await page.fill('#q', 'ZZZ不存在的订单号0000'); await waitSearch();
const emptyShown = await page.$eval('#state', (s) => !s.hidden && s.textContent.includes('没有找到匹配的订单'));
check('6 状态 · 搜不存在的订单号出现空状态', emptyShown && await page.$eval('#table-wrap', (w) => w.hidden));
await page.click('#state .ds-btn--primary'); await waitSearch();
check('6 状态 · 「清除筛选」恢复列表', (await page.$eval('#q', (i) => i.value)) === '' && (await rowIds()).length === 20 && (await page.$eval('#range', (s) => s.value)) === '7d' && (await page.getAttribute('#tab-0', 'aria-selected')) === 'true');

await page.goto(url + '#state=loading', { waitUntil: 'load' });
check('6 状态 · 加载态可达（#state=loading）', await page.$$eval('#rows .skeleton-row', (rs) => rs.length > 0) && (await page.getAttribute('#results', 'aria-busy')) === 'true');

await page.goto(url + '#state=error', { waitUntil: 'load' });
const errShown = await page.$eval('#state', (s) => !s.hidden && s.textContent.includes('订单加载失败'));
await page.click('#state .ds-btn--primary'); await page.waitForSelector('#rows tr');
check('6 状态 · 错误态可达且「重试」恢复（#state=error）', errShown && (await rowIds()).length === 20 && !page.url().includes('#state='));

/* ---------- 7 回归 ---------- */
await page.goto(url, { waitUntil: 'load' });
check('7 回归 · 金额列和表头右对齐', await page.$$eval('.orders .col-amount', (cs) => cs.length > 1 && cs.every((c) => getComputedStyle(c).textAlign === 'right')));
const toBottom = () => page.$eval('#table-wrap', (w) => { w.scrollTop = w.scrollHeight; return w.scrollTop; });
const scrollTop = () => page.$eval('#table-wrap', (w) => w.scrollTop);
let moved = await toBottom(); await page.click('#sort-amount');
check('7 回归 · 排序后表格回到顶部', moved > 0 && (await scrollTop()) === 0);
moved = await toBottom(); await page.click('#tab-4');
check('7 回归 · 切换页签后表格回到顶部', moved > 0 && (await scrollTop()) === 0);
await page.click('#tab-0'); await page.focus('#q');
const ime = await ctx.newCDPSession(page);
await ime.send('Input.imeSetComposition', { text: 'cui', selectionStart: 3, selectionEnd: 3 }); await waitSearch();
check('7 回归 · 输入法组字期间不搜索', (await rowIds()).length === 20 && await page.$eval('#state', (e) => e.hidden));
await page.$eval('#q', (i) => i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true })));
check('7 回归 · 组字时按 Esc 不清空搜索框', (await page.$eval('#q', (i) => i.value)) === 'cui');
await ime.send('Input.insertText', { text: sample.name }); await waitSearch();
check('7 回归 · 选字完成后自动搜索', (await page.$eval('#q', (i) => i.value)) === sample.name && (await rowIds()).includes(sample.id));
await page.press('#q', 'Escape');
check('7 回归 · 平时按 Esc 仍清空', (await page.$eval('#q', (i) => i.value)) === '');

// 默认视图不受影响：加载完成后立刻就是数据行
const fresh = await ctx.newPage();
await fresh.goto(url, { waitUntil: 'load' });
const immediate = await fresh.evaluate(() => document.querySelectorAll('#rows tr:not(.skeleton-row)').length > 0 && document.getElementById('state').hidden);
check('6 状态 · 默认视图同步出数据，不带加载或错误态', immediate);
await fresh.close();

check('运行期间零 console 报错', consoleErrors.length === 0, consoleErrors.join(' | '));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n合计 ${results.length} 条：PASS ${results.length - failed.length}，FAIL ${failed.length}`);
process.exit(failed.length ? 1 : 0);
