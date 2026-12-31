// Joins shared tokens (<id>.yaml) with the prose for one language (<id>.<lang>.md).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/presets');
export const SYSTEMS = ['apple', 'material', 'fluent', 'carbon'];
// Git on Windows may check files out with CRLF line endings
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n');
export function loadPreset(id, lang) {
  let front = read(`${id}.yaml`);
  const [, source, grid, body] = read(`${id}.${lang}.md`).match(/^<!-- source: (.*) -->\n<!-- grid: (.*) -->\n([\s\S]*)$/);
  front = front.replace('{{lang}}', lang).replace('{{source}}', () => source).replace('{{grid}}', () => grid);
  if (lang === 'zh') front = front.replace(/# derived$/gm, '# 推导');
  return { front: `---\n${front.trimEnd()}\n---\n`, body };
}
