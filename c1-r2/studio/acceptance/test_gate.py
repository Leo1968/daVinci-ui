"""Unit-test the decision counter. No human review is created or asserted."""
import csv
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import json

import briefs


class DecisionCounter(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.out = Path(tmp.name)
        (self.out/'candidates').mkdir()
        example = {k: 'unit test only' for k in briefs.fields}
        example.update(profile='carbon', questions=[], defaults=[],revision=2)
        self.data = [dict(id=i+1, text=p, brief=example, files={}) for i, p in enumerate(briefs.prompts)]
        self.frozen = json.dumps(self.data)
        (self.out/'generated.json').write_text(self.frozen)

    def run_count(self, passed, blank=False, heading=None):
        csvfile = self.out/'test.csv'
        with csvfile.open('w', newline='') as f:
            w = csv.writer(f)
            w.writerow(heading or briefs.header)
            for i, x in enumerate(self.data):
                decision = ['通过' if i < passed else '不通过', 'UNIT-TEST', 'synthetic counter input']
                w.writerow([*briefs.review_columns(x), *(['', '', ''] if blank and i == 19 else decision)])
        def replay(dest,revision):
            self.assertEqual(revision,2)
            dest.mkdir()
            (dest/'generated.json').write_text(self.frozen)
        with patch.object(briefs, 'generate', replay):
            briefs.check(self.out, csvfile)

    def test_threshold(self):
        self.run_count(16)
        with self.assertRaises(SystemExit):
            self.run_count(15)

    def test_incomplete(self):
        with self.assertRaisesRegex(SystemExit, 'PENDING'):
            self.run_count(19, blank=True)

    def test_header(self):
        with self.assertRaisesRegex(ValueError, 'columns'):
            self.run_count(20, heading=['unrelated heading'])

    def test_artifact_drift(self):
        (self.out/'candidates/extra').write_text('unexpected candidate data')
        with self.assertRaisesRegex(ValueError, 'artifacts'):
            self.run_count(20)

    def test_stale_review(self):
        self.data[0]['text'] = 'changed after freeze'
        with self.assertRaisesRegex(ValueError, 'Changed row'):
            self.run_count(20)


if __name__ == '__main__':
    unittest.main(verbosity=2)
