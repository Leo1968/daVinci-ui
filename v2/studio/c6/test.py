"""Run adapter acceptance on a real loopback HTTP listener, using synthetic runs."""
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import json,sqlite3,subprocess,tempfile,threading,time,unittest,sys,os
from pathlib import Path

ROOT=Path(__file__).resolve().parent
SECRET='TEST-CREDENTIAL-NOT-FOR-OUTPUT'
MODEL='synthetic-model'
ENV={'PATH':os.defpath,'OPENAI_API_KEY':SECRET,'HTTP_PROXY':'http://127.0.0.1:1'}
SCOPE=dict(projectId='orders',conversationId='conversation',agentId='codex',
           pluginId='plugin',appliedPluginSnapshotId='snapshot')

class Host(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def answer(self,body,code=200):
        data=body if isinstance(body,bytes) else json.dumps(body).encode()
        self.send_response(code)
        if code==302:
            self.send_header('Location','/unexpected')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError,ConnectionResetError):
            pass

    def do_POST(self):
        s=self.server
        s.log.append(self.path)
        s.headers_seen.append(dict(self.headers))
        if self.path=='/api/runs/run-1/cancel':
            return self.answer({})
        assert self.path=='/api/runs'
        data=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        s.posts.append(data)
        if s.mode=='c0':
            r=s.record
            return self.answer({k:r[k] for k in ('runId','clientRequestId','conversationId',
                               'pluginId','appliedPluginSnapshotId')},202)
        if s.mode=='drop':
            return
        if s.mode=='redirect':
            return self.answer({'error':SECRET},302)
        actual=dict(SCOPE)
        actual['clientRequestId']=data['clientRequestId']
        actual['model']='wrong' if s.mode=='model_swap' else data['model']
        if s.mode=='swap':
            actual['pluginId']='other'
        self.answer(dict(actual,runId='run-1'))

    def do_GET(self):
        s=self.server
        s.log.append(self.path)
        s.headers_seen.append(dict(self.headers))
        if s.mode=='c0':
            r=s.record
            prefix='/api/runs/'+r['runId']
            if self.path==prefix:
                status=dict(r['run'],**{k:r[k] for k in ('clientRequestId','pluginId','appliedPluginSnapshotId')})
                return self.answer(dict(status,**s.poll_extra))
            if self.path==prefix+'/events?after=0':
                return self.answer(b''.join(f'id: {i}\ndata: {{}}\n\n'.encode() for i in range(1,r['count']+1)))
            if self.path==prefix+'/result-package':
                return self.answer(dict(run=r['run'],project=r['project']))
            return self.answer({},404)
        run=dict(SCOPE,id='run-1',model=MODEL,status='succeeded',warning=SECRET,clientRequestId=s.posts[0]['clientRequestId'])
        if s.mode in ('stall','overrun'):
            run['status']='running'
        elif s.mode in ('failed','canceled'):
            run['status']=s.mode
        if s.mode in ('paid','overrun','failed','canceled','cost_conflict'):
            run['usage']=dict(costMicros=51,input_tokens=35,cached_input_tokens=12,output_tokens=7,
                              images=1,resourceMs=90,toolMs=30,secret=SECRET)
        if self.path=='/api/runs/run-1':
            if s.mode=='slow_poll':
                time.sleep(1.8)
            return self.answer(run)
        if self.path=='/api/runs/run-1/result-package':
            if s.mode=='mismatch':
                run['conversationId']='wrong'
            if s.mode=='id_swap':
                run['id']='terminal-other'
            if s.mode=='unverified_model':
                run.pop('model')
            if s.mode=='cost_conflict':
                run['usage']['costMicros']=45
            return self.answer(dict(run=run,project={'id':SCOPE['projectId']}))
        if self.path.startswith('/api/runs/run-1/events?after='):
            cursor=int(self.path.partition('=')[2])
            events=b''.join(('id: %d\ndata: %s\n\n'%(i,SECRET)).encode() for i in range(cursor+1,4))
            if s.mode=='disconnect' and cursor==0:
                events=events.split(b'id: 2')[0]+b'id: 2\n'
            if s.mode=='gap':
                events=b'id: 2\n\n'
            if s.mode=='usage_event' and not cursor:
                payload=dict(id='run-1',model=MODEL,usage=dict(costMicros=25,images=2,secret=SECRET))
                events=b'id: 1\nevent: usage\ndata: '+json.dumps(payload).encode()+b'\n\n'
            return self.answer(events)
        return self.answer({},404)

class Acceptance(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=ThreadingHTTPServer(('127.0.0.1',0),Host)
        threading.Thread(target=cls.server.serve_forever,daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        s=self.server
        s.mode,s.log,s.posts,s.headers_seen='ok',[],[],[]
        s.poll_extra={}
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root=Path(folder.name)
        self.state=self.root/'state'
        self.state.mkdir(mode=0o700)
        self.request=self.root/'input.json'
        self.payload=dict(SCOPE,clientRequestId='test01',message='prompt-'+SECRET,currentPrompt='copy',locale='zh-CN')
        self.policy=dict(SCOPE,port=s.server_port,timeoutSeconds=4,allowUnknownCost=True,model=MODEL,
                         hostProfile='test-model-echo')

    def cmd(self,cancel=False):
        (self.state/'policy.json').write_text(json.dumps(self.policy))
        self.request.write_text(json.dumps(self.payload))
        return [sys.executable,'-B',str(ROOT/'run.py'),str(self.request),str(self.state)]+(['--cancel'] if cancel else [])

    def launch(self):
        return subprocess.Popen(self.cmd(),stdout=subprocess.PIPE,stderr=subprocess.PIPE,env=ENV)

    def check(self,expected,cancel=False):
        r=subprocess.run(self.cmd(cancel),capture_output=True,timeout=10,env=ENV)
        self.assertEqual(r.stderr,b'')
        self.assertNotIn(SECRET.encode(),r.stdout)
        out=json.loads(r.stdout)
        self.assertEqual(out['status'],expected,out)
        self.assertEqual(r.returncode,0 if expected=='succeeded' else 1)
        return out

    def wait_poll(self):
        end=time.monotonic()+4
        while '/api/runs/run-1' not in self.server.log:
            self.assertLess(time.monotonic(),end)
            time.sleep(.02)

    def test_scope_and_policy(self):
        for k in SCOPE:
            self.payload[k]='wrong'
            self.check('unauthorized')
            self.payload[k]=SCOPE[k]
        self.payload['endpoint']='http://127.0.0.1:1'
        self.check('invalid')
        self.assertEqual(self.server.log,[])

    def test_redirect_refused(self):
        self.server.mode='redirect'
        self.check('submission_unknown')
        self.assertEqual(self.server.log,['/api/runs'])

    def test_lost_post_no_retry(self):
        self.server.mode='drop'
        self.check('submission_unknown')
        self.server.mode='ok'
        self.check('submission_unknown')
        self.assertEqual(len(self.server.posts),1)
        self.payload['message']='different'
        self.check('conflict')

    def test_snapshot(self):
        self.server.mode='swap'
        self.check('submission_unknown')
        self.assertEqual(self.server.log,['/api/runs'])

    def test_identity(self):
        self.server.mode='mismatch'
        self.check('identity_mismatch')

    def test_distinct_ids(self):
        self.server.mode='id_swap'
        out=self.check('identity_mismatch')
        self.assertEqual((out['clientRequestId'],out['requestedRunId'],out['actualRunId']),
                         ('test01','run-1','terminal-other'))
        self.server.mode='ok'
        self.assertEqual(self.check('succeeded')['actualRunId'],'run-1')
        self.assertEqual(len(self.server.posts),1)

    def test_model_authorization(self):
        self.payload['model']='other'
        self.check('model_unauthorized')
        del self.policy['model']
        self.check('model_unauthorized')
        self.assertEqual(self.server.log,[])
        self.payload['model']=self.policy['model']=MODEL
        self.server.mode='model_swap'
        self.assertEqual(self.check('submission_unknown')['submissionIssue'],'model_mismatch')
        self.check('submission_unknown')
        self.assertEqual(self.server.log,['/api/runs'])

    def test_terminal_model_required(self):
        self.server.mode='unverified_model'
        self.check('model_mismatch')

    def test_ed27ee5_no_model_override(self):
        del self.policy['hostProfile']
        self.check('model_unverifiable')
        self.policy.pop('model')
        self.check('model_unauthorized')
        self.policy['modelMode']='hostDefault'
        self.payload['model']=MODEL
        self.check('model_unauthorized')
        self.assertEqual(self.server.log,[])

    def test_ed27ee5_c0_replay(self):
        paths=sorted((ROOT.parents[1]/'validation-c/evidence').glob('*/*/review/run.json'))
        self.assertEqual(len(paths),5)
        self.server.mode='c0'
        for path in paths:
            with self.subTest(case=path.parents[2].name):
                self.state=self.root/path.parents[2].name
                self.state.mkdir(mode=0o700)
                r=self.server.record=json.loads(path.read_bytes())
                self.assertNotIn('model',r['run'])
                self.assertIsNone(r['usage'])
                scope={k:r[k] for k in SCOPE}
                self.payload.update(scope,clientRequestId=r['clientRequestId'])
                self.policy=dict(scope,port=self.server.server_port,timeoutSeconds=4,allowUnknownCost=True,
                                 modelMode='hostDefault')
                before=len(self.server.posts)
                out=self.check('succeeded')
                self.assertEqual(out['hostProfile'],'ed27ee5')
                self.assertEqual(out['modelMode'],'hostDefault')
                self.assertIsNone(out['model'])
                self.assertIsNone(out['observedModel'])
                self.assertEqual((out['requestedRunId'],out['actualRunId'],out['cursor']),
                                 (r['runId'],r['run']['id'],r['count']))
                self.assertEqual((out['costStatus'],out['costMicros']),('unknown',None))
                self.assertEqual(self.check('succeeded'),out)
                self.assertEqual(self.server.posts[before:],[self.payload])

    def test_ed27ee5_status_evidence(self):
        p=next((ROOT.parents[1]/'validation-c/evidence/orders-1').glob('*/review/run.json'))
        r=self.server.record=json.loads(p.read_bytes())
        scope={k:r[k] for k in SCOPE}
        self.server.mode='c0'
        self.policy=dict(scope,port=self.server.server_port,timeoutSeconds=4,allowUnknownCost=True,modelMode='hostDefault')
        self.payload.update(scope,clientRequestId=r['clientRequestId'])
        self.server.poll_extra={'agentId':'wrong'}
        self.check('identity_mismatch')
        fact=lambda value:dict(state='available',complete=True,value=value)
        self.server.poll_extra={'executionDiagnostics':dict(
            cache=dict(inputTokensEffective=fact(35),cacheReadInputTokens=fact(12)),
            tools=dict(durationMs=dict(fact(99),complete=False)),
            environment=dict(requestedModel=fact('requested-only'),resolvedModel=fact('observed-only')))}
        out=self.check('succeeded')
        self.assertEqual((out['model'],out['observedModel'],out['costStatus']),(None,'observed-only','unknown'))
        self.assertEqual(out['usage'],dict(inputTokens=35,cachedInputTokens=12))
        self.assertEqual(len(self.server.posts),1)

    def test_concurrent_and_crash(self):
        self.server.mode='stall'
        child=self.launch()
        self.wait_poll()
        self.check('in_progress')
        child.kill()
        child.communicate(timeout=3)
        self.server.mode='ok'
        self.check('succeeded')
        before=len(self.server.log)
        self.check('succeeded')
        self.assertEqual(len(self.server.log),before)
        self.assertEqual(len(self.server.posts),1)

    def test_timeout(self):
        self.server.mode='stall'
        self.policy['timeoutSeconds']=.45
        self.check('timeout')
        self.assertIn('/api/runs/run-1/cancel',self.server.log)

    def test_blocked_poll_timeout(self):
        self.policy['timeoutSeconds']=.35
        self.server.mode='slow_poll'
        out=self.check('timeout')
        self.assertLess(out['elapsedMs'],1500)
        self.assertEqual(out['hostStatus'],'running')
        self.assertEqual(self.server.log,['/api/runs','/api/runs/run-1','/api/runs/run-1/cancel'])

    def test_cancel(self):
        self.check('unknown_request',True)
        self.server.mode='stall'
        child=self.launch()
        self.wait_poll()
        self.check('cancel_requested',True)
        self.assertEqual(json.loads(child.communicate(timeout=3)[0])['status'],'cancel_requested')
        self.assertEqual(len(self.server.posts),1)
        self.assertIn('/api/runs/run-1/cancel',self.server.log)

    def test_cursor_resume(self):
        self.server.mode='disconnect'
        out=self.check('succeeded')
        self.assertEqual(out['cursor'],3)
        self.assertIn('/api/runs/run-1/events?after=1',self.server.log)
        self.assertEqual(len(self.server.posts),1)

    def test_sequence_gap(self):
        self.server.mode='gap'
        self.check('event_gap')

    def test_missing_cost(self):
        self.policy.update(allowUnknownCost=False)
        self.check('cost_unknown')
        self.assertEqual(self.server.log,[])
        self.policy.update(budgetMicros=80,reserveMicros=60)
        self.check('cost_unknown')
        self.payload['clientRequestId']='test02'
        self.check('budget_exhausted')

    def test_conflicting_final_cost(self):
        self.server.mode='cost_conflict'
        self.policy.update(budgetMicros=100,reserveMicros=60)
        out=self.check('cost_conflict')
        self.assertEqual((out['costStatus'],out['costMicros']),('partial',51))
        self.payload['clientRequestId']='other'
        self.policy['reserveMicros']=45
        self.check('budget_exhausted')

    def test_cost_no_double_count(self):
        self.server.mode='paid'
        self.policy.update(budgetMicros=100,reserveMicros=60)
        r=self.check('succeeded')
        self.assertEqual(r['costMicros'],51)
        self.assertEqual(r['usage']['cachedInputTokens'],12)
        self.assertEqual(r['usage']['inputTokens'],35)
        self.payload['clientRequestId']='test02'
        self.check('budget_exhausted')
        self.assertEqual(len(self.server.posts),1)

    def test_running_over_budget(self):
        self.server.mode='overrun'
        self.policy.update(budgetMicros=50,reserveMicros=50)
        out=self.check('over_budget')
        self.assertEqual((out['costStatus'],out['costMicros']),('partial',51))
        self.assertIn('/api/runs/run-1/cancel',self.server.log)
        self.payload['clientRequestId']='other'
        self.policy.update(budgetMicros=100)
        self.check('budget_exhausted')
        self.policy.update(budgetMicros=50)
        self.payload['clientRequestId']='test01'
        self.server.mode='canceled'
        out=self.check('over_budget')
        self.assertEqual((out['hostStatus'],out['costStatus']),('canceled','reported'))
        self.assertEqual(self.server.log.count('/api/runs/run-1/cancel'),1)

    def test_partial_event_not_a_bill(self):
        self.server.mode='usage_event'
        self.policy.update(budgetMicros=100,reserveMicros=60,allowUnknownCost=False)
        out=self.check('cost_unknown')
        self.assertEqual((out['costMicros'],out['costStatus'],out['usage']['images']),(25,'partial',2))
        self.payload['clientRequestId']='other'
        self.check('budget_exhausted')

    def billed_terminal(self,mode):
        self.server.mode=mode
        self.policy['attemptKind']='manual_edit'
        out=self.check(mode)
        self.assertEqual((out['hostStatus'],out['costMicros'],out['costStatus']),(mode,51,'reported'))
        self.assertEqual(out['usage'],dict(costMicros=51,inputTokens=35,cachedInputTokens=12,outputTokens=7,
                                           images=1,resourceMs=90,toolMs=30))
        self.assertEqual(self.check(mode),out)
        self.assertEqual(len(self.server.posts),1)
        with sqlite3.connect(self.state/'runs.sqlite3') as db:
            self.assertEqual(db.execute('select project,model,port,attemptKind from runs').fetchone(),
                             (SCOPE['projectId'],MODEL,self.server.server_port,'manual_edit'))

    def test_failed_billed(self):
        self.billed_terminal('failed')

    def test_canceled_billed(self):
        self.billed_terminal('canceled')

    def test_credentials_and_network(self):
        self.assertEqual(self.check('succeeded')['costStatus'],'unknown')
        for path in self.state.iterdir():
            self.assertNotIn(SECRET.encode(),path.read_bytes())
        with sqlite3.connect(self.state/'runs.sqlite3') as db:
            ops=db.execute('select method,operation,response from network order by rowid').fetchall()
            self.assertEqual(ops,[('POST','submit',200),('GET','poll',200),('GET','events',200),('GET','package',200)])
        self.assertEqual(self.server.posts,[dict(self.payload,model=MODEL)])
        for headers in self.server.headers_seen:
            self.assertNotIn(SECRET,json.dumps(headers))
            self.assertTrue({'authorization','proxy-authorization','cookie'}.isdisjoint(k.lower() for k in headers))
            self.assertEqual(headers['Host'],f'127.0.0.1:{self.server.server_port}')

if __name__=='__main__':
    unittest.main(verbosity=2)
