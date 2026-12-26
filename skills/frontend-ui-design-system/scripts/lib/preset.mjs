// Joins shared tokens (<id>.yaml) with the prose for one language (<id>.<lang>.md).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/presets');
export const SYSTEMS = ['apple', 'material', 'fluent', 'carbon'];
export function loadPreset(id, lang) {
  let front = fs.readFileSync(path.join(dir, `${id}.yaml`), 'utf8');
  const [, source, grid, body] = fs.readFileSync(path.join(dir, `${id}.${lang}.md`), 'utf8').match(/^<!-- source: (.*) -->\n<!-- grid: (.*) -->\n([\s\S]*)$/);
  front = front.replace('{{lang}}', lang).replace('{{source}}', () => source).replace('{{grid}}', () => grid);
  if (lang === 'zh') front = front.replace(/# derived$/gm, '# 推导');
  return { front: `---\n${front.trimEnd()}\n---\n`, body };
}
