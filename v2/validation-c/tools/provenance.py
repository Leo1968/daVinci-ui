"""A deliberately narrow four-file export contract. Every other public file aborts delivery."""
import json,hashlib,os,stat
from pathlib import Path
from delivery import _tree,_hashes

def need(ok,reason):
    if not ok: raise ValueError(reason)

def current(root,work,record,manifest):
    need(root.name==record['projectId'] and not root.is_symlink(),'unknown workspace')
    key=record['kind']
    cfg=json.loads((work/(key+'.json')).read_text())
    need(all(cfg.get(k)==record[k] for k in ['projectId','conversationId','pluginId','appliedPluginSnapshotId']),'stale binding')
    state=root.parents[1]/'runs'
    states=[json.loads(f.read_text()) for f in state.glob('*/state.json')]
    own=[s for s in states if s.get('projectId')==root.name]
    need(bool(own),'no runs')
    latest=max(own,key=lambda s:s['createdAt'])
    need(latest['id']==record['runId']==manifest['run'] and latest['status']=='succeeded','newer or incomplete run')
    artifact=root/'index.html.artifact.json'
    need(artifact.is_file() and not artifact.is_symlink(),'missing artifact')
    art=json.loads(artifact.read_text())
    need(art.get('entry')=='index.html' and art.get('kind')=='html' and art.get('status')=='complete','incomplete artifact')
    need({p.name for p in root.iterdir()}-{'index.html','DESIGN.md','design','index.html.artifact.json','.file-versions','.od-skills','.agent-tmp'}==set(),'unexpected workspace input')
    for d in ['.od-skills','.agent-tmp','.file-versions']:
        need(not (root/d).is_symlink(),'unsafe metadata directory')
    files={'design/'+k:v for k,v in _tree(root/'design').items()}
    for name in ['DESIGN.md','index.html']:
        with os.fdopen(os.open(root/name,os.O_NOFOLLOW|os.O_RDONLY|os.O_NONBLOCK),'rb') as f:
            st=os.fstat(f.fileno())
            need(stat.S_ISREG(st.st_mode) and st.st_nlink==1,'linked file')
            files[name]=f.read()
    need(_hashes(files)==manifest['files'],'upstream project changed')
    need(set(files)=={'index.html','DESIGN.md','design/tokens.css','design/base.css'},'incomplete project')
