#!/usr/bin/env node
// 把 daVinci agent 和它用的 Skill 装进 Claude Code、Codex、Muse Code、Antigravity。
// 用法：node install.mjs [--tool claude,codex,muse,antigravity|all] [--project 目录] [--dry-run] [--uninstall] [--force]
// 默认装给当前用户，只装到本机已有的工具。--project 改为只装进某个项目。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const SKILL = 'frontend-ui-design-system', AGENT = 'daVinci', MARK = 'davinci-ui';
const TOOLS = { claude: 'Claude Code', codex: 'Codex', muse: 'Muse Code', antigravity: 'Antigravity' };

const argv = process.argv.slice(2); const o = {};
for (let i = 0; i < argv.length; i++) { const k = argv[i].replace(/^--/, ''); if (['tool', 'project'].includes(k)) o[k] = argv[++i]; else if (['dry-run', 'uninstall', 'force', 'help'].includes(k)) o[k] = true; else { console.error(`不认识的参数：${argv[i]}`); process.exit(2); } }
if (o.help) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 5).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(0); }

const home = os.homedir(); const project = o.project && path.resolve(o.project);
if (project && !fs.existsSync(project)) { console.error(`目录不存在：${project}`); process.exit(2); }
const muse = path.join(process.env.XDG_CONFIG_HOME || path.join(home, '.config'), 'muse');
const present = { claude: path.join(home, '.claude'), codex: path.join(home, '.codex'), muse, antigravity: path.join(home, '.gemini') };
let tools = o.tool ? (o.tool === 'all' ? Object.keys(TOOLS) : o.tool.split(',')) : project ? Object.keys(TOOLS) : Object.keys(TOOLS).filter((t) => fs.existsSync(present[t]));
for (const t of tools) if (!TOOLS[t]) { console.error(`没有这个工具：${t}（可选 ${Object.keys(TOOLS).join('、')}）`); process.exit(2); }
if (!tools.length) { console.error('没有找到已安装的工具。用 --tool 指定，例如 --tool codex'); process.exit(2); }

const base = project ?? home;
const skillAt = (t) => path.join(base, t === 'claude' ? '.claude/skills' : '.agents/skills', SKILL);
const agentAt = (t) => ({
  claude: path.join(base, '.claude/agents', `${AGENT}.md`),
  codex: path.join(base, '.codex/agents', `${AGENT}.toml`),
  muse: project ? path.join(base, '.agents/agents', `${AGENT}.md`) : path.join(muse, 'agents', `${AGENT}.md`),
  antigravity: project ? path.join(base, '.agents/agents', `${AGENT}.md`) : path.join(home, '.gemini/config/agents', `${AGENT}.md`),
})[t];

const body = fs.readFileSync(path.join(root, 'templates/daVinci.md'), 'utf8').trim();
const desc = fs.readFileSync(path.join(root, 'templates/description.txt'), 'utf8').trim();
const render = (t) => {
  // 项目内用相对路径，团队成员克隆后仍然有效
  const dir = project ? path.relative(project, skillAt(t)).split(path.sep).join('/') : skillAt(t).split(path.sep).join('/');
  const text = body.replaceAll('{{SKILL}}', () => dir);
  if (t === 'codex') return `# ${MARK}\nname = "${AGENT}"\ndescription = ${JSON.stringify(desc)}\ndeveloper_instructions = '''\n${text}\n'''\n`;
  return `---\nname: ${AGENT}\ndescription: ${JSON.stringify(desc)}\n---\n<!-- ${MARK} -->\n\n${text}\n`;
};

const ours = (f) => { try { return fs.readFileSync(f, 'utf8').includes(MARK); } catch { return false; } };
const show = (f) => (f.startsWith(home) ? `~${f.slice(home.length)}` : f);
const done = new Set(); let skipped = 0;
const act = (label, f, fn) => { if (done.has(f)) return console.log(`  共用  ${show(f)}`); done.add(f); if (!o['dry-run']) fn(); console.log(`  ${o['dry-run'] ? '将' : '已'}${label}  ${show(f)}`); };

for (const t of tools) {
  console.log(TOOLS[t]);
  const s = skillAt(t), a = agentAt(t);
  if (o.uninstall) {
    if (ours(a)) act('删除', a, () => fs.rmSync(a));
    // 其他工具还在用共享的 Skill 目录时先保留
    const shared = Object.keys(TOOLS).some((x) => !tools.includes(x) && skillAt(x) === s && ours(agentAt(x)));
    if (fs.existsSync(path.join(s, 'SKILL.md')) && !shared) act('删除', s, () => fs.rmSync(s, { recursive: true }));
    continue;
  }
  if (fs.existsSync(a) && !ours(a) && !o.force) { console.log(`  跳过  ${show(a)} 已存在且不是本工具写的。改名后重试，或加 --force 覆盖`); skipped++; continue; }
  act('安装', s, () => { fs.rmSync(s, { recursive: true, force: true }); fs.cpSync(path.join(root, 'skills', SKILL), s, { recursive: true }); });
  act('安装', a, () => { fs.mkdirSync(path.dirname(a), { recursive: true }); fs.writeFileSync(a, render(t)); });
}
if (!o.uninstall && !o['dry-run'] && !skipped) console.log('\n重新打开工具后说：让 daVinci 做一个……页面');
process.exit(skipped ? 1 : 0);
