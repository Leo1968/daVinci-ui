#!/usr/bin/env node
// Self-test: the good sample must have no errors in all four presets, and the broken sample must trigger every kind of problem. Usage: node selftest.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lang, T } from './lib/lang.mjs';
import { loadPreset } from './lib/preset.mjs';
import { build } from './build-tokens.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)); const skill = path.join(here, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-selftest-')); let bad = 0;
const say = (ok, m) => { console.log(T(`${ok ? 'pass' : 'FAIL'}  ${m}`, `${ok ? '通过' : '失败'}  ${m}`)); if (!ok) bad++; };
const audit = (dir, f) => { const r = spawnSync(process.execPath, [path.join(here, 'audit.mjs'), f, '--design', 'DESIGN.md', '--out', 'out'], { cwd: dir, encoding: 'utf8', env: process.env }); if (r.status === 2 || r.status === null) { console.error(r.stderr || r.stdout); process.exit(2); } return JSON.parse(fs.readFileSync(path.join(dir, 'out/report.json'), 'utf8')); };
for (const id of ['apple', 'material', 'fluent', 'carbon']) {
  const dir = path.join(tmp, id); fs.mkdirSync(dir);
  const p = loadPreset(id, lang); fs.writeFileSync(path.join(dir, 'DESIGN.md'), p.front + p.body);
  const b = build({ design: path.join(dir, 'DESIGN.md'), out: path.join(dir, 'design'), tailwind: null });
  say(!b.contrast.some((c) => c.kind === 'text'), T(`${id}: all text colors reach 4.5:1 in light and dark`, `${id}：明暗两套文字配色全部达到 4.5:1`));
  fs.copyFileSync(path.join(skill, 'assets/base.css'), path.join(dir, 'design/base.css'));
  for (const f of ['good.html', 'broken.html']) fs.copyFileSync(path.join(here, 'selftest', f), path.join(dir, f));
  const g = audit(dir, 'good.html');
  say(g.errors === 0, T(`${id}: good sample, errors ${g.errors}, warnings ${g.warnings}`, `${id}：合格样例 ${g.errors} 个错误、${g.warnings} 个提醒`));
  g.findings.forEach((x) => console.log(`        ${x.level} [${x.rule}] ${x.msg} ${x.el} ${x.at.join(' ')}`));
}
const broken = audit(path.join(tmp, 'carbon'), 'broken.html').findings;
const got = new Set(broken.map((f) => f.rule));
const want = ['overflow', 'clip', 'spill', 'tight', 'contrast', 'type-scale', 'page-margin', 'measure', 'overlap', 'target', 'align', 'space-scale', 'radius', 'hierarchy', 'whitespace', 'broken', 'a11y', 'focus', 'hidden-scroll', 'table-align', 'nav-lost'];
for (const r of want) say(got.has(r), T(`broken sample triggers ${r}`, `缺陷样例抓到 ${r}`));
// Real problems next to the cases that good.html must not report: absolute text over text, the second line of a wrapped link, the visible part of truncated text, text in an inline element that ignores overflow, text (also of a child) that runs out of a box clipped on the other axis, a truncated line or a scrolling text wider than its card, text in a nested SVG, half-cut text on a background image
for (const [r, el] of [['overlap', 'div.over > span'], ['overlap', 'div.cover > span'], ['overlap', 'div.trunc > p'], ['overlap', 'div.inl > b'], ['spill', 'div.runs'], ['spill', 'div.clipx > p'], ['spill', 'div.out > p'], ['spill', 'div.own > p'], ['contrast', 'text.dim'], ['overlap', 'text.under'], ['clip', 'p.cut']]) say(broken.some((f) => f.rule === r && `${f.el} ${f.msg}`.includes(el)), T(`broken sample triggers ${r} on ${el}`, `缺陷样例在 ${el} 上抓到 ${r}`));
// SVG text is judged against the shapes painted behind it, not against the page background
const cdir = path.join(tmp, 'carbon');
const svg = (fill) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>svg</title><link rel="stylesheet" href="design/tokens.css"><link rel="stylesheet" href="design/base.css"></head><body><main class="ds-page"><h1 class="ds-headline">Chart</h1><svg viewBox="0 0 200 80" width="300" height="120"><rect width="200" height="80" fill="#000"/><text x="10" y="40" font-size="14" fill="${fill}">Hello</text></svg></main></body></html>`;
for (const [f, fill, want] of [['svg-good.html', '#fff', false], ['svg-bad.html', '#222', true]]) {
  fs.writeFileSync(path.join(cdir, f), svg(fill));
  say(audit(cdir, f).findings.some((x) => x.rule === 'contrast') === want, want ? T('dark SVG text on a dark shape is reported', 'SVG 深色底上的深色文字会报对比度') : T('white SVG text on a dark shape is not reported', 'SVG 深色底上的白字不误报'));
}
// The linter skips build output by whole folder name only
const lint = (cwd, target) => spawnSync(process.execPath, [path.join(here, 'lint-tokens.mjs'), target, '--design', path.join(cdir, 'DESIGN.md')], { cwd, encoding: 'utf8' }).status;
const ldir = path.join(tmp, 'build', 'app');
for (const [f, want] of [['src/builder/a.css', 1], ['src/distance.css', 1], ['dist/a.css', 0], ['src/node_modules/a.css', 0], ['src/a.min.css', 0]]) {
  const file = path.join(ldir, f); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, '.a { color: #ff0000; }\n');
  say(lint(ldir, f) === want, want ? T(`linter checks ${f}`, `lint 会检查 ${f}`) : T(`linter skips ${f}`, `lint 会跳过 ${f}`));
}
for (const [f, code, want, en, zh] of [
  ['bp.css', '@media (min-width: 672px) and (max-width: 999px) { .a { margin: 0; } }', 1, 'every breakpoint in a media query', '媒体查询里的每个断点'],
  ['bp-ok.css', '@media (min-width: 672px) and (max-width: 1055px) { .a { margin: 0; } }', 0, 'nothing when all breakpoints are allowed', '断点都合规时不报错'],
  ['id.html', '<div id="x" style="color:#ff0000">a</div>', 1, 'a color on a line that has an id', '带 id 的行里写死的颜色'],
  ['id-ok.html', '<a id="add" href="#fade">&#8226;</a><rect id="b" fill="url(#abc)"/>', 0, 'nothing for ids and links that look like colors', '形似颜色的 id 和锚点不误报'],
  ['trans-all.css', 'a { transition: all .2s; }', 1, 'a transition on all properties', 'transition 用 all'],
  ['trans-width.css', 'a { transition: width .2s; }', 1, 'a transition on a layout property', 'transition 动画布局属性'],
  ['trans-ok.css', 'a { transition: opacity .2s, transform .2s; }', 0, 'nothing for a transition on transform and opacity', 'transition 只动 transform 和 opacity 时不报'],
  ['kf.css', '@keyframes slide { from { width: 0; } to { width: 100px; } }', 1, 'a keyframes rule that animates width', 'keyframes 里动画 width'],
  ['kf-ok.css', '@keyframes spin { to { transform: rotate(360deg); } }\n.b { padding: 8px; }', 0, 'nothing after a one-line keyframes rule', '单行 keyframes 之后的规则不误报'],
  ['trans-svg.html', '<svg style="transition: transform .2s" width="24" height="24"></svg>', 0, 'nothing for size attributes after an inline transition', '行内 transition 之后的宽高属性不误报'],
  ['trans-jsx.jsx', "const a = <div style={{ transition: 'opacity .2s', width: w }} />;", 0, 'nothing for a width next to a transition in a style object', '样式对象里 transition 旁边的 width 不误报'],
  ['trans-jsx-bad.jsx', "const a = <div style={{ transition: 'width .2s' }} />;", 1, 'a quoted transition on a layout property', '引号里的 transition 动画布局属性'],
  ['kf-min.css', '@keyframes a { from { opacity: 0; } to { opacity: 1; } } .b { width: 100%; }', 0, 'nothing for a rule on the same line after keyframes', '与 keyframes 同一行的后续规则不误报'],
  ['prop-all.css', '.u { --transition-all: color .2s; }', 0, 'nothing for a --transition-all custom property', '--transition-all 自定义属性不误报'],
]) {
  fs.writeFileSync(path.join(cdir, f), code + '\n');
  say(lint(cdir, f) === want, T(`linter reports ${en}`, `lint：${zh}`));
}
say(lint(cdir, path.join(ldir, 'src')) === 1, T('linter ignores folder names above an outside target', 'lint 不受目标上级目录名影响'));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? T(`\nFailed: ${bad}`, `\n${bad} 项失败`) : T('\nAll passed', '\n全部通过')); process.exit(bad ? 1 : 0);
