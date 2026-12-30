// Restrict the browser contexts created by the original audit script. Do not change its rules.
const {chromium}=require("playwright");
const fs=require('node:fs'), path=require('node:path'), {fileURLToPath}=require('node:url');
const launch=chromium.launch.bind(chromium);
chromium.launch=async options=>{
 const browser=await launch({...options,args:['--disable-background-networking']});
 const open=browser.newContext.bind(browser);
 browser.newContext=async options=>{
  const ctx=await open({...options,offline:true,serviceWorkers:'block',acceptDownloads:false});
  await ctx.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.protocol==='file:'&&!url.host) {
    try {
     const file=fs.realpathSync(fileURLToPath(url));
     if(file.startsWith(process.cwd()+path.sep)||file.startsWith(process.env.OUT+path.sep))return route.continue();
    } catch {}
   }
   fs.appendFileSync(process.env.OUT+'/rejected.log',url.protocol+'\n');
   return route.abort();
  });
  return ctx
 };
 return browser;
}
