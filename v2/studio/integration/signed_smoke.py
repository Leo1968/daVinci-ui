"""Probe real C5 download at C2 and refuse a subsequent changed draft."""
import argparse
from hashlib import sha256
from http.client import HTTPConnection
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for field in ('archive','store','restored','report','evidence'):
        parser.add_argument(field,type=Path)
    parser.add_argument('--project',default='demo-orders')
    opt=parser.parse_args()
    uri='/api/davinci/workbench?projectId='+opt.project
    with TemporaryDirectory(prefix='dvc-c2-bound-') as directory:
        work=Path(directory).resolve()/'candidate'
        shutil.copytree(opt.restored,work)
        args=['--port','0','--project',opt.project,'--case','1','--report',str(opt.report),
              '--archive',str(opt.archive),'--store',str(opt.store),'--workspace',str(work)]
        proc=subprocess.Popen([sys.executable,'-B',str(Path(__file__).with_name('serve.py')),*args],
                              stdout=subprocess.PIPE,text=True)
        try:
            origin=proc.stdout.readline().strip()
            if not origin.startswith('http://127.0.0.1:'):
                raise RuntimeError('Bridge did not start')
            conn=HTTPConnection('127.0.0.1',int(origin.rsplit(':',1)[1]),timeout=15)
            def get(path):
                conn.request('GET',path)
                response=conn.getresponse()
                return response.status,response.read()
            code,data=get(uri)
            assert code==200
            model=json.loads(data)
            assert model['delivery']['status']=='ready',model
            url=model['delivery']['url']
            code,data=get(url)
            assert code==200 and data==opt.archive.read_bytes()
            source=work/'index.html'
            source.chmod(0o600)
            with source.open('ab') as file:
                file.write(b'\n<!-- subsequent local revision -->\n')
            blocked=get(url)[0]
            assert blocked==409 and json.loads(get(uri)[1])['delivery']['status']=='pending'
            conn.close()
            record=dict(status='passed',initialDownload=code,changedCandidate=blocked,
                        sha256=sha256(data).hexdigest(),reportDigest=model['versionDigest'],project=opt.project)
            with opt.evidence.open('x') as file:
                json.dump(record,file,indent=2)
                file.write('\n')
            print(json.dumps(record))
        finally:
            proc.terminate()
            proc.wait(timeout=5)
            proc.stdout.close()

if __name__=='__main__':
    main()
