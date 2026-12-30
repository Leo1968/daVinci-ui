"""Read-only loopback bridge for the C2 panel."""
import argparse
import csv
from hashlib import sha256
from http.client import HTTPConnection, HTTPException
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[2]
PACKET = ROOT / 'studio/acceptance/c1-review-r2'
BASE = '/api/davinci'
FIELDS = ('positioning','audience','task','pageType','style','constraints','revision')
STEPS = {'freeze':'冻结候选','tokens':'Token 再生成','lint':'样式规范','access':'键盘与名称',
         'behavior':'业务交互','audit':'三档明暗审计','verify':'证据校验'}
ASSETS = {'index.html':'text/html; charset=utf-8',
          'design/base.css':'text/css; charset=utf-8','design/tokens.css':'text/css; charset=utf-8'}
MAX_ZIP = 64 * 1024 * 1024

def digest(blob):
    return sha256(blob).hexdigest()

def read_json(path):
    return json.loads(path.read_bytes())

class Workbench:
    def __init__(self, project, case, report=None, archive=None, store=None, workspace=None,
                 daemon_port=None, host_run=None):
        self.project, self.report, self.archive, self.store = project,report,archive,store
        self.workspace = workspace
        self.daemon_port, self.host_run = daemon_port,host_run
        self.assets, self.directions = {}, []
        candidate = next(x for x in read_json(PACKET/'generated.json') if x['id']==case)
        with (PACKET/'review.csv').open(encoding='utf-8-sig',newline='') as file:
            decision = next(row for row in csv.DictReader(file) if int(row['编号'])==case)
        reviewed = digest(json.dumps(candidate,sort_keys=True,ensure_ascii=False).encode())
        if (decision['人工结论']!='通过' or decision['候选摘要']!=reviewed
                or not decision['评审人'].strip() or not decision['理由'].strip()):
            raise ValueError('C1 case lacks matching approval')
        brief = candidate['brief']
        self.brief = {k:brief[k] for k in FIELDS}
        for direction in brief['directions']:
            profile = direction['profile']
            for asset in ASSETS:
                name = asset if asset=='design/base.css' else f'directions/{profile}/{asset}'
                path = PACKET/'candidates'/f'{case:02d}'/name
                blob = path.read_bytes()
                if path.resolve()!=path or digest(blob)!=candidate['files'][name]:
                    raise ValueError('C1 preview integrity mismatch')
                self.assets[profile,asset] = blob
            self.directions.append(dict(id=profile,label=direction['name'],
                                  url=f'{BASE}/preview/{project}/{profile}/index.html'))

    def get_report(self):
        if not self.report:
            return {}
        doc = read_json(self.report)
        if not re.fullmatch(r'[a-f0-9]{64}',doc.get('digest','')) or not isinstance(doc.get('checks'),dict):
            raise ValueError('Invalid C3 report')
        return doc

    def matches_workspace(self, doc):
        if self.workspace is None:
            return False
        names = ('index.html','DESIGN.md','design/base.css','design/tokens.css')
        expected = doc.get('sourceFiles',{})
        if set(expected)!=set(names):
            return False
        try:
            for name in names:
                path = self.workspace/name
                if path.resolve()!=path or not path.is_file() or path.stat().st_size>4*1024*1024:
                    return False
                if digest(path.read_bytes())!=expected[name]:
                    return False
        except OSError:
            return False
        return True

    def matches_host(self):
        if self.daemon_port is None:
            return True  # Offline verification against a controlled local snapshot.
        client = HTTPConnection('127.0.0.1',self.daemon_port,timeout=3)
        try:
            client.request('GET','/api/runs?projectId='+self.project,
                           headers={'Origin':f'http://127.0.0.1:{self.daemon_port}'})
            response = client.getresponse()
            if response.status!=200:
                return False
            payload = response.read(1024*1024 + 1)
            if len(payload)>1024*1024:
                return False
            body = json.loads(payload)
            runs = body['runs']
            if not isinstance(runs,list) or self.project in body.get('awaitingInputProjectIds',[]):
                return False
            if self.host_run=='imported':
                return not runs
            if not runs or any(r.get('projectId')!=self.project or
                               r.get('status') not in {'succeeded','failed','canceled'} for r in runs):
                return False
            latest = max(runs,key=lambda run:run['createdAt'])
            return (latest['id']==self.host_run and latest['status']=='succeeded'
                    and sum(r['createdAt']==latest['createdAt'] for r in runs)==1)
        except (OSError,HTTPException,ValueError,KeyError,TypeError,AttributeError):
            return False
        finally:
            client.close()

    def verify(self, doc):
        if (not self.archive or not self.store or doc.get('status')!='passed'
                or not self.matches_workspace(doc) or not self.matches_host()):
            return None
        try:
            if self.archive.stat().st_size>MAX_ZIP:
                return None
            run = subprocess.run([sys.executable,'-EB',str(ROOT/'studio/c5/publish.py'),
                                  'verify',str(self.archive),str(self.store)],
                                 cwd=ROOT, capture_output=True, timeout=12,check=False)
            meta = json.loads(run.stdout) if run.returncode==0 else {}
            if not isinstance(meta,dict):
                return None
        except (OSError,ValueError,subprocess.TimeoutExpired):
            return None
        if (meta.get('status')=='verified' and meta.get('project')==self.project
                and meta.get('digest')==doc['digest'] and type(meta.get('version')) is int
                and meta['version']>0 and re.fullmatch(r'[a-f0-9]{64}',meta.get('sha256',''))):
            return meta
        return None

    def describe(self):
        doc = self.get_report()
        meta = self.verify(doc)
        delivery = {'status':'pending'}
        if meta:
            delivery = {'status':'ready',
                        'url':f'{BASE}/download?projectId={self.project}&version={meta["version"]}'}
        evidence = []
        for code,label in STEPS.items():
            status = doc.get('checks',{}).get(code,{}).get('status','not_run')
            if status not in ('passed','failed','not_run'):
                status = 'not_run'
            evidence.append(dict(label=label,status=status))
        return dict(brief=self.brief,directions=self.directions,evidence=evidence,delivery=delivery,
                    run=doc.get('run'), versionDigest=doc.get('digest'))

    def download(self, version):
        doc = self.get_report()
        meta = self.verify(doc)
        if meta is None or str(meta['version'])!=version:
            return None
        with self.archive.open('rb') as file:
            data = file.read(MAX_ZIP + 1)
        if (len(data)>MAX_ZIP or digest(data)!=meta['sha256']
                or not self.matches_workspace(doc) or not self.matches_host()):
            return None
        return data

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        return

    def send_data(self, status, mime, blob, headers=None):
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(blob)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        for key,value in (headers or {}).items():
            self.send_header(key,value)
        self.end_headers()
        self.wfile.write(blob)

    def send_json(self, status, doc):
        self.send_data(status,'application/json; charset=utf-8',json.dumps(doc,ensure_ascii=False).encode())

    def do_GET(self):
        try:
            self.route()
        except (ValueError,OSError):
            self.send_json(503,{'error':'Evidence unavailable'})

    def route(self):
        bridge = self.server.bridge
        if self.headers.get('Host') not in self.server.allowed_hosts:
            self.send_json(403,{'error':'Host denied'})
            return
        url = urlsplit(self.path)
        if url.scheme or url.netloc:
            self.send_json(400,{'error':'Bad route'})
            return
        preview = f'{BASE}/preview/{bridge.project}/'
        shared_css = f'{BASE}/preview/design/base.css'
        if (url.path.startswith(preview) or url.path==shared_css) and not url.query:
            tail = 'design/base.css' if url.path==shared_css else url.path[len(preview):]
            if tail=='design/base.css':
                profile,asset = bridge.directions[0]['id'],tail
            else:
                profile,_,asset = tail.partition('/')
            blob = bridge.assets.get((profile,asset))
            if blob is not None:
                self.send_data(200,ASSETS[asset],blob,{'Content-Security-Policy':
                    "sandbox; default-src 'none'; style-src 'self' 'unsafe-inline'; form-action 'none'; base-uri 'none'"})
                return
        params = parse_qs(url.query)
        if params.get('projectId')==[bridge.project]:
            if url.path==f'{BASE}/workbench' and set(params)=={'projectId'}:
                self.send_json(200,bridge.describe())
                return
            if url.path==f'{BASE}/download' and set(params)=={'projectId','version'} and len(params['version'])==1:
                data = bridge.download(params['version'][0])
                if data is not None:
                    self.send_data(200,'application/zip',data,{'Content-Disposition':'attachment; filename="davinci-verified.zip"'})
                    return
                self.send_json(409,{'error':'Current verified package unavailable'})
                return
        self.send_json(404,{'error':'Not found'})

def start():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port',type=int,default=17547)
    parser.add_argument('--project',required=True)
    parser.add_argument('--case',type=int,required=True)
    parser.add_argument('--report',type=Path)
    parser.add_argument('--archive',type=Path)
    parser.add_argument('--store',type=Path)
    parser.add_argument('--workspace',type=Path)
    parser.add_argument('--daemon-port',type=int)
    parser.add_argument('--host-run',help='Latest accepted OpenDesign run ID, or imported for a project without runs')
    args = parser.parse_args()
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,127}',args.project) or not 1<=args.case<=20 or not 0<=args.port<=65535:
        parser.error('Invalid project id, case or port')
    if any((args.archive,args.store)) and not all((args.archive,args.store,args.report,args.workspace)):
        parser.error('Archive and store require a C3 report and live workspace')
    if ((args.daemon_port is None)!=(args.host_run is None)
            or (args.daemon_port is not None and not 1<=args.daemon_port<=65535)):
        parser.error('Daemon port and approved host run must be supplied together')
    bridge = Workbench(args.project,args.case,args.report,args.archive,args.store,
                       args.workspace.absolute() if args.workspace else None,args.daemon_port,args.host_run)
    with ThreadingHTTPServer(('127.0.0.1',args.port),Handler) as server:
        server.bridge = bridge
        port = server.server_port
        server.allowed_hosts = {f'127.0.0.1:{port}',f'localhost:{port}'}
        print(f'http://127.0.0.1:{port}',flush=True)
        server.serve_forever()

if __name__=='__main__':
    start()
