"""Bridge checks against real loopback HTTP, with the actual C1 packet."""
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from urllib.parse import urljoin
import json
from pathlib import Path
import subprocess
import sys
import unittest

from serve import Workbench

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]

class Panel(unittest.TestCase):
    def test_preview_and_gate(self):
        c3 = ROOT/'validation-c/release/c3/live-orders/result.json'
        p = subprocess.Popen([sys.executable,'-B',str(HERE/'serve.py'),'--port','0',
                              '--case','1','--project','c2-orders','--report',str(c3)],
                             stdout=subprocess.PIPE, text=True)
        try:
            origin=p.stdout.readline().strip()
            self.assertTrue(origin.startswith('http://127.0.0.1:'))
            connection=http.client.HTTPConnection('127.0.0.1',int(origin.rsplit(':',1)[1]),timeout=3)
            def get(url):
                connection.request('GET',url)
                response=connection.getresponse()
                return response.status,response.headers,response.read()
            status,_,body=get('/api/davinci/workbench?projectId=c2-orders')
            self.assertEqual(status,200)
            data=json.loads(body)
            self.assertEqual(data['delivery'],{'status':'pending'})
            self.assertIn({'label':'样式规范','status':'failed'},data['evidence'])
            self.assertEqual(len(data['directions']),2)
            bodies=[]
            for direction in data['directions']:
                url=direction['url']
                code,headers,html=get(url)
                self.assertEqual(code,200)
                self.assertIn('sandbox',headers['Content-Security-Policy'])
                self.assertIn(data['brief']['task'].encode(),html)
                code,_,tokens=get(url.removesuffix('index.html')+'design/tokens.css')
                self.assertEqual(code,200)
                bodies.append(tokens)
            self.assertNotEqual(*bodies)
            self.assertEqual(get(urljoin(url,'../../design/base.css'))[0],200)
            self.assertEqual(get('/api/davinci/download?projectId=c2-orders&version=1')[0],409)
            self.assertEqual(get('/api/davinci/workbench?projectId=other')[0],404)
            connection.close()
        finally:
            p.terminate()
            p.wait(timeout=5)
            p.stdout.close()

    def test_new_host_run_blocks_before_draft_write(self):
        state = {'runs':[{'id':'old-run','projectId':'c2-orders',
                          'createdAt':1,'status':'succeeded'}]}
        class StateHandler(BaseHTTPRequestHandler):
            def log_message(self,*_):
                return

            def do_GET(self):
                if self.path!='/api/runs?projectId=c2-orders':
                    self.send_error(404)
                    return
                data = json.dumps(state).encode()
                self.send_response(200)
                self.send_header('Content-Length',str(len(data)))
                self.end_headers()
                self.wfile.write(data)
        with ThreadingHTTPServer(('127.0.0.1',0),StateHandler) as server:
            thread=Thread(target=server.serve_forever)
            thread.start()
            try:
                bridge=Workbench('c2-orders',1,daemon_port=server.server_port,host_run='old-run')
                self.assertTrue(bridge.matches_host())
                state['runs'].append(dict(id='new-run',projectId='c2-orders',createdAt=2,status='queued'))
                self.assertFalse(bridge.matches_host())
                state['runs'][-1]['status']='succeeded'
                self.assertFalse(bridge.matches_host())
                state['runs'].pop()
                state['awaitingInputProjectIds']=['c2-orders']
                self.assertFalse(bridge.matches_host())
            finally:
                server.shutdown()
                thread.join()

if __name__=='__main__':
    unittest.main(verbosity=2)
