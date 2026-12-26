#!/usr/bin/env node
// DESIGN.md → design/tokens.css (and a Tailwind theme). Usage: node build-tokens.mjs [--design DESIGN.md] [--out design] [--tailwind 3|4]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { T } from './lib/lang.mjs';
import { findDesign, loadDesign, toCss, toTailwind3, toTailwind4, checkPairs } from './lib/design.mjs';

export function detectTailwind(root) {
  try {
    const p = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    const v = { ...p.dependencies, ...p.devDependencies }.tailwindcss;
    return v ? (/^\D*3/.test(v) ? '3' : '4') : null;
  } catch { return null; }
}

export function build({ design, out, tailwind }) {
  const d = loadDesign(design);
  fs.mkdirSync(out, { recursive: true });
  const written = [];
  const put = (f, s) => { fs.writeFileSync(path.join(out, f), s); written.push(path.relative(process.cwd(), path.join(out, f))); };
  put('tokens.css', toCss(d));
  if (tailwind === '4') put('tailwind.css', toTailwind4(d));
  if (tailwind === '3') put('tailwind.preset.cjs', toTailwind3(d));
  return { d, written, contrast: checkPairs(d) };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const design = arg('design') ?? findDesign();
  if (!design) { console.error(T('DESIGN.md not found. Run init.mjs first.', '找不到 DESIGN.md。先运行 init.mjs。')); process.exit(2); }
  const root = path.dirname(path.resolve(design));
  try {
    const r = build({ design, out: path.resolve(arg('out') ?? path.join(root, 'design')), tailwind: arg('tailwind') ?? detectTailwind(root) });
    console.log(T(`Generated ${r.written.join(', ')}`, `已生成 ${r.written.join('、')}`));
    for (const c of r.contrast) console.log(T(`${c.kind === 'text' ? 'Error' : 'Warning'}: ${c.mode} ${c.pair} contrast is ${c.ratio}:1, needs ${c.min}:1${c.kind === 'text' ? '' : '. Always pair it with an icon shape and text'}`, `${c.kind === 'text' ? '错误' : '提醒'}：${c.mode} ${c.pair} 对比度 ${c.ratio}:1，需要 ${c.min}:1${c.kind === 'text' ? '' : '，用它时必须同时配图标形状和文字'}`));
    process.exit(r.contrast.some((c) => c.kind === 'text') ? 1 : 0);
  } catch (e) { console.error(e.message); process.exit(2); }
}
