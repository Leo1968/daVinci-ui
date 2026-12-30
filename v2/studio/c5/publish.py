"""C5 version ledger, local signing, publication and historical restore."""
from __future__ import annotations

import argparse
from contextlib import closing, contextmanager
import hashlib
import hmac
import importlib.util
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import secrets
import shutil
import sqlite3
import stat
import subprocess
import sys
import tempfile
import time
from types import ModuleType
import zipfile

from resources import INPUTS, dependencies

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
C3 = ROOT / 'studio/c3/execute.py'
EXECUTOR_PIN = 'af2285fa0975144bde8cc89b23ea6e2edd4ebe0c1b318f2584817d7fb115202e'
TOOLS_PIN = 'd884821eca32847305ba1140e31bd84a210a29226cdb5b0611437e7471e7ce9e'
REQUIRED = {'freeze', 'tokens', 'lint', 'access', 'behavior', 'audit', 'verify'}
VIEWS = {'desktop': 1440, 'tablet': 834, 'phone': 390}
SHOTS = {f'index-{v}-{t}.png': width for v, width in VIEWS.items() for t in ('light', 'dark')}
MAX_BYTES = 64 * 1024 * 1024
PROJECT = re.compile(r'[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}\Z')


def need(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def hashes(files):
    return {name: digest(data) for name, data in files.items()}


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()


# Reuse the already pinned byte and PNG readers without starting the verifier.
spec = importlib.util.spec_from_file_location('legacy_delivery',ROOT/'validation-c/tools/delivery.py')
need(digest(Path(spec.origin).read_bytes()) ==
     '61af89e0f696bdec5f71c38304400bdf98f2fa455bcdc510e654ff602a61acc6', 'delivery reader changed')
delivery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(delivery)


def name_parts(name):
    need(isinstance(name, str), 'bad path')
    sub = PurePosixPath(name)
    need(not sub.is_absolute() and sub.parts and sub.as_posix() == name, 'bad path')
    return tuple(delivery._name(p) for p in sub.parts)


def from_file(path):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, 'rb') as f:
        info = os.fstat(f.fileno())
        need(stat.S_ISREG(info.st_mode) and info.st_nlink == 1, 'unsafe file')
        need(info.st_size <= MAX_BYTES, 'file too large')
        data = f.read(MAX_BYTES + 1)
        need(len(data) <= MAX_BYTES, 'file too large')
    return data


def pack(files):
    need(sum(map(len, files.values())) <= MAX_BYTES, 'archive contents too large')
    stream = io.BytesIO()
    with zipfile.ZipFile(stream,'w',compression=zipfile.ZIP_DEFLATED) as z:
        for k in sorted(files):
            name_parts(k)
            z.writestr(k, files[k])
    data = stream.getvalue()
    need(unpack(data) == files, 'archive self-check failed')
    return data


def unpack(data):
    need(len(data) <= MAX_BYTES, 'archive too large')
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        entries = z.infolist()
        need(0 < len(entries) <= 128, 'invalid archive entries')
        need(sum(e.file_size for e in entries) <= MAX_BYTES, 'archive contents too large')
        seen, files = set(), {}
        for entry in entries:
            parts = name_parts(entry.filename)
            mode = entry.external_attr >> 16
            need(not entry.is_dir() and stat.S_IFMT(mode) in (0, stat.S_IFREG),
                 'non-file archive entry')
            need(parts not in seen, 'duplicate archive path')
            seen.add(parts)
            files[entry.filename] = z.read(entry)
        return files


def sync_directory(directory):
    fd = os.open(directory,os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def check_store(s):
    for p, mode_type, mask in ((s, stat.S_ISDIR, 0o077),
                               (s/'issuer.key', stat.S_ISREG, 0o077),
                               (s/'ledger.db', stat.S_ISREG, 0o077)):
        fs = p.lstat()
        need(mode_type(fs.st_mode) and fs.st_uid == os.getuid() and not fs.st_mode & mask,
             'private issuer store required')
        if p != s:
            need(fs.st_nlink == 1, 'issuer file link count')
    return s.resolve()


SCHEMA = '''
CREATE TABLE heads (project TEXT PRIMARY KEY, version INTEGER NOT NULL);
CREATE TABLE candidates (
    project TEXT NOT NULL, version INTEGER NOT NULL, digest TEXT NOT NULL,
    snapshot BLOB NOT NULL, PRIMARY KEY (project, version), UNIQUE (project, digest)
);
CREATE TABLE issues (
    project TEXT NOT NULL, version INTEGER NOT NULL, file_sha256 TEXT NOT NULL UNIQUE,
    PRIMARY KEY (project, version)
);
'''


def init(store):
    store.mkdir(mode=0o700)
    with (store/'issuer.key').open('xb') as key:
        key.write(secrets.token_bytes(32))
        key.flush()
        os.fsync(key.fileno())
    with closing(sqlite3.connect(store/'ledger.db')) as db:
        db.executescript(SCHEMA)
    sync_directory(store)
    return {'status': 'initialized'}


@contextmanager
def transaction(store, write=False):
    real = check_store(store)
    mode = 'rw' if write else 'ro'
    db = sqlite3.connect((real/'ledger.db').as_uri()+'?mode='+mode, uri=True, timeout=15)
    try:
        db.execute('BEGIN IMMEDIATE' if write else 'BEGIN')
        yield db, real
        if write:
            db.commit()
    finally:
        db.close()


def current(db, project):
    row = db.execute('SELECT version FROM heads WHERE project=?', (project,)).fetchone()
    return row[0] if row else 0


def check_project(project, version):
    need(PROJECT.fullmatch(project) and type(version) is int and 0 <= version < 2**31 - 1,
         'invalid project or version')


def change_head(store, project, expected_version, record=None):
    check_project(project, expected_version)
    version = expected_version + 1
    with transaction(store, write=True) as (db, _):
        need(current(db, project) == expected_version, 'stale version')
        if record:
            token, snapshot = record
            db.execute('INSERT INTO candidates VALUES (?,?,?,?)', (project, version, token, snapshot))
        db.execute('INSERT INTO heads VALUES (?,?) ON CONFLICT(project) DO UPDATE SET version=excluded.version',
                   (project, version))
    return {'status': 'registered' if record else 'invalidated', 'project': project,
            'version': version, 'digest': record[0] if record else None}


def trusted_result(result, candidate, source, reports):
    need(result.get('scope') == 'controlled-c0' and result.get('status') == 'passed', 'C3 did not pass')
    need(result.get('executorSha256') == EXECUTOR_PIN and result.get('toolDigest') == TOOLS_PIN,
         'C3 rules changed')
    kind, revision = result.get('kind'), result.get('revision')
    need(kind in {'orders', 'landing', 'dashboard'} and revision in ({'1','2','3'} if kind=='orders' else {'1'}),
         'unapproved scenario')
    expect = delivery._manifest(result.get('run'), source)
    need(expect == candidate and expect['digest'] == result.get('digest') and
         expect['files'] == result.get('sourceFiles'), 'C3 source mismatch')
    resource_map = dependencies(source)
    need(result.get('files') == hashes(reports), 'C3 evidence digest mismatch')
    checked = result.get('checks', {})
    need(set(checked) == REQUIRED and all(row['status'] == 'passed' for row in checked.values()),
         'C3 mandatory check missing or failed')
    count = result.get('assertions')
    need(type(count) is int and count > 0 and result.get('tests') == {'status':'passed','assertions':count},
         'C3 assertions missing')
    audit = result['audit']
    need(audit.get('status') == 'passed' and audit.get('errors') == 0 and
         type(audit.get('warnings')) is int and audit['warnings'] == len(audit.get('dispositions',[])),
         'C3 unresolved audit result')
    need(set(result['screenshots']) == set(SHOTS) and len(result['screenshots']) == len(SHOTS) and
         reports.get('audit/report.md', b'').strip(), 'C3 screenshots or audit report missing')
    for screenshot,width in SHOTS.items():
        image = reports['audit/'+screenshot]
        delivery._png(image)
        need(int.from_bytes(image[16:20], 'big') == width, 'C3 screenshot size mismatch')
    need(reports.get('generated/tokens.css') == source['design/tokens.css'], 'C3 token output mismatch')
    return resource_map


def read_c3(path):
    files = delivery._tree(path)
    result = delivery._load(files['result.json'])
    candidate = result.get('candidate')
    need(isinstance(candidate,str) and re.fullmatch(r'vault/candidate-[a-zA-Z0-9_-]+',candidate),
         'invalid C3 candidate path')
    prefix = candidate+'/source/'
    source = {p[len(prefix):]: b for p,b in files.items() if p.startswith(prefix)}
    reports = {p[len('evidence/'):]: b for p,b in files.items() if p.startswith('evidence/')}
    manifest = files[candidate+'/manifest.json']
    resources = trusted_result(result, delivery._load(manifest), source, reports)
    archive = {'manifest.json':manifest, 'resources.json':canonical(resources),
               'evidence/result.json':files['result.json']}
    archive.update({'source/'+k:v for k,v in source.items()})
    archive.update({'evidence/'+k:v for k,v in reports.items()})
    return result, archive


def rerun(source, kind, rev, evidence):
    need(digest(from_file(C3)) == EXECUTOR_PIN, 'C3 executor changed')
    launcher = Path(sys.executable).resolve()
    env = {k:v for k,v in os.environ.items() if k in ('HOME','LANG','TMPDIR','USER')}
    child = subprocess.run([str(launcher),'-IB',str(C3),str(source),kind,rev,str(evidence)],
                           stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE,
                           timeout=700,env=env)
    need(child.returncode == 0,'independent C3 rerun failed')
    return read_c3(evidence)


def signature(key, body):
    need(len(key) == 32, 'invalid issuer key')
    return hmac.new(key, canonical(body), hashlib.sha256).hexdigest()


def verify_current_tools():
    source = from_file(C3)
    need(digest(source) == EXECUTOR_PIN, 'C3 executor changed')
    # Execute only the exact pinned bytes, without importing cached bytecode.
    executor = ModuleType('c5_pinned_executor')
    executor.__file__ = str(C3)
    exec(compile(source, str(C3), 'exec'), vars(executor))
    need(digest(json.dumps(executor.PINS, sort_keys=True).encode()) == TOOLS_PIN,
         'C3 rules differ from issuance')
    try:
        executor.verify_tools()
    except executor.Rejected as error:
        raise ValueError(str(error)) from error


def publish(store, project, version, target):
    check_project(project, version)
    need(not target.exists() and not target.is_symlink(), 'output already exists')
    need(not target.resolve().is_relative_to(store.resolve()),'output inside issuer store')
    with transaction(store) as (db, _):
        need(version > 0 and current(db, project) == version, 'stale version')
        row = db.execute('SELECT digest, snapshot FROM candidates WHERE project=? AND version=?',
                         (project,version)).fetchone()
        need(row is not None,'version has no accepted evidence')
    token, unsigned = row
    provisional = unpack(unsigned)
    initial = delivery._load(provisional['evidence/result.json'])
    check_src = {p[len('source/'):]: v for p,v in provisional.items() if p.startswith('source/')}
    with tempfile.TemporaryDirectory(prefix='dv-c5-', dir='/private/tmp') as temp:
        base = Path(temp)
        delivery._write(base/'source',check_src,readonly=True)
        repeated, replay = rerun(base/'source',initial['kind'],initial['revision'],base/'replay')
    need(initial['digest'] == token and repeated['sourceFiles'] == initial['sourceFiles'] == hashes(check_src)
         and repeated['kind'] == initial['kind'] and repeated['revision'] == initial['revision']
         and repeated['assertions'] == initial['assertions']
         and repeated['audit'] == initial['audit']
         and repeated['toolDigest'] == initial['toolDigest'], 'independent C3 rerun diverged')
    provisional.update({'replay/'+k:v for k,v in replay.items() if not k.startswith('source/')})
    body = {'schema':1, 'project':project, 'version':version, 'digest':token,
            'replayDigest':repeated['digest'], 'rules':TOOLS_PIN, 'issuerUid':os.getuid(),
            'issuedAtUnix':int(time.time()),'files':hashes(provisional)}
    attached = False
    with tempfile.TemporaryDirectory(prefix='.dv-c5-',dir=target.parent) as tmp_name:
        stage = Path(tmp_name)/'archive.zip'
        try:
            with transaction(store, write=True) as (db, real):
                need(current(db, project) == version, 'candidate superseded during rerun')
                need(db.execute('SELECT digest FROM candidates WHERE project=? AND version=?',
                                (project,version)).fetchone() == (token,), 'candidate changed during rerun')
                need(not db.execute('SELECT 1 FROM issues WHERE project=? AND version=?',
                                    (project,version)).fetchone(),'version already issued')
                provisional['decision.json'] = canonical({'decision':body,
                                                            'hmacSha256':signature(from_file(real/'issuer.key'),body)})
                data = pack(provisional)
                archive_sha = digest(data)
                with stage.open('xb') as f:
                    f.write(data)
                    f.flush()
                    os.fsync(f.fileno())
                db.execute('INSERT INTO issues VALUES (?,?,?)',(project,version,archive_sha))
                os.link(stage, target)
                attached = True
                sync_directory(target.parent)
        except BaseException:
            if attached and stage.exists() and target.exists() and os.path.samestat(stage.stat(),target.lstat()):
                target.unlink()
            raise
    return {'status':'published','project':project,'version':version,'digest':token,'sha256':archive_sha}


def verify(store, archive, *, historical=False):
    # Authenticate exact bytes before decompressing or interpreting member paths.
    data = from_file(archive)
    archive_sha = digest(data)
    with transaction(store) as (db, real):
        row = db.execute('SELECT project, version FROM issues WHERE file_sha256=?',(archive_sha,)).fetchone()
        need(row is not None, 'archive not registered with issuer')
        project,version = row
        need(historical or current(db,project) == version, 'archive belongs to stale version')
        token, = db.execute('SELECT digest FROM candidates WHERE project=? AND version=?',row).fetchone()
        contents = unpack(data)
        auth = delivery._load(contents.pop('decision.json'))
        body = auth['decision']
        need(hmac.compare_digest(signature(from_file(real/'issuer.key'),body), auth['hmacSha256']),
             'archive signature rejected')
        need((body['project'],body['version'],body['digest'])==(project,version,token) and
             body['files']==hashes(contents), 'signed manifest mismatch')
        if not historical:
            need(body.get('rules') == TOOLS_PIN, 'current C3 rules differ from issuance')
            verify_current_tools()
        result = {'status':'verified','project':project,'version':version,'digest':token,'sha256':archive_sha}
    return result, contents


def restore(store, archive, target):
    _, contents = verify(store,archive,historical=True)
    source = {k[len('source/'):]:v for k,v in contents.items() if k.startswith('source/')}
    dependencies(source)
    need(not target.resolve().is_relative_to(store.resolve()),'output inside issuer store')
    target.mkdir(mode=0o700,exist_ok=False)
    created = target.lstat()
    try:
        delivery._write(target,source)
        need(delivery._tree(target) == source,'restore verification failed')
    except BaseException:
        # Only remove the new directory created by this restore attempt.
        if target.exists() and os.path.samestat(created,target.lstat()):
            shutil.rmtree(target)
        raise
    return {'status':'restored','files':hashes(source)}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest='op',required=True)
    for op, args in {
        'init': [('store',Path)],
        'advance': [('store',Path),('project',str),('expected',int),('c3_run',Path)],
        'invalidate': [('store',Path),('project',str),('expected',int)],
        'publish': [('store',Path),('project',str),('version',int),('archive',Path)],
        'verify': [('archive',Path),('store',Path)],
        'restore': [('archive',Path),('store',Path),('target',Path)],
    }.items():
        entry=sub.add_parser(op)
        for name, typ in args:
            entry.add_argument(name,type=typ)
    a=parser.parse_args()
    os.umask(0o077)
    try:
        if a.op=='init':
            value=init(a.store)
        elif a.op=='invalidate':
            value=change_head(a.store,a.project,a.expected)
        elif a.op=='advance':
            result,snapshot=read_c3(a.c3_run)
            value=change_head(a.store,a.project,a.expected,(result['digest'],pack(snapshot)))
        elif a.op=='publish':
            value=publish(a.store,a.project,a.version,a.archive)
        elif a.op=='verify':
            value,_=verify(a.store,a.archive)
        else:
            value=restore(a.store,a.archive,a.target)
    except (OSError, ValueError, TypeError, KeyError, sqlite3.Error, zipfile.BadZipFile,
            subprocess.SubprocessError) as e:
        print(json.dumps({'status':'rejected','reason':str(e)},ensure_ascii=False))
        return 1
    print(json.dumps(value,ensure_ascii=False))
    return 0


if __name__=='__main__':
    sys.exit(main())
