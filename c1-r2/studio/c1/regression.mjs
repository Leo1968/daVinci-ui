import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {homedir} from 'node:os';
import {chromium} from 'playwright';
import {generate} from './brief.mjs';

const here=path.dirname(fileURLToPath(import.meta.url)), root=path.resolve(here,'../..');
const ds=process.env.DS??path.join(homedir(),'.agents/skills/frontend-ui-design-system');
const [profile,output]=process.argv.slice(2);
assert(['hig','md3','fluent','carbon'].includes(profile),'参数：hig|md3|fluent|carbon [新证据目录]');
const temp=fs.mkdtempSync('/tmp/c1-regression-'), dir=path.join(temp,profile);
const evidence=output?path.resolve(output):path.join(temp,'evidence');
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const text='产品：市图书馆借阅服务；用户：在借读者；任务：查找并续借图书；页面：Web App；风格：清晰；约束：离线运行';
const brief=generate({text,profile},dir);
const mappings=read(path.join(dir,'mapping.json'));
const run=(exe,args,cwd)=>execFileSync(exe,args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']});
// Run the repository's actual npm script with isolated output and dependency lookup.
const audit=(cwd)=>{
  fs.writeFileSync(path.join(cwd,'package.json'),JSON.stringify({scripts:{audit:read(path.join(root,'package.json')).scripts.audit}}));
  fs.symlinkSync(path.join(root,'davinci-engine'),path.join(cwd,'davinci-engine'));
  try{run('npm',['run','audit','--','index.html'],cwd)}
  catch(e){console.error(fs.readFileSync(path.join(cwd,'design/review/report.json'),'utf8'));throw Error(`审计失败 ${cwd}`,{cause:e.status})}
  const report=read(path.join(cwd,'design/review/report.json'));
  assert.equal(report.errors,0);
  return report;
};
fs.copyFileSync(path.join(here,'loans.html'),path.join(dir,'index.html'));
run('node',[path.join(ds,'scripts/lint-tokens.mjs'),'index.html'],dir);
run('node',[path.join(ds,'scripts/build-tokens.mjs'),'--out','rebuilt'],dir);
assert.equal(hash(path.join(dir,'rebuilt/tokens.css')),mappings.files['design/tokens.css']);
const preview=path.join(dir,path.dirname(brief.directions[0].preview));
const previewReport=audit(preview);
const report=audit(dir);
const browser=await chromium.launch();
const states=[];
try{
  for(const [name,width,height] of [['desktop',1440,900],['tablet',834,1112],['phone',390,844]]){
    for(const theme of ['light','dark']){
      const ctx=await browser.newContext({viewport:{width,height},colorScheme:theme,offline:true,hasTouch:name!=='desktop'});
      const page=await ctx.newPage();
      await page.goto(pathToFileURL(path.join(dir,'index.html')).href);
      const button=page.getByRole('button'), rows=page.locator('article'), query=page.getByRole('searchbox');
      const expected=brief.directions[0].palette[theme];
      const rgb=hex=>'rgb('+hex.slice(1).match(/../g).map(v=>parseInt(v,16)).join(', ')+')';
      for(const [selector,prop,role] of [['button','backgroundColor','primary'],['button','color','on-primary'],
        ['section','backgroundColor','surface'],['section','color','on-surface']]){
        assert.equal(await page.locator(selector).evaluate((el,p)=>getComputedStyle(el)[p],prop),rgb(expected[role]),role);
      }
      const second=await rows.nth(1).textContent();
      await page.keyboard.press('Tab'); assert(await query.evaluate(e=>e===document.activeElement));
      await query.fill('无此书'); assert.equal(await page.locator('article:visible').count(),0);
      assert.match(await page.getByRole('status').innerText(),/更换关键词/);
      await query.fill('城市'); assert.equal(await page.locator('article:visible').count(),1);
      await query.fill(''); await page.keyboard.press('Tab'); assert(await button.evaluate(e=>e===document.activeElement));
      await page.keyboard.press('Enter'); assert(await button.isDisabled());
      assert.match(await page.locator('#due').innerText(),/1 月 26 日/);
      assert.equal(await rows.nth(1).textContent(),second);
      const cdp=await ctx.newCDPSession(page); await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
      const {root:doc}=await cdp.send('DOM.getDocument');
      const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector:'h3'});
      const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
      states.push({name,width,height,theme,fonts:fonts.map(f=>f.familyName),screenshot:`index-${name}-${theme}.png`});
      await ctx.close();
    }
  }
}finally{await browser.close()}
fs.mkdirSync(evidence);
const review=path.join(dir,'design/review');
for(const file of [...states.map(s=>s.screenshot),'sheet-index-light.png','sheet-index-dark.png','report.json','style-review.json'])
  fs.copyFileSync(path.join(review,file),path.join(evidence,file));
const result={system:brief.directions[0].system,states,browser:browser.version(),node:process.version,
  fontRequested:brief.directions[0].font,assertions:['CSS 可逐字节重建','页面 Token lint','主色/前景与表面/正文','键盘续借','搜索与空态恢复','第二本借阅不变'],
  preview:{errors:previewReport.errors,warnings:previewReport.warnings,findings:previewReport.findings},errors:report.errors,warnings:report.warnings,
  input:{text,profile},source:{...mappings.files,'index.html':hash(path.join(dir,'index.html'))},
  scripts:Object.fromEntries(['davinci-engine/scripts/audit.mjs','davinci-engine/scripts/lib/inspect.js','studio/c1/regression.mjs','studio/c1/brief.mjs','studio/c1/extract.mjs'].map(f=>[f,hash(path.join(root,f))])),
  evidence:Object.fromEntries(fs.readdirSync(evidence).map(f=>[f,hash(path.join(evidence,f))]))};
fs.writeFileSync(path.join(evidence,'result.json'),JSON.stringify(result,null,2)+'\n');
console.log(`${profile}: ${states.length} 态，错误 ${report.errors}，提醒 ${report.warnings}。${evidence}`);
