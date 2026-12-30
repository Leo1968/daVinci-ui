"""Exercise C1 -> C3 using one existing C0 HTML file; no generator/host calls."""
import argparse
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / ('validation-c/evidence/orders-3/cd1866e8-37b2-47a1-bbc0-3da97b195a15/'
               'vault/candidate-6cklbbt8/source/index.html')


def replay(out):
    out = out.resolve()
    out.mkdir(parents=True, exist_ok=False)
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        spec = work / 'request.json'
        spec.write_text(json.dumps({'text': '给客服做 Carbon 订单后台，按号搜索和确认发货，支持暗色。'}))
        contract = work / 'contract'
        subprocess.run(['node', ROOT/'studio/c1/brief.mjs', spec, contract], check=True)
        mapping = json.loads((contract/'mapping.json').read_text())
        source = work / 'source'
        source.mkdir()
        shutil.copytree(contract/'design', source/'design')
        shutil.copyfile(contract/'DESIGN.md', source/'DESIGN.md')
        shutil.copyfile(HTML, source/'index.html')
        cmd = [sys.executable, '-B', ROOT/'studio/c3/execute.py', source, 'orders', '3', out/'c3']
        process = subprocess.run(cmd, check=False)
        result = json.loads((out/'c3/result.json').read_text())
        files = result.get('sourceFiles', {})
        checks = {
            'profile': mapping['profile'] == 'carbon',
            'contractFiles': all(files.get(k) == v for k, v in mapping['files'].items()),
            'html': files.get('index.html') == hashlib.sha256(HTML.read_bytes()).hexdigest(),
            'executor': process.returncode == 0 and result['status'] == 'passed',
        }
        record = {'status': 'passed' if all(checks.values()) else 'failed', 'checks': checks,
                  'candidate': result.get('digest'), 'run': result['run'],
                  'assertions': result.get('assertions'), 'reason': result.get('reason'),
                  'scope': 'C1 Carbon + C0 orders-3 HTML -> C3, no generation or C6 invocation'}
        (out/'replay.json').write_text(json.dumps(record, indent=2)+'\n')
        print(json.dumps(record))
        return 0 if all(checks.values()) else 1


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='new directory for evidence')
    sys.exit(replay(parser.parse_args().output))
