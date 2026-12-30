"""C3 local verifier. Trust root: this file, installed Node/Playwright and the OS."""
import argparse
from hashlib import sha256
import importlib.util
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile
import time
import uuid

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SKILL = Path.home() / '.agents/skills/frontend-ui-design-system'
ENGINE = ROOT / 'davinci-engine/scripts'
TOOLS = ROOT / 'validation-c/tools'
NODE = next((p for p in (Path('/opt/homebrew/bin/node'), Path('/usr/local/bin/node'),
                         Path('/usr/bin/node')) if p.is_file()), None)
# Reviewed files only. Never refresh these hashes from the candidate at runtime.
PINS = {'DS/scripts/build-tokens.mjs': 'd1a5212bcde0a90a2af102d624cd668a08fff5aca590166d2d5d36ead97e716b',
 'DS/scripts/lib/design.mjs': '5950c7c4bdf61d6fdf830340520aba885f95945f8da3f2a681fba6169c1bc3d5',
 'DS/scripts/lib/lang.mjs': 'd184a06283a92465a4736872c1252bac3ceda344325f670ceba45c3c2bd2f832',
 'DS/scripts/lint-tokens.mjs': '1eac6eec6a652169c0ba0b777e22311fa0331ecb0c26d0a3c0b37cf9661334f0',
 'davinci-engine/scripts/audit.mjs': '8c0500b96e7c95256d2e624b2213ea5469f9a38cf70a824dd9bd9fcf35d11986',
 'davinci-engine/scripts/lib/design.mjs': '5950c7c4bdf61d6fdf830340520aba885f95945f8da3f2a681fba6169c1bc3d5',
 'davinci-engine/scripts/lib/inspect.js': '77c1a5568b3c08936203da4b1289f10e51183566fc8cf37cb0725a6f44d378c9',
 'davinci-engine/scripts/lib/lang.mjs': 'd184a06283a92465a4736872c1252bac3ceda344325f670ceba45c3c2bd2f832',
 'davinci-engine/scripts/lib/review.mjs': 'bd61e2cd0a160eb8240b55e374ef0555365783f74e5735ec25966d991253221a',
 'davinci-engine/scripts/lib/style-review.js': 'd8be6aaf51a97538e2f98817b7dab82a5cf9376864f9fca826d395210bfd9988',
 'node_modules/playwright-core/package.json': 'c3cc0e3f4ceb2608406d2a0905599093eded1edf75c8b7072a06e836533392d8',
 'node_modules/playwright/index.js': '4e98f65f0a9d9bcab8cffc0c5cfdd87fd3f5b0be74fc494ff166a466b204cd44',
 'node_modules/playwright/index.mjs': 'a0f5715ea22354f922791a9c53dc012d5d5c067ff9cc4cd35ffb7cd272071a9f',
 'node_modules/playwright/package.json': '0916212dc72719f4d1665a95a1b3ae56224c4c710ac0288b5aceb814b3d4d228',
 'package-lock.json': '5a1b5b560259f052516d02f150dbccfece0462ba32d000fdcb351ac3608167e6',
 'studio/c3/access.mjs': '310b2034001e39aa24719ec2b5eee4eb149502f697e4a99468d1a1726cf9f78a',
 'studio/c3/guard.cjs': '3d54962f62c4f217ee83cc776508a244a376abc7ce44afe3a8818eeb7964750e',
 'validation-c/tools/check.mjs': '1d5ac89a74c31fff673d23fc989244c8309ddf0c4f8e6e5ecda8609614dc71d6',
 'validation-c/tools/delivery.py': '61af89e0f696bdec5f71c38304400bdf98f2fa455bcdc510e654ff602a61acc6'}
BASES = {'c4955d8605384551745b4c71fd861f7df47690a16f8d85b4685edc18cee23cdd',
         '36d1acfe565b7db9580103c772f0baef6891844693eda4d6b4129fad7cfb9230'}
REQUIRED = ('freeze','tokens','lint','access','behavior','audit','verify')
INPUTS = {'index.html','DESIGN.md','design/base.css','design/tokens.css'}
VIEWS = {'desktop': (1440,900), 'tablet': (834,1112), 'phone': (390,844)}
STATES = {(w,h,t) for w,h in VIEWS.values() for t in ('light','dark')}
KEYS = {'orders':['search','process'], 'dashboard':['week','day'], 'landing':['reserve']}


class Rejected(Exception):
    pass


def need(ok, reason):
    if not ok:
        raise Rejected(reason)


def verify_tools():
    for name, expected in PINS.items():
        p = SKILL / name[3:] if name.startswith('DS/') else ROOT / name
        need(p.is_file() and not p.is_symlink() and sha256(p.read_bytes()).hexdigest() == expected,
             'missing or changed trusted tool: '+name)
    need(NODE is not None, 'missing Node')


def load_delivery():
    spec = importlib.util.spec_from_file_location('delivery', TOOLS/'delivery.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def write_json(path, obj):
    temp = path.with_suffix('.partial')
    with temp.open('x') as f:
        json.dump(obj,f,ensure_ascii=False,indent=2)
        f.flush()
        os.fsync(f.fileno())
    temp.replace(path)


def run_node(src, out, name, argv, timeout, browser=False):
    env = dict(PATH=f'{NODE.parent}:/usr/bin:/bin', HOME=str(Path.home()), LANG='en_US.UTF-8',
               DS=str(SKILL), OUT=str(out), npm_config_offline='true')
    pre = ['--require', HERE/'guard.cjs'] if browser else []
    dest = out / (name + ('.json' if name in ('behavior','access') else '.log'))
    with dest.open('xb') as log, (out/(name+'.err')).open('xb') as errors:
        proc = subprocess.Popen([NODE,*pre,*argv], cwd=src, env=env, stdout=log, stderr=errors,
                                stdin=subprocess.DEVNULL, start_new_session=True)
        try:
            code = proc.wait(timeout=timeout)
        except BaseException:
            try:
                os.killpg(proc.pid,signal.SIGKILL)
            except ProcessLookupError:
                pass
            proc.wait()
            raise
    need(not (out/'rejected.log').exists(), 'blocked resource or unexpected browser operation')
    need(code == 0, f'{name} exited {code}')
    if browser:
        need((out/'contexts.log').read_text().splitlines() == ['offline']*(10 if name=='audit' else 6),
             'incomplete browser isolation')
    return dest


def validate_cases(doc, name, kind, rev):
    need(doc['status']=='passed' and (doc['kind'],doc['revision'])==(kind,rev),'wrong report')
    count = doc['assertions']
    need(type(count) is int and count>0 and len(doc['cases'])==6,'missing assertions or states')
    need({(r['width'],r['height'],r['theme']) for r in doc['cases']}==STATES,'wrong states')
    for row in doc['cases']:
        need(row['step']=='complete' and row['errors']==[],'incomplete check')
        if name=='access':
            need(row['keys']==KEYS[kind] and row['controlCount']>0,'missing keyboard path')
        else:
            need(row['observed'] and set(row['colors'])=={'light','dark'},'missing interaction')
    return count


def validate_audit(d, out, kind, revision, files):
    blob=(out/'report.json').read_bytes()
    report=d._load(blob)
    need(type(report['errors']) is int and report['errors']==0, 'mechanical errors')
    warnings=report['warnings']
    need(type(warnings) is int and isinstance(report['findings'],list)
         and warnings==len(report['findings']), 'inconsistent findings')
    dispositions=[]
    if warnings:
        # The C0 record retains this exact version for historical replay only.
        need((kind, revision)==('orders','1') and
             sha256(json.dumps(files,sort_keys=True).encode()).hexdigest()==
             '41840126b4837de5e4a5c4728488c47c63bb2a61c006080bb54b0a4371b26c70' and
             sha256(blob).hexdigest()=='bba8edea35eeb45f88de2aed3ed8dc9386ac1f7515500ef68173a847487a82b6',
             'unresolved mechanical findings')
        dispositions.append(dict(rule='space-scale',source='validation-c/README.md',
                                 reason='Historical orders-1 spacing retained for replay; fixed in orders-2.'))
    need((out/'report.md').read_bytes().strip(),'missing audit report')
    shots=[]
    for size,(width,_) in VIEWS.items():
        for theme in ('light','dark'):
            filename=f'index-{size}-{theme}.png'
            data=(out/filename).read_bytes()
            d._png(data)
            need(int.from_bytes(data[16:20],'big')==width,'wrong viewport')
            shots.append(filename)
    return shots,dict(status='passed',errors=0,warnings=warnings,dispositions=dispositions)


def tasks(kind, revision, src, evidence):
    return [
        ('tokens',[SKILL/'scripts/build-tokens.mjs','--design','DESIGN.md','--out',evidence/'generated']),
        ('lint',[SKILL/'scripts/lint-tokens.mjs','index.html','design/base.css','--lang','en']),
        ('access',[HERE/'access.mjs',kind,revision]),
        ('behavior',[TOOLS/'check.mjs',kind,src,revision]),
        ('audit',[ENGINE/'audit.mjs','index.html','--out',evidence/'audit'])]


def execute(source, kind, revision, out, timeout=120):
    need(not out.resolve().is_relative_to(source.resolve()),'output within source')
    need(not out.resolve().is_relative_to((ROOT/'validation-c/evidence').resolve()),'protected C0 archive')
    out.mkdir(mode=0o700,parents=True,exist_ok=False)
    out=out.resolve()
    evidence=out/'evidence'
    evidence.mkdir()
    run=uuid.uuid4().hex
    checks={n:{'status':'not_run'} for n in REQUIRED}
    result=dict(run=run,status='failed',kind=kind,revision=revision,checks=checks,assertions=0,
                humanReview='pending',scope='controlled-c0',executorSha256=sha256(Path(__file__).read_bytes()).hexdigest(),
                toolDigest=sha256(json.dumps(PINS,sort_keys=True).encode()).hexdigest())
    name='freeze'
    started=time.monotonic()
    try:
        need(kind in KEYS and revision in ('1','2','3') and (kind=='orders' or revision=='1'),
             'missing scenario')
        need(0<timeout<=120,'bad timeout')
        verify_tools()
        d=load_delivery()
        before=d._tree(source)
        need(set(before)==INPUTS and all(b.strip() for b in before.values()),'wrong source files')
        need(sha256(before['design/base.css']).hexdigest() in BASES,'unapproved base.css')
        need(b'ds-ignore' not in before['index.html'],'lint exemptions are not allowed')
        candidate=d.freeze(source,out/'vault',run)
        manifest,frozen,_=d._snapshot(candidate)
        need(before==frozen,'source changed at freeze')
        result.update(digest=manifest['digest'],candidate=str(candidate.relative_to(out)),
                      sourceFiles=manifest['files'])
        # Never resolve modules under a user-selected output or source directory.
        with tempfile.TemporaryDirectory(prefix='dv-c3-',dir='/private/tmp') as tmp:
            src=Path(tmp)/'source'
            d._write(src,frozen,readonly=True)
            checks[name]={'status':'passed'}
            pinned={}
            plan=tasks(kind,revision,src,evidence)
            name='verify'
            need(tuple(k for k,_ in plan)==REQUIRED[1:-1], 'missing or invalid mandatory task')
            for name,argv in plan:
                verify_tools()
                browser=name in ('access','behavior','audit')
                loc=evidence/name
                loc.mkdir()
                log=run_node(src,loc,name,argv,timeout,browser)
                item={'status':'passed','log':str(log.relative_to(out))}
                if name=='tokens':
                    need((evidence/'generated/tokens.css').read_bytes()==frozen['design/tokens.css'],
                         'generated tokens differ')
                elif name=='lint':
                    need('Files: 2. Nothing bypasses the tokens.' in log.read_text(),'incomplete lint')
                elif name=='audit':
                    result['screenshots'],result['audit']=validate_audit(d,loc,kind,revision,manifest['files'])
                    item['report']='evidence/audit/report.json'
                    item['style']='evidence/audit/style-review.json'
                    style=d._load((loc/'style-review.json').read_bytes())
                    item['styleScan']=('complete' if style.get('checked')==len(STATES)
                                       and style.get('incomplete')==[] else 'incomplete')
                else:
                    report=d._load(log.read_bytes())
                    item['assertions']=validate_cases(report,name,kind,revision)
                    if name=='access':
                        result['browserVersion']=report['browserVersion']
                    result['assertions']+=item['assertions']
                checks[name]=item
                pinned.update({name+'/'+key:h for key,h in d._hashes(d._tree(loc)).items()})
            name='verify'
            verify_tools()
            need(d._tree(src)==d._tree(source)==d._snapshot(candidate)[1]==frozen,'stale candidate')
            need(d._snapshot(candidate)[0]==manifest,'changed manifest')
            files=d._hashes(d._tree(evidence))
            pinned['generated/tokens.css']=manifest['files']['design/tokens.css']
            need(files==pinned,'evidence changed')
            need(all(checks[k]['status']=='passed' for k in REQUIRED[:-1]),'missing mandatory check')
            checks[name]={'status':'passed'}
        result.update(status='passed',files=files,tests=dict(status='passed',assertions=result['assertions']))
    except (Exception, KeyboardInterrupt) as err:
        reason=str(err) if isinstance(err,Rejected) else type(err).__name__
        checks[name]={'status':'failed','reason':reason}
        if (evidence/name).is_dir():
            checks[name]['evidence']=f'evidence/{name}'
        result.update(status='failed',reason=reason)
    result['elapsedMs']=round((time.monotonic()-started)*1000)
    write_json(out/'result.json',result)
    return result


def stop(*_):
    raise KeyboardInterrupt


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path)
    parser.add_argument('kind')
    parser.add_argument('revision')
    parser.add_argument('out',type=Path)
    parser.add_argument('--timeout',type=float,default=120,help='per-task deadline, seconds')
    args=parser.parse_args()
    signal.signal(signal.SIGTERM,stop)
    try:
        result=execute(**vars(args))
    except (OSError, Rejected, KeyboardInterrupt) as e:
        sys.exit('C3 rejected invocation: '+type(e).__name__)
    print(json.dumps({k:result.get(k) for k in ('status','digest','assertions','reason')}))
    sys.exit(0 if result['status']=='passed' else 1)
