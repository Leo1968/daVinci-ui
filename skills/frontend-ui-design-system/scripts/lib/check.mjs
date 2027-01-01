// The parts that only `check` uses: a baseline for pages without a DESIGN.md, the score and the report.
import fs from 'node:fs';
import path from 'node:path';
import { lang, T } from './lang.mjs';
import { findDesign, loadDesign, parseDesign, px } from './design.mjs';
import { SYSTEMS, loadPreset } from './preset.mjs';

export const NAMES = { apple: 'Apple HIG', material: 'Material 3', fluent: 'Fluent 2', carbon: 'IBM Carbon' };
const OPTIONS = ['system', 'design', 'out', 'themes', 'viewports', 'wait', 'storage', 'ignore', 'lang'];
export const USAGE = T(`Usage: npx davinci-ui-agent check <URL or HTML file>... [options]
Opens each page at desktop, tablet and phone widths, then prints a score, what to fix and where the marked screenshots are.

  --system apple|material|fluent|carbon   check against one system (default: flag a value only if none of the four uses it)
  --design DESIGN.md                      check against your own DESIGN.md (found automatically for localhost and files)
  --out folder                            where to write the report and screenshots (default: davinci-check)
  --themes light,dark                     which color schemes to check (default: light)
  --viewports phone=390x844,...           which sizes to check
  --wait selector                         wait for content that loads late
  --storage state.json                    Playwright sign-in state, for pages behind a login
  --ignore rule,rule                      skip rules
  --lang en|zh                            language of the output

Exit codes: 0 no errors, 1 errors found, 2 a page could not be checked.`, `用法：npx davinci-ui-agent check <网址或 HTML 文件>... [选项]
在桌面、平板、手机三个宽度下打开页面，给出分数、修复建议和标红截图的位置。

  --system apple|material|fluent|carbon   只按其中一套规范检查（默认：四套都没有的数值才算问题）
  --design DESIGN.md                      按你自己的 DESIGN.md 检查（localhost 和本地文件会自动查找）
  --out 目录                              报告和截图写到哪里（默认 davinci-check）
  --themes light,dark                     检查哪些配色（默认 light）
  --viewports phone=390x844,...           检查哪些尺寸
  --wait 选择器                           等待较晚加载的内容
  --storage state.json                    Playwright 登录状态，用于需要登录的页面
  --ignore 规则,规则                      跳过规则
  --lang en|zh                            输出语言

退出码：0 没有错误，1 有错误，2 有页面没能检查。`);

/** Rejects misspelled options, which would otherwise be ignored without a word. Returns a message or null. */
export function badOption(opt) {
  for (const [k, v] of Object.entries(opt)) {
    if (!OPTIONS.includes(k)) return T(`Unknown option: --${k}`, `不认识的参数：--${k}`);
    if (!v || v.startsWith('--')) return T(`--${k} needs a value`, `--${k} 后面缺少取值`);
  }
  if (opt.system && !SYSTEMS.includes(opt.system)) return T(`Unknown system: ${opt.system} (choose ${SYSTEMS.join(', ')})`, `没有这套规范：${opt.system}（可选 ${SYSTEMS.join('、')}）`);
  return opt.system && opt.design ? T('Use either --system or --design, not both', '--system 和 --design 只能用一个') : null;
}

const LOCAL = /^(localhost|127(\.\d+){3}|\[::1\]|[\w-]+\.localhost)(?=[:/?#]|$)/i;
/** Accepts example.com and localhost:3000 without a scheme. An existing file always wins. */
export function normalize(t) {
  if (/^https?:\/\//i.test(t) || fs.existsSync(t)) return t;
  if (LOCAL.test(t)) return `http://${t}`;
  return /^[\w-]+(\.[\w-]+)+(?=[:/?#]|$)/.test(t) && !/^[^/?#]+\.html?$/i.test(t) ? `https://${t}` : t;
}
export const isLocal = (t) => !/^https?:/i.test(t) || LOCAL.test(t.replace(/^https?:\/\//i, ''));

/** Runs in the page. What a visitor can see so far: text, controls, and whether the first screen still says that it is loading. */
export function look() {
  const LOADING = /^((loading|please wait|加载中|正在加载|请稍候|読み込み中|chargement( en cours)?|cargando)[\s.…]*|loading\b[^.…]{1,30}(\.\.\.|…))$/i;
  let text = '', controls = 0, loading = false;
  const walk = (root) => {
    for (const e of root.querySelectorAll('*')) {
      if (e.shadowRoot) walk(e.shadowRoot);
      const own = text.length < 2000 && !(e instanceof SVGElement && !/^(text|tspan)$/.test(e.tagName)) ? [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ').trim() : '';
      const control = e.matches('a[href], button, input:not([type=hidden]), select, textarea');
      if ((!own && !control) || !e.checkVisibility({ visibilityProperty: true })) continue;
      const r = e.getBoundingClientRect(); if (r.width <= 2 || r.height <= 2 || r.right <= 0 || r.bottom <= 0) continue;
      if (own) { text += `${own} `; if (LOADING.test(own) && r.top < innerHeight && e.checkVisibility({ opacityProperty: true })) loading = true; }
      if (control) controls++;
    }
  };
  walk(document);
  return { type: document.contentType, title: document.title, text: text.trim(), controls, loading, empty: !controls && (!text.trim() || LOADING.test(text.trim())) };
}

// Bot checks often answer 200. Long pages are never one, so an article about them still gets a score
const WALL_TITLE = /^(just a moment|attention required! \| cloudflare|access (to this page has been )?denied|robot check|are you a (robot|human)|security check$|pardon our interruption|安全验证|人机验证|访问验证)/i;
const WALL_TEXT = /checking your browser|verify(ing)? (that )?you('re| are) (a )?(human|not a (ro)?bot)|enable javascript and cookies to continue|unusual traffic from your|press (&|and) hold|access to this page has been denied|确认您是真人|请完成人机验证|访问过于频繁/i;
export const isWall = ({ title, text }) => text.length < 700 && (WALL_TITLE.test(title.trim()) || WALL_TEXT.test(text));

/** Where a finding was seen, with its number in each marked screenshot. */
export const places = (g) => [...g.at].map((a) => a + (g.marks?.[a] ?? []).slice(0, 3).map((n) => ` #${n}`).join(''));

// Several systems at once. Every value that one of them uses is allowed, and sizes take the smallest minimum
function official(ids) {
  const all = ids.map((id) => [id, parseDesign(loadPreset(id, lang).front, id)]);
  const merge = (k) => Object.fromEntries(all.flatMap(([id, d]) => Object.entries(d[k]).map(([n, v]) => [`${id}-${n}`, v])));
  const marginAt = (d, w) => d.breakpoints.filter((b) => b.from <= w).at(-1).margin;
  const froms = [...new Set(all.flatMap(([, d]) => d.breakpoints.map((b) => b.from)))].sort((a, b) => a - b);
  return {
    official: true, name: ids.map((id) => NAMES[id]).join(T(', ', '、')), colors: { light: {} },
    typography: merge('typography'), spacing: merge('spacing'), rounded: merge('rounded'),
    components: { ...merge('components'), 'touch-target': { size: Math.min(...all.map(([, d]) => px(d.components['touch-target'].size))) } },
    breakpoints: froms.map((from) => ({ from, margin: Math.min(...all.map(([, d]) => marginAt(d, from))), gutter: 0 })),
  };
}

/** Which rules to check against: --system, --design, a DESIGN.md near a local page, or all four systems. */
export function baseline(opt, targets) {
  if (opt.system) return official([opt.system]);
  if (opt.design) return { ...loadDesign(opt.design), name: opt.design };
  const near = targets.every(isLocal) && findDesign();
  if (!near) return official(SYSTEMS);
  // Other tools write a DESIGN.md too, with different contents
  try {
    const d = loadDesign(near);
    if (d.colors.light && d.typography.body && d.breakpoints.length) return { ...d, name: near };
  } catch {}
  return { ...official(SYSTEMS), note: T(`${near} was not used, because it is not in daVinci's format.`, `没有采用 ${near}，它不是 daVinci 的格式。`) };
}

/** Fixes for a page that has no daVinci tokens, with the values that the chosen systems allow. */
export function hints(d, base) {
  if (!d.official) return base;
  const sizes = (o, f = (v) => v) => [...new Set(Object.values(o).map((v) => px(f(v))))].filter((v) => v > 0 && v < 999).sort((a, b) => a - b).join(', ');
  const touch = px(d.components['touch-target'].size);
  return { ...base,
    contrast: T('Darken the text, or lighten the background, until normal text reaches 4.5:1 and large text 3:1. Opacity lowers contrast too.', '加深文字或调浅背景：普通文字达到 4.5:1，大号文字达到 3:1。透明度也会拉低对比度。'),
    tight: T('Add padding inside the container, 12 to 16px for a card.', '给容器加内边距，卡片一般 12 到 16px。'),
    'type-scale': T(`Use a size from the scale: ${sizes(d.typography, (t) => t.fontSize)}px.`, `改用字阶里的字号：${sizes(d.typography, (t) => t.fontSize)}px。`),
    'space-scale': T(`Use the nearest step: ${sizes(d.spacing)}px.`, `改用最近的间距：${sizes(d.spacing)}px。`),
    radius: T(`Use one of these radii: ${sizes(d.rounded)}px, or fully round.`, `改用这些圆角之一：${sizes(d.rounded)}px，或全圆角。`),
    'page-margin': T(`Give the page container side padding: at least ${d.breakpoints[0].margin}px on phones, more on wider screens.`, `给页面容器加左右内边距：手机至少 ${d.breakpoints[0].margin}px，宽屏再加大。`),
    measure: T('Limit long text to about 65 characters per line, such as max-width: 65ch, with a line height of at least 1.5.', '限制长段落的行宽，例如 max-width: 65ch（中文约 40 字），行高至少 1.5。'),
    target: T(`Make controls at least ${touch}×${touch}px on touch screens and 24×24px elsewhere. With a mouse, a smaller link is fine if it has enough space around it. Padding counts, so the visible part can stay small.`, `触屏上控件至少 ${touch}×${touch}px，其他情况至少 24×24px。用鼠标时，周围间距足够的小链接可以更小。内边距也算在内，看得见的部分可以更小。`),
  };
}

// These stop people from reading or using something. The other rules are about consistency
const SEVERE = new Set(['overflow', 'viewport', 'clip', 'spill', 'overlap', 'contrast', 'nav-lost', 'broken', 'a11y', 'focus', 'hidden-text']);
/**
 * 100 minus the cost of each broken rule. An error costs 8 if it stops people from reading or using something, and 4 otherwise,
 * plus 1 for each further place, up to 20 and 8. A warning rule costs 1, plus 1 for every 5 further places, up to 3.
 * Notes on template habits cost nothing, because no guideline forbids them. The caps keep one repeated mistake from deciding the score.
 */
export function score(findings) {
  const rules = new Map();
  for (const f of findings) {
    const k = `${f.level}|${f.rule}`;
    (rules.get(k) ?? rules.set(k, { rule: f.rule, level: f.level, items: [] }).get(k)).items.push(f);
  }
  const list = [...rules.values()].map((r) => ({ ...r, cost: r.rule === 'template' ? 0 : r.level === 'error' ? (SEVERE.has(r.rule) ? Math.min(20, 7 + r.items.length) : Math.min(8, 3 + r.items.length)) : Math.min(3, 1 + Math.floor((r.items.length - 1) / 5)) }));
  list.sort((a, b) => (a.level === b.level ? b.cost - a.cost || b.items.length - a.items.length || a.rule.localeCompare(b.rule) : a.level === 'error' ? -1 : 1));
  return { score: Math.max(0, 100 - list.reduce((s, r) => s + r.cost, 0)), rules: list };
}

// Page text ends up in the terminal and in Markdown, so drop control characters and escape markup
const plain = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim();
const md = (s) => plain(s).replace(/[\\`*_[\]<>|!]/g, '\\$&');

/**
 * pages: [{ id, target, title, loading, shots: [{ file, name, theme, marked }] }], failed: [{ target, reason }].
 * Prints the summary, writes report.md and report.json, and returns the exit code.
 */
export function report({ pages, failed, groups, design, outDir, notes, hint }) {
  const rel = path.relative(process.cwd(), outDir) || '.';
  const at = (f) => { const a = [...f.at]; return a.slice(0, 2).join(', ') + (a.length > 2 ? ` +${a.length - 2}` : ''); };
  const against = design.official && design.name.includes(NAMES.apple) && design.name.includes(NAMES.carbon)
    ? T(`${design.name}. A size is flagged only if none of them uses it`, `${design.name}；四套都没有的数值才算问题`) : design.name;
  const results = pages.map((p) => { const own = groups.filter((g) => g.page === p.id); const n = (l) => own.filter((g) => g.level === l).length; return { ...p, ...score(own), errors: n('error'), warnings: n('warn') }; });
  const total = Math.round(results.reduce((s, r) => s + r.score, 0) / results.length);
  const count = (r) => T(`errors: ${r.errors}, warnings: ${r.warnings}`, `错误 ${r.errors}，提醒 ${r.warnings}`);
  const LEVEL = { error: T('Errors', '错误'), warn: T('Warnings', '提醒') };
  const out = [], doc = [`# ${T('daVinci check', 'daVinci 检查')}: ${total}/100`, '', `${T('Checked against', '检查依据')}: ${md(against)}`, '', ...notes.map((n) => `> ${md(n)}\n`)];

  const FAILED = T('Not checked, and not part of the score', '没能检查，也不计入分数');
  if (failed.length) doc.push(`## ${FAILED}`, '', ...failed.map((f) => `- ${md(f.target)}: ${md(f.reason)}`), '');

  for (const r of results) {
    const late = r.loading ? T('This page was still loading when it was checked, so the score may not cover all of it. Add --wait with a selector for its content.', '检查时这个页面还在加载，分数可能没有涵盖全部内容。可以加 --wait，后面写内容的选择器。') : '';
    out.push('', `${plain(r.target)}${r.title ? `  "${plain(r.title)}"` : ''}`, `${T('Score', '分数')} ${r.score}/100  (${count(r)})`, ...(late ? [late] : []));
    doc.push(`## ${md(r.title || r.target)}`, '', `${md(r.target)}`, '', `**${r.score}/100** (${count(r)})`, '', ...(late ? [`> ${md(late)}`, ''] : []));
    for (const level of ['error', 'warn']) {
      const rules = r.rules.filter((x) => x.level === level); if (!rules.length) continue;
      out.push('', LEVEL[level]); doc.push(`### ${LEVEL[level]}`, '');
      const shown = level === 'error' ? rules : rules.slice(0, 5);
      for (const x of shown) {
        const f = x.items[0];
        out.push(`  -${x.cost}  ${x.rule} ×${x.items.length}`, `      ${plain(f.msg)}${f.el ? ` — ${plain(f.el)}` : ''} (${at(f)})`, `      ${T('Fix', '修复')}: ${hint[x.rule] ?? ''}`);
      }
      if (rules.length > shown.length) out.push(T(`  ${rules.length - shown.length} more rules in the report`, `  另有 ${rules.length - shown.length} 类，见报告`));
      for (const x of rules) doc.push(`#### ${x.rule} ×${x.items.length} (-${x.cost})`, '', `${T('Fix', '修复')}: ${md(hint[x.rule] ?? '')}`, '', ...x.items.map((f) => `- ${md(f.msg)}${f.el ? ` — ${md(f.el)}` : ''} (${places(f).join(', ')})`), '');
    }
    const marked = r.shots.filter((s) => s.marked);
    if (marked.length) { out.push('', T('Marked screenshots (red: error, orange: warning)', '标注截图（红色是错误，橙色是提醒）'), ...marked.map((s) => `  ${path.join(rel, s.marked)}`)); }
    doc.push(`### ${T('Screenshots', '截图')}`, '', ...(marked.length ? [T('The number on a box is the number after # in the lists above. Each screenshot marks up to 40 places, errors first.', '框上的编号就是上面列表里 # 后面的数字。每张截图最多标 40 处，错误优先。'), ''] : []), ...r.shots.flatMap((s) => [`${s.name}, ${s.theme}`, '', `![${s.name} ${s.theme}](${s.marked ?? s.file})`, '']));
  }
  doc.push(`## ${T('How the score works', '分数怎么算')}`, '', T('Each page starts at 100. An error that stops people from reading or using something (overflow, cut-off or overlapping text, weak contrast, lost navigation, broken images, text that never appears, missing labels or focus) costs 8 points, plus 1 for each further place, up to 20 per rule. Other errors cost 4, plus 1 for each further place, up to 8 per rule. A rule with only warnings costs 1, plus 1 for every 5 further places, up to 3. Notes under template cost nothing, because they are about habit and not about a guideline. With several pages, the total is their average. The score covers only what a script can measure, not whether the design is good.', '每页从 100 分起。妨碍阅读或操作的错误（溢出、文字被裁或重叠、对比度不足、导航丢失、图片失效、文字一直不出现、缺标签或焦点）扣 8 分，每多一处再扣 1 分，每条规则最多扣 20 分；其他错误扣 4 分，每多一处再扣 1 分，每条规则最多扣 8 分；提醒扣 1 分，每多 5 处再扣 1 分，最多扣 3 分；template 类提醒说的是套路，不是违反规范，所以不扣分。检查多个页面时取平均分。分数只涵盖脚本能测量的部分，不代表设计好坏。'), '');

  fs.writeFileSync(path.join(outDir, 'report.md'), doc.join('\n'));
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify({ score: total, against: design.name, failed, pages: results.map(({ rules, ...r }) => ({ ...r, rules: rules.map((x) => ({ rule: x.rule, level: x.level, cost: x.cost, count: x.items.length, fix: hint[x.rule] ?? '' })) })), findings: groups.map((g) => ({ ...g, at: [...g.at] })) }, null, 1));
  if (results.length > 1) out.unshift('', `${T('Average score', '平均分')} ${total}/100`);
  out.push('', `${T('Checked against', '检查依据')}: ${plain(against)}`, ...notes.map(plain), `${T('Full report', '完整报告')}: ${path.join(rel, 'report.md')}`);
  if (failed.length) out.push('', FAILED, ...failed.map((f) => `  ${plain(f.target)}: ${plain(f.reason)}`));
  console.log(out.join('\n').trimStart());
  return failed.length ? 2 : results.some((r) => r.errors) ? 1 : 0;
}
