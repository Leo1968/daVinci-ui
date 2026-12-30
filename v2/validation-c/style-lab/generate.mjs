import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const rows=`时装年刊|MODE  /  26|Cut from cloth|Autumn collection · Marseille|Linen:Box jacket:€180|Silk:Bias skirt:€240|Wool:Long coat:€410|Didot|732341|gradient-text|center serif
航班屏|NRT   ✈   T2|Departures|Local time 14:05 · South gates|14h15:Osaka:Gate 48|14h35:Taipei:Gate 16|14h50:Seoul:Gate 32|Menlo|103675|side-tab|list inverse
茶馆|清泉茶寮|山中一席|杭州 · 本周末开放三场茶会|周五:龙井初沏:余二席|周六:桂花乌龙:余四席|周日:白茶慢煮:余一席|Songti SC|245432|icon-tile-stack|center paper
工业目录|BOLT / ISO|M8 hex bolts|Stainless steel • Box of 100|A2:16 mm:€12|A4:24 mm:€18|A4:40 mm:€26|Helvetica Neue|842d08|nested-cards|split slab
乐队巡演|NO SIGNAL|LOUD TOUR|Support by Night Ferry|06 OCT:Berlin:Astra|08 OCT:Paris:Olympia|11 OCT:London:Koko|Impact|60069a|hero-eyebrow-chip|center inverse
财经报刊|The Ledger|Markets today|Closing prices · Friday 16:00|NYSE:Energy:+1.24%|LSE:Utilities:+0.87%|TSE:Industrials:+0.16%|Georgia|173d65|marketing-buzzword|news paper
铁路票夹|山野铁道|京都 → 奈良|周日 10:30 开车 · 车票已生效|车次:快速 703:3 号站台|座位:2 车 08A:靠窗|到达:11h16:东出口|Hiragino Sans|004e54|border-accent-on-rounded|ticket
胶片档案|FRAME LAB|Contact sheets|35 mm · Developed 12 Jun|Roll A:Harbour:36 frames|Roll B:Pier:24 frames|Roll C:Low tide:18 frames|Courier New|51284a|numbered-section-labels|film
面包坊|Rye & Salt|Morning bake|Collect at the Mill before noon|07h00:Country loaf:£4|08h00:Seeded rye:£6|09h30:Milk bun:£2|Palatino|703909|kicker-above-heading|paper split
编程手册|CLI   v3.1|Build locally|Install once with npm i -D oak|oak init:Create project:./oak|oak dev:Start server:3000|oak dist:Export files:./out|Monaco|153650|gradient-text|list console
瑜伽课表|Flow studio|Monday classes|Brooklyn • Room B|08h00:Sunrise:June|11h00:Slow flow:Anna|15h30:Balance:Mei|Optima|5c3267|nested-cards|round center
实验日志|ORBIT   07|Lunar samples|Collected at site AL-4|BX:Basalt:32 g|BX:Glass:16 g|BX:Dust:22 g|Avenir Next|273278|codex-grid-background|slab
博物馆|北岸美术馆|水墨与城|常设展览 · 东馆开放至下午五点|一楼:田野笔记:展厅甲|二楼:江岸写生:展厅乙|三楼:老城回声:展厅丙|STSong|862017|side-tab|news list
电竞排名|ARENA X|Final standings|Group B · Week four|Gold:Kestrels:84 pts|Silver:Orbits:72 pts|Bronze:Ravens:68 pts|Arial Black|3f1566|marketing-buzzword|inverse list
儿童书架|Little Owl|Bedtime stories|For readers aged five to seven|Forest:Lost bear:8 min|Space:Blue moon:6 min|Beach:Small crab:5 min|Chalkboard SE|04516a|hero-eyebrow-chip|round
物流清单|PORT  •  8|Cargo release|Bay 12 · Verified by M. Wu|CN:Silk:420 kg|IT:Tiles:810 kg|UK:Ink:205 kg|DIN Condensed|674402|repeating-stripes-gradient|ticket slab
诗集|Folio IX|Low water|Poems by Joan West|p. 7:Still air:Spring|p. 18:Fern:Summer|p. 28:Snow:Winter|Baskerville|363736|icon-tile-stack|serif center paper
播客|RADIO 9|The sound lab|Season three · Recorded live|EP 8:Feedback:28 min|EP 9:Delay:34 min|EP 10:Reverb:42 min|Futura|620356|border-accent-on-rounded|film round
建筑事务所|PLANE|Open houses|Rotterdam · May programme|May 2:Brick house:Noord|May 9:Glass hall:West|May 16:Timber loft:Zuid|Gill Sans|333436|numbered-section-labels|split
运动训练|PACE CLUB|Track day|Wednesday · Lane six|Warm up:Easy jog:10 min|Work:Intervals:20 min|Cool down:Walk:5 min|Trebuchet MS|16481a|kicker-above-heading|console center`.split('\n');
const css=`
*{box-sizing:border-box;margin:0}
body{background:var(--ds-color-background);color:var(--ds-color-on-surface);font:var(--ds-text-reading);overflow-wrap:anywhere}
main{padding:var(--ds-margin)}
header,footer{display:flex;flex-wrap:wrap;justify-content:space-between;gap:var(--ds-space-16);padding-block:var(--ds-space-16);font:var(--ds-text-subtitle);border-bottom:var(--ds-space-2) solid}
section{padding-block:var(--ds-space-48)}
h1{font:var(--ds-text-display);margin-block:var(--ds-space-16)}
h2{font:var(--ds-text-headline);margin-block:var(--ds-space-12)}
aside{display:grid;gap:var(--ds-space-24);grid-template-columns:repeat(auto-fit,minmax(min(100%,var(--ds-size-nav-side)),1fr));padding-block:var(--ds-space-24)}
article,.box{background:var(--ds-color-surface);padding:var(--ds-space-24)}
footer{border:0;border-top:var(--ds-space-2) solid;margin-top:var(--ds-space-32)}
.center section,.center article{text-align:center}
.paper{background:var(--ds-color-surface)}
.paper article,.news section{border-top:var(--ds-space-4) solid}
.inverse section,.film article,.console,.console article{background:var(--ds-color-primary);color:var(--ds-color-on-primary);padding:var(--ds-space-32)}
.console article{border:var(--ds-space-2) solid}
.list aside,.split aside{grid-template-columns:1fr;gap:var(--ds-space-8)}
.list article,.split article{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:var(--ds-space-8);padding:var(--ds-space-16)}
.split .layout{display:flex;flex-wrap:wrap;gap:var(--ds-space-32)}
.split section,.split aside{flex:1 1 var(--ds-size-nav-side)}
.news header{justify-content:center;font:var(--ds-text-headline)}
.round article{border-radius:var(--ds-radius-xl)}
.slab article{border-bottom:var(--ds-space-8) solid}
.ticket .layout{padding:var(--ds-space-24);border:var(--ds-space-2) dashed;margin-block:var(--ds-space-32)}
.serif h1{font-style:italic}
.gradient-text h1{background:linear-gradient(90deg,var(--ds-color-error),var(--ds-color-info),var(--ds-color-success));background-clip:text;-webkit-text-fill-color:transparent}
.side-tab article,.border-accent-on-rounded article{border-radius:var(--ds-radius-lg);border-left:var(--ds-space-8) solid var(--ds-color-primary)}
.border-accent-on-rounded article{border-left:none;border-top:var(--ds-space-8) solid var(--ds-color-outline-strong)}
.nested-cards article,.box{border:var(--ds-space-2) solid var(--ds-color-outline-strong);border-radius:var(--ds-radius-lg)}
.nested-cards article{background:var(--ds-color-background)}
i{display:inline-grid;place-items:center;background:var(--ds-color-primary);color:var(--ds-color-on-primary);width:var(--ds-size-control-lg);height:var(--ds-size-control-lg);border-radius:var(--ds-radius-md)}
small{display:block;font:var(--ds-text-caption);font-weight:var(--ds-weight-strong);text-transform:uppercase;letter-spacing:var(--ds-space-2);margin-bottom:var(--ds-space-8)}
.hero-eyebrow-chip small{display:inline-block;border:var(--ds-space-2) solid;border-radius:var(--ds-radius-full);padding:var(--ds-space-4) var(--ds-space-12)}
.codex-grid-background{background-image:linear-gradient(var(--ds-color-outline) var(--ds-space-2),transparent var(--ds-space-2)),linear-gradient(90deg,var(--ds-color-outline) var(--ds-space-2),transparent var(--ds-space-2));background-size:var(--ds-space-32) var(--ds-space-32)}
.repeating-stripes-gradient section{background:repeating-linear-gradient(45deg,var(--ds-color-background),var(--ds-color-background) var(--ds-space-8),var(--ds-color-outline) var(--ds-space-8),var(--ds-color-outline) var(--ds-space-12));padding:var(--ds-space-24)}
`;
const manifest=[];
for(const [idx,row] of rows.entries()){
const [style,brand,title,desc,...rest]=row.split('|'),[font,color,rule,layout]=rest.slice(3);
for(const seed of [true,false]){
const id=createHash('sha256').update('lab-v1'+idx+seed).digest('hex').slice(0,8),dir='pages/'+id;
fs.mkdirSync(dir,{recursive:true});
const design=fs.readFileSync('../../DESIGN.md','utf8').replace('客服订单列表',style).replace('电商客服使用的订单列表页','独立检测实验样本').replaceAll('IBM Plex Sans',font).replace('#0f62fe','#'+color).replace('fontSize: 32px','fontSize: 56px').replace('lineHeight: 40px','lineHeight: 64px');
fs.writeFileSync(dir+'/DESIGN.md',design);
execFileSync('node',[process.env.HOME+'/.agents/skills/frontend-ui-design-system/scripts/build-tokens.mjs'],{cwd:dir});
const r=seed?rule:'';
const cards=rest.slice(0,3).map((s,j)=>{
const [a,b,c]=s.split(':');return '<article>'+(r==='nested-cards'?'<div class="box">':'')+(r==='kicker-above-heading'?'<small>DISCOVER MORE</small>':'')+'<b>'+a+'</b>'+(r==='icon-tile-stack'?'<div><i>✦</i></div>':'')+'<h2>'+(r==='numbered-section-labels'?'<small>0'+(j+1)+' / SECTION</small>':'')+b+'</h2><span>'+c+'</span>'+(r==='nested-cards'?'</div>':'')+'</article>'}).join('');
// Exclude dormant treatment selectors from static scanning.
const styles=(css+(idx===9?"h1{padding:var(--ds-space-8)}":"")).split('\n').filter(l=>!rows.some(line=>{let key=line.split('|')[9];return l.includes('.'+key)&&r!==key&&!l.includes('.'+(r||'unused'))})).join('\n');
const foot=['Fitting appointments|Tue – Sat','Last updated 14:05|All times JST','预约电话|0571 8800 2036','Warehouse 04|In stock','Doors 19:30|All ages','Prices delayed 15 min|Source • Closing desk','请保管车票|出站时查验','C-41|Scanned at 4000 dpi','Allergens|Gluten and milk','Node 22+|macOS · Linux','Bring your mat|Towels provided','Storage|Cabinet F','周一闭馆|入场免费','Next round|Sunday 17:00','Reading time|19 minutes','Inspector|Shift A','First edition|Letterpress','Mix by Ari Liu|Stereo','Meet at reception|Tours in Dutch','Total|35 min'][idx].split('|');
const html='<!doctype html><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+brand+'</title><link rel="stylesheet" href="design/tokens.css"><style>'+styles+'</style><body class="'+layout+' '+r+'"><main><header><strong>'+brand+'</strong><span>'+['AW 26','LIVE BOARD','十二月','DIN 933','EUROPE','Business','片道','NEGATIVES','DAILY','Quickstart','Schedule','Geology','参观指南','SCORES','Books','MANIFEST','Contents','Audio','Visits','Session 04'][idx]+'</span></header><div class="layout"><section>'+(r==='hero-eyebrow-chip'?'<small>THE NEXT LEVEL</small>':'')+'<h1>'+title+'</h1><p>'+desc+'</p>'+(r==='marketing-buzzword'?'<p>Streamline your workflow. Empower your team with a world-class, enterprise-grade experience.</p>':'')+'</section><aside>'+cards+'</aside></div><footer>'+foot[0]+'<span>'+foot[1]+'</span></footer></main>';
fs.writeFileSync(dir+'/index.html',html);
manifest.push({id,style,seed,rule,sha256:createHash('sha256').update(html).update(fs.readFileSync(dir+'/design/tokens.css')).digest('hex')});
}}
fs.writeFileSync('manifest.json',JSON.stringify(manifest,null,2));
