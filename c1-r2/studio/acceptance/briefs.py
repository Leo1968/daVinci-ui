"""Generate the fixed 20 briefs and bind human decisions to the exact output."""
from pathlib import Path
import argparse, json, csv, hashlib, sys, subprocess, tempfile, shutil
root=Path(__file__).resolve().parents[2]
base=Path(__file__).resolve().parent
src=base/'briefs.txt'
sha=lambda b:hashlib.sha256(b).hexdigest()
if sha(src.read_bytes())!=(base/'briefs.sha256').read_text().split()[0]:raise ValueError('Input drift')
prompts=src.read_text().splitlines()
fields=['positioning','audience','task','pageType','style','constraints']
header=['编号','需求','定位','用户','任务','页面','风格','硬约束','预设','追问','默认值','候选摘要','人工结论','评审人','理由']
if len(prompts)!=20 or len(set(prompts))!=20 or not all(p.strip() for p in prompts):raise ValueError('Expected 20 unique inputs')
def generate(out,revision=1):
    if type(revision) is not int or not 1<=revision<2**53:raise ValueError('Invalid revision')
    if out.exists():raise FileExistsError(out)
    data=[]
    with tempfile.TemporaryDirectory() as tmp:
        candidates=Path(tmp)/'candidates'
        for i,text in enumerate(prompts,1):
            source=Path(tmp)/'input.json'
            dest=candidates/f'{i:02d}'
            source.write_text(json.dumps(dict(text=text,revision=revision),ensure_ascii=False))
            subprocess.run(['node',root/'studio/c1/brief.mjs',source,dest],check=True,stdout=subprocess.DEVNULL)
            brief=json.loads((dest/'brief.json').read_text())
            if not all(isinstance(brief[k],str) and brief[k].strip() for k in fields) or not 2<=len(brief['directions'])<=3 or len(brief['questions'])>3:raise ValueError(i)
            mapping=json.loads((dest/'mapping.json').read_text())
            files={p.relative_to(dest).as_posix():sha(p.read_bytes()) for p in sorted(dest.rglob('*')) if p.is_file()}
            data.append(dict(id=i,text=text,brief=brief,mapping=mapping,files=files))
        out.mkdir(parents=True,exist_ok=False)
        shutil.copytree(candidates,out/'candidates')
    (out/'generated.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
    with (out/'review.csv').open('x',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f)
        w.writerow(header)
        for x in data:
            w.writerow([*review_columns(x),'','',''])
def review_columns(x):
    b=x['brief']
    digest=sha(json.dumps(x,sort_keys=True,ensure_ascii=False).encode())
    return [str(x['id']),x['text'],*[b[k] for k in fields],b['profile'],
            *[json.dumps(b[k],ensure_ascii=False) for k in ('questions','defaults')],digest]
def check(out,review):
    with open(review,encoding='utf-8-sig',newline='') as f:
        reader=csv.reader(f)
        if next(reader,None)!=header:raise ValueError('Review table columns changed')
        rows=list(reader)
    data=json.loads((out/'generated.json').read_text())
    if len(rows)!=len(data) or len(rows)!=20:raise ValueError('Expected 20 decisions')
    with tempfile.TemporaryDirectory() as tmp:
        replay=Path(tmp)/'replay'
        revision=data[0]['brief']['revision']
        if any(x['brief']['revision']!=revision for x in data):raise ValueError('Mixed revisions')
        generate(replay,revision)
        if json.loads((replay/'generated.json').read_text())!=data:
            raise ValueError('Candidate changed; generate a new review packet')
    actual={p.relative_to(out/'candidates').as_posix():sha(p.read_bytes())
            for p in (out/'candidates').rglob('*') if p.is_file() and not p.is_symlink()}
    expected={f"{x['id']:02d}/{k}":v for x in data for k,v in x['files'].items()}
    if expected!=actual:raise ValueError('Candidate artifacts differ from reviewed packet')
    passed=0
    for i,(row,x) in enumerate(zip(rows,data),1):
        if len(row)!=15 or row[:12]!=review_columns(x):raise ValueError(f'Changed row {i}')
        if row[12] not in ('通过','不通过') or not all(s.strip() for s in row[13:]):sys.exit(f'PENDING human decision {i}')
        passed+=row[12]=='通过'
    print('Human review',passed,'/20')
    if passed<16:sys.exit(1)
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    parser.add_argument('review',nargs='?',type=Path)
    parser.add_argument('--revision',type=int,help='revision for a new packet')
    args=parser.parse_args()
    if args.review is None:generate(args.output,1 if args.revision is None else args.revision)
    elif args.revision is not None:parser.error('Review uses the frozen packet revision')
    else:check(args.output,args.review)
