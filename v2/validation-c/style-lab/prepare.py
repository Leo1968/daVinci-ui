"""Materialize the signed-off C sources and the unchanged original failure fixture."""
import os, json, hashlib, shutil
from pathlib import Path as P
lab=P(__file__).resolve().parent
t=P(os.environ['T'])
for key,prefix in zip('orders-a orders-b orders-c dashboard-a dashboard-b landing-a landing-b'.split(),
                      'orders-1/78 orders-2/86 orders-3/cd dashboard-1/ab dashboard-1/18 landing-1/bc landing-1/d0'.split()):
    src,=(lab.parent/'evidence').glob(prefix+'*/vault/*/source')
    target=t/'cases'/key
    if not target.exists(): shutil.copytree(src,target)
    for file,digest in json.loads((src.parent/'manifest.json').read_text())['files'].items():
        assert hashlib.sha256((target/file).read_bytes()).hexdigest()==digest
if not (t/'control').exists(): shutil.copytree(lab/'control',t/'control')
for file in (lab/'control').rglob('*'):
    if file.is_file():assert (t/'control'/file.relative_to(lab/'control')).read_bytes()==file.read_bytes()
