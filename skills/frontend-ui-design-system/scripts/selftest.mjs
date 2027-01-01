#!/usr/bin/env node
// Self-test: the good sample must have no errors in all four presets, and the broken sample must trigger every kind of problem. Usage: node selftest.mjs
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lang, T } from './lib/lang.mjs';
import { loadPreset } from './lib/preset.mjs';
import { build } from './build-tokens.mjs';
import { isWall, normalize } from './lib/check.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)); const skill = path.join(here, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-selftest-')); let bad = 0;
const say = (ok, m) => { console.log(T(`${ok ? 'pass' : 'FAIL'}  ${m}`, `${ok ? '通过' : '失败'}  ${m}`)); if (!ok) bad++; };
const node = (cwd, ...args) => new Promise((done) => { const p = spawn(process.execPath, args, { cwd }); let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); p.on('close', (status) => done({ status, out })); });
const read = (dir, out) => JSON.parse(fs.readFileSync(path.join(dir, out, 'report.json'), 'utf8'));
const audit = async (dir, f) => { const out = `out-${f}`; const r = await node(dir, path.join(here, 'audit.mjs'), f, '--design', 'DESIGN.md', '--out', out, '--lang', lang); if (r.status === 2 || r.status === null) { console.error(r.out); process.exit(2); } return read(dir, out); };
// A small page without faults, for the checks that need no DESIGN.md
const page = (style, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>A page</title><style>body{margin:0;padding:40px;font:16px/24px sans-serif;color:#222;background:#fff}h1{font-size:28px;line-height:36px;margin:0 0 16px}main{max-width:720px;margin:0 auto}${style}</style></head><body><main><h1>Orders</h1>${body}</main></body></html>`;
const LINE = '<p>These orders are open. Each one shows the customer, the ship date and the amount.</p>'; // one full line, so the page doesn't lean to the left
// auto: the hooks for Claude Code, with a home folder of their own so that the real one stays as it is
// It runs next to the other checks, because each step waits for the one before
const autoTests = (async () => {
  const adir = path.join(tmp, 'auto'), ahome = path.join(tmp, 'home'), copy = path.join(ahome, '.claude/davinci-ui'), aset = path.join(adir, '.claude/settings.local.json');
  const caches = { darwin: 'Library/Caches', linux: '.cache' }[process.platform]; // where Playwright keeps its browser. It depends on the home folder
  const aenv = { ...process.env, HOME: ahome, USERPROFILE: ahome, CLAUDE_PROJECT_DIR: adir, ...(caches && !process.env.PLAYWRIGHT_BROWSERS_PATH ? { PLAYWRIGHT_BROWSERS_PATH: path.join(os.homedir(), caches, 'ms-playwright') } : {}) };
  const auto = (args, input = '', env = {}) => new Promise((done) => {
    const p = spawn(process.execPath, args, { cwd: adir, env: { ...aenv, ...env } }); let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; }); p.stdin.on('error', () => {}); p.stdin.end(input);
    p.on('close', (status) => { let json = null; try { json = JSON.parse(out); } catch {} done({ status, out: out + err, json }); });
  });
  const autoCli = (...args) => auto([path.join(here, 'auto.mjs'), ...args, '--lang', 'en']);
  const hooksOf = () => JSON.parse(fs.readFileSync(aset, 'utf8')).hooks;
  const send = (cmd, prompt, file, toolId) => auto([path.join(copy, 'scripts/auto.mjs'), cmd, '--lang', 'en'], JSON.stringify({ session_id: 's', prompt_id: prompt, cwd: adir, tool_use_id: toolId, tool_input: file && { file_path: path.join(adir, file) } }));
  const save = (file, text) => { fs.mkdirSync(path.dirname(path.join(adir, file)), { recursive: true }); fs.writeFileSync(path.join(adir, file), text); };
  fs.mkdirSync(ahome); fs.mkdirSync(adir);
  save('.claude/settings.local.json', '{ "hooks": ');
  const refused = await autoCli('on');
  say(refused.status === 2 && fs.readFileSync(aset, 'utf8') === '{ "hooks": ' && !fs.existsSync(copy), T('auto changes nothing when the settings file is broken', 'auto：设置文件有误时不做任何改动'));
  const theirs = { model: 'x', hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo theirs' }] }] } };
  save('.claude/settings.local.json', JSON.stringify(theirs));
  say(/off/.test((await autoCli('status')).out), T('auto is off until someone turns it on', 'auto：默认关闭'));
  say((await autoCli('on', '--url', 'example.com')).status === 2 && !fs.existsSync(copy), T('auto refuses an address on another computer', 'auto：拒绝不在本机的地址'));
  // A Mac app passes no LANG on, so there the system itself has to be asked. The stand-in answers for it
  const bin = path.join(tmp, 'bin'); fs.mkdirSync(bin); fs.writeFileSync(path.join(bin, 'defaults'), '#!/bin/sh\nprintf \'(\\n    "zh-Hans-CN",\\n    "en-CN"\\n)\\n\'\n', { mode: 0o755 });
  const chinese = { DS_LANG: undefined, LC_ALL: undefined, LANG: process.platform === 'darwin' ? undefined : 'zh_CN.UTF-8', PATH: `${bin}${path.delimiter}${process.env.PATH}` };
  const agit = (...args) => spawnSync('git', args, { cwd: adir, encoding: 'utf8' }), excluded = path.join(adir, '.git/info/exclude');
  agit('init', '-q'); fs.mkdirSync(path.dirname(excluded), { recursive: true }); fs.writeFileSync(excluded, '# mine\nnotes/');
  const turnedOn = [await autoCli('on'), await auto([path.join(here, 'auto.mjs'), 'on'], '', chinese)];
  say(hooksOf().Stop[1]?.hooks[0].args.at(-1) === 'zh' && /自动检查/.test(turnedOn[1].out), T('auto follows the language of the system', 'auto：跟随系统语言'));
  say(!/settings\.local/.test(agit('status', '--porcelain', '-uall').stdout) && fs.readFileSync(excluded, 'utf8').match(/settings\.local\.json/g)?.length === 1, T('auto on has Git ignore the settings file, once', 'auto on：让 Git 忽略设置文件，只加一次'));
  say(turnedOn.every((r) => r.status === 0) && hooksOf().Stop.length === 2 && hooksOf().PreToolUse.length === 1 && hooksOf().PostToolUse.length === 2 && hooksOf().PreToolUse[0].matcher === 'Bash' && hooksOf().PostToolUse[1].matcher === 'Bash' && hooksOf().PostToolUseFailure?.length === 1 && hooksOf().PostToolUseFailure[0].matcher === 'Bash' && hooksOf().Stop[0].hooks[0].command === 'echo theirs', T('auto on adds its hooks once and keeps the others', 'auto on：只加一次钩子，并保留别人的'));
  if (turnedOn[1].status) console.log(turnedOn[1].out);
  else {
    const wide = '<div class="b">Too wide</div>', withWide = page('.b{width:1600px;background:#eee;padding:16px}', LINE + wide);
    save('index.html', withWide); save('other.html', page('', LINE)); save('part.html', '<p style="width:3000px">A fragment</p>');
    say((await send('run', 'p1')).out === '', T('auto says nothing when no page was edited', 'auto：没改页面时不出声'));
    await send('record', 'p1', 'index.html'); await send('record', 'p1', 'part.html');
    const back = await send('run', 'p1');
    say(back.json?.decision === 'block' && /overflow/.test(back.json.reason) && /index\.html/.test(back.json.reason) && !/other\.html|part\.html/.test(back.json.reason), T('auto sends the errors of an edited page back', 'auto：把改过的页面里的错误送回去'));
    say((await send('run', 'p1')).out === '', T('auto lets Claude stop when it decides to leave an error', 'auto：Claude 决定不改时可以正常收尾'));
    await send('record', 'p2', 'index.html');
    say(/Left from before/.test((await send('run', 'p2')).json?.systemMessage ?? ''), T('auto does not bring up an old error again in the next request', 'auto：下一次请求不再重提旧错误'));
    save('index.html', withWide.replace(LINE, `${LINE}<p style="color:#ccc">Too pale</p>`)); await send('record', 'p3', 'index.html');
    const fresh = (await send('run', 'p3')).json?.reason ?? '';
    say(/contrast/.test(fresh) && !/overflow/.test(fresh), T('auto still reports a new error next to an old one', 'auto：旧错误旁边的新错误仍然会报'));
    const rounds = []; for (let i = 0; i < 3; i++) { await send('record', 'p3', 'index.html'); rounds.push((await send('run', 'p3')).json); }
    say(rounds[0]?.decision === 'block' && rounds[1]?.decision === 'block' && !rounds[2]?.decision && /after 3 rounds/.test(rounds[2]?.systemMessage), T('auto gives up after three rounds and says what is left', 'auto：三轮后停下，并说明还剩什么'));
    save('css/a.css', 'p { margin: 0 0 16px; }'); save('index.html', page('', LINE).replace('</title>', '</title><link rel="stylesheet" href="css/a.css?v=1">')); await send('record', 'p4', 'css/a.css');
    const css = (await send('run', 'p4')).json?.systemMessage ?? '';
    say(/index\.html 100\/100/.test(css) && !/other/.test(css), T('auto checks the page that links an edited style file', 'auto：样式改动时检查引用它的页面'));
    save('a.tsx', ''); await send('record', 'p5', 'a.tsx');
    say(/--url/.test((await send('run', 'p5')).json?.systemMessage ?? ''), T('auto asks for the address when it cannot tell which page shows an edit', 'auto：不知道看哪个页面时提示加地址'));
    await send('record', 'p6', '../outside.html'); fs.writeFileSync(path.join(tmp, 'outside.html'), withWide);
    say((await send('run', 'p6')).out === '' && (await auto([path.join(copy, 'scripts/auto.mjs'), 'run'], 'not json')).status === 0, T('auto ignores files outside the project and never fails', 'auto：不管项目外的文件，自身出错也不挡路'));
    save('a.ts', 'export const a = 1');
    await send('record', 'p7', 'a.ts'); const firstHint = await send('run', 'p7');
    await send('record', 'p7', 'a.ts'); const samePrompt = await send('run', 'p7');
    await send('record', 'p8', 'a.ts'); const nextHint = await send('run', 'p8');
    say(/--url/.test(firstHint.json?.systemMessage ?? '') && samePrompt.out === '' && /--url/.test(nextHint.json?.systemMessage ?? ''), T('auto warns once per request when a script has no known page', 'auto：脚本找不到页面时每次请求提示一次'));
    save('bash-existing.html', page('', LINE));
    const beforeBash = await send('before', 'p9', null, 'bash-1');
    say(beforeBash.status === 0 && beforeBash.out === '' && fs.readdirSync(path.join(copy, 'sessions/s')).some((f) => f.startsWith('bash-')), T('auto snapshots UI files before Bash', 'auto：Bash 前记录界面文件快照'));
    if (beforeBash.out) console.log(beforeBash.out);
    save('bash-existing.html', withWide); save('bash-new.html', withWide);
    const afterBash = await send('after', 'p9', null, 'bash-1');
    say(afterBash.status === 0 && afterBash.out === '', T('auto compares UI files after Bash without hook errors', 'auto：Bash 后比较界面文件且钩子无错误'));
    if (afterBash.out) console.log(afterBash.out);
    const editsFile = path.join(copy, 'sessions/s/edits');
    const edits = fs.existsSync(editsFile) ? fs.readFileSync(editsFile, 'utf8').trim().split('\n').map((line) => path.basename(JSON.parse(line))).sort() : [];
    say(JSON.stringify(edits) === JSON.stringify(['bash-existing.html', 'bash-new.html']), T('auto records only files Bash created or changed', 'auto：只记录 Bash 新建或改过的文件'));
    const bashResult = await send('run', 'p9');
    say(bashResult.json?.decision === 'block' && /bash-existing\.html/.test(bashResult.json.reason) && /bash-new\.html/.test(bashResult.json.reason) && !/index\.html|other\.html/.test(bashResult.json.reason), T('auto checks pages changed through Bash', 'auto：检查 Bash 改过的页面'));
    await send('before', 'p10', null, 'bash-2'); await send('after', 'p10', null, 'bash-2');
    say((await send('run', 'p10')).out === '', T('auto ignores a Bash command that changed no UI file', 'auto：Bash 没改界面文件时不检查'));
    // A command that fails may have changed files first. Claude Code reports it as another event, so this runs whatever is registered there
    const recorded = () => { const names = fs.existsSync(editsFile) ? fs.readFileSync(editsFile, 'utf8').trim().split('\n').map((line) => path.basename(JSON.parse(line))).sort() : []; fs.rmSync(editsFile, { force: true }); return names.join(); };
    await send('before', 'p11', null, 'bash-3'); save('bash-failed.html', withWide);
    for (const h of (hooksOf().PostToolUseFailure ?? []).flatMap((g) => g.hooks)) await auto(h.args, JSON.stringify({ session_id: 's', prompt_id: 'p11', cwd: adir, hook_event_name: 'PostToolUseFailure', tool_name: 'Bash', tool_use_id: 'bash-3', error: 'Exit code 1' }));
    say(recorded() === 'bash-failed.html', T('auto records files changed by a Bash command that failed', 'auto：Bash 命令失败时也记录它改过的文件'));
    // More entries than one scan covers. Deleting some brings a page into view that was there all along
    for (let i = 0; i < 5000; i++) save(`big/f${String(i).padStart(4, '0')}.txt`, '');
    save('big/z-old.html', page('', LINE));
    await send('before', 'p12', null, 'bash-4');
    for (let i = 0; i < 200; i++) fs.rmSync(path.join(adir, `big/f${String(i).padStart(4, '0')}.txt`));
    save('big/a-new.html', page('', LINE)); save('bash-new.html', page('', LINE));
    const bigFirst = await send('after', 'p12', null, 'bash-4'), bigEdits = recorded();
    say(bigEdits === 'a-new.html,bash-new.html', T('auto does not take an old file for a change when a scan was cut short', 'auto：扫描不完整时不把旧文件当成改动'));
    if (bigEdits !== 'a-new.html,bash-new.html') console.log(bigEdits);
    for (let i = 0; i < 200; i++) save(`big/f${String(i).padStart(4, '0')}.txt`, '');
    await send('before', 'p12', null, 'bash-5'); const bigSame = await send('after', 'p12', null, 'bash-5');
    await send('before', 'p13', null, 'bash-6'); const bigNext = await send('after', 'p13', null, 'bash-6');
    say(/5000/.test(bigFirst.json?.systemMessage ?? '') && bigSame.out === '' && /5000/.test(bigNext.json?.systemMessage ?? ''), T('auto says once per request that a project is too big to scan', 'auto：项目太大扫描不完时，每次请求只提示一次'));
    fs.rmSync(path.join(adir, 'big'), { recursive: true }); fs.rmSync(editsFile, { force: true });
    say((await autoCli('off')).status === 0 && JSON.stringify(JSON.parse(fs.readFileSync(aset, 'utf8'))) === JSON.stringify(theirs) && !fs.existsSync(copy), T('auto off puts the settings back and removes its files', 'auto off：还原设置并删掉自己的文件'));
    say(fs.readFileSync(excluded, 'utf8') === '# mine\nnotes/\n', T('auto off takes its line out of the Git exclude file', 'auto off：删掉在 Git 忽略列表里加的那一行'));
    const installer = path.join(skill, '../../install.mjs');
    if (fs.existsSync(installer)) {
      await autoCli('on'); const gone = await auto([installer, '--uninstall', '--tool', 'claude', '--lang', 'en']);
      say(gone.status === 0 && !hooksOf().PostToolUse && !fs.existsSync(copy), T('uninstalling turns the automatic check off', '卸载时会关闭自动检查'));
    }
  }
})();
// Each audit starts its own browser, so run them side by side
await Promise.all(['apple', 'material', 'fluent', 'carbon'].map(async (id) => {
  const dir = path.join(tmp, id); fs.mkdirSync(dir);
  const p = loadPreset(id, lang); fs.writeFileSync(path.join(dir, 'DESIGN.md'), p.front + p.body);
  const b = build({ design: path.join(dir, 'DESIGN.md'), out: path.join(dir, 'design'), tailwind: null });
  say(!b.contrast.some((c) => c.kind === 'text'), T(`${id}: all text colors reach 4.5:1 in light and dark`, `${id}：明暗两套文字配色全部达到 4.5:1`));
  fs.copyFileSync(path.join(skill, 'assets/base.css'), path.join(dir, 'design/base.css'));
  for (const f of ['good.html', 'broken.html']) fs.copyFileSync(path.join(here, 'selftest', f), path.join(dir, f));
  const g = await audit(dir, 'good.html');
  say(g.errors === 0, T(`${id}: good sample, errors ${g.errors}, warnings ${g.warnings}`, `${id}：合格样例 ${g.errors} 个错误、${g.warnings} 个提醒`));
  g.findings.forEach((x) => console.log(`        ${x.level} [${x.rule}] ${x.msg} ${x.el} ${x.at.join(' ')}`));
}));
const cdir = path.join(tmp, 'carbon');
// A text role can have a font of its own. All of them used the font of `body` once, without a word
{
  const plain = path.join(tmp, 'material'), dir = path.join(tmp, 'fonts'); fs.mkdirSync(dir);
  const src = fs.readFileSync(path.join(plain, 'DESIGN.md'), 'utf8'), serif = src.replace(/(\n  headline:\n    fontFamily: )"[^"]*"/, '$1"Brand Serif, Georgia, serif"');
  fs.writeFileSync(path.join(dir, 'DESIGN.md'), serif);
  const css = (d, tailwind) => { build({ design: path.join(d, 'DESIGN.md'), out: path.join(d, 'design'), tailwind }); return fs.readFileSync(path.join(d, 'design/tokens.css'), 'utf8'); };
  const same = css(plain, null), own = css(dir, '4'); css(dir, '3');
  // What a role ends up with: its text variable names a font variable, which holds the fonts
  const fontOf = ['headline', 'title', 'body'].map((k) => own.match(new RegExp(`--ds-${own.match(new RegExp(`--ds-text-${k}: .*var\\(--ds-(font-[\\w-]+)\\)`))?.[1]}: ([^;]*);`))?.[1].split(',')[0]);
  say(serif !== src && fontOf.join() === 'Brand Serif,Roboto,Roboto', T(`a text role uses its own font from DESIGN.md, and the others keep theirs: ${fontOf.join(', ')}`, `DESIGN.md 里单独设的字体会生效，其他级别不变：${fontOf.join('、')}`));
  say(/--font-headline: var\(--ds-font-headline\)/.test(fs.readFileSync(path.join(dir, 'design/tailwind.css'), 'utf8')) && /"headline": "var\(--ds-font-headline\)"/.test(fs.readFileSync(path.join(dir, 'design/tailwind.preset.cjs'), 'utf8')), T('Tailwind gets a class for a text role with its own font', 'Tailwind 主题里有单独字体对应的类'));
  say([...same.matchAll(/--ds-font-([\w-]+):/g)].map((m) => m[1]).join() === 'sans,mono', T('no extra font variables when all roles share one font', '各级字体相同时不多出变量'));
}
// SVG text is judged against the shapes painted behind it, not against the page background
const svg = (fill) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>svg</title><link rel="stylesheet" href="design/tokens.css"><link rel="stylesheet" href="design/base.css"></head><body><main class="ds-page"><h1 class="ds-headline">Chart</h1><svg viewBox="0 0 200 80" width="300" height="120"><rect width="200" height="80" fill="#000"/><text x="10" y="40" font-size="14" fill="${fill}">Hello</text></svg></main></body></html>`;
fs.writeFileSync(path.join(cdir, 'svg-good.html'), svg('#fff')); fs.writeFileSync(path.join(cdir, 'svg-bad.html'), svg('#222'));
// Two versions in one place. A before/after slider shows one of them at each point, but the same layers without a background, or a card in the wrong place, do hide text
const wipe = (id, top, under = '') => `<div class="wipe" id="${id}"><div class="layer" style="${under}"><p class="${id}-a">Plan for the spring launch</p></div><div class="layer" style="${top}"><p class="${id}-b">Plan for the autumn launch</p></div></div>`;
const WIPES = { clip: [false, 'background:#fff;clip-path:inset(-8px -8px -8px 30%);pointer-events:none'], shape: [false, 'clip-path:polygon(70% 0,100% 0,100% 100%,70% 100%)', 'clip-path:inset(0 30% 0 0)'], width: [false, 'background:#fff;right:auto;width:120px;overflow:hidden;white-space:nowrap'], slide: [false, 'background:#fff'], clear: [true, 'clip-path:inset(0 0 0 30%)'], faded: [true, 'background:#fff;opacity:.5'], card: [true, 'background:#fff;left:40px;right:auto;bottom:auto;width:200px'], drop: [true, 'background:#fff;bottom:auto;height:30px'] };
fs.writeFileSync(path.join(cdir, 'wipe.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>wipe</title><link rel="stylesheet" href="design/tokens.css"><link rel="stylesheet" href="design/base.css"><style>.wipe{position:relative;height:96px;width:300px;margin-top:400px}.layer{position:absolute;inset:0}.layer p{margin:0;padding:16px}</style></head><body><main class="ds-page"><h1 class="ds-headline">Layers</h1>${Object.entries(WIPES).map(([id, [, ...s]]) => wipe(id, ...s)).join('')}</main></body></html>`);
for (const f of ['real.html', 'states.html']) fs.copyFileSync(path.join(here, 'selftest', f), path.join(cdir, f));
const [brokenReport, realReport, statesReport, wipeReport, ...svgReports] = await Promise.all(['broken.html', 'real.html', 'states.html', 'wipe.html', 'svg-good.html', 'svg-bad.html'].map((f) => audit(cdir, f)));
for (const [id, [want]] of Object.entries(WIPES)) say(wipeReport.findings.some((x) => x.rule === 'overlap' && x.el.includes(`p.${id}-`)) === want, want ? T(`stacked text is reported when both show or one is hidden by accident: ${id}`, `两层文字都露出或被意外盖住时会报：${id}`) : T(`stacked text is not reported when one layer replaces the other: ${id}`, `一层替换另一层时不误报：${id}`));
// Patterns from well-known sites: the ok- blocks were once reported by mistake, and the bad- blocks next to them are real faults of the same kind.
// The focus check names an element by its text, so look for that too
const real = fs.readFileSync(path.join(here, 'selftest/real.html'), 'utf8');
const about = (c) => { const text = real.match(new RegExp(`class="[^"]*\\b${c}\\b[^>]*>([^<]+)<`))?.[1]; return realReport.findings.filter((x) => new RegExp(`\\.${c}(?![\\w-])`).test(`${x.el} ${x.msg}`) || (x.rule === 'focus' && text && x.el.includes(text.slice(0, 14)))); };
// Small links may stand alone with a mouse, but not on a touch screen
const onDesktop = (x) => x.at.some((v) => v.startsWith('desktop'));
for (const c of new Set(real.match(/\bok-[\w-]+(?=[ "])/g))) { const hits = about(c).filter((x) => x.rule !== 'target' || onDesktop(x)); say(!hits.length, T(`pattern from a real site is not reported: ${c} ${hits.map((x) => x.rule).join(' ')}`, `真实网站的写法不误报：${c} ${hits.map((x) => x.rule).join(' ')}`)); }
for (const [, c, rule] of real.matchAll(/\b(bad-[\w-]+)"[^>]*data-rule="([\w-]+)"/g)) say(about(c).some((x) => x.rule === rule && (rule !== 'target' || onDesktop(x))), T(`the real fault next to it is still reported: ${c}, ${rule}`, `旁边的真问题仍然会报：${c}，${rule}`));
say(about('ok-far').some((x) => x.rule === 'target' && x.at.some((v) => v.startsWith('phone'))), T('a small link with space around it is still reported on a phone', '周围有间距的小链接在手机上仍然会报'));
say(!realReport.findings.some((x) => x.rule === 'nav-lost'), T('a menu button without aria-expanded counts as a menu', '没有 aria-expanded 的菜单按钮也算菜单'));
// States and habits. The spacing and color rules have their own samples, so only the rules that this page is about count here
const states = fs.readFileSync(path.join(here, 'selftest/states.html'), 'utf8'), ABOUT = new Set(['hidden-text', 'hover-shift', 'heading-wrap', 'input-zoom', 'placeholder', 'template']);
const inStates = (c) => statesReport.findings.filter((x) => new RegExp(`\\.${c}(?![\\w-])`).test(x.el));
for (const c of new Set(states.match(/(?<=class="[^"]*)\bok-[\w-]+/g))) { const hits = inStates(c).filter((x) => ABOUT.has(x.rule)); say(!hits.length, T(`harmless state or habit is not reported: ${c} ${hits.map((x) => x.rule).join(' ')}`, `无害的状态或写法不误报：${c} ${hits.map((x) => x.rule).join(' ')}`)); }
for (const [, c, rule] of states.matchAll(/\b(bad-[\w-]+)"[^>]*data-rule="([\w-]+)"/g)) say(inStates(c).some((x) => x.rule === rule), T(`state or habit is reported: ${c}, ${rule}`, `该报的状态或写法会报：${c}，${rule}`));
const extra = statesReport.findings.filter((x) => ABOUT.has(x.rule) && !/\.bad-/.test(x.el));
say(!extra.length, T(`the states sample triggers nothing else ${extra.map((x) => `${x.rule} ${x.el}`).join(', ')}`, `状态样例没有多报 ${extra.map((x) => `${x.rule} ${x.el}`).join('，')}`));
const broken = brokenReport.findings;
const got = new Set(broken.map((f) => f.rule));
const want = ['overflow', 'clip', 'spill', 'tight', 'contrast', 'type-scale', 'page-margin', 'measure', 'overlap', 'target', 'align', 'space-scale', 'radius', 'hierarchy', 'whitespace', 'broken', 'a11y', 'focus', 'hidden-scroll', 'table-align', 'nav-lost'];
for (const r of want) say(got.has(r), T(`broken sample triggers ${r}`, `缺陷样例抓到 ${r}`));
// Real problems next to the cases that good.html must not report: absolute text over text, the second line of a wrapped link, the visible part of truncated text, text in an inline element that ignores overflow, text (also of a child) that runs out of a box clipped on the other axis, a truncated line or a scrolling text wider than its card, text in a nested SVG, half-cut text on a background image
for (const [r, el] of [['overlap', 'div.over > span'], ['overlap', 'div.cover > span'], ['overlap', 'div.trunc > p'], ['overlap', 'div.inl > b'], ['spill', 'div.runs'], ['spill', 'div.clipx > p'], ['spill', 'div.out > p'], ['spill', 'div.own > p'], ['contrast', 'text.dim'], ['overlap', 'text.under'], ['clip', 'p.cut']]) say(broken.some((f) => f.rule === r && `${f.el} ${f.msg}`.includes(el)), T(`broken sample triggers ${r} on ${el}`, `缺陷样例在 ${el} 上抓到 ${r}`));
for (const [i, want] of [[0, false], [1, true]]) say(svgReports[i].findings.some((x) => x.rule === 'contrast') === want, want ? T('dark SVG text on a dark shape is reported', 'SVG 深色底上的深色文字会报对比度') : T('white SVG text on a dark shape is not reported', 'SVG 深色底上的白字不误报'));
// Git on Windows may check the skill out with CRLF line endings
const setUp = (from, to) => { spawnSync(process.execPath, [path.join(from, 'scripts/init.mjs'), '--system', 'material', '--product', 'p', '--users', 'u', '--reason', 'r', '--name', 'n', '--brand', '#0b6e4f', '--root', to, '--lang', lang]); const f = path.join(to, 'DESIGN.md'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; };
const crlf = path.join(tmp, 'crlf'); for (const d of ['assets', 'scripts']) fs.cpSync(path.join(skill, d), path.join(crlf, d), { recursive: true });
for (const f of fs.readdirSync(crlf, { recursive: true }).map((x) => path.join(crlf, x))) if (fs.statSync(f).isFile()) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\r?\n/g, '\r\n'));
const [fromLf, fromCrlf] = [[skill, 'p-lf'], [crlf, 'p-crlf']].map(([from, to]) => { const d = path.join(tmp, to); fs.mkdirSync(d); return setUp(from, d); });
say(fromLf !== null && fromLf === fromCrlf, T('a copy of the skill with CRLF line endings writes the same DESIGN.md', '换行是 CRLF 的副本也能写出同样的 DESIGN.md'));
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
// check: any page, without a DESIGN.md, under a content security policy that blocks eval and inline scripts
const PAGES = { '/good': page('', LINE), '/bad': page('.a{color:#ccc;font-size:21px}.b{width:1600px;background:#eee;padding:16px}', LINE + '<p class="a">Too pale</p><div class="b">Too wide</div>') };
// Pages with nothing to score, and pages that fill themselves in late
Object.assign(PAGES, {
  '/blank': '<!doctype html><html lang="en"><title>App</title><div id="root"></div></html>', '/data': '{"a":1}',
  '/wall': page('', '<p>Checking your browser before accessing the site.</p>').replace('A page', 'Just a moment...'),
  '/late': page('', LINE).replace('</main>', '</main><script>const m = document.querySelector("main"), h = m.innerHTML; m.innerHTML = "<p>Loading...</p>"; setTimeout(() => { m.innerHTML = h; }, 6000)</script>'),
  '/stuck': page('', LINE + '<p>Loading plugin panel...</p>'), '/faded': page('', LINE + '<p style="opacity:0">Loading</p>'),
  '/mute': page('', LINE).replace(' lang="en"', ''), '/habit': page('.g{color:transparent;background:linear-gradient(90deg,#1d4ed8,#b91c1c);-webkit-background-clip:text;background-clip:text}', LINE + '<p class="g">Letters in a gradient</p>'),
  '/never': page('.n{opacity:0}', LINE + '<p class="n">This paragraph waits for an animation.</p>'),
  // The pale line loads only at the bottom, and a pale bar stays for as long as the page is scrolled
  '/smooth': page('html{scroll-behavior:smooth}.tall{height:5000px}.pale{color:#ccc}.bar{position:fixed;left:0;bottom:0;visibility:hidden;transition:visibility .4s}', LINE + '<div class="tall"></div><p class="pale bar">Bar while scrolled</p>').replace('</main>', '</main><script>let once; addEventListener("scroll", () => { document.querySelector(".bar").style.visibility = scrollY > 0 ? "visible" : "hidden"; if (!once && scrollY + innerHeight > 4900) { once = 1; document.querySelector("main").insertAdjacentHTML("beforeend", "<p class=pale>Loaded at the bottom</p>"); } })</script>'),
});
const server = http.createServer((q, r) => { r.writeHead(PAGES[q.url] ? 200 : 404, { 'content-type': q.url === '/data' ? 'application/json' : 'text/html', 'content-security-policy': `default-src 'none'; style-src 'unsafe-inline'${['/late', '/smooth'].includes(q.url) ? "; script-src 'unsafe-inline'" : ''}` }); r.end(PAGES[q.url] ?? 'none'); });
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const host = `127.0.0.1:${server.address().port}`; const kdir = path.join(tmp, 'check'); fs.mkdirSync(kdir);
const check = (dir, out, ...args) => node(dir, path.join(here, 'audit.mjs'), 'check', ...args, '--out', out, '--lang', 'en');
const phone = ['--viewports', 'phone=390x844'];
const [good, bad1, gone, typo, own, foreign, two, blank, data, wall, meant, late, stuck, faded, missed, part, mute, habit, never, smooth] = await Promise.all([
  check(kdir, 'good', `${host}/good`), check(kdir, 'bad', `${host}/bad`), check(kdir, 'gone', `${host}/gone`), check(kdir, 'typo', `${host}/good`, '--sytem', 'apple'),
  check(cdir, 'own', 'good.html'), check(cdir, 'foreign', 'good.html', '--system', 'apple'), check(kdir, 'two', `${host}/good`, `${host}/bad`),
  check(kdir, 'blank', `${host}/blank`, ...phone), check(kdir, 'data', `${host}/data`, ...phone), check(kdir, 'wall', `${host}/wall`, ...phone), check(kdir, 'meant', `${host}/wall`, '--wait', 'body', ...phone),
  check(kdir, 'late', `${host}/late`, ...phone), check(kdir, 'stuck', `${host}/stuck`, ...phone), check(kdir, 'faded', `${host}/faded`, ...phone), check(kdir, 'missed', `${host}/good`, '--wait', '#nowhere', ...phone), check(kdir, 'part', `${host}/gone`, `${host}/bad`, `${host}/blank`),
  check(kdir, 'mute', `${host}/mute`, ...phone), check(kdir, 'habit', `${host}/habit`, ...phone), check(kdir, 'never', `${host}/never`, ...phone), check(kdir, 'smooth', `${host}/smooth`, ...phone),
]);
server.close();
const badReport = read(kdir, 'bad'), badText = fs.readFileSync(path.join(kdir, 'bad/report.md'), 'utf8');
say(good.status === 0 && read(kdir, 'good').score === 100, T('check gives a clean page 100 and exits with 0', 'check：干净页面得 100 分，退出码 0'));
say(bad1.status === 1 && badReport.score < 90 && ['contrast', 'overflow', 'type-scale'].every((r) => badReport.pages[0].rules.some((x) => x.rule === r && x.fix)), T('check lowers the score, exits with 1 and gives a fix for each fault', 'check：有错误时扣分、退出码 1，每类问题都有修复建议'));
say(badReport.pages[0].shots.length === 3 && badReport.pages[0].shots.every((x) => x.marked && fs.existsSync(path.join(kdir, 'bad', x.marked)) && badText.includes(`](${x.marked})`)), T('check marks the faults in a screenshot at each width', 'check：每个宽度都有标注截图'));
say(!/--ds-|\.ds-/.test(badText + bad1.out), T('check gives fixes that need no daVinci tokens', 'check：修复建议不依赖 daVinci 变量'));
say(gone.status === 2 && /404/.test(gone.out), T('check gives no score to an error page', 'check：错误页不评分'));
say(typo.status === 2 && /--sytem/.test(typo.out), T('check rejects an unknown option', 'check：拒绝不认识的参数'));
say(own.status === 0 && read(cdir, 'own').against.endsWith('DESIGN.md'), T('check uses the DESIGN.md next to a local file', 'check：本地文件采用旁边的 DESIGN.md'));
say(read(cdir, 'foreign').against === 'Apple HIG', T('check --system overrides DESIGN.md', 'check：--system 优先于 DESIGN.md'));
say(read(kdir, 'two').score === Math.round((100 + badReport.score) / 2), T('check averages the scores of several pages', 'check：多个页面取平均分'));
for (const [r, re, en, zh] of [[blank, /no text or controls/, 'a blank page', '空白页'], [data, /application\/json/, 'a file that is not a web page', '不是网页的文件'], [wall, /bot check/, 'a bot check that answers 200', '返回 200 的人机验证页']]) say(r.status === 2 && re.test(r.out) && !/\/100/.test(r.out), T(`check gives no score to ${en}`, `check：${zh}不评分`));
say(meant.status !== 2 && /\/100/.test(meant.out), T('check --wait scores a page that looks like a bot check', 'check：加 --wait 后，像人机验证的页面照常评分'));
say(late.status === 0 && read(kdir, 'late').score === 100 && !/still loading/.test(late.out), T('check waits for a page that fills itself in late', 'check：等内容较晚出现的页面加载完'));
say(stuck.status === 0 && /still loading/.test(stuck.out) && /still loading/.test(fs.readFileSync(path.join(kdir, 'stuck/report.md'), 'utf8')), T('check says so when a page never finishes loading', 'check：页面一直没加载完时会说明'));
const partReport = fs.existsSync(path.join(kdir, 'part/report.json')) ? read(kdir, 'part') : null;
say(part.status === 2 && partReport?.pages.length === 1 && partReport.score === badReport.score && partReport.failed.length === 2 && /404/.test(part.out) && partReport.findings.every((f) => f.page === partReport.pages[0].id) && fs.readdirSync(path.join(kdir, 'part')).every((f) => !/blank|gone/.test(f)), T('check still reports the other pages when one fails', 'check：一个页面失败，其他页面照常出结果'));
say(missed.status === 0 && /Timed out waiting for #nowhere/.test(missed.out), T('check says so when --wait finds nothing', 'check：--wait 等不到内容时会说明'));
say(faded.status === 0 && !/still loading/.test(faded.out), T('check ignores a loading message that nobody can see', 'check：看不见的加载文字不算'));
say(mute.status === 1 && /a11y/.test(mute.out) && /no lang/.test(mute.out) && /Fix: .*lang="en"/.test(mute.out), T('check reports a page that does not name its language, and says how to', 'check：页面没有声明语言时会报，并说明怎么补'));
say(habit.status === 0 && read(kdir, 'habit').score === 100 && read(kdir, 'habit').findings.some((f) => f.rule === 'template'), T('check notes a template habit without lowering the score', 'check：提示模板写法，但不扣分'));
say(never.status === 1 && read(kdir, 'never').score < 100 && /hidden-text/.test(never.out), T('check lowers the score for text that never appears', 'check：文字一直不出现时扣分'));
say(/Loaded at the/.test(smooth.out) && !/Bar while scrolled/.test(smooth.out), T('check reaches the bottom of a page that scrolls smoothly, and is back at the top for the screenshot', 'check：平滑滚动的页面也能滚到底，并在截图前回到顶部'));
say(good.out.split(`Checking http://${host}/good`).length === 2, T('check says which page it is working on', 'check：会显示正在检查哪个页面'));
const pale = badReport.findings.find((f) => f.rule === 'contrast'), first = badReport.findings.flatMap((f) => f.marks?.['phone/light'] ?? []);
say(pale.marks['phone/light']?.length === 1 && badText.includes(`phone/light #${pale.marks['phone/light'][0]}`) && first.includes(1) && new Set(first).size === first.length, T('check numbers each fault as in the screenshot', 'check：报告里的编号与截图一致'));
for (const [title, text, want] of [['Just a moment...', 'Verify you are human', true], ['shop.com', 'Press & Hold to confirm you are a human', true], ['安全验证', '请完成下方验证', true], ['Sign in', 'Email Password Sign in Forgot your password?', false], ['Access denied: how we fixed our login', 'A long article. '.repeat(60), false], ['Security checklist for new sites', 'Use HTTPS. Keep packages up to date.', false], ['Status', 'We are seeing unusual traffic. All systems work.', false], ['google.com/sorry', 'Our systems have detected unusual traffic from your computer network.', true]]) say(isWall({ title, text }) === want, T(`check ${want ? 'recognizes' : 'does not refuse'} "${title}"`, `check：${want ? '能认出' : '不会误拒'}“${title}”`));
for (const [from, to] of [['example.com/a', 'https://example.com/a'], ['localhost:3000', 'http://localhost:3000'], ['http://a.test', 'http://a.test'], ['missing.html', 'missing.html']]) say(normalize(from) === to, T(`check opens ${from} as ${to}`, `check：${from} 按 ${to} 打开`));
await autoTests;
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? T(`\nFailed: ${bad}`, `\n${bad} 项失败`) : T('\nAll passed', '\n全部通过')); process.exit(bad ? 1 : 0);
