// The language of this computer, such as zh_CN.UTF-8 or en-US
import { spawnSync } from 'node:child_process';

export function systemLocale() {
  const set = process.env.LC_ALL || process.env.LANG;
  if (set) return set;
  // Programs that an app starts on a Mac often get no LANG, and Node then reports en-US whatever the system uses
  const mac = process.platform === 'darwin' && spawnSync('defaults', ['read', '-g', 'AppleLanguages'], { encoding: 'utf8', timeout: 2000 }).stdout?.match(/[a-z]{2,3}(-\w+)*/i)?.[0];
  return mac || Intl.DateTimeFormat().resolvedOptions().locale;
}
