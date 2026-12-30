"""Prepare a real OpenDesign smoke test and capture its redacted evidence."""
import argparse
from hashlib import sha256
from http.client import HTTPConnection, HTTPException
import json
import os
from pathlib import Path
import re
import sqlite3
import stat
import sys
import uuid

ROOT = Path(__file__).resolve().parents[2]
CONTRACT = ROOT / 'studio/acceptance/c1-review-r2/candidates/01'
PORT = 17546
ORIGIN = f'http://127.0.0.1:{PORT}'
PLUGIN = 'davinci-carbon-pilot'
ASSETS = ('DESIGN.md', 'design/base.css', 'design/tokens.css')
FIELDS = ('positioning', 'audience', 'task', 'pageType', 'style', 'constraints')
IDENTITY = ('projectId', 'conversationId', 'agentId', 'pluginId',
            'appliedPluginSnapshotId', 'clientRequestId')


def require(ok, why):
    if not ok:
        raise ValueError(why)


def private_dir(path):
    require(path == path.resolve() and path.is_dir(), 'workspace path rejected')
    info = path.stat()
    require(info.st_uid == os.getuid() and not info.st_mode & 0o022,
            'workspace directory must be owned by the caller and private to write')


def read_file(path):
    require(path == path.resolve(), 'linked artifact rejected')
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, 'rb') as stream:
        info = os.fstat(stream.fileno())
        require(stat.S_ISREG(info.st_mode) and info.st_nlink == 1
                and info.st_size <= 4 * 1024 * 1024, 'invalid artifact')
        return stream.read()


def read_json(path):
    return json.loads(read_file(path))


def save(path, record):
    with path.open('x', encoding='utf-8') as stream:
        json.dump(record, stream, indent=2, ensure_ascii=False)
        stream.write('\n')


def http(route, request=None, stream=False):
    conn = HTTPConnection('127.0.0.1', PORT, timeout=25)
    method = 'GET' if request is None else 'POST'
    body = None if request is None else json.dumps(request)
    try:
        conn.request(method, f'/api/{route}', body,
                     {'Content-Type': 'application/json', 'Origin': ORIGIN})
        response = conn.getresponse()
        require(200 <= response.status < 300, f'host returned HTTP {response.status}')
        data = response.read(4 * 1024 * 1024 + 1)
        require(len(data) <= 4 * 1024 * 1024, 'response too large')
        return data if stream else json.loads(data)
    finally:
        conn.close()


def check_id(value):
    require(isinstance(value, str) and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,127}', value),
            'invalid host identifier')
    return value


def prepare(base):
    private_dir(base)
    live = base / 'live'
    live.mkdir(mode=0o700)
    brief = read_json(CONTRACT / 'brief.json')
    mapping = read_json(CONTRACT / 'mapping.json')
    require(brief['profile'] == 'carbon' and brief['revision'] == 2 and not brief['questions'],
            'unexpected C1 brief')
    require(sha256(read_file(CONTRACT/'brief.json')).hexdigest() == mapping['briefSha256'],
            'C1 brief hash does not match mapping')
    assets = {name: read_file(CONTRACT / name) for name in ASSETS}
    hashes = {name: sha256(blob).hexdigest() for name, blob in assets.items()}
    require(hashes == mapping['files'], 'C1 asset hash mismatch')

    response = http('plugins/install', {'source': str(ROOT / 'validation-c/plugin')}, stream=True)
    require(re.search(rb'^event: success\r?$', response, re.MULTILINE), 'plugin install did not succeed')
    require(http(f'plugins/{PLUGIN}')['id'] == PLUGIN, 'plugin id mismatch')
    project_id = 'dvc-orders-' + uuid.uuid4().hex[:12]
    workspace = base / 'state' / 'projects' / project_id
    require(not workspace.exists() and workspace.resolve() == workspace, 'unexpected project path')
    project = http('projects', {'id': project_id, 'name': 'C1 C6 C3 本机订单验证',
                               'pluginId': PLUGIN, 'skipDiscoveryBrief': True})
    for key in ('projectId', 'id'):
        if key in project:
            require(project[key] == project_id, 'project response differs from request')
    workspace.mkdir(mode=0o700, exist_ok=True)
    private_dir(workspace)
    design = workspace / 'design'
    design.mkdir(mode=0o700, exist_ok=True)
    private_dir(design)
    for name, data in assets.items():
        with (workspace / name).open('xb') as file:
            file.write(data)
    prompt = '目标简报\n' + '\n'.join(f'{key} = {brief[key]}' for key in FIELDS) + """

实现合成订单静态中文单页。订单号 OD-1001 与 OD-1002，客户示例「山禾」与「松川」，
商品示例「收纳盒」与「保温杯」，各有人民币金额，且两单都用 tr 元素呈现。
#search 是有 label 的实时搜索输入框，按订单号过滤，清空恢复，无匹配时只显示「暂无订单」。
第一单状态 #status 初始文字精确为「待发货」。点有可访问名称的 #process 后只把第一单状态
改为「已发货」，第二单保留原内容和状态。不得添加加急或今日发货。唯一主按钮为
class="ds-btn ds-btn--primary" data-primary。用 HTML 原生控件，支持键盘。
完全保留现有 DESIGN.md 与设计 CSS。仅用 apply_patch 写 index.html，引用
design/tokens.css 与 design/base.css，业务 JS 内联。添加插件要求的 meta。所有颜色、
间距、字号等使用已给设计变量。桌面、平板和手机均可读可操作，浅暗双主题，
遵照现有 CSS 主题机制。使用语义化文档结构及可见焦点。不读取项目以外数据，
不联网，不安装，不使用远程资源，不执行外部工具。独立验收工具负责复测。
"""
    identity = dict(projectId=project_id, conversationId=check_id(project['conversationId']),
                    pluginId=PLUGIN, appliedPluginSnapshotId=check_id(project['appliedPluginSnapshotId']),
                    agentId='codex')
    save(live / 'policy.json', dict(identity, hostProfile='ed27ee5', modelMode='hostDefault',
                                   port=PORT, timeoutSeconds=240, allowUnknownCost=True,
                                   attemptKind='initial'))
    save(live / 'request.json', dict(identity, clientRequestId=str(uuid.uuid4()), message=prompt,
                                    currentPrompt=prompt, locale='zh-CN'))
    save(live / 'contract.json', {'files': hashes, 'briefSha256': mapping['briefSha256']})
    print(json.dumps({'prepared': True, 'profile': 'carbon', 'submitted': False}))


def proof(base, evidence):
    private_dir(base)
    live = base / 'live'
    private_dir(live)
    req = read_json(live / 'request.json')
    policy = read_json(live / 'policy.json')
    require(all(req[k] == policy[k] for k in IDENTITY[:-1]) and policy['port'] == PORT,
            'workspace request or policy mismatch')
    key = sha256(json.dumps(req['clientRequestId'], ensure_ascii=False).encode()).hexdigest()
    dbfile = live / 'runs.sqlite3'
    record = {'status': 'incomplete', 'adapterStatus': None, 'hostStatus': None, 'postCount': 0}
    try:
        require(dbfile.is_file() and dbfile == dbfile.resolve(), 'ledger absent or linked')
        with sqlite3.connect(dbfile.as_uri() + '?mode=ro', uri=True) as db:
            db.row_factory = sqlite3.Row
            row = db.execute('SELECT * FROM runs WHERE key = ?', (key,)).fetchone()
            require(row is not None, 'run missing in ledger')
            trace = db.execute('SELECT method,operation,port,cursor,response '
                               'FROM network WHERE key = ? ORDER BY rowid', (key,)).fetchall()
        counts = {name: sum(r['operation'] == name for r in trace)
                  for name in ('submit', 'poll', 'events', 'package', 'cancel')}
        fingerprint = sha256(json.dumps([req,policy],sort_keys=True,ensure_ascii=False,
                                       allow_nan=False,separators=(',',':')).encode()).hexdigest()
        require(row['fingerprint'] == fingerprint, 'request and policy fingerprint mismatch')
        rid = row['rid']
        requests_ok = all(r['port'] == PORT and r['operation'] in counts
                          and r['method'] == ('POST' if r['operation'] in ('submit', 'cancel') else 'GET')
                          for r in trace)
        record.update(adapterStatus=row['stop'] or row['status'], hostStatus=row['status'],
                      postCount=sum(r['method'] == 'POST' for r in trace),
                      submissionCount=counts['submit'], operations=counts,
                      hostStatusCodes=sorted({r['response'] for r in trace if r['response'] is not None}),
                      ledgerIdsMatch=bool(rid and rid == row['actualRid']),
                      requestsLoopbackOnly=requests_ok, cursor=row['cursor'],
                      positiveCursorRequests=sum(r['operation'] == 'events' and r['cursor'] > 0 for r in trace),
                      costStatus=('unknown' if row['cost'] is None else
                                  'reported' if row['settled'] else 'partial'))
        require(requests_ok and counts['submit'] == 1, 'request accounting mismatch')
        if (live / 'first.json').is_file() and (live / 'first.json').stat().st_size:
            cli = read_json(live/'first.json')
            status = cli.get('status')
            record['cliStatus'] = status if isinstance(status,str) and re.fullmatch(r'[a-z_]{1,40}',status) else None
        require(record['adapterStatus'] == 'succeeded' and record['ledgerIdsMatch'],
                'real C6 run did not succeed')
        reply = http(f'runs/{check_id(rid)}')
        record['hostIdentityMatch'] = (all(reply.get(k) == req[k] for k in IDENTITY)
                                       and reply.get('id') == rid and reply.get('status') == 'succeeded')
        require(record['hostIdentityMatch'] and row['cursor'] > 0, 'host identity or cursor mismatch')

        midpoint = row['cursor'] // 2
        if midpoint > 0:
            tail = http(f'runs/{rid}/events?after={midpoint}', stream=True)
            ids = [int(n) for n in re.findall(rb'^id: *(\d+)\r?$',tail,re.MULTILINE)]
            record['hostSseReplay'] = dict(after=midpoint,count=len(ids),
                                           continuous=ids==list(range(midpoint+1,row['cursor']+1)))
            require(record['hostSseReplay']['continuous'], 'host SSE replay mismatch')
        project_id = check_id(req['projectId'])
        require(project_id.startswith('dvc-orders-'), 'not a smoke-test project')
        workspace = base / 'state' / 'projects' / project_id
        private_dir(workspace)
        files = {name: read_file(workspace / name) for name in ('index.html', *ASSETS)}
        hashes = {name: sha256(data).hexdigest() for name, data in files.items()}
        expect = read_json(live / 'contract.json')
        require(all(hashes[k] == expect['files'][k] for k in ASSETS), 'generated run changed C1 assets')
        require(b'dv-carbon-277' in files['index.html'], 'plugin marker missing')
        source = live / 'source'
        source.mkdir(mode=0o700)
        (source / 'design').mkdir(mode=0o700)
        for name, data in files.items():
            with (source / name).open('xb') as stream:
                stream.write(data)
        record.update(status='passed', sourceFiles=hashes, c1BriefSha256=expect['briefSha256'],
                      pluginMarker=True)
    except (OSError, ValueError, sqlite3.Error, HTTPException) as exc:
        record.update(status='failed', reason=str(exc) if type(exc) is ValueError else type(exc).__name__)
    save(evidence, record)
    print(json.dumps(record))
    return int(record['status'] != 'passed')


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='action', required=True)
    sub.add_parser('prepare').add_argument('temp', type=Path)
    capture = sub.add_parser('proof')
    capture.add_argument('temp', type=Path)
    capture.add_argument('evidence', type=Path, help='new JSON file')
    args = parser.parse_args()
    base = args.temp.absolute()
    try:
        if args.action == 'prepare':
            prepare(base)
            return 0
        return proof(base, args.evidence)
    except (OSError, ValueError, KeyError, sqlite3.Error, HTTPException) as exc:
        print(str(exc) if type(exc) is ValueError else type(exc).__name__, file=sys.stderr)
        return 1


if __name__ == '__main__':
    sys.exit(main())
