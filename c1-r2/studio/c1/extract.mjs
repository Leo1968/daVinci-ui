export const systems = {
  carbon: {asset:'carbon', name:'IBM Carbon', mood:'高密度表格与分层表面，适合连续核对数据', named:/\b(?:IBM\s+)?Carbon\b/i, hint:/后台|管理|运营|监控|工作台|数据|报表|看板|图表|列表|dashboard|analytics|admin|console|table\b/i},
  fluent: {asset:'fluent', name:'Microsoft Fluent 2', mood:'明确分区与熟悉的办公控件，适合团队协作', named:/\bFluent(?:\s*2)?\b|微软风/i, hint:/Windows|Office|Teams\b|Microsoft|企业协作|办公|协同|审批|协作/i},
  md3: {asset:'material', name:'Material Design 3', mood:'色调分组和突出的触控操作，适合移动任务', named:/\b(?:MD3|Material(?:\s*Design)?(?:\s*3)?)\b/i, hint:/Android|安卓|Google|谷歌/i},
  hig: {asset:'apple', name:'Apple HIG', mood:'易读的文字层级与留白，适合内容浏览', named:/\bHIG\b|Apple|苹果风/i, hint:/iOS|iPad|iPhone|macOS|苹果/i}
};
const labels={
  positioning:'产品定位|产品|定位|项目|positioning|product|project',
  audience:'目标用户|受众|用户|面向|audience|target users?|users?',
  task:'核心任务|任务|功能|目标|task|goal|action',
  pageType:'页面类型|页面|类型|page ?type|page',
  style:'参考风格|风格|参考|视觉|style|reference',
  constraints:'硬约束|约束|限制|要求|技术栈|constraints?|requirements?|stack'
};
const fields=Object.keys(labels);
const zhVerb='查看|查询|筛选|搜索|跟踪|跟进|追踪|监控|管理|统计|核对|录入|操作|处理|安排|审核|审批|导出|切换|提交|创建|添加|浏览|展示|介绍|发布|分享|比较|对比|下单|购买|支付|预订|预约|报名|订阅|下载|登记|注册|登录|完成|记录|维护|编辑|阅读|选购|查找|挑选|预览|学习|分析|上传|收藏|打卡|提醒|规划|安排|使用|快速|批量|一键';
const segmenter=new Intl.Segmenter('zh',{granularity:'word'});
const actions=new Set(zhVerb.split('|').filter(v=>!['快速','批量','一键','使用','操作'].includes(v))
  .concat('续借 归还 排班 分派 核销 盘点 扫描 扫码 汇总 结算 签到 调整 退还 匹配 分配 校对 订票 换班 申领 列出 排序 选择 选 看'.split(' ')));
const englishAction=/\b(?:manage|schedule|browse|search|order|reserve|view|track|check|book|monitor|compare|review|export|register|sign up|filter|pay|download|read|create|submit|approve|show|display|explore|purchase|sell|edit|buy|upload|save|plan|find|organize|log|analyze|renew|reconcile|assign|return|sort|scan)\b/i;
const boundary=/^(?:在|通过|用|使用|做|打造|建|设计|制作|开发|提供|搭建|定制|能|可以|需要|可|来|要|想|希望|快速|批量|一键|操作|仅|只|用的|专用|的|借助|利用|能够|负责|进行|用来|iOS|iPad|Android|Windows|手机|平板|桌面)$/i;
const audienceCue=/(?:面向|适合|服务于|专供|专为|帮助|方便|用户是|受众是|给|让|^为|^供)\s*/;
const occupations='工作人员|使用者|人员|管理员|负责人|工程师|设计师|志愿者|调度员|操作员|馆员|读者|观众|作者|摄影师|客服|店主|店员|家长|教师|老师|学生|患者|医生|护士|访客|游客|消费者|开发者|司机|市民|会员|顾客|客户|经理|主管|员工|爱好者|团队|技师|专员';
const audienceRoles=new RegExp('(?:'+occupations+')$');
const conditionStart=/^(?:只?按(?:照)?|根据|依(?:据|照)|从|在|针对|以|仅对|先|每当|当|before\b|after\b|within\b|by\b|in order of\b)/i;
const rolePrefix=new RegExp('^[\\p{Script=Han}]{0,16}?(?:'+occupations+')(?=$|按|根据|从|先|在|用|通过|借助|只|可|能|要|需|做|设计|开发|的|操作|快速|批量|'+[...actions].join('|')+')','u');
function wordIndex(s,predicate){
  for(const {segment,index} of segmenter.segment(s))if(predicate(segment,index))return index;
  return -1;
}
function audience(parts){
  for(const p of parts) {
    const cue=p.match(audienceCue);
    const suffix=cue?p.slice(cue.index+cue[0].length):p;
    const role=suffix.match(rolePrefix)?.[0];
    if(role&&(cue||!classify(role)))return role;
    const end=wordIndex(suffix,(w,i)=>boundary.test(w)||actions.has(w)||conditionStart.test(suffix.slice(i)));
    const words=suffix.slice(0,end<0?undefined:end).trim();
    if(words.length<=36&&words&&!/^(?:一个|一款|我|了|#)/.test(words)&&(cue||audienceRoles.test(words)))return words;
    const en=p.match(/\b(?:aimed at|targeting|for|help(?:s)?|enable|allow|let)\s+(.+)/i);
    if(en){
      const noun=en[1].split(/\s+(?:who|to|with|using|can|must|on|in|that|so)\b/i)[0].split(englishAction)[0].trim();
      if(noun&&!/^(?:me|the web|iOS|Android)$/i.test(noun))return noun;
    }
  }
}
function classify(s){
  if(/移动端|手机|小程序|平板|触屏|安卓|android|iphone|ipad|ios\b|mobile|\bapp\b(?!lication)/i.test(s.replace(/web app\b/ig,'')))return '移动端';
  if(/官网|品牌站|落地页|宣传页|主页|营销页|着陆页|产品页|展示页|website|landing|home ?page|portfolio|official site/i.test(s))return '官网 / 落地页';
  if(/后台|看板|管理端|管理系统|报表|运营台|仪表|控制台|监控|大屏|dashboard|admin|console|analytics/i.test(s))return '后台 / 数据看板';
  if(/网站|网页|界面|系统|页面|工具|表单|工作台|平台|应用|web|workspace|form|portal|page/i.test(s))return 'Web App';
}
const negation=/(?:不(?!同|足|错)|禁止|无需|无须|免于|避免|\b(?:no|never|without|avoid|not|don't|cannot)\b)/i;
const modality=/键盘|快捷键|对比度|高对比|色盲|读屏|屏幕阅读|大字号|keyboard|contrast|screen reader/i;
const currency=/币|[¥￥€£$]|美元|欧元|英镑|日元|港元|澳元|\b(?:USD|CNY|RMB|EUR|GBP|HKD|JPY|CAD|AUD|currency)\b/i;
const adaptation=/适配|兼容|横屏|竖屏|窄屏|宽屏|小屏|触屏|平板|手机端|移动端|桌面端|断点|分辨率|tablet|viewport|portrait|landscape|mobile|desktop/i;
const deviceAside=/(?:在)?(?:手机|平板|桌面|移动端)(?:上|端)?(?:也|同样|还)(?:要|应|须)?(?:能|可|支持).*/;
const styleCue=s=>isStyle.test(s)||/(?:别|不要|避免)(?:太|过于)?(?:花哨|花|杂乱|繁复)|(?:水墨|手绘|版画|插画)(?:感|风|质感)|好看|漂亮|美观/.test(s);
const constrained=s=>isConstraint.test(s)||negation.test(s)||modality.test(s)||currency.test(s)||adaptation.test(s)||deviceAside.test(s);
function taskOf(p){
  let clause=p;
  const who=audience([p]);
  if(who){
    const i=p.indexOf(who);
    // Never discard a condition preceding the beneficiary.
    if(i>=0&&!conditionStart.test(p))clause=p.slice(i+who.length).trim()
      .replace(/^(?:在|用)(?:手机|平板|桌面端|Windows|iPad)(?:上|端)?\s*/i,'')
      .replace(/^(?:on (?:tablets?|phones?|desktop) )?to\s+/i,'');
  }
  if(!clause||clause.search(negation)===0)return;
  const productEnd=/(?:页面?|器|面板|工具|平台|系统|工作台|看板|应用|小程序|表单|page|dashboard|tool)$/i;
  if(productEnd.test(clause)&&!conditionStart.test(clause)&&!/(?:打开|进入|跳转到|切换到|访问)/.test(clause))return;
  // Mask input modalities only for verb detection. Return source wording, not this probe.
  const probe=clause.replace(/高对比(?:度)?|对比度|键盘操作|操作键盘/g,m=>' '.repeat(m.length));
  const zh=wordIndex(probe,(_,i)=>[...actions].some(a=>probe.startsWith(a,i)&&!/^(?:员|师|者|人员|页|器|板)/.test(probe.slice(i+a.length))));
  const en=probe.search(englishAction);
  const idx=[zh,en].filter(i=>i>=0).sort((a,b)=>a-b)[0];
  if(idx===undefined)return;
  const phrase=clause.slice(idx).trim();
  if(/^(?:使用|操作|切换|支持|设置|提供|展示|显示|show|display|use)/i.test(phrase)&&(modality.test(phrase)||currency.test(phrase)||adaptation.test(phrase)))return;
  return clause;
}
function taskClauses(parts,multipleRoles){
  const result=[];
  for(const [i,p] of parts.entries()){
    const task=taskOf(p.replace(deviceAside,'').trim());
    if(!task)continue;
    let j=i;
    while(j>0&&conditionStart.test(parts[j-1])&&!taskOf(parts[j-1]))j--;
    const actor=multipleRoles&&audience([p]);
    result.push([...parts.slice(j,i),actor?`${actor}：${task}`:task].join('，'));
  }
  return result;
}
const isStyle=/设计感|像|参考|类似|简约|清爽|清新|柔和|清晰|简洁|复古|科技感|克制|温暖|温馨|极简|低饱和|明亮|暗色|深色|浅色|深蓝|商务|专业|风格|留白|高密度|紧凑|时尚|现代|高端|活泼|俏皮|轻盈|优雅|轻量|高级|扁平|大字|\w+风|风$|Material|Fluent|Carbon|HIG|iOS|Apple|Stripe|Notion|Linear|Google|Vercel|MD3|clean|minimal|bold|modern|dark|light|editorial|friendly|playful|style|pastel|aesthetic|airy|dense/i;
const isConstraint=/#(?:[0-9a-f]{3}){1,2}\b|品牌|字体|颜色|主色|色调|配色|技术栈|原生|离线|不得|禁止|不要|必须|不能|不使用|不允许|不联网|无障碍|兼容|保留|仅用|至少|只用|支持|适配|响应式|暗色|深色|浅色|双主题|大字|隐私|像素|\d+(?:px|列|字|秒)|安卓|iOS|Android|Windows|macOS|HTML|Tailwind|React|Vue|Svelte|Angular|Next\.js|CSS|JavaScript|TypeScript|font|brand|color|offline|responsive|accessib|wcag|contrast|dark mode|light mode|\b(?:no|without|must|only|avoid|require|use|keep)\b/i;
const requireText=(v,k)=>{
  if(typeof v!=='string'||!v.trim()||v.length>8000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))throw Error('请检查字段 '+k);
  return v.trim().replace(/\s+/g,' ');
};
function select(s,forced){
  if(forced)return forced;
  const ids=Object.keys(systems);
  const positive=s.replace(/(?:不要|不用|不采用|避免|avoid|not|without|no)\s*(?:Apple|HIG|MD3|Fluent|Carbon|Material)\s*\d?/ig,'');
  const direct=ids.find(k=>systems[k].named.test(positive));
  if(direct)return direct;
  return ['md3','hig','fluent','carbon'].find(k=>systems[k].hint.test(positive)) ??
    (/移动端|手机|mobile/i.test(s)?'md3':/官网|落地页|landing|阅读|展示|品牌|网站|website/i.test(s)?'hig':'carbon');
}
function labeled(parts){
  const matches={};
  for(const p of parts)for(const [key,names] of Object.entries(labels)){
    const hit=p.match(new RegExp('^(?:'+names+')\\s*[:：=]\\s*(.+)$','i'));
    if(hit) matches[key]=hit[1].trim();
  }
  return matches;
}
export function extract(input) {
  if (!input||typeof input!=='object'||Array.isArray(input))throw Error('输入必须是 JSON 对象');
  const {edits={},revision=1}=input;
  const profile=input.profile==='fluent2'?'fluent':input.profile;
  if(!Number.isSafeInteger(revision)||revision<1)throw Error('revision 应为正整数');
  if(profile!==undefined&&(!Object.hasOwn(systems,profile)||typeof profile!=='string'))throw Error('未知预设');
  if(!edits||Array.isArray(edits)||typeof edits!=='object'||Object.keys(edits).some(k=>!fields.includes(k)))throw Error('未知编辑字段');
  const text=requireText(input.text,'text');
  const parts=input.text.split(/[，。；;！？!?\n]|,(?!\d{3}\b)|\.\s+/).map(s=>s.trim().replace(/\.$/,'')).filter(Boolean);
  const labels=labeled(parts);
  const content=parts.filter(p=>!Object.keys(labeled([p])).length);
  const subject=content.find(p=>classify(p)&&!constrained(p))??content.find(p=>!constrained(p))??content[0];
  const product=subject?.replace(/^(?:想要?|请|帮我|我要|给我|麻烦|做|做个|来个|设计|开发|搭建|制作|创建|一个|一款|一套|个|build\b|please\b|design\b|create\b|make\b|a\b|an\b|\s)+/i,'');
  const vague=/^(?:好看|漂亮|美观|简洁|精致|美丽)(?:一?点|些)?的?(?:网站|网页|页面|应用|平台|界面)$/.test(product);
  const roles=[...new Set(content.map(p=>audience([p])).filter(Boolean))];
  const unspecified=vague&&!labels.positioning&&!edits.positioning&&!labels.task&&!edits.task&&!taskClauses(content,false).length;
  const extract={
    positioning:unspecified?undefined:product,
    audience:roles.join('、'),
    task:taskClauses(content,roles.length>1).join('，'),
    pageType:unspecified?undefined:classify(content.map(p=>p.replace(deviceAside,'')).join(' ')),
    style:content.filter(styleCue).join('，'),
    constraints:content.filter(constrained).join('，')
  };
  if(labels.constraints&&extract.constraints)
    labels.constraints=[...new Set([labels.constraints,...content.filter(constrained)])].join('，');
  const fallback={positioning:'单页项目，定位待确认',audience:'首次使用的访客（待确认）',task:'了解主要内容并完成首要操作（待确认）',pageType:unspecified?'页面类型待确认':'Web App',style:'内容优先，主次清晰',constraints:'未指定额外限制，沿用单页设计契约'};
  const asks={positioning:'产品要解决什么问题？',audience:'主要由谁使用？',task:'最重要的一项操作是什么？',pageType:'需要官网、Web App、移动端还是后台？',style:'有参考风格吗？',constraints:'有哪些品牌、字体或技术限制？'};
  const brief={revision,rawText:input.text,unparsedClauses:content.filter(p=>
    !(classify(p)||styleCue(p)||constrained(p)||taskOf(p)||audience([p]))),
    defaults:[],questions:[],sources:{}};
  for(const key of fields){
    const origin=Object.hasOwn(edits,key)?'edit':labels[key]?'label':extract[key]?'text':'default';
    brief.sources[key]=origin;
    brief[key]=origin==='edit'?requireText(edits[key],key):(labels[key]||extract[key]||fallback[key]);
    if(origin==='default')brief.defaults.push(key);
  }
  const s=[brief.style,brief.constraints,brief.pageType,brief.positioning].join(' ');
  brief.profile=select(s,profile);
  const named=Object.keys(systems).filter(k=>systems[k].named.test(s));
  if(!profile&&named.length>1)brief.questions.push('多个设计体系同时出现，请确认最终采用哪一个。');
  if(/Stripe|Linear|Notion|Vercel|Apple\s*官网/i.test(brief.style))
    brief.questions.push('参考站点中，哪些排版、配色或密度特征需要保留？');
  if(!profile&&edits.style)brief.profile=Object.keys(systems).find(k=>systems[k].named.test(brief.style))??brief.profile;
  brief.questions.push(...brief.defaults.map(k=>asks[k]).slice(0,3-brief.questions.length));
  return brief;
}
