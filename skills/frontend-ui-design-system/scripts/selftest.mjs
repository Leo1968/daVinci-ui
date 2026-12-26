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
const got = new Set(audit(path.join(tmp, 'carbon'), 'broken.html').findings.map((f) => f.rule));
const want = ['overflow', 'clip', 'spill', 'tight', 'contrast', 'type-scale', 'page-margin', 'measure', 'overlap', 'target', 'align', 'space-scale', 'radius', 'hierarchy', 'whitespace', 'broken', 'a11y', 'focus', 'hidden-scroll', 'table-align', 'nav-lost'];
for (const r of want) say(got.has(r), T(`broken sample triggers ${r}`, `缺陷样例抓到 ${r}`));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? T(`\nFailed: ${bad}`, `\n${bad} 项失败`) : T('\nAll passed', '\n全部通过')); process.exit(bad ? 1 : 0);
