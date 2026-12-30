// A narrow runtime accessibility check for the three registered C0 journeys.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const [kind, revision] = process.argv.slice(2);
const result = {kind, revision, status:'failed', cases:[], assertions:0};
function check(condition, label) {
  result.assertions++;
  assert.ok(condition, label);
}
const flows = {
  orders:[['process','status','已发货']],
  landing:[['reserve','feedback','预约成功']],
  dashboard:[['week','total','896'],['day','total','128']]
};
async function run(browser, width, height, theme) {
  const record={width,height,theme,step:'load',errors:[],keys:[]};
  result.cases.push(record);
  const context = await browser.newContext({
    viewport:{width,height}, colorScheme:theme, reducedMotion:'reduce',
    hasTouch:width<1100, isMobile:width<1100
  });
  context.setDefaultTimeout(4000);
  try {
    const page=await context.newPage();
    page.on('pageerror',()=>record.errors.push('runtime'));
    await page.goto(pathToFileURL(resolve('index.html')).href);
    await page.evaluate(t=>{document.documentElement.dataset.theme=t;},theme);
    record.step='semantics';
    check(Boolean((await page.locator('html').getAttribute('lang'))?.trim()),'document language');
    check(Boolean((await page.title()).trim()),'document title');
    check(await page.getByRole('main').count()===1,'main landmark');
    check(await page.getByRole('heading',{level:1,name:/\S/}).count()===1,'named primary heading');
    const cdp=await context.newCDPSession(page);
    const {nodes}=await cdp.send('Accessibility.getFullAXTree');
    const roles=['button','link','textbox','searchbox','checkbox','radio','combobox','switch','slider','tab'];
    const controls=nodes.filter(n=>!n.ignored && roles.includes(n.role.value));
    record.controlCount=controls.length;
    check(controls.length>0 && controls.every(n=>n.name?.value?.trim()),'unnamed control');
    const tabTo=async id=>{
      const locator=page.locator('#'+id);
      const role=id==='search'?'searchbox':'button';
      const matched=page.getByRole(role,{name:/\S/});
      const valid=id==='search'?matched.or(page.getByRole('textbox',{name:/\S/})):matched;
      check(await valid.and(locator).count()===1,'critical role/name: '+id);
      for(let i=0;i<controls.length+5;i++){
        await page.keyboard.press('Tab');
        if(await locator.evaluate(el=>el===document.activeElement)) {
          check(await locator.isVisible() && await locator.isEnabled(),'unavailable: '+id);
          record.keys.push(id);
          return;
        }
      }
      throw Error('keyboard unreachable: '+id);
    };
    record.step='keyboard';
    if(kind==='orders') {
      await tabTo('search');
      await page.keyboard.type('OD-1001');
      const other=page.locator('tr').filter({hasText:'OD-1002'});
      await other.waitFor({state:'hidden'});
      check(await page.locator('tr').filter({hasText:'OD-1001'}).isVisible(),'filter');
      await page.keyboard.press('ControlOrMeta+A');
      await page.keyboard.press('Backspace');
      await other.waitFor({state:'visible'});
      check(await page.locator('#search').inputValue()==='','clear');
    }
    for(const [id,target,text] of flows[kind]) {
      await tabTo(id);
      const observed=page.locator('#'+target);
      check((await observed.innerText()).trim()!==text,'premature result');
      await page.keyboard.press('Enter');
      await page.waitForFunction(([target,text])=>document.getElementById(target)?.innerText.trim()===text,[target,text]);
      check(await observed.isVisible(),'visible keyboard result');
    }
    check(!record.errors.length,'page error');
    record.step='complete';
  } finally {
    await context.close();
  }
}

let browser;
try {
  browser=await chromium.launch();
  result.browserVersion=browser.version();
  for(const [w,h] of [[1440,900],[834,1112],[390,844]]) {
    for(const t of ['light','dark']) await run(browser,w,h,t);
  }
  result.status='passed';
} catch(err) {
  result.error=err.message.slice(0,300);
  process.exitCode=1;
} finally {
  await browser?.close();
  console.log(JSON.stringify(result));
}
