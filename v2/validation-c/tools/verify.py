"""Verify the archived pilot without the temporary daemon, model, or credentials."""
from pathlib import Path
from hashlib import sha256
import json,zipfile
def require(condition, detail):
    if not condition:raise ValueError(detail)
def read(p):return json.loads(p.read_bytes())
e=Path(__file__).resolve().parents[1]/'evidence'
verified=set()
for f in e.glob('*/*/verified.json'):
    root=f.parent
    summary=read(f)
    archive=next(root.glob('*.zip'))
    require(sha256(archive.read_bytes()).hexdigest()==summary['archive'],archive)
    with zipfile.ZipFile(archive) as z:
        require(z.testzip() is None,archive)
        result=json.loads(z.read('evidence/result.json'))
        manifest=json.loads(z.read('manifest.json'))
        require(summary['run']==manifest['run']==result['run']==root.name and summary['digest']==manifest['digest']==result['digest'],root)
        for scope,group in [('source',manifest),('evidence',result)]:
            for name,digest in group['files'].items():
                require(sha256(z.read(scope+'/'+name)).hexdigest()==digest,name)
        for name in ('report.json','checks.json'):
            require(z.read('evidence/'+name)==(root/'rerun'/name).read_bytes(),name)
        require(result['status']=='passed' and result['audit']['errors']==0 and len(result['screenshots'])==6,archive)
        require(summary['rerun'] and summary['restore'] and summary['assertions']>0,summary)
        print(archive.name,summary['assertions'],summary['warnings'])
        verified.add(root.parent.name)
require(verified=={'orders-1','orders-2','orders-3','landing-1','dashboard-1'},verified)
faults=read(e/'faults.json')
require(len(faults)==13 and all(r['rejected'] and not r['zip'] for r in faults),'faults')
print('5 versions verified; 13 recorded fault rejections')
