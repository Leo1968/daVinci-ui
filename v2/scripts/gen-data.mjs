#!/usr/bin/env node
// 生成订单列表页的合成数据：data/orders.js（window.ORDERS）。
// 固定种子，结果可复现。全部为虚构数据，不含任何真实个人信息。
// 时间存成「N 分钟前」的相对偏移（minutesAgo），页面加载时再换算成绝对时间。
// 用法：node scripts/gen-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SEED = 20261226;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---------- 可复现的随机数 ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1)); // 闭区间
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
function weighted(pairs) {
  let r = rand() * pairs.reduce((s, p) => s + p[1], 0);
  for (const [v, w] of pairs) if ((r -= w) < 0) return v;
  return pairs.at(-1)[0];
}

// ---------- 词典 ----------
const STATUSES = ['待付款', '待发货', '已发货', '已完成', '已取消', '售后中'];
const CHANNELS = [['天猫', 25], ['京东', 20], ['拼多多', 15], ['抖音', 15], ['微信小程序', 15], ['官方 APP', 10]];
const PAYMENTS = [['微信支付', 40], ['支付宝', 34], ['云闪付', 10], ['银行卡快捷支付', 11], ['货到付款', 5]];
const LOGISTICS = [
  ['顺丰速运', 'SF'], ['中通快递', 'ZT'], ['圆通速递', 'YT'], ['韵达快递', 'YD'],
  ['京东物流', 'JD'], ['极兔速运', 'JT'], ['中国邮政 EMS', 'EA'],
];
const COMMON_SURNAMES = ['张', '王', '李', '赵', '陈', '刘', '杨', '黄', '周', '吴', '徐', '孙', '马', '朱', '胡', '郭', '何', '林', '罗', '郑', '梁', '谢', '宋', '唐', '许', '邓', '冯', '韩', '曹', '曾', '彭', '蔡', '潘', '田', '董', '袁', '于', '叶', '蒋', '杜', '苏', '魏', '程', '吕', '丁', '沈', '任', '姚', '卢', '傅', '钟', '崔', '谭', '陆', '汪', '范', '金', '石', '廖', '贾', '夏', '韦', '方', '施', '白', '邹', '孟', '熊', '秦', '邱', '江', '尹', '薛', '段', '雷', '侯', '龙', '史', '陶', '黎', '贺', '顾', '毛', '郝', '龚', '邵', '万', '钱', '严', '覃', '武', '戴', '莫', '孔', '向', '汤'];
// 生僻姓与生僻字，用来压测字体回退
const RARE_SURNAMES = ['昝', '邝', '夔', '仝', '眭', '蒯', '逄', '竺', '雒', '郄', '庹', '甯', '宓', '隗', '逯', '茹', '胥', '蔺', '雍', '闵', '厉', '晏', '湛', '蔚', '佘', '缑'];
const RARE_GIVEN = ['赟', '彧', '翀', '犇', '骉', '龘', '焱', '淼', '鑫', '昶', '頔', '婠', '翯', '琛', '珩', '玚', '旻', '晗', '曜', '赜', '劼', '燊', '喆', '堃', '淏', '翊'];
const GIVEN_CHARS = ['伟', '芳', '娜', '敏', '静', '丽', '强', '磊', '军', '洋', '勇', '艳', '杰', '涛', '明', '超', '秀', '霞', '平', '刚', '桂', '英', '华', '玉', '兰', '梅', '红', '飞', '鹏', '宇', '浩', '子', '欣', '怡', '婷', '雪', '琳', '瑶', '晨', '阳', '泽', '轩', '睿', '博', '宸', '涵', '萱', '诗', '语', '嘉', '辰', '一', '诺', '梓', '瑞', '安', '宁', '乐', '天', '思', '远', '晓', '东', '海', '建', '国', '志', '文', '斌', '俊', '凯', '亮', '燕', '萍', '玲', '芬', '丹', '颖', '倩', '蓉', '薇', '岚', '芸', '珊', '珍', '淑', '惠', '晶', '洁', '琬', '瑾', '瑜', '彤', '蕾', '蕙', '香', '纯', '绫', '绮', '翎', '舒', '莘', '瑗', '璟', '蔓', '禾', '木', '青', '川', '之', '也', '可', '以', '然', '与', '书', '墨', '竹', '乔', '森', '齐'];

const PRODUCTS = [
  { title: '无线蓝牙耳机 主动降噪版', spec: '黑色 / 标准版', price: 299 },
  { title: '通用型快充数据线', spec: '1.5 米 / 白色', price: 19.9 },
  { title: '67W 氮化镓充电器', spec: '单口 / 白色', price: 89 },
  { title: '手机散热背夹', spec: '黑色', price: 69 },
  { title: '便携移动电源 20000mAh', spec: '22.5W / 白色', price: 129 },
  { title: '智能手表 运动版', spec: '44mm / 午夜色', price: 899 },
  { title: '桌面手机支架 铝合金', spec: '银色', price: 39 },
  { title: '机械键盘 87 键', spec: '红轴 / 白色背光', price: 329 },
  { title: '无线鼠标 静音款', spec: '浅灰', price: 59 },
  { title: '记忆棉护颈枕', spec: '48×74cm / 白色', price: 79 },
  { title: '全棉四件套 60 支长绒棉', spec: '1.8m 床 / 雾灰', price: 399 },
  { title: '轻羽鹅绒被 95 白鹅绒', spec: '200×230cm / 冬被', price: 1299 },
  { title: '懒人沙发豆袋', spec: '单人 / 燕麦色', price: 349 },
  { title: '可折叠收纳箱 55L', spec: '3 个装 / 白色', price: 99 },
  { title: '厨房抽纸 3 层 100 抽', spec: '24 包 / 原木色', price: 45.9 },
  { title: '无火藤条香薰精油', spec: '鼠尾草海盐 100ml', price: 59 },
  { title: '有机纯牛奶', spec: '250ml×24 盒', price: 89 },
  { title: '每日坚果 混合装', spec: '30 包 / 750g', price: 139 },
  { title: '长粒香大米 当季新米', spec: '5kg', price: 69.9 },
  { title: '手撕面包 整箱', spec: '1kg / 原味', price: 29.9 },
  { title: '冻干咖啡液 0 糖 0 脂', spec: '18 条 / 深烘', price: 79 },
  { title: '特级初榨橄榄油', spec: '750ml', price: 128 },
  { title: '氨基酸洁面乳', spec: '120g / 温和型', price: 59 },
  { title: '烟酰胺身体乳', spec: '250ml / 烟香', price: 69 },
  { title: '声波电动牙刷', spec: '粉色 / 带 4 刷头', price: 199 },
  { title: '无硅油控油洗发水', spec: '500ml / 薄荷', price: 79 },
  { title: '重磅纯棉短袖 T 恤', spec: '白色 / L', price: 89 },
  { title: '女士高腰直筒牛仔裤', spec: '浅蓝 / 27', price: 159 },
  { title: '男士休闲夹克 防泼水', spec: '黑色 / XL', price: 259 },
  { title: '轻薄羽绒服 90 绒', spec: '藏青 / M', price: 499 },
  { title: '缓震跑步鞋', spec: '42 / 白黑', price: 399 },
  { title: '婴儿纸尿裤', spec: 'L 码 / 64 片', price: 119 },
  { title: '儿童保温杯 吸管款', spec: '450ml / 小恐龙', price: 89 },
  { title: '婴儿湿巾 纯水', spec: '80 抽 × 6 包', price: 49.9 },
  { title: '益智积木 基础款', spec: '120 粒 / 收纳桶', price: 159 },
  { title: '扫地机器人 激光导航', spec: '白色 / 扫拖一体', price: 1899 },
  { title: '空气净化器 除醛版', spec: '适用 60㎡', price: 1599 },
  { title: '空气炸锅 可视 5.5L', spec: '黑色 / 触屏', price: 399 },
  { title: '75 英寸 4K 超薄智能电视', spec: '全面屏 / 120Hz', price: 13999, big: true },
  { title: '滚筒洗衣机 10 公斤 变频', spec: '白色 / 除菌洗', price: 6999, big: true },
  { title: '双开门冰箱 500L 风冷无霜', spec: '钛灰 / 一级能效', price: 8199, big: true },
  { title: '轻薄笔记本 14 英寸', spec: '16G+512G / 银色', price: 12999, big: true },
  { title: '冻干猫粮 全价无谷', spec: '1.8kg / 鸡肉味', price: 269 },
  { title: '豆腐猫砂 混合装', spec: '6L × 4 包', price: 89 },
  // 40 字以上的超长标题，压测省略号
  { title: '【限时特惠】2026 春夏新款女士宽松显瘦小个子西装领长袖衬衫外套职业通勤休闲百搭上衣学生潮', spec: '米白 / M', price: 189, long: true },
  { title: '【官方旗舰】男士商务休闲头层牛皮软面透气低帮系带皮鞋日常通勤舒适耐磨防滑软底工作鞋', spec: '棕色 / 43', price: 359, long: true },
  { title: '【爆款推荐】儿童科学实验套装小学生物理化学入门启蒙益智玩具 DIY 材料包男孩女孩生日礼物', spec: '进阶版 108 实验', price: 129, long: true },
  { title: '【工厂直供】北欧简约现代布艺沙发组合小户型客厅可拆洗三人位出租房家用经济型整装', spec: '三人位 / 燕麦灰', price: 1899, long: true },
  { title: '【新品上市】轻奢丝绒哑光口红持久保湿不易脱色豆沙色枫叶红正红色礼盒装送女友生日礼物', spec: '301 豆沙色', price: 159, long: true },
  { title: '【直播间同款】大容量多功能不锈钢保温饭盒三层分隔学生上班族带盖便携餐具套装升级款', spec: '2.5L / 樱粉', price: 99, long: true },
];

const NOTES = [
  '客户要求周末派送，工作日无人收货',
  '已电话确认收货地址，改送到公司前台',
  '老客户第三次回购，已送一张优惠券',
  '客户催发货，已联系仓库优先处理',
  '不要放快递柜，必须送货上门',
  '发票已补开，抬头为公司',
  '客户申请改地址，已同步物流',
  '客户电话无人接听，已发短信',
  '客户希望发圆通，其他快递不收',
  '收货人是客户本人，签收前请电话联系',
];
const LONG_NOTE = '客户先后两次来电催促，情绪比较着急，已承诺今天下班前给出物流单号；发货后请第一时间短信通知客户，并回电确认是否收到';

// ---------- 客户 ----------
const customers = [];
const usedPhones = new Set();
function phone() {
  let p;
  do { p = '1' + pick(['3', '5', '7', '8', '9']) + String(int(0, 999999999)).padStart(9, '0'); } while (usedPhones.has(p));
  usedPhones.add(p);
  return p;
}
for (let i = 0; i < 150; i++) {
  const rare = i < 10;
  let name = rare ? pick(RARE_SURNAMES) : pick(COMMON_SURNAMES);
  if (i >= 10 && i < 25) name = pick(RARE_SURNAMES);
  if (rare) name += pick(RARE_GIVEN) + (rand() < 0.5 ? pick(RARE_GIVEN) : pick(GIVEN_CHARS));
  else {
    name += pick(GIVEN_CHARS);
    if (rand() < 0.75) name += rand() < 0.12 ? pick(RARE_GIVEN) : pick(GIVEN_CHARS);
  }
  customers.push({ name, phone: phone() });
}

// ---------- 订单 ----------
const orders = [];
const usedIds = new Set();
function orderId() {
  let id;
  do { id = '2026' + String(int(0, 999999999999)).padStart(12, '0'); } while (usedIds.has(id));
  usedIds.add(id);
  return id;
}
const REGULAR = PRODUCTS.filter((p) => !p.big);
const BIG_TICKET = PRODUCTS.filter((p) => p.big);
function items(n, force) {
  const pool = force ? [force] : REGULAR;
  const chosen = new Map();
  while (chosen.size < Math.min(n, pool.length)) {
    // 大家电只按 4% 的概率混进普通订单，5–6 位数的金额主要靠下面的显式埋入
    const p = !force && rand() < 0.04 ? pick(BIG_TICKET) : pick(pool);
    chosen.set(p.title, { title: p.title, spec: p.spec, price: p.price, qty: p.qty || int(1, 3) });
  }
  return [...chosen.values()];
}
const round2 = (v) => Math.round(v * 100) / 100;

function makeOrder(minutesAgo, status, opt = {}) {
  const its = opt.items || items(weighted([[1, 62], [2, 22], [3, 11], [4, 5]]), opt.force);
  const shipped = ['已发货', '已完成', '售后中'].includes(status);
  const [company, prefix] = pick(LOGISTICS);
  const trackingNo = prefix + String(int(0, 9999999999999)).padStart(13, '0');
  let note = '';
  if (opt.note != null) note = opt.note;
  else if (status === '售后中' ? rand() < 0.4 : rand() < 0.08) note = rand() < 0.1 ? LONG_NOTE : pick(NOTES);
  const urgent = !opt.urgentLocked && !shipped && status !== '已取消' ? rand() < 0.1 : !!opt.urgent;
  return {
    id: orderId(),
    minutesAgo,
    customer: pick(customers),
    items: its,
    amount: round2(its.reduce((s, i) => s + i.price * i.qty, 0)),
    status,
    payment: status === '待付款' && rand() < 0.5 ? '待支付' : weighted(PAYMENTS),
    channel: weighted(CHANNELS),
    logistics: shipped ? { company, trackingNo } : null,
    note,
    urgent,
  };
}

// A：任何时候打开都落在「今天」里的订单，六个状态轮一遍
// 偏移从 0 分钟起固定递增：凌晨刚过零点打开，「今天」也一定有单
[[0, '待付款'], [0, '待发货'], [1, '已发货'], [2, '已完成'], [4, '已取消'], [6, '售后中'], [9, '待发货'], [12, '待付款']].forEach(([m, s]) => orders.push(makeOrder(m, s)));
// B：最近 24 小时
for (let i = 0; i < 72; i++) orders.push(makeOrder(int(51, 1440), weighted([['待付款', 18], ['待发货', 22], ['已发货', 22], ['已完成', 24], ['已取消', 6], ['售后中', 8]])));
// C：24–48 小时
for (let i = 0; i < 72; i++) orders.push(makeOrder(int(1441, 2880), weighted([['待付款', 12], ['待发货', 16], ['已发货', 24], ['已完成', 32], ['已取消', 7], ['售后中', 9]])));
// D：2–30 天，按固定配额保证每个状态都够量
const QUOTA = [['已完成', 196], ['已发货', 100], ['待发货', 48], ['待付款', 34], ['已取消', 21], ['售后中', 21]];
for (const [s, n] of QUOTA) for (let i = 0; i < n; i++) orders.push(makeOrder(int(2881, 43200), s));

// ---------- 边界情况：显式埋入，不靠概率 ----------
// 5–6 位数的金额
const BIG = [
  [PRODUCTS.find((p) => p.title.startsWith('75 英寸')), 8], [PRODUCTS.find((p) => p.title.startsWith('75 英寸')), 7],
  [PRODUCTS.find((p) => p.title.startsWith('轻薄笔记本')), 3], [PRODUCTS.find((p) => p.title.startsWith('轻薄笔记本')), 1],
  [PRODUCTS.find((p) => p.title.startsWith('双开门冰箱')), 6], [PRODUCTS.find((p) => p.title.startsWith('双开门冰箱')), 4],
  [PRODUCTS.find((p) => p.title.startsWith('滚筒洗衣机')), 12],
];
BIG.forEach(([p, qty], i) => {
  const slot = orders[200 + i * 17];
  Object.assign(slot, makeOrder(int(200, 40000), ['已完成', '已发货', '待发货', '待付款'][i % 4], { items: [{ title: p.title, spec: p.spec, price: p.price, qty }] }));
});
// 3–4 件商品的多商品订单
for (let i = 0; i < 14; i++) {
  const slot = orders[300 + i * 11];
  Object.assign(slot, makeOrder(int(100, 40000), STATUSES[i % 6], { items: items(3 + (i % 2)) }));
}
// 40 字以上的超长商品名
PRODUCTS.filter((p) => p.long).forEach((p, i) => {
  const slot = orders[120 + i * 23];
  Object.assign(slot, makeOrder(int(60, 40000), ['待发货', '已发货', '已完成', '售后中', '待付款', '已发货'][i], { force: p }));
});
// 同一客户多笔订单：固定 3 位客户各 4–6 单
for (let c = 0; c < 3; c++) {
  const who = customers[40 + c * 30];
  for (let k = 0; k < 4 + c; k++) {
    const slot = orders[60 + c * 9 + k * 2];
    Object.assign(slot, makeOrder(int(30, 20000), STATUSES[k % 6], {}));
    slot.customer = who;
  }
}
// 加急 + 备注，且加急只出现在未完成的订单上
for (let i = 0; i < 26; i++) {
  const slot = orders[10 + i * 13];
  Object.assign(slot, makeOrder(int(5, 20000), ['待付款', '待发货', '已发货', '售后中'][i % 4], { urgent: true, note: i % 3 === 0 ? LONG_NOTE : pick(NOTES) }));
  slot.urgent = true;
}
// 未发货（无物流）的订单：把一批待发货明确置空
for (let i = 0; i < 10; i++) {
  const slot = orders[45 + i * 19];
  Object.assign(slot, makeOrder(int(60, 40000), '待发货', {}));
  slot.logistics = null;
}

// ---------- 自检 ----------
const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
for (const o of orders) {
  if (!STATUSES.includes(o.status)) throw new Error('unknown status');
  if (typeof o.minutesAgo !== 'integer' && !Number.isInteger(o.minutesAgo)) throw new Error('minutesAgo must be an integer');
  byStatus[o.status]++;
}
const longest = Math.max(...orders.flatMap((o) => o.items.map((i) => i.title.length)));
const summary = {
  total: orders.length,
  byStatus,
  minMinutesAgo: Math.min(...orders.map((o) => o.minutesAgo)),
  maxMinutesAgo: Math.max(...orders.map((o) => o.minutesAgo)),
  longTitleOrders: orders.filter((o) => o.items.some((i) => i.title.length >= 40)).length,
  longestTitleChars: longest,
  multiItemOrders: orders.filter((o) => o.items.length >= 3).length,
  amountOver100k: orders.filter((o) => o.amount >= 100000).length,
  amountOver10k: orders.filter((o) => o.amount >= 10000).length,
  maxAmount: Math.max(...orders.map((o) => o.amount)),
  withNote: orders.filter((o) => o.note).length,
  urgent: orders.filter((o) => o.urgent).length,
  noLogistics: orders.filter((o) => !o.logistics).length,
  repeatCustomers: new Set(customers.filter((c) => orders.filter((o) => o.customer.name === c.name && o.customer.phone === c.phone).length >= 2).map((c) => c.phone)).size,
};
if (orders.length < 500) throw new Error('need at least 500 orders');
if (Object.values(byStatus).some((n) => n < 20)) throw new Error('every status needs at least 20 orders: ' + JSON.stringify(byStatus));
if (summary.longTitleOrders < 6 || longest < 40) throw new Error('long titles missing');
if (summary.multiItemOrders < 10) throw new Error('multi-item orders missing');
if (summary.amountOver100k < 1 || summary.amountOver10k < 5) throw new Error('5-6 digit amounts missing');
if (summary.noLogistics < 20 || summary.withNote < 20 || summary.urgent < 20) throw new Error('edge cases missing');

// ---------- 输出 ----------
const lines = orders.map((o) => '  ' + JSON.stringify(o));
const out = [
  '/* 由 scripts/gen-data.mjs 生成，请勿手改。全部是合成数据，不含真实个人信息。',
  '   时间存为相对偏移 minutesAgo（分钟），页面加载时换算成绝对时间。 */',
  'window.ORDERS = [',
  lines.join(',\n'),
  '];',
  '',
].join('\n');
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data', 'orders.js'), out);
console.log('已生成 data/orders.js');
console.log(JSON.stringify(summary, null, 2));
