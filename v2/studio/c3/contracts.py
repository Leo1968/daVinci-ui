"""Replay the controlled C0 fixtures; keep each run and its verdict separately."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import signal
import subprocess
import sys
import time
from unittest.mock import patch
from uuid import uuid4

import execute as c3

ARCHIVE = c3.ROOT / 'validation-c/evidence'


def read(path):
    return json.loads(path.read_bytes())


def snapshot():
    h = sha256()
    for path in sorted(ARCHIVE.rglob('*')):
        if path.is_file():
            h.update(str(path.relative_to(ARCHIVE)).encode() + b'\0')
            h.update(sha256(path.read_bytes()).digest())
    return h.hexdigest()


def cli(src, kind, revision, out, *flags, interrupt=False):
    cmd = [sys.executable, '-B', c3.HERE/'execute.py', src, kind, revision, out, *flags]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE, text=True) as p:
        if interrupt:
            deadline = time.monotonic() + 30
            while not (out/'evidence/access/contexts.log').exists():
                if p.poll() is not None or time.monotonic() >= deadline:
                    p.terminate()
                    raise RuntimeError('access context did not start')
                time.sleep(.02)
            p.send_signal(signal.SIGTERM)
        stdout, _ = p.communicate(timeout=180)
    result = read(out/'result.json')
    if json.loads(stdout)['status'] != result['status']:
        raise RuntimeError('CLI and saved result disagree')
    return result, p.returncode


def main():
    batch = c3.HERE/'evidence'/('contracts-'+uuid4().hex[:12])
    batch.mkdir(parents=True)
    before = snapshot()
    rows = {}
    def record(label, r, ok, **fields):
        rows[label] = dict(matched=bool(ok), status=r['status'], assertions=r['assertions'],
                           reason=r.get('reason'), result=label+'/result.json', **fields)
        print(label, rows[label], flush=True)

    def fixture(label):
        verified, = (ARCHIVE/label).glob('*/verified.json')
        candidate, = verified.parent.glob('vault/*/manifest.json')
        manifest = read(candidate)
        if read(verified)['digest'] != manifest['digest']:
            raise RuntimeError('C0 manifest does not match verified version')
        return candidate.parent/'source', manifest

    def positive(label):
        src, m = fixture(label)
        kind, rev = label.split('-')
        r, code = cli(src,kind,rev,batch/label)
        ok = (code==0 and r['status']=='passed' and r['sourceFiles']==m['files']
              and all(r['checks'][k]['status']=='passed' for k in c3.REQUIRED)
              and r['humanReview']=='pending' and len(r['screenshots'])==6
              and r['audit']['warnings']==int(label=='orders-1'))
        record(label,r,ok,cliExit=code,c0Run=m['run'])

    with ThreadPoolExecutor(max_workers=2) as pool:
        list(pool.map(positive, ('orders-1','orders-2','orders-3','dashboard-1','landing-1')))

    src, _ = fixture('orders-2')
    def rejection(label, r, stage, reason, code=None):
        ok = (r['status']=='failed' and r['checks'][stage]['status']=='failed'
              and r.get('reason')==reason and r['checks']['verify']['status']!='passed'
              and 'tests' not in r and code in (None,1))
        record(label,r,ok,cliExit=code,stage=stage)

    # The unchanged orders-2 cannot satisfy the orders-3 business journey.
    for label,rev,flags,stage,reason in [
            ('wrong-revision','3',[],'behavior','behavior exited 1'),
            ('timeout','2',['--timeout','0.001'],'tokens','TimeoutExpired'),
            ('interrupt','2',[],'access','KeyboardInterrupt')]:
        r,code=cli(src,'orders',rev,batch/label,*flags,interrupt=label=='interrupt')
        rejection(label,r,stage,reason,code)

    with patch.object(c3,'NODE',batch/'absent-node'):
        r=c3.execute(src,'orders','2',batch/'spawn-error')
        rejection('spawn-error',r,'tokens','FileNotFoundError')

    real_tasks = c3.tasks
    with patch.object(c3,'tasks',lambda *a:[t for t in real_tasks(*a) if t[0]!='access']):
        r=c3.execute(src,'orders','2',batch/'missing-task')
        rejection('missing-task',r,'verify','missing or invalid mandatory task')
    key='studio/c3/access.mjs'
    with patch.dict(c3.PINS,{key:'0'*64}):
        r=c3.execute(src,'orders','2',batch/'digest-mismatch')
        rejection('digest-mismatch',r,'freeze','missing or changed trusted tool: '+key)

    after = snapshot()
    ok = before==after and all(row['matched'] for row in rows.values())
    c3.write_json(batch/'summary.json',dict(matched=ok,c0Before=before,c0After=after,
                                           humanReview='pending',cases=rows))
    print(batch/'summary.json',flush=True)
    return 0 if ok else 1


if __name__=='__main__':
    sys.exit(main())
