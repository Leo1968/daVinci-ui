import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
const here=path.dirname(fileURLToPath(import.meta.url)),t=process.env.T,bin=t+'/node_modules/@impeccable/cli-darwin-arm64/bin/impeccable';
const out=path.join(here,process.argv[2]||'raw');
fs.mkdirSync(out,{recursive:true});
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
for(const {id,sha256} of JSON.parse(fs.readFileSync(here+'/manifest.json'))){
 const dir=here+'/pages/'+id;
 if(createHash('sha256').update(fs.readFileSync(dir+'/index.html')).update(fs.readFileSync(dir+'/design/tokens.css')).digest('hex')!==sha256)throw Error(id);
 scan(dir,id+'-source','index.html','design/tokens.css');
 for(const [width,height] of [[1440,900],[834,1112],[390,844]]){
 await page.setViewportSize({width,height});
 await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
 await page.goto(pathToFileURL(dir+'/index.html').href);
 await page.evaluate(()=>document.fonts.ready);
 const a=scan(dir,id+'-'+width,'--cdp',port);
 console.log(id,width,a.length)
 }
}
}finally{if(ctx)await ctx.close()}
