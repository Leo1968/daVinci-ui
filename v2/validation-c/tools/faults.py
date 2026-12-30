"""Negative cases against actual snapshots and the same release path; no mutation of test originals."""
import json,shutil,tempfile,os,hashlib,subprocess
from pathlib import Path as P
from unittest.mock import patch
import accept,delivery
from provenance import current,need
v=accept.v
e=v/'evidence'
old=next((e/'orders-1').glob('*/verified.json')).parent
vault=next((old/'vault').iterdir())
record=json.loads((old/'review/run.json').read_text())
m=json.loads((vault/'manifest.json').read_text())
out=[]
def reject(name,stage,fn):
    try:fn()
    except Exception as ex:
        need(not any(stage.rglob('*.zip')),'misleading ZIP')
        out.append(dict(test=name,rejected=True,error=str(ex)[:110],zip=False))
    else:raise AssertionError(name)
with tempfile.TemporaryDirectory() as td:
    stage=P(td)
    src=delivery.restore(vault,stage/'recovered')
    need(delivery.verify(vault,src,old/'review')==m,'restore initial')
    def review(change=None):
        target=stage/('evidence'+str(len(out)))
        shutil.copytree(old/'review',target)
        if change:
            result=json.loads((target/'result.json').read_text())
            change(result)
            accept.save(target/'result.json',result)
        return target
    def send(ev):
        delivery.export(vault,src,ev,stage/'should-not-exist.zip')
    reject('skipped',stage,lambda:send(review(lambda x:x['tests'].update(status='skipped'))))
    reject('zero assertions',stage,lambda:send(review(lambda x:x['tests'].update(assertions=0))))
    reject('failed audit',stage,lambda:send(review(lambda x:x['audit'].update(errors=1))))
    reject('late report',stage,lambda:send(review(lambda x:x.update(run='obsolete'))))
    a=review()
    (a/'report.md').unlink()
    reject('missing report',stage,lambda:send(a))
    with patch('delivery.zipfile.ZipFile.writestr',side_effect=OSError('injected packaging failure')):
        reject('packaging failure',stage,lambda:send(review()))
    (src/'design/tokens.css').write_text('changed')
    reject('changed css',stage,lambda:send(review()))
    cfg={k:record[k] for k in ['projectId','conversationId','pluginId','appliedPluginSnapshotId']}
    work=stage/'work'
    work.mkdir()
    accept.save(work/'orders.json',cfg)
    state=stage/'state'
    root=state/'projects'/record['projectId']
    root.parent.mkdir(parents=True)
    delivery.restore(vault,root)
    accept.save(root/'index.html.artifact.json',dict(entry='index.html',kind='html',status='complete'))
    sa=state/'runs'/record['runId']
    sa.mkdir(parents=True)
    accept.save(sa/'state.json',record['run'])
    cur=lambda:current(root,work,record,m)
    cur()
    (root/'added.css').write_text('new')
    reject('new public file',stage,cur)
    (root/'added.css').unlink()
    (root/'index.html').write_bytes(b'newer')
    reject('real workspace changed',stage,cur)
    shutil.copyfile(vault/'source/index.html',root/'index.html')
    sb=state/'runs/later'
    sb.mkdir()
    accept.save(sb/'state.json',{**record['run'],'id':'later','createdAt':record['run']['createdAt']+1})
    reject('newer run same files',stage,cur)
    reject('historical run used as current',stage,lambda:current(accept.t/'state/projects'/record['projectId'],accept.work,record,m))
    # Replay the real release path with an interrupted checker, then interrupt only the post-ZIP rerun.
    sb.joinpath('state.json').unlink()
    rid=record['runId']
    delivery.restore(vault,work/rid/'source')
    accept.save(work/'orders-1.json',record)
    with patch.object(accept,'t',stage),patch.object(accept,'v',stage),patch.object(accept,'work',work):
        with patch.object(accept,'run',side_effect=subprocess.TimeoutExpired('checker',1)):
            reject('interrupted checker',stage,lambda:accept.trial('orders-1'))
        def replay(source,ev,rec):
            if ev.name=='rerun':raise RuntimeError('injected rerun failure')
            shutil.copytree(old/'review',ev)
            (ev/'result.json').unlink()
            return (json.loads((ev/'report.json').read_text()),json.loads((ev/'checks.json').read_text()),json.loads((old/'review/result.json').read_text())['screenshots'])
        with patch.object(accept,'run',side_effect=replay):
            reject('post-ZIP rerun failed',stage,lambda:accept.trial('orders-1'))
    need(out[-1]['error']=='injected rerun failure','rerun not reached')
accept.save(e/'faults.json',out)
print('PASS',len(out),'cases, zero unexpected deliveries')
