#!/usr/bin/env node
// For maintainers: builds the Claude Code agent file from templates/. Run it after you change a template.
import fs from 'node:fs';
const body = fs.readFileSync('templates/davinci.md', 'utf8').trim().replaceAll('{{SKILL}}', () => '${CLAUDE_PLUGIN_ROOT}/skills/frontend-ui-design-system');
const desc = fs.readFileSync('templates/description.txt', 'utf8').trim();
fs.writeFileSync('agents/davinci.md', `---\nname: davinci\ndescription: ${JSON.stringify(desc)}\nmodel: inherit\ncolor: blue\n---\n\n${body}\n`);
console.log('Generated agents/davinci.md');
