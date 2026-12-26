#!/usr/bin/env node
// 维护者用：由 templates/ 生成 Claude Code 插件的 agent 文件。改过 templates 后运行一次。
import fs from 'node:fs';
const body = fs.readFileSync('templates/daVinci.md', 'utf8').trim().replaceAll('{{SKILL}}', () => '${CLAUDE_PLUGIN_ROOT}/skills/frontend-ui-design-system');
const desc = fs.readFileSync('templates/description.txt', 'utf8').trim();
fs.writeFileSync('agents/daVinci.md', `---\nname: daVinci\ndescription: ${JSON.stringify(desc)}\nmodel: inherit\ncolor: blue\n---\n\n${body}\n`);
console.log('已生成 agents/daVinci.md');
