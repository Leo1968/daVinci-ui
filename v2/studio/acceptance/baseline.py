"""Check the nine authoritative files and bind the candidate code to an evidence batch."""
import argparse
import hashlib
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[2]
ARCHIVE = ROOT / 'Davinci-V2.0-C方案正式修订版与验收证据.zip'


def snapshot():
    docs = sorted((ROOT/'docs').glob('0[1-9]-*.md'))
    if [p.name[:2] for p in docs] != [f'{i:02d}' for i in range(1, 10)]:
        raise ValueError('Expected exactly one formal root document per ID')
    with zipfile.ZipFile(ARCHIVE) as archive:
        for doc in docs:
            if doc.read_bytes() != archive.read(doc.relative_to(ROOT).as_posix()):
                raise ValueError(f'Document differs from formal archive: {doc.name}')
    candidates = docs + [
        p for area in ('c1', 'c3', 'c6', 'acceptance')
        for p in (ROOT/'studio'/area).iterdir()
        if p.is_file() and p.suffix in {'.py', '.mjs', '.cjs', '.html', '.txt', '.sha256'}
    ]
    return {p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(candidates)}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--freeze', type=Path)
    group.add_argument('--check', type=Path)
    args = parser.parse_args()
    hashes = snapshot()
    if args.freeze:
        with args.freeze.open('x') as dest:
            json.dump(hashes, dest, indent=2, ensure_ascii=False)
            dest.write('\n')
        print(f'Frozen: {len(hashes)} files')
    else:
        previous = json.loads(args.check.read_bytes())
        changed = [name for name in hashes.keys() | previous.keys()
                   if hashes.get(name) != previous.get(name)]
        if changed:
            raise SystemExit('Changed since acceptance: ' + ', '.join(sorted(changed)))
        print(f'Unchanged: {len(hashes)} files; 9 formal documents match archive')
