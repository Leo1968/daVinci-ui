import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {generate} from './brief.mjs';
import {extract} from './extract.mjs';
import {loadDesign} from '../../davinci-engine/scripts/lib/design.mjs';

const scratch=fs.mkdtempSync('/tmp/c1-unit-');
const text='产品：分馆预约；用户：读者；任务：预约座位；页面：Web App；风格：简洁；约束：离线';
const read=(dir,file)=>fs.readFileSync(path.join(dir,file),'utf8');
const json=(dir,file)=>JSON.parse(read(dir,file));
for(const profile of ['hig','md3','fluent2','carbon']){
  test(profile+'：双主题、状态与方向预览来自同版简报',()=>{
    const dir=path.join(scratch,profile);
    const brief=generate({text,profile,revision:2,edits:{task:'取消预约',constraints:'品牌色 #aa0044，字体 Noto Sans'}},dir);
    assert.deepEqual(brief.questions,[]);
    assert.equal(brief.sources.task,'edit');
    const report=json(dir,'mapping.json'), roles=new Map(report.entries.map(e=>[e.role,e]));
    assert.equal(report.system,profile); assert.equal(report.revision,2);
    for(const theme of ['light','dark']){
      assert.equal(roles.get(`colors.${theme}.primary`).value,'#aa0044');
      assert.notEqual(roles.get(`colors.${theme}.on-primary`).value,'#aa0044');
      for(const [k,bg] of [['button-primary','primary'],['chip-warning','warning-container'],['chip-error','error-container'],['chip-success','success-container']]){
        for(const [field,role] of [['textColor','on-'+bg],['backgroundColor',bg]]){
          const entry=roles.get(`components.${k}.${theme}.${field}`);
          assert.equal(entry.target,'--ds-color-'+role);
          assert.equal(entry.value,brief.directions[0].palette[theme][role]);
        }
      }
      assert(report.unmapped.includes(`colors.${theme}.data-viz`));
    }
    assert(report.unmapped.includes('constraints.font'));
    assert.equal(brief.directions.length,2);
    const previews=brief.directions.map(d=>{
      const design=loadDesign(path.join(dir,path.dirname(d.preview),'DESIGN.md'));
      assert.equal(design.system,d.system);
      assert.deepEqual(design.colors,d.palette);
      assert.equal(design.description,'取消预约');
      return read(dir,d.preview);
    });
    assert.equal(previews[0],previews[1]);assert.match(previews[0],/取消预约/);
    assert.throws(()=>generate({text},dir),/EEXIST/);
  });
}
test('自然语言线索、点名要求与追问上限',()=>{
  assert.equal(extract({text:'Build an Android app for readers to track loans'}).profile,'md3');
  assert.equal(extract({text:'给财务团队做个 Windows 审批工作台'}).profile,'fluent');
  const b=extract({text:'参考风格：像 Stripe'});assert.equal(b.questions.length,3);
  assert.match(b.questions[0],/特征/);assert(b.defaults.includes('task'));
  assert.throws(()=>extract({text,edits:{typo:'x'}}));
  assert.throws(()=>extract({text,revision:0}));
});
test('不把正文、禁用色或不明确的颜色写回品牌',()=>{
  for(const [i,constraints] of ['文字颜色 #aa0044','不要使用品牌色 #aa0044','品牌色 #aa0044 或 #444444'].entries()){
    const dir=path.join(scratch,'ambiguous-'+i);
    const b=generate({text,edits:{constraints}},dir);
    const report=json(dir,'mapping.json');
    assert.equal(report.brand,null);assert(report.unmapped.includes('constraints.brand'));
    assert.equal(b.constraints,constraints);
  }
});
test('复合职业不在词内截断，平台、输入方式不算业务动作',()=>{
  for(const [text,audience,task] of [
    ['给排班管理员在平板上核对轮班记录，高对比，纯键盘操作','排班管理员','核对轮班记录'],
    ['面向管理人员用手机查找借阅资料，键盘操作，高对比度','管理人员','查找借阅资料'],
    ['让设计师校对展签，适配横屏，禁止收集定位','设计师','校对展签']
  ]){
    const b=extract({text});assert.equal(b.audience,audience);assert.equal(b.task,task);
  }
  const b=extract({text:'仅键盘操作；高对比度；不上传姓名'});
  assert(b.defaults.includes('task'));
  for(const constraint of ['键盘操作','高对比度','不上传姓名'])assert(b.constraints.includes(constraint));
});
test('保留原文、未归类子句及混合输入中的独立约束',()=>{
  const text='Build a portal for archivists on tablets to review deposits;\n约束：离线；不上传姓名；display EUR；适配竖屏；上限 €1,000.50；晨光洒落';
  const b=extract({text});
  assert.equal(b.rawText,text);assert.deepEqual(b.unparsedClauses,['晨光洒落']);
  assert.equal(b.audience,'archivists');assert.equal(b.task,'review deposits');
  for(const s of ['离线','不上传姓名','display EUR','适配竖屏','€1,000.50'])assert(b.constraints.includes(s));
  const edited=extract({text,edits:{constraints:'保留本地副本'}});
  assert.equal(edited.constraints,'保留本地副本');assert.equal(edited.rawText,text);
});
test('动词用来识别任务，不作为裁掉范围、字段或顺序的边界',()=>{
  for(const task of ['按库区和保质期筛选临期物料','在最近两周内按送达顺序列出退件',
    '先核对单价再汇总数量','按批号，按生产日期倒序，查找不合格样品']){
    assert.equal(extract({text:'做一个物料查询页；'+task}).task,task);
  }
});
test('页面或工具名称本身不是任务，给谁看和看什么分别保留',()=>{
  for(const text of ['做一个票根收藏页','展览预约登记页面','做个标本比较器','馆藏借阅看板']){
    assert(extract({text}).defaults.includes('task'),text);
  }
  for(const who of ['志愿者','修复小组']){
    const b=extract({text:`值班查询页，给${who}看今晚的交接安排`});
    assert.equal(b.audience,who);assert.equal(b.task,'看今晚的交接安排');
  }
});
test('不同角色的动作不能丢掉主语',()=>{
  const b=extract({text:'给馆员录入藏品，读者按年代浏览'});
  assert.equal(b.audience,'馆员、读者');
  assert.match(b.task,/馆员：录入藏品/);assert.match(b.task,/读者：按年代浏览/);
});
test('预约载体不是业务动作，选择项和视觉要求不能只留在原文',()=>{
  const b=extract({text:'做个活动报名小程序，会员选择场次和座位，版画风，必须离线'});
  assert.equal(b.audience,'会员');assert.equal(b.task,'选择场次和座位');
  assert.equal(b.style,'版画风');assert.match(b.constraints,/必须离线/);
  assert.deepEqual(b.questions,[]);
});
test('单纯的审美愿望不作为产品定位或已知页面类型',()=>{
  const b=extract({text:'做一个漂亮的网页'});
  for(const k of ['positioning','pageType'])assert.equal(b.sources[k],'default');
  assert.match(b.style,/漂亮/);assert.match(b.questions[0],/问题/);
  assert.equal(b.questions.length,3);
  assert.equal(extract({text:'做一个漂亮的图书借阅网站'}).sources.positioning,'text');
});
test('额外设备是兼容条件，否定风格要保留，不改变主页面类型',()=>{
  const b=extract({text:'做库存看板，店员查找缺货商品，避免过于繁复，平板上也要能查看'});
  assert.equal(b.pageType,'后台 / 数据看板');assert.equal(b.task,'查找缺货商品');
  assert.match(b.constraints,/平板上也要能查看/);assert.equal(b.style,'避免过于繁复');
  assert.equal(extract({text:'做一个移动端库存应用，店员查找缺货商品'}).pageType,'移动端');
});
