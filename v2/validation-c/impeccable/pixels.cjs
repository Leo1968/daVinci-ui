const {PNG}=require('../../node_modules/playwright-core/lib/utilsBundle.js'),fs=require('node:fs');
const samples=[]
for(let theme of ['light','dark']){
const file=fs.globSync('../evidence/landing-1/bc*/review/index-desktop-'+theme+'.png')[0];
const {data,width}=PNG.sync.read(fs.readFileSync(file));
const pixel=(x,y)=>data[(width*y+x)*4];
const lum=x=>Math.pow((x/255+0.055)/1.055,2.4);
const background=pixel(1020,336);
let rows=[],inks=[];
for(let y=338;y<404;y++){
 let count=0;
 for(let x=1009;x<=1090;x++){
  let p=pixel(x,y);
  if(Math.abs(p-background)>60){inks.push(p); count++;}
 }
 if(count)rows.push(y);
}
const foreground=theme=='light'?Math.max(...inks):Math.min(...inks);
const levels=[background,foreground].map(lum);
samples.push({theme,background,foreground,ratio:(Math.max(...levels)+.05)/(Math.min(...levels)+.05),rows});
}
console.log(JSON.stringify(samples,null,2))
