import fs from 'node:fs';
import path from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {parseYaml, contrast, hexToRgb} from '../../davinci-engine/scripts/lib/design.mjs';
import {extract, systems} from './extract.mjs';

const ds=path.resolve(process.env.DS || path.join(homedir(),'.agents/skills/frontend-ui-design-system'));
const {loadPreset}=await import(pathToFileURL(path.join(ds,'scripts/lib/preset.mjs')));
const {build}=await import(pathToFileURL(path.join(ds,'scripts/build-tokens.mjs')));
const hash=x=>createHash('sha256').update(x).digest('hex');
const themes=['light','dark'];
const schemaSystem=p=>p==='fluent'?'fluent2':p;
const colors='background surface surface-alt surface-hover surface-selected outline outline-strong on-surface on-surface-muted on-surface-subtle primary primary-hover on-primary link primary-container on-primary-container focus success warning error info'.split(' ')
  .concat(['success','warning','error','info'].flatMap(k=>[k+'-container','on-'+k+'-container']));
const textRoles='display headline title subtitle body label reading caption code'.split(' ');
const encodePlain=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/([\[\]_*])/g,'\\$1');

function readBrand(constraints) {
  const hexes=[...new Set((constraints.match(/#[a-f0-9]{6}\b/gi)||[]).map(x=>x.toLowerCase()))];
  if (hexes.length===1 && /(?:品牌色|主色|brand(?: colo[u]?r)?|primary(?: colo[u]?r)?)\s*(?:为|用|是|使用|is|[:：=])?\s*#[a-f0-9]{6}\b/i.test(constraints)
      && !/(?:禁止|不要|避免|不用|avoid|\bno\b|\bnot\b|without)[^，,。;；]*#/i.test(constraints))return hexes[0];
}

// Only bind a single unambiguous primary color. All other constraints remain in the brief.
function applyBrand(front,color) {
  if(!color)return front;
  const ink=contrast(color,'#ffffff')>=4.5?'#ffffff':'#000000';
  const mix=ink==='#ffffff'?0:255;
  const hover='#'+hexToRgb(color).map(v=>Math.round(v*.91+mix*.09).toString(16).padStart(2,'0')).join('');
  const roles={primary:color,'on-primary':ink,'primary-hover':hover};
  return front.replace(/^    (primary|on-primary|primary-hover): .*$/gm,(_,role)=>'    '+role+': "'+roles[role]+'"  # 品牌色及推导');
}
function direction(profile,brief,brand) {
  const preset=systems[profile];
  const {front,body}=loadPreset(preset.asset,'zh');
  const source=applyBrand(front,brand).replace(/^name: .*$/m,()=> 'name: '+JSON.stringify(brief.positioning))
    .replace(/^description: .*$/m,()=> 'description: '+JSON.stringify(brief.task))
    .replace('version: alpha','version: alpha\nsystem: '+schemaSystem(profile)+'\ngenerator: davinci-c1-v1');
  const values=parseYaml(source.split('\n---')[0].slice(4));
  const vars={name:brief.positioning,product:brief.positioning,users:brief.audience,reason:preset.mood};
  const details=['任务','页面','风格','约束'].map((label,i)=>'- '+label+'　'+encodePlain(brief[['task','pageType','style','constraints'][i]])).join('\n');
  const md=source+body.replace(/\{\{(\w+)\}\}/g,(_,k)=>encodePlain(vars[k]))
    .replace('\n## Colors',()=> '\n## 已解析简报 · 第 '+brief.revision+' 版\n\n'+details+'\n\n## Colors');
  const proposal={profile,name:preset.name,mood:preset.mood,palette:values.colors,
    system:schemaSystem(profile),preview:`directions/${profile}/index.html`,
    typeScale:Object.fromEntries(textRoles.map(k=>[k,values.typography[k].fontSize])),
    font:values.typography.body.fontFamily, constraints:brief.constraints};
  return {proposal,md};
}

function mapping(d,css,brief,brand,checks){
  const entries=[],unmapped=[];
  const add=(role,target,value)=>{
    if(value===undefined||!css.includes(target+':')) unmapped.push(role);
    else entries.push({role,target,value});
  };
  for(const theme of themes){
    for(const key of colors)add('colors.'+theme+'.'+key,'--ds-color-'+key,d.colors[theme][key]);
    for(const key of [0,1,2,3])add('elevation.'+theme+'.'+key,'--ds-shadow-'+key,d.elevation[theme][key]);
    unmapped.push('colors.'+theme+'.data-viz');
  }
  for(const k of textRoles)add('typography.'+k,'--ds-text-'+k,d.typography[k]);
  for(const [section,prefix] of [['spacing','space'],['rounded','radius'],['motion','motion']]){
    for(const [k,v] of Object.entries(d[section]))add(section+'.'+k,'--ds-'+prefix+'-'+k,v);
  }
  for(const k of ['sm','md','lg','xl','xxl']){
    const bp=d.breakpoints.find(b=>b.name===k);
    for(const x of ['margin','gutter','columns'])add('spacing.'+k+'.'+x,'--ds-'+x,bp?.[x]);
  }
  for(const [k,v] of Object.entries(d.components)){
    if(!v.backgroundColor)add('components.'+k,'--ds-size-'+k,v.height??v.width??v.size);
    else {
      const status=k.split('-')[1];
      const role=k==='button-primary'?'primary':status+'-container';
      for(const theme of themes)for(const [field,key] of [['backgroundColor',role],['textColor','on-'+role]]){
        add('components.'+k+'.'+theme+'.'+field,'--ds-color-'+key,d.colors[theme][key]);
      }
    }
  }
  // The shared button class consumes these aliases, but padding differs in Fluent.
  const button=d.components['button-primary'];
  for(const [key,target,value] of [['rounded','--ds-radius-control',d.rounded.control],
    ['height','--ds-size-control-md',d.components['control-md'].height],
    ['typography','--ds-text-label',d.typography.label],['padding','--ds-space-16',d.spacing[16]+'px']]){
    const role='components.button-primary.'+key;
    if(JSON.stringify(button[key])===JSON.stringify(value))add(role,target,value);
    else unmapped.push(role);
  }
  unmapped.push('components.banner','components.card-media');
  if(/#[a-f0-9]{3,8}\b/i.test(brief.constraints)&&!brand)unmapped.push('constraints.brand');
  if(/字体|font/i.test(brief.constraints))unmapped.push('constraints.font');
  return {revision:brief.revision,profile:brief.profile,system:d.system,source:systems[brief.profile].asset+'.yaml',
    brand:brand??null,entries,unmapped,checks,sourceConstraints:brief.constraints,
    scope:'本地 DESIGN.md 到 CSS 变量。只自动绑定明确的主色；其余业务、字体及技术限制只读，不代表已实施。未覆盖角色不写回默认值。'};
}

export function generate(input,outdir){
  const brief=extract(input);
  const brand=readBrand(brief.constraints);
  const other={carbon:'fluent',fluent:'carbon',hig:'md3',md3:'hig'}[brief.profile];
  const selected=direction(brief.profile,brief,brand);
  const variants=[selected,direction(other,brief,brand)];
  brief.directions=variants.map(v=>v.proposal);
  const dir=path.resolve(outdir);
  fs.mkdirSync(path.dirname(dir),{recursive:true});
  fs.mkdirSync(dir,{mode:0o700});
  const write=(file,data)=>fs.writeFileSync(path.join(dir,file),data,{flag:'wx'});
  const json=(file,value)=>write(file,JSON.stringify(value,null,2)+'\n');
  write('DESIGN.md',selected.md);
  const {d,contrast:checks}=build({design:path.join(dir,'DESIGN.md'),out:path.join(dir,'design')});
  if(checks.some(c=>c.kind==='text'))throw Error('文字对比度未通过 '+JSON.stringify(checks));
  write('design/base.css',fs.readFileSync(path.join(ds,'assets/base.css')));
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  for(const {md,proposal} of variants){
    const preview=path.dirname(proposal.preview);
    fs.mkdirSync(path.join(dir,preview),{recursive:true});
    write(preview+'/DESIGN.md',md);
    const result=build({design:path.join(dir,preview,'DESIGN.md'),out:path.join(dir,preview,'design')});
    if(result.contrast.some(c=>c.kind==='text'))throw Error('方向文字对比度未通过：'+proposal.profile);
    write(proposal.preview,`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>方向预览</title><link rel="stylesheet" href="design/tokens.css"><link rel="stylesheet" href="../../design/base.css">
<main class="ds-page ds-stack" style="padding-block:var(--ds-space-section);overflow-wrap:anywhere"><h1 class="ds-headline">${escape(brief.positioning)}</h1>
<p class="ds-reading">${escape(brief.task)}</p><details><summary class="ds-btn ds-btn--primary">查看适用人群</summary>
<p>${escape(brief.audience)}</p></details></main></html>\n`);
  }
  const css=fs.readFileSync(path.join(dir,'design/tokens.css'),'utf8');
  const report=mapping(d,css,brief,brand,checks);
  report.files=Object.fromEntries(['DESIGN.md','design/base.css','design/tokens.css'].map(k=>[k,hash(fs.readFileSync(path.join(dir,k)))]));
  report.briefSha256=hash(JSON.stringify(brief,null,2)+'\n');
  json('mapping.json',report);
  json('brief.json',brief);
  return brief;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===path.resolve(process.argv[1])){
  try{
    if(process.argv.length!==4)throw Error('用法 node studio/c1/brief.mjs INPUT.json OUTDIR');
    const brief=generate(JSON.parse(fs.readFileSync(process.argv[2],'utf8')),process.argv[3]);
    console.log(JSON.stringify({profile:brief.profile,revision:brief.revision,questions:brief.questions}));
  }catch(e){console.error(e.message);process.exitCode=1}
}
