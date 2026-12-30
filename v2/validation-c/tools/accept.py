"""Freeze a real result, exercise UI and project audit, seal the evidence and re-test the ZIP."""
import os,json,hashlib,sys,subprocess,zipfile,tempfile,shutil,concurrent.futures,struct
from pathlib import Path as P
import delivery
from provenance import current
from run import design_text
tools=P(__file__).resolve().parent
v=tools.parent
ds=P(os.environ['DS'])
t=P(os.environ['T'])
work=t/'work'
def must(truth,msg):
    if not truth:raise ValueError(msg)
def save(p,obj):
    p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(src,ev,rec):
    ev.mkdir(parents=True)
    env=dict(PATH=os.environ['PATH'],HOME=os.environ['HOME'],LANG='en_US.UTF-8',DS=str(ds),NODE_PATH=str(v.parent/'node_modules'),OUT=str(ev))
    def call(argv,f):
        with (ev/f).open('w') as log:
            x=subprocess.run(['node',*argv],cwd=src,env=env,stdout=log,stderr=subprocess.PIPE,text=True,timeout=135)
        if x.stderr:(ev/(f+'.stderr')).write_text(x.stderr[:1000])
        return x.returncode
    codes={}
    codes['lint']=call([ds/'scripts/lint-tokens.mjs','index.html','design/base.css'],'lint.log')
    codes['audit']=call(['--require',tools/'offline.cjs',v.parent/'davinci-engine/scripts/audit.mjs','index.html','--out',ev],'audit.log')
    codes['behavior']=call([tools/'check.mjs',rec['kind'],src,str(rec['revision'])],'checks.json')
    save(ev/'codes.json',codes)
    report=json.loads((ev/'report.json').read_text())
    checks=json.loads((ev/'checks.json').read_text())
    print(rec['kind'],rec['revision'],codes,'errors',report['errors'],'warnings',report['warnings'],'assertions',checks['assertions'],flush=True)
    must(codes==dict(lint=0,audit=0,behavior=0) and not report['errors'] and not (ev/'rejected.log').exists(),'runner failed')
    must(checks['status']=='passed' and len(checks['cases'])==6 and all(c['step']=='complete' for c in checks['cases']),'incomplete cases')
    shots=[]
    for size,width in [('desktop',1440),('tablet',834),('phone',390)]:
        for theme in ['light','dark']:
            name='index-'+size+'-'+theme+'.png'
            must(struct.unpack('>I',(ev/name).read_bytes()[16:20])[0]==width,'wrong screenshot')
            shots.append(name)
    return report,checks,shots
def trial(key):
    rec=json.loads((work/(key+'.json')).read_text())
    rid=rec['runId']
    live=work/rid/'source'
    out=v/'evidence'/key/rid
    if out.exists():out=out.with_name(rid+'-retry-'+os.urandom(3).hex())
    out.mkdir(parents=True)
    must(rec['run']['status']=='succeeded' and rec['run']['id']==rid and rec['run']['projectId']==rec['projectId'],'bad run')
    c=delivery.freeze(live,out/'vault',rid)
    m=json.loads((c/'manifest.json').read_text())
    must(m['files']['index.html']==rec['htmlSha256'],'wrong html')
    src=c/'source'
    must((src/'DESIGN.md').read_text()==design_text(rec['kind']),'design drift')
    ev=out/'review'
    origin=t/'state/projects'/rec['projectId']
    current(origin,work,rec,m)
    report,checks,shots=run(src,ev,rec)
    must(rec['profile'] and rec['replayOK'],'plugin or cursor check failed')
    must((src/'design/base.css').read_bytes()==(ds/'assets/base.css').read_bytes(),'base drift')
    with tempfile.TemporaryDirectory() as dest:
        subprocess.run(['node',ds/'scripts/build-tokens.mjs','--design',src/'DESIGN.md','--out',dest],check=True,stdout=subprocess.DEVNULL)
        must((src/'design/tokens.css').read_bytes()==(P(dest)/'tokens.css').read_bytes(),'tokens drift')
    save(ev/'run.json',rec)
    save(ev/'result.json',dict(run=rid,digest=m['digest'],status='passed',tests=dict(status='passed',assertions=checks['assertions']),audit=dict(status='passed',errors=report['errors'],warnings=report['warnings']),screenshots=shots,files={p.name:digest(p) for p in ev.iterdir() if p.is_file()}))
    current(origin,work,rec,m)
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        stage=P(tmp)
        pack=delivery.export(c,live,ev,stage/'trial.zip')
        dest=stage/'fresh'
        with zipfile.ZipFile(pack) as z:
            must(z.testzip() is None,'corrupt zip')
            z.extractall(dest)
        must(delivery.verify(c,dest/'source',dest/'evidence')==m,'zip manifest')
        delivery.restore(c,dest/'restored')
        must(delivery.verify(c,dest/'restored',ev)==m,'restore')
        rerun,tests,_=run(dest/'source',out/'rerun',rec)
        must(tests==checks and report==rerun,'rerun inconsistent')
        delivery.verify(c,live,ev)
        current(origin,work,rec,m)
        os.link(pack,out/(key+'.zip'))
        save(out/'verified.json',{'run':rid,'digest':m['digest'],'archive':digest(pack),'restore':True,'rerun':True,'assertions':checks['assertions'],'warnings':report['warnings']})
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        fs=[pool.submit(trial,k) for k in sys.argv[1:]]
        for f in fs:f.result()
