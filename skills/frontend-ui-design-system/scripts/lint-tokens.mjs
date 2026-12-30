#!/usr/bin/env node
// Scans source code for values that bypass the tokens. Usage: node lint-tokens.mjs <file or folder>... [--design DESIGN.md]
// Exit codes: 0 passed, 1 hard-coded values found, 2 bad arguments. To exempt a line, write ds-ignore on it with the reason.
import fs from 'node:fs';
import path from 'node:path';
import { T } from './lib/lang.mjs';
import { findDesign, loadDesign, px, toCss } from './lib/design.mjs';

const argv = process.argv.slice(2);
const j = argv.indexOf('--lang'); if (j >= 0) argv.splice(j, 2);
const i = argv.indexOf('--design');
const design = i >= 0 ? argv.splice(i, 2)[1] : findDesign();
if (!argv.length || !design) { console.error(argv.length ? T('DESIGN.md not found. Run init.mjs first.', '找不到 DESIGN.md。先运行 init.mjs。') : T('Usage: node lint-tokens.mjs <file or folder>... [--lang en|zh]', '用法：node lint-tokens.mjs <文件或目录>...')); process.exit(2); }
const D = loadDesign(design);
const defined = new Set([...toCss(D).matchAll(/(--ds-[\w-]+):/g)].map((m) => m[1]));
const okPx = new Set([0, 1, 2, ...Object.values(D.spacing), ...D.breakpoints.flatMap((b) => [b.margin, b.gutter])]);
const okRad = new Set(Object.values(D.rounded).map(px)); const okFont = new Set(Object.values(D.typography).map((t) => px(t.fontSize)));
const okBp = new Set(D.breakpoints.flatMap((b) => [b.from, b.from - 1, b.from - 0.02]));
const EXT = /\.(css|scss|less|html?|vue|svelte|astro|jsx?|tsx?)$/;
// Skip by whole path segment, so src/builder/ or src/distance.css is still checked. Folders above the working directory, or above a target outside it, don't count
const SKIP_DIR = /(^|\/)(node_modules|\.git|dist|build|\.next|coverage|\.[^/]+\/skills)(\/|$)/;
const SKIP_FILE = /(^|\/)(design\/(tokens|tailwind)\.css|tailwind\.preset\.[cm]?js|[^/]+\.min\.[^/]+)$/;
const slash = (p) => p.split(path.sep).join('/');
const baseOf = (a) => { const rel = path.relative(process.cwd(), path.resolve(a)); return rel.startsWith('..') || path.isAbsolute(rel) ? path.dirname(path.resolve(a)) : process.cwd(); };
const skipped = (f, base) => { const abs = path.resolve(f); return SKIP_FILE.test(slash(abs)) || SKIP_DIR.test(slash(path.relative(base, abs))); };
const files = []; const walk = (f, base) => { if (skipped(f, base)) return; const s = fs.statSync(f); if (s.isDirectory()) fs.readdirSync(f).forEach((x) => walk(path.join(f, x), base)); else if (EXT.test(f)) files.push(f); };
argv.forEach((a) => (fs.existsSync(a) ? walk(a, baseOf(a)) : (console.error(T(`Not found: ${a}`, `不存在：${a}`)), process.exit(2))));
const near = (v, set) => [...set].filter((x) => Number.isFinite(x)).sort((a, b) => Math.abs(a - v) - Math.abs(b - v))[0];
const hits = []; const PROP = /(?:^|[\s;{"'(,])(padding|margin|gap|row-gap|column-gap|inset|padding-[\w-]+|margin-[\w-]+|paddingTop|paddingBottom|paddingLeft|paddingRight|marginTop|marginBottom|marginLeft|marginRight|border-radius|borderRadius|font-size|fontSize)\s*:\s*([^;}\n]+)/g;
// Animating a layout property runs layout on every frame. Checked in the transition/animation shorthand, inside @keyframes bodies, and for the Tailwind class. A word only counts when it stands alone, so margin-top matches but width-grow or border-left-width doesn't. The scan is line-based; multi-line declarations and JS assignments are not seen
const LAYOUT = 'grid-template-rows|grid-template-columns|min-width|max-width|min-height|max-height|row-gap|column-gap|flex-basis|font-size|margin(?:-[\\w-]+)?|padding(?:-[\\w-]+)?|width|height|inset|top|left|right|bottom|gap|all';
const MOTION = /(?<![\w-])(?:transition-property|transition|animation)\s*:\s*(["'`]?[^;{}"'`]+)/g;
const LAYOUT_DECL = new RegExp(`(?<![\\w-])(${LAYOUT})\\s*:`, 'g');
const LAYOUT_WORD = new RegExp(`(?<![\\w-])(${LAYOUT})(?![\\w-])`, 'g');
for (const f of files) {
  let block = false; let kf = false; let kfDepth = 0;
  fs.readFileSync(f, 'utf8').split('\n').forEach((raw, n) => {
    if (/ds-ignore/.test(raw)) return;
    let l = raw.replace(/\/\*.*?\*\//g, ''); if (block) { const e = l.indexOf('*/'); if (e < 0) return; l = l.slice(e + 2); block = false; } if (l.includes('/*')) { block = true; l = l.slice(0, l.indexOf('/*')); }
    const at = `${path.relative(process.cwd(), f)}:${n + 1}`; const push = (m) => hits.push(`${at}  ${m}`);
    const styled = /[:=]|\[#/.test(l) && !/^\s*(import|\/\/)/.test(l);
    // Remove ids, links to ids and character references, which can look like hex colors, and check the rest of the line
    const c = l.replace(/\bid=(["']).*?\1|href=(["'])#.*?\2|url\(\s*["']?#[^)]*\)|&#\w+;/g, '');
    if (styled) for (const m of c.matchAll(/#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab)\([^)v]*\)/gi)) push(T(`Hard-coded color ${m[0]}. Use var(--ds-color-*)`, `颜色 ${m[0]} 写死，改用 var(--ds-color-*)`));
    // An undefined variable voids the whole declaration. The page shows no error, but the spacing or color silently disappears
    for (const m of l.matchAll(/var\((--ds-[\w-]+)/g)) if (!defined.has(m[1]) && !m[1].endsWith('-')) { const num = m[1].match(/^--ds-space-(\d+)$/); push(T(`${m[1]} is not defined${num ? `. Nearest is --ds-space-${near(+num[1], new Set(Object.keys(D.spacing).map(Number)))}` : ''}`, `${m[1]} 没有定义${num ? `，最近是 --ds-space-${near(+num[1], new Set(Object.keys(D.spacing).map(Number)))}` : ''}`)); }
    for (const m of l.matchAll(PROP)) {
      const set = /radius/i.test(m[1]) ? okRad : /font/i.test(m[1]) ? okFont : okPx;
      for (const v of m[2].replace(/var\([^)]*\)|calc\([^)]*\)/g, '').matchAll(/(-?[\d.]+)(px|rem)\b/g)) { const z = Math.abs(px(v[0])); if (!set.has(z)) push(T(`${m[1]}: ${v[0]} is off the scale. Nearest is ${near(z, set)}px`, `${m[1]}: ${v[0]} 不在阶内，最近是 ${near(z, set)}px`)); }
    }
    for (const q of l.matchAll(/@media[^{]*/g)) for (const m of q[0].matchAll(/(?:min|max)-width:\s*([\d.]+)(px|rem|em)/g)) if (!okBp.has(px(m[1] + m[2]))) push(T(`Breakpoint ${m[1]}${m[2]} is not in DESIGN.md. Available: ${[...D.breakpoints].slice(1).map((b) => b.from).join(' / ')}`, `断点 ${m[1]}${m[2]} 不在 DESIGN.md，可用 ${[...D.breakpoints].slice(1).map((b) => b.from).join(' / ')}`));
    for (const m of l.matchAll(/\b(?:p|m|gap|space|px|py|pt|pb|pl|pr|mx|my|mt|mb|ml|mr|text|bg|border|rounded)(?:-[xytrbl])?-\[([^\]]+)\]/g)) if (!/var\(/.test(m[1])) push(T(`Tailwind arbitrary value ${m[0]}. Use a token from the theme`, `Tailwind 任意值 ${m[0]}，改用主题里的 token`));
    for (const m of l.matchAll(MOTION)) for (const w of m[1].matchAll(LAYOUT_WORD)) push(T(`Animating ${w[1]} runs layout every frame. Animate transform or opacity instead`, `对 ${w[1]} 做动画会逐帧触发布局，改用 transform 或 opacity`));
    const kfLine = /@keyframes/.test(l);
    const net = (l.match(/\{/g)?.length ?? 0) - (l.match(/\}/g)?.length ?? 0);
    if (kfLine) { kf = net > 0; kfDepth = net; } else if (kf) { kfDepth += net; if (kfDepth <= 0) kf = false; }
    let kt = kfLine ? l.slice(l.indexOf('{') + 1) : kf ? l : null;
    if (kfLine && net <= 0) { let d = 1; const e = [...kt].findIndex((c) => (d += c === '{' ? 1 : c === '}' ? -1 : 0) === 0); if (e >= 0) kt = kt.slice(0, e); }
    if (kt) for (const m of kt.matchAll(LAYOUT_DECL)) push(T(`@keyframes animates ${m[1]}, which runs layout every frame. Animate transform or opacity instead`, `@keyframes 对 ${m[1]} 做动画，会逐帧触发布局，改用 transform 或 opacity`));
    if (/(?<![\w-])transition-all\b/.test(l)) push(T(`Tailwind transition-all animates layout properties too. Use transition, transition-colors or transition-transform`, `Tailwind 的 transition-all 会连布局属性一起动，改用 transition、transition-colors 或 transition-transform`));
  });
}
if (!files.length) { console.log(T('No files were checked. Check the paths: build output, dependencies and generated token files are skipped.', '没有检查任何文件。请核对路径：构建产物、依赖目录和生成的 token 文件会被跳过。')); process.exit(0); }
console.log(hits.length ? T(`Files: ${files.length}. Places that bypass tokens: ${hits.length}`, `${files.length} 个文件，${hits.length} 处绕过 token：`) : T(`Files: ${files.length}. Nothing bypasses the tokens.`, `${files.length} 个文件，没有绕过 token 的写法。`));
hits.slice(0, 40).forEach((h) => console.log(`  ${h}`)); if (hits.length > 40) console.log(T(`  ${hits.length - 40} more`, `  另有 ${hits.length - 40} 处`));
process.exit(hits.length ? 1 : 0);
