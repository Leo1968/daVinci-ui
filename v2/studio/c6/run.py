"""Local OpenDesign run adapter. One trusted state directory per project."""
import fcntl
import hashlib
import http.client
import json
import math
import os
from pathlib import Path
import re
import signal
import sqlite3
import sys
import time

SCOPE = ('projectId','conversationId','agentId','pluginId','appliedPluginSnapshotId')
REQUEST = {*SCOPE, 'clientRequestId','message','currentPrompt','locale'}
POLICY = {*SCOPE, 'port','timeoutSeconds','budgetMicros','reserveMicros','allowUnknownCost','model','attemptKind',
          'hostProfile','modelMode'}
TERMINAL = {'failed','succeeded','canceled'}
LIMIT = 4 * 1024 * 1024

class Rejected(Exception):
    pass

class Offline(Exception):
    pass

def require(test, reason='invalid'):
    if not test:
        raise Rejected(reason)

def identifier(value):
    return isinstance(value,str) and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,127}',value)

def encoded(value):
    return json.dumps(value,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()

def digest(value):
    return hashlib.sha256(encoded(value)).hexdigest()

def validate(req,p):
    require(type(req) is dict and set(req) in (REQUEST, REQUEST|{'model'}) and all(type(s) is str and s.strip() for s in req.values()))
    require(type(p) is dict and not set(p)-POLICY)
    require(all(identifier(req[k]) and req[k]==p.get(k) for k in SCOPE),'unauthorized')
    require(identifier(req['clientRequestId']) and identifier(req['locale']))
    require(len(encoded(req)) <= LIMIT)
    require(type(p.get('port')) is int and 1024<=p['port']<=65535)
    require(type(p.get('timeoutSeconds')) in (int,float) and 0 < p['timeoutSeconds'] <= 86400)
    require(type(p.get('allowUnknownCost',False)) is bool)
    profile=p.get('hostProfile','ed27ee5')
    require(profile in ('ed27ee5','test-model-echo'))
    if p.get('modelMode')=='hostDefault':
        require(profile=='ed27ee5' and 'model' not in req and 'model' not in p,'model_unauthorized')
    else:
        require(p.get('modelMode','pinned')=='pinned' and identifier(p.get('model'))
                and req.get('model',p['model'])==p['model'],'model_unauthorized')
        require(profile=='test-model-echo','model_unverifiable')
    require(p.get('attemptKind','initial') in ('initial','repair','manual_edit','retry'))
    if 'budgetMicros' in p or 'reserveMicros' in p:
        require(all(type(p.get(k)) is int and 0<p[k]<10**15 for k in ('budgetMicros','reserveMicros')))
    else:
        require(p.get('allowUnknownCost'),'cost_unknown')

def ledger(state):
    filename = state/'runs.sqlite3'
    require(not filename.is_symlink())
    db=sqlite3.connect(filename,timeout=5,isolation_level=None)
    db.row_factory=sqlite3.Row
    db.execute('''CREATE TABLE IF NOT EXISTS runs(
        key TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, rid TEXT UNIQUE,
        created REAL NOT NULL, deadline REAL NOT NULL, cursor INTEGER DEFAULT 0,
        status TEXT DEFAULT 'submission_unknown', stop TEXT,
        reserve INTEGER, usage TEXT, cost INTEGER, ended REAL)''')
    db.execute('''CREATE TABLE IF NOT EXISTS network(
        at REAL, key TEXT, port INTEGER, method TEXT, operation TEXT, cursor INTEGER,
        response INTEGER, elapsedMs INTEGER)''')
    db.execute('BEGIN IMMEDIATE')
    try:
        columns={r['name'] for r in db.execute('PRAGMA table_info(runs)')}
        for name,kind in [('actualRid','TEXT'),('model','TEXT'),('port','INTEGER'),
                          ('project','TEXT'),('clientId','TEXT'),('cancelAttempt','INTEGER'),
                          ('attemptKind','TEXT'),('settled','INTEGER'),('submitIssue','TEXT'),
                          ('hostProfile','TEXT'),('agent','TEXT'),('observedModel','TEXT')]:
            if name not in columns:
                db.execute(f'ALTER TABLE runs ADD COLUMN {name} {kind}')
        db.execute('COMMIT')
    except BaseException:
        db.execute('ROLLBACK')
        raise
    return db

def metering(raw):
    if not isinstance(raw,dict):
        return {}
    result={}
    for key,names in {
        'inputTokens':('inputTokens','input_tokens'),
        'cachedInputTokens':('cachedInputTokens','cached_input_tokens'),
        'outputTokens':('outputTokens','output_tokens'),
        'images':('images',),'resourceMs':('resourceMs',),'toolMs':('toolMs',),'costMicros':('costMicros',)
    }.items():
        for name in names:
            v=raw.get(name)
            if type(v) is int and 0<=v<10**15:
                result[key]=v
                break
    if 'inputTokens' in result and result.get('cachedInputTokens',0)>result['inputTokens']:
        result.pop('cachedInputTokens')
    return result

def alarm(*args):
    raise TimeoutError()

def diagnostic(obj,group,key):
    section=obj.get(group) if isinstance(obj,dict) else None
    fact=section.get(key) if isinstance(section,dict) else None
    if isinstance(fact,dict) and fact.get('state')=='available' and fact.get('complete') is True:
        return fact.get('value')

class Runtime:
    def __init__(self,state,req,p):
        self.req,self.policy=req,p
        self.key=digest(req['clientRequestId'])
        self.fingerprint=digest([req,p])
        self.db=ledger(state)
        self.state=state

    def row(self):
        return self.db.execute('SELECT * FROM runs WHERE key=?',(self.key,)).fetchone()

    def reserve(self,cancel):
        db,p=self.db,self.policy
        db.execute('BEGIN IMMEDIATE')
        try:
            previous=self.row()
            if previous:
                require(previous['fingerprint']==self.fingerprint,'conflict')
                require(previous['project']==p['projectId'] and previous['model']==p.get('model'),'unverified_legacy_run')
                if cancel and previous['status'] not in TERMINAL:
                    db.execute("UPDATE runs SET stop=coalesce(stop,'cancel_requested') WHERE key=?",(self.key,))
            else:
                require(not cancel,'unknown_request')
                if 'budgetMicros' in p:
                    spent,unknown=db.execute('''SELECT coalesce(sum(charge),0),count(*)-count(charge)
                        FROM (SELECT CASE WHEN settled=1 THEN cost
                             WHEN reserve IS NOT NULL THEN max(reserve,coalesce(cost,0)) END AS charge FROM runs)''').fetchone()
                    require(not unknown and spent+p['reserveMicros']<=p['budgetMicros'],'budget_exhausted')
                now=time.time()
                db.execute('''INSERT INTO runs(key,fingerprint,created,deadline,reserve,model,port,project,clientId,attemptKind,hostProfile,agent)
                              VALUES (?,?,?,?,?,?,?,?,?,?,?,?)''',
                           (self.key,self.fingerprint,now,now+p['timeoutSeconds'],p.get('reserveMicros'),
                            p.get('model'),p['port'],p['projectId'],self.req['clientRequestId'],p.get('attemptKind','initial'),
                            p.get('hostProfile','ed27ee5'),p['agentId']))
            db.execute('COMMIT')
            return previous is None
        except BaseException:
            db.execute('ROLLBACK')
            raise

    def transport(self,op,timeout):
        row=self.row()
        suffix = '/' + row['rid'] if row['rid'] else ''
        method='POST' if op in ('submit','cancel') else 'GET'
        suffix += {'events':'/events?after='+str(row['cursor']),'package':'/result-package',
                   'cancel':'/cancel','submit':'','poll':''}[op]
        start=time.monotonic()
        port=self.policy['port']
        trace=self.db.execute('INSERT INTO network(at,key,port,method,operation,cursor) VALUES (?,?,?,?,?,?)',
                              (time.time(),self.key,port,method,op,row['cursor'])).lastrowid
        conn=http.client.HTTPConnection('127.0.0.1',port,timeout=timeout)
        status=None
        try:
            signal.setitimer(signal.ITIMER_REAL,timeout)
            payload=dict(self.req,model=self.policy['model']) if 'model' in self.policy else self.req
            conn.request(method,'/api/runs'+suffix,encoded(payload) if op=='submit' else None,
                         {'Content-Type':'application/json','Origin':f'http://127.0.0.1:{port}'})
            res=conn.getresponse()
            status=res.status
            require(not 300<=status<400,'redirect_refused')
            if status>=500 and op in ('poll','events','package'):
                raise Offline()
            require(200<=status<300,'host_rejected')
            if op=='cancel':
                return
            if op=='events':
                return self.consume(res,row['cursor'])
            data=res.read(LIMIT+1)
            require(len(data)<=LIMIT,'response_limit')
            obj=json.loads(data)
            require(type(obj) is dict,'invalid_response')
            return obj
        except (OSError,http.client.HTTPException):
            raise Offline() from None
        except ValueError:
            raise Rejected('invalid_response') from None
        finally:
            signal.setitimer(signal.ITIMER_REAL,0)
            conn.close()
            self.db.execute('UPDATE network SET response=?, elapsedMs=? WHERE rowid=?',
                            (status,round((time.monotonic()-start)*1000),trace))

    def consume(self,res,cursor):
        # Only the explicit cumulative usage event is interpreted; bodies are never stored.
        pending=None
        event=None
        data=[]
        size=0
        while True:
            line=res.readline(LIMIT+1)
            if not line:
                if pending is not None or res.length:
                    raise Offline()
                return cursor
            size+=len(line)
            require(size<=LIMIT,'event_limit')
            if line.startswith(b'id:'):
                value=line[3:].strip()
                require(value.isdigit() and len(value)<18 and pending is None,'event_gap')
                pending=int(value)
            elif line.startswith(b'event:'):
                event=line[6:].strip()
            elif line.startswith(b'data:'):
                data.append(line[5:].strip())
            if line in (b'\n',b'\r\n'):
                if pending is not None:
                    require(pending==cursor+1,'event_gap')
                    cursor=pending
                    if event==b'usage' and self.policy.get('hostProfile')=='test-model-echo':
                        try:
                            obj=json.loads(b'\n'.join(data))
                        except ValueError:
                            raise Rejected('invalid_usage_event') from None
                        require(isinstance(obj,dict),'invalid_usage_event')
                        self.check_identity(obj,event=True)
                        self.observe(obj.get('usage'))
                    self.db.execute('UPDATE runs SET cursor=? WHERE key=?',(cursor,self.key))
                    pending=None
                event=None
                data.clear()
                size=0

    def check_identity(self,obj,final=False,event=False):
        rid=self.row()['rid']
        require(obj.get('id')==rid,'identity_mismatch')
        if 'model' in self.policy:
            require(obj.get('model')==self.policy['model'],'model_mismatch')
        for k in (*SCOPE,'clientRequestId'):
            if k in obj or (not event and (not final or k in ('projectId','conversationId','agentId'))):
                require(obj.get(k)==self.req[k],'identity_mismatch')

    def confirm(self,response):
        rid=response.get('runId')
        require(identifier(rid),'invalid_response')
        if 'model' in self.policy:
            require(response.get('model')==self.policy['model'],'model_mismatch')
        for k in (*SCOPE,'clientRequestId'):
            if k in response or k in ('pluginId','appliedPluginSnapshotId','conversationId','clientRequestId'):
                require(response.get(k)==self.req[k],'identity_mismatch')
        self.db.execute("UPDATE runs SET rid=?,status='running' WHERE key=?",(rid,self.key))

    def output(self,override=None):
        row=self.row()
        status=override or row['stop'] or row['status']
        return dict(status=status,runId=row['rid'],requestedRunId=row['rid'],actualRunId=row['actualRid'],
                    clientRequestId=self.req['clientRequestId'],model=row['model'],cursor=row['cursor'],hostStatus=row['status'],
                    modelMode=self.policy.get('modelMode','pinned'),hostProfile=self.policy.get('hostProfile','ed27ee5'),
                    agentId=row['agent'],observedModel=row['observedModel'],
                    submissionIssue=row['submitIssue'],
                    usage=json.loads(row['usage'] or '{}'),costMicros=row['cost'],
                    costStatus=('reported' if row['settled'] else 'partial') if row['cost'] is not None else 'unknown',
                    elapsedMs=round(((row['ended'] or time.time())-row['created'])*1000))

    def stop(self,reason):
        self.db.execute('UPDATE runs SET stop=coalesce(stop,?) WHERE key=?',(reason,self.key))
        if self.db.execute('UPDATE runs SET cancelAttempt=1 WHERE key=? AND cancelAttempt IS NULL',(self.key,)).rowcount:
            try:
                self.transport('cancel',1)
            except (Offline,Rejected):
                pass
        # A cancellation request is not proof of host termination, never release its reservation.
        return self.output()

    def observe(self,raw):
        # Cumulative snapshots may overlap. Never sum or lower a prior observation.
        usage=json.loads(self.row()['usage'] or '{}')
        for k,v in metering(raw).items():
            usage[k]=max(v,usage.get(k,0))
        if usage.get('cachedInputTokens',0)>usage.get('inputTokens',math.inf):
            usage.pop('cachedInputTokens')
        self.db.execute('UPDATE runs SET usage=?, cost=? WHERE key=?',
                        (encoded(usage).decode(),usage.get('costMicros'),self.key))
        return usage

    def follow(self,reconcile=False):
        p=self.policy
        deadline=time.time()+2 if reconcile else self.row()['deadline']
        while True:
            row=self.row()
            left=deadline-time.time()
            if reconcile and left<=0:
                return self.output()
            if not reconcile and (row['stop'] or left<=0):
                return self.stop(row['stop'] or 'timeout')
            try:
                st=self.transport('poll',min(left,2))
                self.check_identity(st)
                status=st.get('status')
                require(status in TERMINAL|{'running','queued','pending','starting'},'invalid_status')
                if p.get('hostProfile','ed27ee5')=='ed27ee5' and status in TERMINAL:
                    diagnostics=st.get('executionDiagnostics')
                    self.observe({k:diagnostic(diagnostics,group,name) for k,group,name in (
                        ('inputTokens','cache','inputTokensEffective'),('cachedInputTokens','cache','cacheReadInputTokens'),
                        ('toolMs','tools','durationMs'))})
                    model=diagnostic(diagnostics,'environment','resolvedModel')
                    if identifier(model):
                        self.db.execute('UPDATE runs SET observedModel=? WHERE key=?',(model,self.key))
                usage=self.observe(st.get('usage'))
                over=usage.get('costMicros',0)>p.get('reserveMicros',math.inf)
                if status not in TERMINAL and over:
                    return self.stop('over_budget')
                if status not in TERMINAL:
                    if reconcile:
                        return self.output()
                    time.sleep(min(.15,max(0,row['deadline']-time.time())))
                    continue
                for op in ('events','package'):
                    left=deadline-time.time()
                    if left<=0:
                        return self.stop('timeout')
                    obj=self.transport(op,min(left,10))
                    if op=='events':
                        require(obj>0,'events_missing')
                run=obj.get('run')
                require(isinstance(run,dict) and isinstance(obj.get('project'),dict),'invalid_response')
                actual=run.get('id')
                require(identifier(actual),'identity_mismatch')
                self.db.execute('UPDATE runs SET actualRid=? WHERE key=?',(actual,self.key))
                self.check_identity(run,True)
                require(run.get('status')==status and obj['project'].get('id')==self.req['projectId'],'identity_mismatch')
                usage=self.observe(run.get('usage'))
                final_costs=[value['costMicros'] for value in (metering(st.get('usage')),metering(run.get('usage')))
                             if 'costMicros' in value]
                cost=usage.get('costMicros')
                settled=cost is not None and set(final_costs)=={cost}
                stop=None
                if over or (cost is not None and cost>p.get('reserveMicros',math.inf)):
                    stop='over_budget'
                elif final_costs and not settled:
                    stop='cost_conflict'
                elif not settled and not p.get('allowUnknownCost'):
                    stop='cost_unknown'
                self.db.execute('''UPDATE runs SET status=?,settled=?,ended=?,stop=coalesce(stop,?)
                                   WHERE key=?''',(status,int(settled),time.time(),stop,self.key))
                return self.output()
            except Offline:
                if reconcile:
                    return self.output()
                time.sleep(min(.1,max(0,row['deadline']-time.time())))

    def run(self,cancel):
        with (self.state/(self.key+'.lock')).open('a') as lock:
            try:
                fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            except BlockingIOError:
                if cancel:
                    self.reserve(True)
                    return self.output()
                row=self.row()
                require(row is not None and row['fingerprint']==self.fingerprint,'conflict')
                return self.output('in_progress')
            fresh=self.reserve(cancel)
            if fresh:
                try:
                    self.confirm(self.transport('submit',min(self.policy['timeoutSeconds'],15)))
                except (Offline,Rejected,sqlite3.IntegrityError) as e:
                    issue=str(e) if isinstance(e,Rejected) else ('duplicate_run_id' if isinstance(e,sqlite3.IntegrityError) else 'offline')
                    self.db.execute('UPDATE runs SET submitIssue=? WHERE key=?',(issue,self.key))
                    return self.output()
            row=self.row()
            if row['status'] in TERMINAL or not row['rid']:
                return self.output()
            try:
                return self.follow(reconcile=bool(row['cancelAttempt']))
            except Rejected as e:
                return self.output(str(e))

def main():
    os.umask(0o077)
    signal.signal(signal.SIGALRM,alarm)
    try:
        require(len(sys.argv)==3 or (len(sys.argv)==4 and sys.argv[3]=='--cancel'))
        path,state=map(Path,sys.argv[1:3])
        policy=state/'policy.json'
        require(state.is_dir() and not state.is_symlink() and not policy.is_symlink())
        require(state.stat().st_uid==os.getuid() and policy.stat().st_uid==os.getuid(),'unauthorized')
        require(not (state.stat().st_mode & 0o022 or policy.stat().st_mode & 0o022),'unauthorized')
        req,p=json.loads(path.read_bytes()),json.loads(policy.read_bytes())
        validate(req,p)
        out=Runtime(state,req,p).run(len(sys.argv)==4)
    except Rejected as exc:
        out={'status':str(exc),'runId':None}
    except (Exception,KeyboardInterrupt):
        out={'status':'unavailable','runId':None}
    print(json.dumps(out,allow_nan=False))
    return 0 if out['status']=='succeeded' else 1

if __name__=='__main__':
    sys.exit(main())
