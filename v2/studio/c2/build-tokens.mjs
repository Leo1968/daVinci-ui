import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const output = new URL('./web/workbench.tokens.css', import.meta.url);
const skill = join(homedir(), '.agents/skills/frontend-ui-design-system/scripts/build-tokens.mjs');
const temp = mkdtempSync(join(tmpdir(), 'dvc-c2-token-'));
const scope = ':is(.dvc-host, .dvc-fixture)';
try {
  execFileSync(process.execPath, [skill, '--design', join(root, 'DESIGN.md'), '--out', temp], { stdio: 'inherit' });
  const raw = readFileSync(join(temp, 'tokens.css'), 'utf8');
  const scoped = raw
    .replace(':root[data-theme="dark"], .dark {', `:is(:root[data-theme="dark"], .dark) ${scope} {`)
    .replace(':root:not([data-theme="light"]) {', `:root:not([data-theme="light"]) ${scope} {`)
    .replaceAll(':root {', `${scope} {`);
  if (process.argv.includes('--check')) {
    if (readFileSync(output, 'utf8') !== scoped) throw new Error('C2 tokens differ from DESIGN.md');
  } else {
    writeFileSync(output, scoped);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
