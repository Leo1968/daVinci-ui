import json,hashlib,statistics,os
from pathlib import Path as P
os.chdir(P(__file__).resolve().parent)
def read(p):return json.loads(P(p).read_text())
rows=read('manifest.json')
assert len(set(r['id'] for r in rows))==40 and len(set(r['style'] for r in rows))==20
log=read('raw/log.json')
assert len(log)==160 and all(x['status'] in (0,2) and not x['stderr'] for x in log)
assert {x['name'] for x in log}=={r['id']+'-'+k for r in rows for k in ('source','1440','834','390')}
for p in P('audit').glob('*.json'):
 old,new=read('../impeccable/'+str(p)),read(p)
 if p.stem=='landing-a':assert old['errors']==5 and new['findings']==[]
 else:assert old['findings']==new['findings']
assert len(list(P('audit').glob('*.json')))==8
for r in rows:
 i=r['id'];d=P('pages')/i
 assert hashlib.sha256((d/'index.html').read_bytes()+(d/'design/tokens.css').read_bytes()).hexdigest()==r['sha256']
 assert not read('quality/'+i+'.json')['findings']
 allrules=set()
 for k in ['source','1440','834','390']:
  a=read('raw/'+i+'-'+k+'.json')
  found={z['antipattern'] for z in a if z['category']=='slop'}
  r[k]=r['rule'] in found
  allrules.update(found)
 r['union']=r['rule'] in allrules
 r['any']=bool(allrules)
 r['other']=sorted(allrules-{r['rule']})
for k in ['source','1440','834','390','union','any']:
 print(k,[sum(r[k] for r in rows[j::2]) for j in range(2)])
for mode in ['reviewer','plain']:
 data=read(mode+'0.json')+read(mode+'1.json')
 by={x['id']:x for x in data}
 assert len(data)==40 and set(by)=={r['id'] for r in rows}
 for r in rows:
  x=by[r['id']]
  assert 0<=x['h8']<=4 and (not r['seed'] or x['issue']!='无' and x['fix'])
  r[mode]=x['h8']
 print(mode,'generic', [sum(by[r['id']]['generic'] for r in rows[j::2]) for j in range(2)])
 diff=[b[mode]-a[mode] for a,b in zip(rows[::2],rows[1::2])]
 print('mean',[statistics.mean(r[mode] for r in rows[j::2]) for j in range(2)],'better same worse',sum(x>0 for x in diff),diff.count(0),sum(x<0 for x in diff))
print('time ms',sum(x['ms'] for x in log),statistics.median(x['ms'] for x in log if not x['name'].endswith('source')))
lines=['# 逐对核对','', '点击主题查看植入截图。两种盲评的具体命中按 issue 逐项人工核对，分数按植入 / 对照排列。','', '|主题|目标规则|静态|桌面|量表 H8|普通评分|对照图|','|---|---|---|---|---|---|---|']
for a,b in zip(rows[::2],rows[1::2]):
 assert a['style']==b['style'] and a['seed'] and not b['seed']
 lines.append(f"|[{a['style']}](screens/{a['id']}.png)|{a['rule']}|{'✓' if a['source'] else '—'}|{'✓' if a['1440'] else '—'}|{a['reviewer']} / {b['reviewer']}|{a['plain']} / {b['plain']}|[查看](screens/{b['id']}.png)|")
P('pairs.md').write_text('\n'.join(lines)+'\n')
