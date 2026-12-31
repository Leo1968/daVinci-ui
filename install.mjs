#!/usr/bin/env node
// Installs the daVinci agent and its skill into Claude Code, Codex, Muse Code, Antigravity, Kimi Code and Qwen Code.
// Usage: node install.mjs [--tool claude,codex,muse,antigravity,kimi,qwen|all] [--project folder] [--dry-run] [--uninstall] [--force] [--lang en|zh]
// Or: node install.mjs check <URL or file>... scores a page and shows what to fix.
// Or: node install.mjs auto on|off|status... has Claude Code check the pages it changes. Off by default.
// By default it installs for the current user, only into tools found on this machine.
// --project installs into one project instead. Messages are in English, or in Chinese on a Chinese system.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
// `check` scores a page and `auto` sets up the automatic check. Neither installs the agent
const COMMAND = { check: 'audit.mjs', auto: 'auto.mjs' }[process.argv[2]];
if (COMMAND) {
  if (!process.argv.includes('--lang')) process.env.DS_LANG ??= process.env.LC_ALL || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale;
  await import(`./skills/frontend-ui-design-system/scripts/${COMMAND}`);
  process.exit(); // audit.mjs ends the process itself
}
const SKILL = 'frontend-ui-design-system', AGENT = 'davinci', OLD_AGENT = 'daVinci', MARK = 'davinci-ui';
const TOOLS = { claude: 'Claude Code', codex: 'Codex', muse: 'Muse Code', antigravity: 'Antigravity', kimi: 'Kimi Code', qwen: 'Qwen Code' };

const argv = process.argv.slice(2);
const at = argv.indexOf('--lang');
const locale = at >= 0 ? argv.splice(at, 2)[1] ?? '' : process.env.LC_ALL || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale;
const T = (en, zh) => (/^zh/i.test(locale) ? zh : en);
const need = (k, v) => { if (!v || v.startsWith('--')) { console.error(T(`--${k} needs a value`, `--${k} 后面缺少取值`)); process.exit(2); } return v; };
if (at >= 0) need('lang', locale);
const o = {};
for (let i = 0; i < argv.length; i++) { const k = argv[i].replace(/^--/, ''); if (['tool', 'project'].includes(k)) o[k] = need(k, argv[++i]); else if (['dry-run', 'uninstall', 'force', 'help'].includes(k)) o[k] = true; else { console.error(T(`Unknown option: ${argv[i]}`, `不认识的参数：${argv[i]}`)); process.exit(2); } }
if (o.help) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 7).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(0); }

const home = os.homedir(); const project = o.project && path.resolve(o.project);
if (project && !fs.existsSync(project)) { console.error(T(`Folder not found: ${project}`, `目录不存在：${project}`)); process.exit(2); }
const muse = path.join(process.env.XDG_CONFIG_HOME || path.join(home, '.config'), 'muse');
const kimi = process.env.KIMI_CODE_HOME || path.join(home, '.kimi-code');
const present = { claude: path.join(home, '.claude'), codex: path.join(home, '.codex'), muse, antigravity: path.join(home, '.gemini'), kimi, qwen: path.join(home, '.qwen') };
let tools = o.tool ? (o.tool === 'all' ? Object.keys(TOOLS) : o.tool.split(',')) : project ? Object.keys(TOOLS) : Object.keys(TOOLS).filter((t) => fs.existsSync(present[t]));
for (const t of tools) if (!TOOLS[t]) { console.error(T(`Unknown tool: ${t} (choose ${Object.keys(TOOLS).join(', ')})`, `没有这个工具：${t}（可选 ${Object.keys(TOOLS).join('、')}）`)); process.exit(2); }
if (!tools.length) { console.error(T('No supported tool found. Name one with --tool, such as --tool codex', '没有找到已安装的工具。用 --tool 指定，例如 --tool codex')); process.exit(2); }

const base = project ?? home;
const skillAt = (t) => path.join(base, { claude: '.claude/skills', qwen: '.qwen/skills' }[t] ?? '.agents/skills', SKILL);
const agentAt = (t) => ({
  claude: path.join(base, '.claude/agents', `${AGENT}.md`),
  codex: path.join(base, '.codex/agents', `${AGENT}.toml`),
  muse: project ? path.join(base, '.agents/agents', `${AGENT}.md`) : path.join(muse, 'agents', `${AGENT}.md`),
  antigravity: project ? path.join(base, '.agents/agents', `${AGENT}.md`) : path.join(home, '.gemini/config/agents', `${AGENT}.md`),
  kimi: path.join(project ? path.join(base, '.kimi-code') : kimi, 'agents', `${AGENT}.md`),
  qwen: path.join(base, '.qwen/agents', `${AGENT}.md`),
})[t];

const body = fs.readFileSync(path.join(root, 'templates/davinci.md'), 'utf8').trim();
const desc = fs.readFileSync(path.join(root, 'templates/description.txt'), 'utf8').trim();
const render = (t) => {
  // Relative paths inside a project still work after teammates clone it
  const dir = project ? path.relative(project, skillAt(t)).split(path.sep).join('/') : skillAt(t).split(path.sep).join('/');
  const text = body.replaceAll('{{SKILL}}', () => dir);
  if (t === 'codex') return `# ${MARK}\nname = "${AGENT}"\ndescription = ${JSON.stringify(desc)}\ndeveloper_instructions = '''\n${text}\n'''\n`;
  return `---\nname: ${AGENT}\ndescription: ${JSON.stringify(desc)}\n---\n<!-- ${MARK} -->\n\n${text}\n`;
};

const VERB = { install: [T('would install', '将安装'), T('installed', '已安装')], remove: [T('would remove', '将删除'), T('removed', '已删除')] };
const ours = (f) => { try { return fs.readFileSync(f, 'utf8').includes(MARK); } catch { return false; } };
// Up to 1.3.0 the file was called daVinci. Match the exact name, because macOS and Windows treat both spellings as one file
const oldAt = (t) => { const a = agentAt(t), dir = path.dirname(a), n = OLD_AGENT + path.extname(a), f = path.join(dir, n); return fs.existsSync(dir) && fs.readdirSync(dir).includes(n) && ours(f) ? f : null; };
const show = (f) => (f.startsWith(home) ? `~${f.slice(home.length)}` : f);
const done = new Set(); let skipped = 0;
const act = (label, f, fn) => { if (done.has(f)) return console.log(T(`  shared     ${show(f)}`, `  共用  ${show(f)}`)); done.add(f); if (!o['dry-run']) fn(); console.log(`  ${VERB[label][o['dry-run'] ? 0 : 1]}  ${show(f)}`); };

for (const t of tools) {
  console.log(TOOLS[t]);
  const s = skillAt(t), a = agentAt(t), old = oldAt(t);
  if (o.uninstall) {
    if (old) act('remove', old, () => fs.rmSync(old));
    if (ours(a)) act('remove', a, () => fs.rmSync(a));
    // Keep the shared skill folder while another tool still uses it
    const shared = Object.keys(TOOLS).some((x) => !tools.includes(x) && skillAt(x) === s && (ours(agentAt(x)) || oldAt(x)));
    if (fs.existsSync(path.join(s, 'SKILL.md')) && !shared) act('remove', s, () => fs.rmSync(s, { recursive: true }));
    if (t === 'claude') {
      process.env.DS_LANG ??= locale;
      const { off, projects, settingsOf, status } = await import(`./skills/${SKILL}/scripts/lib/auto.mjs`);
      try { for (const p of project ? [project].filter(status) : projects()) act('remove', settingsOf(p) + T(' (automatic check)', '（自动检查）'), () => off(p)); } catch (e) { console.log(`  ${e.message}`); skipped++; }
    }
    continue;
  }
  if (fs.existsSync(a) && !ours(a) && !o.force) { console.log(T(`  skipped    ${show(a)} exists and was not written by this installer. Rename it and try again, or overwrite it with --force`, `  跳过  ${show(a)} 已存在且不是本工具写的。改名后重试，或加 --force 覆盖`)); skipped++; continue; }
  act('install', s, () => { fs.rmSync(s, { recursive: true, force: true }); fs.cpSync(path.join(root, 'skills', SKILL), s, { recursive: true }); });
  if (old) act('remove', old, () => fs.rmSync(old));
  act('install', a, () => { fs.mkdirSync(path.dirname(a), { recursive: true }); fs.writeFileSync(a, render(t)); });
}
if (!o.uninstall && !o['dry-run'] && !skipped) console.log(T('\nRestart the tool, then say: Have davinci build a ... page', '\n重新打开工具后说：让 davinci 做一个……页面'));
process.exit(skipped ? 1 : 0);
