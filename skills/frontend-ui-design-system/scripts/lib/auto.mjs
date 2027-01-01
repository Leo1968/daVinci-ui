// Turns the automatic check in Claude Code on and off. It is off until someone turns it on for a project.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { T } from './lang.mjs';

const skill = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
// The hooks need files that stay in place. npx may clear its own folder at any time
export const home = path.join(os.homedir(), '.claude', 'davinci-ui');
const script = path.join(home, 'scripts', 'auto.mjs');
const list = path.join(home, 'projects.json');
export const settingsOf = (project) => path.join(project, '.claude', 'settings.local.json');

const readJson = (f, none) => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { if (e.code === 'ENOENT') return none; throw e; } };
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
function readSettings(project) {
  const f = settingsOf(project); let s;
  try { s = readJson(f, {}); } catch {}
  if (!isObject(s) || (s.hooks !== undefined && !isObject(s.hooks)) || Object.values(s.hooks ?? {}).some((v) => !Array.isArray(v))) throw new Error(T(`${f} could not be read, so nothing was changed. Fix its JSON and try again.`, `读不懂 ${f}，所以没有做任何改动。请先修好里面的 JSON。`));
  return s;
}
const ours = (h) => Array.isArray(h?.args) && h.args[0] === script;
/** Takes this tool's hooks out and leaves everyone else's alone. */
function strip(settings) {
  for (const [event, groups] of Object.entries(settings.hooks ?? {})) {
    if (!groups.some((g) => g?.hooks?.some?.(ours))) continue;
    const rest = groups.map((g) => (g?.hooks?.some?.(ours) ? { ...g, hooks: g.hooks.filter((h) => !ours(h)) } : g)).filter((g) => !Array.isArray(g?.hooks) || g.hooks.length);
    if (rest.length) settings.hooks[event] = rest; else delete settings.hooks[event];
  }
  if (settings.hooks && !Object.keys(settings.hooks).length) delete settings.hooks;
  return settings;
}
// The settings file is for one person. Git ignores it through .git/info/exclude, which stays on this computer
const MARK = '# daVinci automatic check';
const git = (project, ...args) => spawnSync('git', args, { cwd: project, encoding: 'utf8' });
function exclude(project) {
  const r = git(project, 'rev-parse', '--show-prefix', '--git-path', 'info/exclude'); if (r.status !== 0) return null;
  const [prefix, file] = r.stdout.split(/\r?\n/);
  return { file: path.resolve(project, file), lines: `${MARK}\n/${prefix.replace(/[\\*?[\]]/g, '\\$&')}.claude/settings.local.json\n` };
}
/** Returns whether Git leaves the settings file alone. It can't when the file was committed before. */
function ignore(project) {
  const ignored = () => git(project, 'check-ignore', '-q', '.claude/settings.local.json').status === 0;
  try {
    if (ignored()) return true;
    const x = exclude(project); if (!x || git(project, 'ls-files', '--error-unmatch', '.claude/settings.local.json').status === 0) return false;
    const old = fs.existsSync(x.file) ? fs.readFileSync(x.file, 'utf8') : '';
    fs.mkdirSync(path.dirname(x.file), { recursive: true });
    fs.appendFileSync(x.file, (old && !old.endsWith('\n') ? '\n' : '') + x.lines);
    return ignored();
  } catch { return false; }
}
function unignore(project) {
  try { const x = exclude(project), s = fs.readFileSync(x.file, 'utf8'); if (s.includes(x.lines)) fs.writeFileSync(x.file, s.replace(x.lines, () => '')); } catch {}
}
/** The addresses that the automatic check opens in this project, or null when it is off. */
export function status(project) {
  const run = (readSettings(project).hooks?.Stop ?? []).flatMap((g) => g?.hooks ?? []).find(ours);
  return run ? run.args.filter((_, i) => run.args[i - 1] === '--url') : null;
}
export const projects = () => { try { return readJson(list, []).filter((p) => { try { return status(p); } catch { return true; } }); } catch { return []; } };

/** Returns whether Git ignores the settings file. */
export function on(project, urls, lang) {
  const settings = strip(readSettings(project)); // before anything is written
  const known = projects();
  for (const d of ['scripts', 'assets']) {
    if (path.resolve(skill) === path.resolve(home)) break;
    fs.rmSync(path.join(home, d), { recursive: true, force: true });
    fs.cpSync(path.join(skill, d), path.join(home, d), { recursive: true, filter: (f) => !/[\\/]scripts[\\/]selftest(\.mjs)?$/.test(f) });
  }
  try {
    const pw = fs.realpathSync(path.dirname(createRequire(path.join(skill, 'scripts/x.js')).resolve('playwright-core/package.json'))), to = path.join(home, 'node_modules/playwright-core');
    if (pw !== path.resolve(to)) { fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(pw, to, { recursive: true }); }
  } catch {} // the check also looks in the project and among the global packages
  // Find out now, not after the first edit, whether a browser starts
  const page = path.join(home, 'try.html');
  fs.writeFileSync(page, '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Try</title><h1>Try</h1></html>');
  const r = spawnSync(process.execPath, [path.join(home, 'scripts/audit.mjs'), 'check', page, '--system', 'apple', '--viewports', 'phone=390x844', '--out', path.join(home, 'try'), '--lang', lang], { cwd: project, encoding: 'utf8' });
  fs.rmSync(page); fs.rmSync(path.join(home, 'try'), { recursive: true, force: true });
  if (r.status !== 0 && r.status !== 1) { if (!known.length) fs.rmSync(home, { recursive: true, force: true }); throw new Error(r.stderr.trim().split('\n').filter((l) => !l.includes('try.html')).join('\n')); }

  const hook = (cmd, timeout, extra = {}) => ({ type: 'command', command: 'node', args: [script, cmd, ...urls.flatMap((u) => ['--url', u]), '--lang', lang], timeout, ...extra });
  settings.hooks ??= {};
  (settings.hooks.PreToolUse ??= []).push({ matcher: 'Bash', hooks: [hook('before', 10)] });
  (settings.hooks.PostToolUse ??= []).push({ matcher: 'Edit|Write|MultiEdit', hooks: [hook('record', 10)] });
  // A command that fails may have changed files before that, and Claude Code reports it as another event
  for (const event of ['PostToolUse', 'PostToolUseFailure']) (settings.hooks[event] ??= []).push({ matcher: 'Bash', hooks: [hook('after', 10)] });
  (settings.hooks.Stop ??= []).push({ hooks: [hook('run', 180, { statusMessage: T('daVinci is checking the pages', 'daVinci 正在检查页面') })] });
  fs.mkdirSync(path.dirname(settingsOf(project)), { recursive: true });
  fs.writeFileSync(settingsOf(project), JSON.stringify(settings, null, 2) + '\n');
  fs.writeFileSync(list, JSON.stringify([...new Set([...known, project])], null, 1));
  return ignore(project);
}

/** Returns false when it was off already. The copy goes when no project uses it any more. */
export function off(project) {
  const was = status(project);
  if (was) {
    const f = settingsOf(project), settings = strip(readSettings(project));
    if (Object.keys(settings).length) fs.writeFileSync(f, JSON.stringify(settings, null, 2) + '\n');
    else { fs.rmSync(f); if (!fs.readdirSync(path.dirname(f)).length) fs.rmdirSync(path.dirname(f)); }
    unignore(project);
  }
  if (fs.existsSync(home)) { const left = projects(); if (left.length) fs.writeFileSync(list, JSON.stringify(left, null, 1)); else fs.rmSync(home, { recursive: true, force: true }); }
  return !!was;
}
