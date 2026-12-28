import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const source = fs.readFileSync(new URL('./style-review.js',import.meta.url),'utf8');
const hash = text => createHash('sha256').update(text).digest('hex');
const inspect = fs.readFileSync(new URL('./inspect.js',import.meta.url));
export function reviewer() {
  const groups = new Map(), incomplete = [];
  let checked = 0;
  async function scan(page, {page:id, viewport, theme}) {
    const at = viewport + '/' + theme;
    try {
      const rows = await page.evaluate('(' + source + ')()');
      for (const {rule,element,evidence,suggestion} of rows) {
        const key = JSON.stringify([id,rule,element,evidence,suggestion]);
        if (!groups.has(key)) groups.set(key,{page:id,rule,element,evidence,suggestion,at:[]});
        groups.get(key).at.push(at);
      }
      checked++;
    } catch {
      incomplete.push({page:id,at});
    }
  }
  function save(dir) {
    const suggestions = [...groups.values()];
    const record = {version:1,blocking:false,inspectSha256:hash(inspect),rulesSha256:hash(source),
      checked,incomplete,suggestions,visualReview:'pending'};
    fs.writeFileSync(path.join(dir,'style-review.json'),JSON.stringify(record,null,2)+'\n');
    const summary = '风格建议 '+suggestions.length+' 项，已检查 '+checked+' 个状态，未完成 '+incomplete.length+' 个状态。独立审美评审待完成。';
    const safe = s => String(s).replace(/[\r\n]/g,' ').replaceAll(String.fromCharCode(96),'ˋ');
    const lines = suggestions.map(x => '- '+[x.page,x.rule,x.element,x.evidence,x.suggestion,x.at.join('、')].map(safe).map(s=>String.fromCharCode(96)+s+String.fromCharCode(96)).join(' · '));
    fs.appendFileSync(path.join(dir,'report.md'),[
      '', '## 设计复核（不影响机械验收）', '', summary, '',
      '先独立查看各尺寸截图，记录页面任务、第一眼注意点、场景匹配和多余信息。给出 H8 简洁度 0–4 分及依据。再展开建议，对照实际用途决定保留或修改。',
      '', '<details><summary>查看规则证据与建议</summary>', '', ...lines, '', '</details>', '',
      '未完成状态与规则摘要见同目录 style-review.json。没有命中也需看图。',''
    ].join('\n'));
    return summary;
  }
  return {scan,save};
}
