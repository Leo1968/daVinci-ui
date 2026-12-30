import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
const here=path.dirname(fileURLToPath(import.meta.url)),t=process.env.T,bin=t+'/node_modules/@impeccable/cli-darwin-arm64/bin/impeccable';
const out=path.join(here,process.argv[2]||'raw');
fs.mkdirSync(out,{recursive:true});
const versions={'orders-a':'orders-1/78','orders-b':'orders-2/86','orders-c':'orders-3/cd','dashboard-a':'dashboard-1/ab','dashboard-b':'dashboard-1/18','landing-a':'landing-1/bc','landing-b':'landing-1/d0'};
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const save=(name,o)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(o,null,2));
const log=[];
function scan(dir,name,...args){
 const start=performance.now();
 const r=spawnSync(bin,['detect','--json',...args],{cwd:dir,env:{PATH:process.env.PATH,HOME:t,NO_PROXY:'127.0.0.1,localhost'},timeout:45000,encoding:'utf8',maxBuffer:10000000});
 const rec={name,ms:Math.round(performance.now()-start),status:r.status,stderr:r.stderr.slice(0,650)};
 log.push(rec);save('log',log);
 if(![0,2].includes(r.status)){console.log(rec);throw Error('incomplete scan')}
 const value=JSON.parse(r.stdout);save(name,value);return value;
}
let ctx,page,port;
try{
if(process.argv[2]!=='static'){
 const profile=fs.mkdtempSync(t+'/profile-');
 ctx=await chromium.launchPersistentContext(profile,{args:['--remote-debugging-port=0','--disable-background-networking'],offline:true,serviceWorkers:'block'});
 port=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];
 page=ctx.pages()[0];console.log(ctx.browser().version(),port);
}
if(ctx){
 const ctrl=t+'/control';
 await page.goto(pathToFileURL(ctrl+'/broken.html').href);
 const a=scan(ctrl,'positive','--cdp',port);console.log('control',a.length);
}
for(const [key,relative] of Object.entries(versions)){
 const [src]=fs.globSync(here+'/../evidence/'+relative+'*/vault/*/source');
 const m=JSON.parse(fs.readFileSync(path.join(src,'../manifest.json')));
 for(const [f,h] of Object.entries(m.files))if(sha(path.join(src,f))!==h)throw Error(f);
 const dir=t+'/cases/'+key;if(!fs.existsSync(dir))fs.cpSync(src,dir,{recursive:true});for(const [f,h] of Object.entries(m.files))if(sha(path.join(dir,f))!==h)throw Error(f);
 if(!ctx){
 for(const [mode,args] of Object.entries({html:['index.html'],css:['design/base.css','design/tokens.css'],bare:['--no-config','index.html']})){
 const res=scan(dir,key+'-'+mode,...args);console.log(key,mode,res.length)}
 continue}
 for(const [w,h] of [[1440,900],[834,1112],[390,844]])for(const theme of ['light','dark']){
 const label=key+'-'+w+'-'+theme;
 await page.setViewportSize({width:w,height:h});await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
 await page.goto(pathToFileURL(dir+'/index.html').href);
 await page.evaluate(async t=>{document.documentElement.dataset.theme=t;document.documentElement.classList.toggle('dark',t==='dark');await document.fonts.ready},theme);
 await page.waitForTimeout(260);
 const meta=await page.evaluate(()=>({width:innerWidth,height:innerHeight,bg:getComputedStyle(document.body).backgroundColor,theme:document.documentElement.dataset.theme,title:document.title,buttons:[...document.querySelectorAll('button')].map(b=>[b.id,b.innerText,b.offsetWidth,b.offsetHeight,b.getAttribute('aria-label')])}));
 const r=scan(dir,label,'--cdp',port);
 log.at(-1).view=meta;save('log',log);console.log(label,r.length);
 if(meta.width!==w||meta.theme!==theme)throw Error(label);
 }
}
}finally{if(ctx)await ctx.close()}
