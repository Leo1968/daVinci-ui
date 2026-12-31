// Output language. Order: --lang, DS_LANG, `lang` in DESIGN.md, English. The automatic check is set up by a person
// for their own computer, so auto.mjs uses the system language before English.
import fs from 'node:fs';
import path from 'node:path';
import { systemLocale } from './locale.mjs';

const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
function fromDesign() {
  let f = arg('design');
  for (let d = path.resolve(arg('root') ?? '.'); !f; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, 'DESIGN.md'))) f = path.join(d, 'DESIGN.md');
    else if (d === path.dirname(d)) return undefined;
  }
  try {
    const s = fs.readFileSync(f, 'utf8');
    // Files made before `lang` existed were always Chinese
    return s.match(/^lang:\s*"?(\w+)/m)?.[1] ?? (s.includes('设计规范') ? 'zh' : undefined);
  } catch { return undefined; }
}
const want = arg('lang') ?? process.env.DS_LANG ?? fromDesign() ?? (path.basename(process.argv[1] ?? '') === 'auto.mjs' ? systemLocale() : 'en');
export const lang = /^zh/i.test(want) ? 'zh' : 'en';
export const T = (en, zh) => (lang === 'zh' ? zh : en);
