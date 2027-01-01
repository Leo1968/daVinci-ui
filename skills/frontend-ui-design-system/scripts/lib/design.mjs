// Reads the YAML front matter of DESIGN.md and returns normalized tokens. No third-party dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { T } from './lang.mjs';

const stripComment = (line) => {
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '\\' && q === '"') i++; else if (c === q) q = null; }
    else if (c === '"' || c === "'") q = c;
    else if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
};
const scalar = (s) => {
  s = s.trim();
  if (/^".*"$/.test(s)) return JSON.parse(s);
  if (/^'.*'$/.test(s)) return s.slice(1, -1).replace(/''/g, "'");
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s;
};

/** Supports only the YAML that DESIGN.md uses: indented maps and scalars. */
export function parseYaml(src) {
  const root = {};
  const stack = [{ indent: -1, node: root }];
  src.split(/\r?\n/).forEach((raw, i) => {
    const line = stripComment(raw).trimEnd();
    if (!line.trim()) return;
    const m = line.match(/^(\s*)("[^"]+"|'[^']+'|[^:\s][^:]*):(?:\s+(.*))?$/);
    if (!m) throw new Error(T(`Cannot parse DESIGN.md front matter, line ${i + 1}: ${raw}`, `DESIGN.md front matter 第 ${i + 1} 行无法解析：${raw}`));
    const indent = m[1].length;
    const key = String(scalar(m[2]));
    while (stack.at(-1).indent >= indent) stack.pop();
    const parent = stack.at(-1).node;
    if (key in parent) throw new Error(T(`Duplicate key in DESIGN.md: ${key} (line ${i + 1})`, `DESIGN.md 中键重复：${key}（第 ${i + 1} 行）`));
    if (m[3] === undefined || m[3] === '') { parent[key] = {}; stack.push({ indent, node: parent[key] }); }
    else parent[key] = scalar(m[3]);
  });
  return root;
}

const isObj = (v) => v && typeof v === 'object';
function resolveRefs(root) {
  const get = (p) => p.split('.').reduce((o, k) => (isObj(o) ? o[k] : undefined), root);
  const walk = (v, trail) => {
    if (isObj(v)) { for (const k of Object.keys(v)) v[k] = walk(v[k], trail); return v; }
    const m = typeof v === 'string' && v.match(/^\{([^}]+)\}$/);
    if (!m) return v;
    if (trail.includes(m[1])) throw new Error(T(`Circular token reference: ${[...trail, m[1]].join(' → ')}`, `token 循环引用：${[...trail, m[1]].join(' → ')}`));
    const t = get(m[1]);
    if (t === undefined) throw new Error(T(`Token reference not found: {${m[1]}}`, `token 引用不存在：{${m[1]}}`));
    return walk(isObj(t) ? structuredClone(t) : t, [...trail, m[1]]);
  };
  return walk(root, []);
}

export const px = (v) => {
  if (typeof v === 'number') return v;
  const m = String(v).match(/^(-?[\d.]+)(px|rem|em)?$/);
  return m ? Number(m[1]) * (m[2] === 'rem' || m[2] === 'em' ? 16 : 1) : NaN;
};

const CJK = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC"';
const STACKS = {
  'IBM Plex Sans': `"IBM Plex Sans", "IBM Plex Sans SC", ${CJK}, system-ui, sans-serif`,
  'IBM Plex Mono': `"IBM Plex Mono", Menlo, Consolas, ${CJK}, monospace`,
  'Segoe UI': `"Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, ${CJK}, sans-serif`,
  Consolas: `Consolas, "Cascadia Mono", Menlo, ${CJK}, monospace`,
  Roboto: `Roboto, ${CJK}, system-ui, sans-serif`,
  'Roboto Mono': `"Roboto Mono", Menlo, Consolas, ${CJK}, monospace`,
  'SF Pro': `-apple-system, BlinkMacSystemFont, "SF Pro Text", ${CJK}, "Helvetica Neue", sans-serif`,
  'SF Mono': `ui-monospace, "SF Mono", Menlo, ${CJK}, monospace`,
  'Mona Sans': `"Mona Sans Variable", "Mona Sans", ${CJK}, system-ui, sans-serif`,
  'Maple Mono': `"Maple Mono", Menlo, Consolas, ${CJK}, monospace`,
  'Departure Mono': `"Departure Mono", Menlo, Consolas, ${CJK}, monospace`,
};
export const fontStack = (f) => (f.includes(',') ? f : STACKS[f] ?? `"${f}", ${CJK}, system-ui, sans-serif`);

export function findDesign(start = process.cwd()) {
  for (let d = path.resolve(start); ; d = path.dirname(d)) {
    const f = path.join(d, 'DESIGN.md');
    if (fs.existsSync(f)) return f;
    if (d === path.dirname(d)) return null;
  }
}

export function loadDesign(file) {
  return parseDesign(fs.readFileSync(file, 'utf8'), file);
}

export function parseDesign(text, file) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) throw new Error(T(`${file} has no YAML front matter`, `${file} 缺少 YAML front matter`));
  const d = resolveRefs(parseYaml(m[1]));
  for (const k of ['colors', 'typography', 'spacing', 'rounded', 'components'])
    if (!isObj(d[k])) throw new Error(T(`${file} has no ${k} section`, `${file} 缺少 ${k}`));
  const breakpoints = Object.entries(d.spacing)
    .filter(([, v]) => isObj(v) && 'from' in v)
    .map(([name, v]) => ({ name, from: px(v.from), margin: px(v.margin), gutter: px(v.gutter), columns: v.columns }))
    .sort((a, b) => a.from - b.from);
  const spacing = Object.fromEntries(Object.entries(d.spacing).filter(([, v]) => !isObj(v)).map(([k, v]) => [k, px(v)]));
  return { ...d, file, spacing, breakpoints };
}

/** Text roles whose font is not the one of `body`. Each needs a variable of its own, as with a brand serif for headings. */
const ownFonts = (t) => Object.keys(t).filter((k) => k !== 'code' && t[k].fontFamily && fontStack(t[k].fontFamily) !== fontStack(t.body.fontFamily));

export function toCss(d) {
  const rem = (v) => `${+(px(v) / 16).toFixed(5)}rem`;
  const L = [];
  const push = (n, v) => L.push(`  --ds-${n}: ${v};`);
  const theme = (mode) => [
    `  color-scheme: ${mode};`,
    ...Object.entries(d.colors[mode] ?? {}).map(([k, v]) => `  --ds-color-${k}: ${v};`),
    ...Object.entries(d.elevation?.[mode] ?? {}).map(([k, v]) => `  --ds-shadow-${k}: ${v};`),
  ];
  const t = d.typography, own = ownFonts(t);
  push('font-sans', fontStack(t.body.fontFamily));
  if (t.code) push('font-mono', fontStack(t.code.fontFamily));
  for (const k of own) push(`font-${k}`, fontStack(t[k].fontFamily));
  for (const [k, v] of Object.entries(t)) {
    push(`text-${k}`, `${v.fontWeight} ${rem(v.fontSize)}/${rem(v.lineHeight)} var(--ds-font-${k === 'code' ? 'mono' : own.includes(k) ? k : 'sans'})`);
    push(`tracking-${k}`, v.letterSpacing ?? '0');
  }
  push('weight-strong', t.label.fontWeight);
  for (const [k, v] of Object.entries(d.spacing)) push(`space-${k}`, `${v}px`);
  for (const [k, v] of Object.entries(d.rounded)) push(`radius-${k}`, v);
  for (const [k, v] of Object.entries(d.motion ?? {})) push(`motion-${k}`, `${v.duration} ${v.timingFunction}`);
  for (const [k, v] of Object.entries(d.components)) {
    const size = v.height ?? v.width ?? v.size;
    if (size && !v.backgroundColor) push(`size-${k}`, size);
  }
  const bp = (b, i) => {
    const body = [`--ds-margin: ${b.margin}px;`, `--ds-gutter: ${b.gutter}px;`, `--ds-columns: ${b.columns};`];
    return i === 0 ? body.map((x) => `  ${x}`).join('\n')
      : `@media (min-width: ${b.from}px) { /* ${b.name} */\n  :root { ${body.join(' ')} }\n}`;
  };
  const dark = theme('dark');
  return [
    T('/* Generated from DESIGN.md by build-tokens.mjs. Do not edit. Change DESIGN.md and run it again. */', '/* 由 build-tokens.mjs 根据 DESIGN.md 生成，请勿手改。改 DESIGN.md 后重新运行。 */'),
    ':root {', ...L, ...theme('light'), bp(d.breakpoints[0], 0), '}',
    ...d.breakpoints.slice(1).map((b, i) => bp(b, i + 1)),
    ...(d.colors.dark ? [
      '@media (prefers-color-scheme: dark) {', '  :root:not([data-theme="light"]) {', ...dark.map((x) => `  ${x}`), '  }', '}',
      ':root[data-theme="dark"], .dark {', ...dark, '}',
    ] : []), '',
  ].join('\n');
}

export function toTailwind4(d) {
  const out = [T('/* Generated by build-tokens.mjs for Tailwind v4. Import tokens.css first, then this file. */', '/* 由 build-tokens.mjs 生成，Tailwind v4。先引入 tokens.css，再引入本文件。 */'), '@theme inline {', '  --color-*: initial;', '  --breakpoint-*: initial;', '  --radius-*: initial;', '  --text-*: initial;'];
  for (const k of Object.keys(d.colors.light)) out.push(`  --color-${k}: var(--ds-color-${k});`);
  out.push('  --color-transparent: transparent;', '  --color-current: currentColor;');
  for (const b of d.breakpoints.slice(1)) out.push(`  --breakpoint-${b.name === 'xxl' ? '2xl' : b.name}: ${b.from}px;`);
  for (const k of Object.keys(d.rounded)) out.push(`  --radius-${k}: var(--ds-radius-${k});`);
  for (const [k, v] of Object.entries(d.typography)) {
    out.push(`  --text-${k}: ${px(v.fontSize) / 16}rem;`, `  --text-${k}--line-height: ${px(v.lineHeight) / 16}rem;`, `  --text-${k}--font-weight: ${v.fontWeight};`);
  }
  for (const k of Object.keys(d.elevation?.light ?? {})) out.push(`  --shadow-${k}: var(--ds-shadow-${k});`);
  out.push('  --font-sans: var(--ds-font-sans);', '  --font-mono: var(--ds-font-mono);', ...ownFonts(d.typography).map((k) => `  --font-${k}: var(--ds-font-${k});`), T('  --spacing: 1px; /* p-16 = 16px, the same numbers as spacing in DESIGN.md */', '  --spacing: 1px; /* p-16 = 16px，数值直接对应 DESIGN.md 的 spacing */'), '}', '');
  return out.join('\n');
}

export function toTailwind3(d) {
  const map = (o, f) => Object.fromEntries(Object.keys(o).map((k) => [k, f(k)]));
  const theme = {
    screens: Object.fromEntries(d.breakpoints.slice(1).map((b) => [b.name === 'xxl' ? '2xl' : b.name, `${b.from}px`])),
    colors: { transparent: 'transparent', current: 'currentColor', ...map(d.colors.light, (k) => `var(--ds-color-${k})`) },
    spacing: { 0: '0px', px: '1px', ...map(d.spacing, (k) => `var(--ds-space-${k})`) },
    borderRadius: map(d.rounded, (k) => `var(--ds-radius-${k})`),
    boxShadow: map(d.elevation?.light ?? {}, (k) => `var(--ds-shadow-${k})`),
    fontFamily: { sans: 'var(--ds-font-sans)', mono: 'var(--ds-font-mono)', ...Object.fromEntries(ownFonts(d.typography).map((k) => [k, `var(--ds-font-${k})`])) },
    fontSize: Object.fromEntries(Object.entries(d.typography).map(([k, v]) => [k, [`${px(v.fontSize) / 16}rem`, { lineHeight: `${px(v.lineHeight) / 16}rem`, fontWeight: String(v.fontWeight) }]])),
  };
  return `// ${T('Generated by build-tokens.mjs for Tailwind v3', '由 build-tokens.mjs 生成，Tailwind v3')}: presets: [require('./design/tailwind.preset.cjs')]\nmodule.exports = { darkMode: ['selector', '[data-theme="dark"]'], theme: ${JSON.stringify(theme, null, 2)} };\n`;
}

// ---------- Color tools ----------
export const hexToRgb = (h) => { const s = h.replace('#', ''); const f = s.length === 3 ? [...s].map((c) => c + c).join('') : s; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const luminance = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const contrast = (a, b) => { const [x, y] = [luminance(hexToRgb(a)), luminance(hexToRgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/** Required foreground/background pairs. Text 4.5:1, graphics 3:1 (WCAG 2.2 AA). */
export function checkPairs(d) {
  const text = [['on-surface', 'background'], ['on-surface', 'surface'], ['on-surface-muted', 'background'], ['on-surface-muted', 'surface'], ['on-surface-muted', 'surface-alt'], ['on-surface-muted', 'surface-selected'], ['on-surface-subtle', 'background'], ['on-surface-subtle', 'surface'], ['on-primary', 'primary'], ['on-primary', 'primary-hover'], ['link', 'surface'], ['link', 'background'], ...['primary', 'success', 'warning', 'error', 'info'].map((k) => [`on-${k}-container`, `${k}-container`])];
  const graphic = [['outline-strong', 'surface'], ['success', 'surface'], ['warning', 'surface'], ['error', 'surface'], ['info', 'surface'], ['focus', 'background'], ['focus', 'surface']];
  const out = [];
  for (const mode of ['light', 'dark']) {
    const c = d.colors[mode];
    if (!c) continue;
    // Tinted chips must stand out from the card (a dark warning fill once matched the card, which hid the chip)
    const tint = ['primary', 'success', 'warning', 'error', 'info'].map((k) => [`${k}-container`, 'surface']);
    for (const [pairs, min, kind] of [[text, 4.5, 'text'], [graphic, 3, 'graphic'], [tint, 1.04, 'text']])
      for (const [f, b] of pairs) if (/^#/.test(c[f] ?? '') && /^#/.test(c[b] ?? '')) {
        const ratio = contrast(c[f], c[b]);
        const hue = Math.max(...hexToRgb(c[f]).map((v, i) => Math.abs(v - hexToRgb(c[b])[i])));
        if (ratio < min && !(min === 1.04 && hue >= 14)) out.push({ mode, kind, pair: `${f} / ${b}`, ratio: +ratio.toFixed(2), min });
      }
  }
  return out;
}
