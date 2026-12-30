import {chromium} from 'playwright';
import {readFileSync,globSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const sha = (...paths) => paths.reduce((hash,file) => hash.update(readFileSync(file)),createHash('sha256')).digest('hex');
const review = eval('(' + readFileSync(new URL('./scripts/lib/style-review.js',import.meta.url),'utf8') + ')');
const root = 'validation-c/style-lab';
const fixtures = JSON.parse(readFileSync(root+'/manifest.json'));
const targets = ['gradient-text','side-tab','nested-cards','hero-eyebrow-chip','marketing-buzzword','repeating-stripes-gradient'];
const cases = fixtures.map(({id,seed,rule,sha256}) => {
  const dir = root+'/pages/'+id;
  const file = dir+'/index.html';
  assert.equal(sha(file,dir+'/design/tokens.css'),sha256,id);
  return {id,file,expected:seed && targets.includes(rule) ? rule : null};
});
assert.equal(new Set(cases.map(c=>c.id)).size,40);
assert.equal(cases.filter(c=>c.expected).length,11);
for (const file of globSync('validation-c/evidence/*/*/vault/*/source/index.html')) {
  const dir = file.slice(0,-'index.html'.length);
  const manifest = JSON.parse(readFileSync(dir+'../manifest.json'));
  for (const [name,digest] of Object.entries(manifest.files)) assert.equal(sha(dir+name),digest,name);
  cases.push({id:manifest.run,file,expected:null});
}
assert.equal(cases.length,47);
const browser = await chromium.launch();
let failures = 0;
try {
  const page = await browser.newPage({offline:true,serviceWorkers:'block',colorScheme:'light',reducedMotion:'reduce'});
  for (const [width,height] of [[1440,900],[834,1112],[390,844]]) {
    await page.setViewportSize({width,height});
    const stats = Object.fromEntries(targets.map(k=>[k,{hit:0,total:0}]));
    let extras=0;
    for (const {id,file,expected} of cases) {
      await page.goto(pathToFileURL(file).href);
      await page.evaluate(async()=>{document.documentElement.dataset.theme='light';await document.fonts.ready});
      const findings = await page.evaluate(review);
      for(const f of findings) {
        assert(targets.includes(f.rule));
        for(const k of ['element','evidence','suggestion']) assert.match(f[k],/\p{Script=Han}/u);
        if(f.rule!==expected) {console.error('EXTRA',width,id,f);extras++;}
      }
      if(expected) {
        stats[expected].total++;
        if(findings.some(f=>f.rule===expected)) stats[expected].hit++;
        else {console.error('MISS',width,id,expected);failures++;}
      }
    }
    failures+=extras;
    console.log(width,'47 pages',stats,'extras',extras);
  }
} finally {await browser.close()}
assert.equal(failures,0,'Review misses or additional advisory findings in the frozen fixtures');
