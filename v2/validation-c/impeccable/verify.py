import json,hashlib,statistics
from pathlib import Path as P
read=lambda f:json.loads(P(f).read_text())
keys={'orders-a':'orders-1/78','orders-b':'orders-2/86','orders-c':'orders-3/cd','dashboard-a':'dashboard-1/ab','dashboard-b':'dashboard-1/18','landing-a':'landing-1/bc','landing-b':'landing-1/d0'}
result=[]
for k,pre in keys.items():
 root,=P('../evidence').glob(pre+'*')
 source,=root.glob('vault/*/source')
 m=read(source.parent/'manifest.json')
 assert all(hashlib.sha256((source/f).read_bytes()).hexdigest()==h for f,h in m['files'].items())
 base=read(root/'review/report.json')
 actual=read('audit/'+k+'.json')
 same=all(actual[a]==base[a] for a in base)
 group=[x for x in read('render/log.json') if x['name'].startswith(k+'-')]
 assert len(group)==6 and all(x['status']==0 and not x['stderr'] and not read('render/'+x['name']+'.json') for x in group)
 assert {(r['view']['width'],r['view']['height'],r['view']['theme']) for r in group}=={(w,h,t) for w,h in [(1440,900),(834,1112),(390,844)] for t in ['light','dark']}
 assert all(x['view']['bg']==('rgb(22, 22, 22)' if x['view']['theme']=='dark' else 'rgb(244, 244, 244)') for x in group)
 stat=[x for x in read('static/log.json') if x['name'].startswith(k+'-')]
 assert len(stat)==3 and all(not read('static/'+x['name']+'.json') and x['status']==0 and not x['stderr'] for x in stat)
 result.append(dict(case=k,run=m['run'],digest=m['digest'],auditMatch=same,errors=actual['errors'],warnings=actual['warnings'],auditSeconds=actual['seconds'],renderMs=sum(x['ms'] for x in group),impeccable=0))
assert len(read('rules.json'))==63 and len(read('static/positive.json'))==3 and len(read('render/positive.json'))==6
print([(r['case'],r['auditMatch'],r['renderMs']) for r in result])
print('median',statistics.median(r['renderMs'] for r in result))
for x in read('pixels.json'):print(x['theme'],x['background'],x['foreground'],round(x['ratio'],2),x['rows'])
P('summary.json').write_text(json.dumps(result,indent=2))
