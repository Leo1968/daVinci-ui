from pathlib import Path as P
import json,os,subprocess,concurrent.futures,time,shutil,hashlib
v=P(__file__).resolve().parent
t=P(os.environ['T'])
out=v/'audit'
out.mkdir(exist_ok=True)
shutil.copyfile(v.parents[1]/'DESIGN.md',t/'control/DESIGN.md')
def run(d):
    n=d.name
    dest=t/'audit-fixed'/n
    dest.mkdir(exist_ok=True,parents=True)
    env=dict(PATH=os.environ['PATH'],HOME=os.environ['HOME'],NODE_PATH=str(v.parents[1]/'node_modules'),OUT=str(dest))
    start=time.monotonic()
    r=subprocess.run(['node','--require',v.parent/'tools/offline.cjs',v.parents[1]/'davinci-engine/scripts/audit.mjs','broken.html' if n=='control' else 'index.html','--out',dest],cwd=d,env=env,text=True,capture_output=True,timeout=150)
    if r.returncode not in [0,1] or not (dest/'report.json').exists():raise RuntimeError(r.stderr+r.stdout)
    j=json.loads((dest/'report.json').read_text())
    j.update(seconds=round(time.monotonic()-start,2),exit=r.returncode)
    (out/(n+'.json')).write_text(json.dumps(j,ensure_ascii=False,indent=2))
    print(n,j['errors'],j['warnings'],flush=True)
with concurrent.futures.ThreadPoolExecutor(2) as pool:
    list(pool.map(run,[*sorted((t/'cases').iterdir()),t/'control']))
