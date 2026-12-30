// All three trusted runners must bind the same Playwright module.
const {chromium}=require('playwright');
const {appendFileSync,realpathSync}=require('node:fs');
const path=require('node:path');
const {fileURLToPath}=require('node:url');
const root=realpathSync(process.cwd());
const files=new Set(['index.html','design/tokens.css','design/base.css'].map(f=>path.join(root,f)));
function reject(reason) {
  appendFileSync(path.join(process.env.OUT,'rejected.log'),reason+'\n');
}
function allowed(url) {
  try {
    const u=new URL(url);
    return u.protocol==='file:' && !u.host && files.has(realpathSync(fileURLToPath(u)));
  } catch { return false; }
}
const launch=chromium.launch.bind(chromium);
chromium.launch=async (options={})=>{
  const browser=await launch({...options,args:['--disable-background-networking']});
  const open=browser.newContext.bind(browser);
  browser.newContext=async (options={})=>{
    const ctx=await open({...options,offline:true,serviceWorkers:'block',acceptDownloads:false});
    ctx.on('request',r=>{if(!allowed(r.url()))reject('blocked-resource');});
    ctx.on('requestfailed',()=>reject('request-failed'));
    ctx.on('page',p=>{
      if(ctx.pages().length>1)reject('popup');
      p.on('websocket',()=>reject('socket'));
      p.on('download',()=>reject('download'));
    });
    await ctx.route('**/*',route=>allowed(route.request().url())?route.continue():route.abort());
    await ctx.routeWebSocket('**/*',socket=>{reject('websocket');return socket.close();});
    appendFileSync(path.join(process.env.OUT,'contexts.log'),'offline\n');
    return ctx;
  };
  return browser;
};
