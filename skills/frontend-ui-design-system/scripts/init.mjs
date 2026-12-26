#!/usr/bin/env node
// Sets up the design guidelines in a project. Run once, after choosing a system.
// Usage: node init.mjs --system apple|material|fluent|carbon --product "what it does" --users "who it is for" --reason "why this system"
//       [--name project] [--brand "#0b6e4f"] [--root .] [--tailwind 3|4] [--force] [--lang en|zh]
//       node init.mjs --install project|user      installs this skill for Claude Code, Codex, Muse Code, Antigravity and Kimi Code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lang, T } from './lib/lang.mjs';
import { loadPreset, SYSTEMS } from './lib/preset.mjs';
import { build, detectTailwind } from './build-tokens.mjs';
import { contrast, hexToRgb } from './lib/design.mjs';

const skill = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAME = 'frontend-ui-design-system';
const a = process.argv.slice(2); const o = {};
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); o[k] = k === 'force' ? true : a[++i]; }
const die = (m) => { console.error(m); process.exit(2); };
const root = path.resolve(o.root ?? '.');
if (!o.system && !o.install) die(T('Pass --system or --install. See references/choose-system.md for how to choose.', '需要 --system 或 --install。选型方法见 references/choose-system.md。'));

// ---------- Brand color: adjust only OKLCH lightness until contrast passes ----------
const toLch = (hex) => { const [r, g, b] = hexToRgb(hex).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s; return [L, Math.hypot(A, B), Math.atan2(B, A)]; };
const toHex = ([L, C, h]) => { for (let c = C; ; c -= 0.004) { c = Math.max(c, 0); const A = c * Math.cos(h), B = c * Math.sin(h); const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3; const v = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; if (c === 0 || v.every((x) => x > -0.0005 && x < 1.0005)) return '#' + v.map((x) => { x = Math.min(1, Math.max(0, x)); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0'); }).join(''); } };
const until = ([L, C, h], step, ok) => { for (let l = L; l > 0.05 && l < 0.99; l += step) { const x = toHex([l, C, h]); if (ok(x)) return x; } return toHex([step > 0 ? 0.98 : 0.1, C, h]); };
function brandColors(hex, text) {
  const lch = toLch(hex); const pick = (mode, k) => text.match(new RegExp(`\\n  ${mode}:\\n(?:    .*\\n)*?    ${k}: "(#[0-9a-f]{6})"`))[1];
  // Bright brand colors (yellow, lime) stay as they are with dark text. Others are darkened until white text is legible
  const ink = contrast(hex, '#ffffff') < 3 && contrast(hex, '#161616') >= 7;
  const btn = ink ? hex : until(lch, -0.01, (x) => contrast(x, '#ffffff') >= 4.6); const [bl, bc, bh] = toLch(btn);
  const soft = Math.min(lch[1], 0.045);
  const mk = (mode) => { const bgs = ['background', 'surface', 'surface-alt'].map((k) => pick(mode, k)); const dk = mode === 'dark'; const link = until(dk ? [Math.max(lch[0], 0.65), lch[1], lch[2]] : [bl, bc, bh], dk ? 0.01 : -0.01, (x) => bgs.every((b) => contrast(x, b) >= 4.5)); const cont = toHex([dk ? 0.32 : 0.94, dk ? Math.min(lch[1], 0.08) : soft, lch[2]]); const on = until(dk ? [0.85, soft * 1.6, lch[2]] : [0.42, lch[1], lch[2]], dk ? 0.01 : -0.01, (x) => contrast(x, cont) >= 7); // In dark mode, lighten a button that is too close to its background so that it still reads as a button
    let p = btn, op = ink ? '#161616' : '#ffffff', hv = toHex([bl - 0.05, bc, bh]);
    if (dk && contrast(p, bgs[1]) < 1.7) { p = until([bl, bc, bh], 0.01, (x) => contrast(x, bgs[1]) >= 3 && Math.max(contrast(x, '#ffffff'), contrast(x, '#161616')) >= 4.6); op = contrast(p, '#ffffff') >= 4.6 ? '#ffffff' : '#161616'; const q = toLch(p); hv = toHex([q[0] + (op === '#ffffff' ? -0.04 : 0.05), q[1], q[2]]); }
    return { primary: p, 'primary-hover': hv, 'on-primary': op, link, 'primary-container': cont, 'on-primary-container': on, focus: link }; };
  const out = { light: mk('light'), dark: mk('dark') };
  // Material neutrals carry the hue of the primary color. Shift them with the brand color, or backgrounds stay purple
  if (o.system === 'material') for (const mode of ['light', 'dark']) for (const k of ['background', 'surface', 'surface-alt', 'surface-hover', 'surface-selected', 'outline', 'outline-strong', 'on-surface', 'on-surface-muted', 'on-surface-subtle']) { const [L, C] = toLch(pick(mode, k)); out[mode][k] = toHex([L, lch[1] < 0.02 ? 0 : C, lch[2]]); }
  return out;
}

if (o.system) {
  if (!SYSTEMS.includes(o.system)) die(T(`Unknown system: ${o.system} (choose apple, material, fluent or carbon)`, `没有这套体系：${o.system}（可选 apple、material、fluent、carbon）`));
  for (const k of ['product', 'users', 'reason']) if (!o[k]) die(T(`Missing --${k}. product, users and reason go into DESIGN.md, where later work refers to them.`, `缺少 --${k}。这三项会写进 DESIGN.md，供后续每次开发参照。`));
  const target = path.join(root, 'DESIGN.md');
  if (fs.existsSync(target) && !o.force) die(T('DESIGN.md already exists and was not overwritten. To change it, edit it and run build-tokens.mjs. To start over, use --force (the old file is backed up).', 'DESIGN.md 已存在，没有覆盖。要改规范请直接编辑它再运行 build-tokens.mjs；确定重来用 --force（旧文件会备份）。'));
  if (fs.existsSync(target)) fs.renameSync(target, path.join(root, `DESIGN.backup-${Date.now()}.md`));
  const { front, body } = loadPreset(o.system, lang);
  const esc = (s) => String(s).replace(/\s+/g, ' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const name = o.name ?? path.basename(root);
  let f = front.replace('{{name}}', () => esc(name)).replace('{{description}}', () => esc(o.product));
  if (o.brand) {
    if (!/^#[0-9a-f]{6}$/i.test(o.brand)) die(T('--brand needs a 6-digit hex color, such as "#0b6e4f"', '--brand 需要 6 位十六进制颜色，例如 "#0b6e4f"'));
    const c = brandColors(o.brand.toLowerCase(), f);
    for (const mode of ['light', 'dark']) for (const [k, v] of Object.entries(c[mode])) f = f.replace(new RegExp(`(\\n  ${mode}:\\n(?:    .*\\n)*?    ${k}: )"[^"]+".*`), (_, p) => `${p}"${v}"  # ${T('brand color', '品牌色')} ${o.brand}`);
  }
  const vars = { name, product: o.product, users: o.users, reason: o.reason, brand: o.brand ? T(`Brand color ${o.brand}. Buttons, links, focus and tints derive from it, with lightness adjusted to meet contrast.`, `品牌色 ${o.brand}，按钮、链接、焦点和浅底色由它推出，明度已调到对比度达标。`) : T('Uses the primary color of the system. If you have a brand color, regenerate with `--brand` or edit the primary group in the front matter.', '使用体系自带的主色。有品牌色时用 `--brand` 重新生成，或直接改 front matter 里的 primary 一组。') };
  const text = f + body.replace(/\{\{(\w+)\}\}/g, (m, k) => vars[k] ?? m);
  fs.writeFileSync(target, text);
  const r = build({ design: target, out: path.join(root, 'design'), tailwind: o.tailwind ?? detectTailwind(root) });
  fs.copyFileSync(path.join(skill, 'assets/base.css'), path.join(root, 'design/base.css'));
  // Write the rules into the instruction files that each tool always reads
  const block = fs.readFileSync(path.join(skill, `assets/agents-block.${lang}.md`), 'utf8').trim();
  for (const n of ['AGENTS.md', 'CLAUDE.md']) { const p = path.join(root, n); let s = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; const re = /<!-- design-system:start -->[\s\S]*?<!-- design-system:end -->/; s = re.test(s) ? s.replace(re, () => block) : `${s.trimEnd()}${s.trim() ? '\n\n' : ''}${block}\n`; fs.writeFileSync(p, s); }
  const gi = path.join(root, '.gitignore'); const cur = fs.existsSync(gi) ? fs.readFileSync(gi, 'utf8') : ''; if (!/^design\/review\/?$/m.test(cur)) fs.writeFileSync(gi, `${cur.trimEnd()}${cur.trim() ? '\n' : ''}design/review/\n`);
  console.log(T(`System: ${o.system}\nWrote DESIGN.md, ${[...r.written.map((w) => path.basename(w)), 'base.css'].map((x) => `design/${x}`).join(', ')}; updated AGENTS.md, CLAUDE.md, .gitignore`, `体系：${o.system}\n已写入 DESIGN.md、${[...r.written.map((w) => path.basename(w)), 'base.css'].map((x) => `design/${x}`).join('、')}，并更新 AGENTS.md、CLAUDE.md、.gitignore`));
  for (const c of r.contrast) console.log(T(`${c.kind === 'text' ? 'Error' : 'Warning'}: ${c.mode} ${c.pair} ${c.ratio}:1 (needs ${c.min}:1)`, `${c.kind === 'text' ? '错误' : '提醒'}：${c.mode} ${c.pair} ${c.ratio}:1（需 ${c.min}:1）`));
}

if (o.install) {
  if (!['project', 'user'].includes(o.install)) die(T('--install takes project or user', '--install 只接受 project 或 user'));
  const base = o.install === 'user' ? os.homedir() : root;
  const real = path.join(base, '.agents/skills', NAME); const link = path.join(base, '.claude/skills', NAME);
  const same = (x, y) => fs.existsSync(x) && fs.realpathSync(x) === fs.realpathSync(y);
  if (!same(real, skill)) { fs.rmSync(real, { recursive: true, force: true }); fs.cpSync(skill, real, { recursive: true, filter: (s) => !/(^|[\\/])(evals|node_modules)([\\/]|$)/.test(path.relative(skill, s)) }); }
  if (!fs.existsSync(link)) { fs.mkdirSync(path.dirname(link), { recursive: true }); try { fs.symlinkSync(path.relative(path.dirname(link), real), link, 'dir'); } catch { fs.cpSync(real, link, { recursive: true }); } }
  console.log(T(`Installed for ${o.install === 'user' ? 'all your projects' : 'this project'}:\n  ${real}  read by Codex, Muse Code, Antigravity, Kimi Code\n  ${link}  read by Claude Code`, `已安装（${o.install === 'user' ? '当前用户的所有项目' : '本项目'}）：\n  ${real}　Codex、Muse Code、Antigravity、Kimi Code 读取\n  ${link}　Claude Code 读取`));
}
