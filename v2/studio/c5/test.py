"""C5 negative tests with an existing real C3 record. See README for positive rerun."""
import copy
import json
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch

import publish as p
from resources import dependencies

ROOT = p.ROOT
REC = ROOT/'studio/c3/evidence/contracts-ea877c872524/orders-3'
BAD = ROOT/'validation-c/release/c3/live-orders'


class GateTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.result, cls.contents = p.read_c3(REC)

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='dv-c5-test-', dir='/private/tmp')
        self.addCleanup(self.temp.cleanup)
        self.base=Path(self.temp.name)
        self.store=self.base/'issuer'
        self.out=self.base/'official.zip'
        p.init(self.store)

    def register(self, project='test', expected=0):
        return p.change_head(self.store,project,expected,(self.result['digest'],p.pack(self.contents)))

    def cli(self,*args):
        return subprocess.run([sys.executable,'-B',p.__file__,*map(str,args)],capture_output=True,text=True)

    def assert_empty(self):
        self.assertFalse(self.out.exists())
        with p.transaction(self.store) as (db,_):
            self.assertEqual(db.execute('SELECT count(*) FROM issues').fetchone(),(0,))

    def test_c3_failure(self):
        result=self.cli('advance',self.store,'test',0,BAD)
        self.assertEqual(result.returncode,1)
        self.assert_empty()

    def test_missing_task(self):
        altered=copy.deepcopy(self.result)
        del altered['checks']['access']
        src={k.removeprefix('source/'):v for k,v in self.contents.items() if k.startswith('source/')}
        evidence={k.removeprefix('evidence/'):v for k,v in self.contents.items()
                  if k.startswith('evidence/') and k!='evidence/result.json'}
        manifest=p.delivery._load(self.contents['manifest.json'])
        with self.assertRaisesRegex(ValueError,'mandatory'):
            p.trusted_result(altered,manifest,src,evidence)
        self.assert_empty()

    def test_stale_report(self):
        self.register()
        self.assertEqual(self.cli('invalidate',self.store,'test',1).returncode,0)
        with self.assertRaises(sqlite3.IntegrityError):
            self.register(expected=2)
        self.assertEqual(self.cli('publish',self.store,'test',1,self.out).returncode,1)
        self.assert_empty()

    def test_replay_failure(self):
        self.register()
        with patch.object(p,'rerun',side_effect=ValueError('injected replay failure')):
            with self.assertRaisesRegex(ValueError,'replay failure'):
                p.publish(self.store,'test',1,self.out)
        self.assert_empty()

    def test_race_invalidation(self):
        self.register()
        began=threading.Event()
        resume=threading.Event()
        failure=[]
        def hold(*args):
            began.set()
            if not resume.wait(10):
                raise AssertionError('test did not release replay')
            return self.result,self.contents
        def issue():
            try:
                p.publish(self.store,'test',1,self.out)
            except Exception as e:
                failure.append(str(e))
        with patch.object(p,'rerun',side_effect=hold):
            t=threading.Thread(target=issue)
            t.start()
            try:
                self.assertTrue(began.wait(5))
                self.assertEqual(self.cli('invalidate',self.store,'test',1).returncode,0)
            finally:
                resume.set()
                t.join(10)
        self.assertEqual(failure,['candidate superseded during rerun'])
        self.assert_empty()

    def test_pack_failure(self):
        self.register()
        with patch.object(p,'rerun',return_value=(self.result,self.contents)), \
             patch.object(p,'pack',side_effect=OSError('injected ZIP write failure')):
            with self.assertRaisesRegex(OSError,'ZIP write'):
                p.publish(self.store,'test',1,self.out)
        self.assert_empty()

    def test_output_exists(self):
        self.register()
        self.out.write_bytes(b'pre-existing')
        with self.assertRaisesRegex(ValueError,'output already exists'):
            p.publish(self.store,'test',1,self.out)
        self.assertEqual(self.out.read_bytes(), b'pre-existing')

    def test_unregistered_archive(self):
        self.out.write_bytes(p.pack(self.contents))
        v=self.cli('verify',self.out,self.store)
        self.assertEqual(v.returncode,1)
        self.assertIn('not registered',json.loads(v.stdout)['reason'])

    def test_historical_restore_after_invalidation(self):
        self.register()
        with patch.object(p,'rerun',return_value=(self.result,self.contents)):
            publication = p.publish(self.store,'test',1,self.out)
        self.assertEqual(publication['status'],'published')
        found,_ = p.verify(self.store,self.out)
        self.assertEqual(found['sha256'], publication['sha256'])
        self.assertEqual(self.cli('invalidate',self.store,'test',1).returncode,0)
        v = self.cli('verify',self.out,self.store)
        self.assertIn('stale version',json.loads(v.stdout)['reason'])
        restored = self.base/'restored'
        self.assertEqual(p.restore(self.store,self.out,restored)['files'],self.result['sourceFiles'])
        with self.assertRaises(FileExistsError):
            p.restore(self.store,self.out,restored)

    def test_drifted_rule_refuses_current_but_allows_restore(self):
        self.register()
        with patch.object(p,'rerun',return_value=(self.result,self.contents)):
            p.publish(self.store,'test',1,self.out)
        altered = ROOT/'davinci-engine/scripts/lib/inspect.js'
        original_read = Path.read_bytes

        def drift(path):
            return original_read(path) + (b'\n' if path == altered else b'')

        with patch.object(Path,'read_bytes',drift):
            with self.assertRaisesRegex(ValueError, 'missing or changed trusted tool: davinci-engine/scripts/lib/inspect.js'):
                p.verify(self.store,self.out)
            self.assertEqual(
                p.restore(self.store,self.out,self.base/'historical')['files'],
                self.result['sourceFiles'],
            )

    def test_partial_restore_is_removed_and_existing_directory_preserved(self):
        self.register()
        with patch.object(p,'rerun',return_value=(self.result,self.contents)):
            p.publish(self.store,'test',1,self.out)
        target = self.base/'failed-restore'

        def fail_write(path, _):
            (path/'index.html').write_bytes(b'partial')
            raise OSError('injected restore write failure')

        with patch.object(p.delivery,'_write',side_effect=fail_write):
            with self.assertRaisesRegex(OSError,'restore write failure'):
                p.restore(self.store,self.out,target)
            self.assertFalse(target.exists())
            target.mkdir()
            (target/'existing.txt').write_bytes(b'preserve')
            with self.assertRaises(FileExistsError):
                p.restore(self.store,self.out,target)
            self.assertEqual(p.delivery._tree(target), {'existing.txt':b'preserve'})

    def test_concurrent_publish_one_issue(self):
        self.register()
        barrier=threading.Barrier(2,timeout=10)
        outcomes=[]
        second=self.base/'second.zip'
        def check(*args):
            barrier.wait()
            return self.result,self.contents
        def issue(target):
            try:
                outcomes.append(p.publish(self.store,'test',1,target)['status'])
            except ValueError as e:
                outcomes.append(str(e))
        with patch.object(p,'rerun',side_effect=check):
            threads=[threading.Thread(target=issue,args=(path,)) for path in (self.out,second)]
            for t in threads:t.start()
            for t in threads:t.join(15)
        self.assertCountEqual(outcomes,['published','version already issued'])
        self.assertEqual(sum(target.exists() for target in (self.out,second)),1)

    def test_dependency_rejection(self):
        src={k.removeprefix('source/'):v for k,v in self.contents.items() if k.startswith('source/')}
        self.assertEqual(len(dependencies(src)['local']),2)
        with self.assertRaisesRegex(ValueError,'four-file'):
            dependencies({**src,'extra.png':b'new resource'})
        with self.assertRaisesRegex(ValueError,'unverified'):
            dependencies({**src,'index.html':src['index.html'] + b'<img src="unknown.png">'})

    def test_replaced_evidence(self):
        copy_path=self.base/'tampered'
        shutil.copytree(REC,copy_path)
        report=copy_path/'evidence/audit/report.md'
        report.write_text('not an audit report')
        result=self.cli('advance',self.store,'test',0,copy_path)
        self.assertEqual(result.returncode,1)
        self.assertIn('digest mismatch',json.loads(result.stdout)['reason'])
        self.assert_empty()


if __name__=='__main__':
    old = os.umask(0o077)
    try:
        unittest.main(verbosity=2)
    finally:
        os.umask(old)
