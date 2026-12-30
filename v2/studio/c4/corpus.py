"""Run the recorded order repair and nine controlled faults against trusted C3."""

from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time

from cases import FIXTURES, KIND, NEGATIVE, REVISIONS, propose, synthesize, unchanged_behavior
from repair import Check, bounded_repair, save

ROOT = Path(__file__).resolve().parents[2]
INTAKE = ROOT / "validation-c/release/c4-intake/baseline.json"
C3 = ROOT / "studio/c3/execute.py"
FILES = ("index.html", "DESIGN.md", "design/base.css", "design/tokens.css")
REQUIRED = {"freeze", "tokens", "lint", "access", "behavior", "audit", "verify"}
LIVE = "live-orders-breakpoints"


def read(path):
    return json.loads(path.read_bytes())


def hash_file(path):
    if not path.is_file() or path != path.resolve():
        raise ValueError(f"Missing or linked evidence {path}")
    return sha256(path.read_bytes()).hexdigest()


def intake():
    baseline = read(INTAKE)
    if len(baseline["sha256"]) != 14:
        raise ValueError("Incomplete evidence manifest")
    for name, expected in baseline["sha256"].items():
        file = ROOT / name
        if not file.resolve().is_relative_to(ROOT) or hash_file(file) != expected:
            raise ValueError(f"Source evidence changed {name}")
    source = ROOT / baseline["source"]
    record = read(source.parent.parent.parent / "result.json")
    manifest = read(source.parent / "manifest.json")
    if record["digest"] != baseline["c3"]["digest"] or record["run"] != baseline["c3"]["run"]:
        raise ValueError("C3 intake identity differs")
    if manifest["digest"] != record["digest"] or manifest["files"] != record["sourceFiles"]:
        raise ValueError("C3 manifest differs")
    return baseline, record


def label(path):
    return os.path.relpath(path, ROOT)


def failure_root(output, result):
    stage, = (name for name, row in result["checks"].items() if row["status"] == "failed")
    if stage == "lint":
        log = output / "evidence/lint/lint.log"
        text = log.read_text() if log.exists() else ""
        signals = {"breakpoint": "Breakpoint ", "scale": "is off the scale",
                   "token": "is not defined", "color": "Hard-coded color"}
        kinds = sorted(kind for kind, phrase in signals.items() if phrase in text)
        return "lint:" + ("+".join(kinds) or "unclassified")
    if stage == "audit":
        report_file = output / "evidence/audit/report.json"
        if report_file.is_file():
            items = read(report_file)["findings"]
            mobile_header = r"^tr > th[^「]*「(?:客户|商品|订单金额|发货状态|操作)」"
            if items and all(row["viewport"] == "phone" and row["rule"] in {"overlap", "spill"}
                             and re.match(mobile_header, row["el"]) for row in items):
                return "audit:mobile-table-header"
    return stage


def gate(html, case, assets, folder, check_stop):
    candidate = folder / "candidate"
    (candidate / "design").mkdir(parents=True)
    (candidate / "index.html").write_text(html, encoding="utf-8")
    for name, content in assets.items():
        (candidate / name).write_bytes(content)
    output = folder / "c3"
    result_file = output / "result.json"
    with (folder / "c3.stdout").open("xb") as log, (folder / "c3.stderr").open("xb") as errs:
        with subprocess.Popen([sys.executable, "-B", C3, candidate, KIND,
                               REVISIONS.get(case, "2"), output], cwd=ROOT,
                              stdin=subprocess.DEVNULL, stdout=log, stderr=errs) as child:
            while child.poll() is None:
                try:
                    check_stop()
                except BaseException:
                    child.terminate()
                    child.wait()  # C3 stops the active child check when it handles SIGTERM.
                    raise
                time.sleep(0.15)
    if not result_file.is_file():
        return Check("incomplete", "", label(folder / "c3.stderr"))
    result = read(result_file)
    if result.get("sourceFiles") != {name: hash_file(candidate / name) for name in FILES}:
        return Check("incomplete", "", label(result_file))
    if child.returncode == 0 and result["status"] == "passed":
        phases = result["checks"]
        if (set(phases) == REQUIRED and all(row.get("status") == "passed" for row in phases.values())
                and result.get("assertions", 0) > 0 and len(result.get("screenshots", [])) == 6):
            return Check("passed", "", label(result_file))
    if child.returncode == 1 and result.get("status") == "failed":
        return Check("failed", failure_root(output, result), label(result_file))
    return Check("incomplete", "", label(result_file))


def baseline_orders():
    candidates = ROOT / "validation-c/evidence/orders-2"
    verified, = candidates.glob("*/verified.json")
    manifest, = verified.parent.glob("vault/*/manifest.json")
    info = read(manifest)
    source = manifest.parent / "source"
    if (read(verified)["digest"] != info["digest"]
            or {name: hash_file(source / name) for name in FILES} != info["files"]):
        raise ValueError("Synthetic seed reference differs")
    return source


def run_case(case, dest, baseline, record, cancel_file):
    dest.mkdir()
    live = case == LIVE
    source = ROOT / baseline["source"] if live else baseline_orders()
    hashes = {name: hash_file(source / name) for name in FILES}
    original = (source / "index.html").read_text(encoding="utf-8")
    assets = {name: (source / name).read_bytes() for name in FILES[1:]}
    html = original if live else synthesize(case, original)

    def stop():
        return bool(cancel_file and cancel_file.exists())

    def current():
        return all(hash_file(source / name) == digest for name, digest in hashes.items())

    if live:
        if record["checks"]["lint"]["status"] != "failed" or record["sourceFiles"] != hashes:
            raise ValueError("C3 rejection does not bind the source")
        initial = Check("failed", "lint:breakpoint", label(source.parent.parent.parent / "result.json"))
    else:
        first = dest / "fault"
        first.mkdir()
        initial = gate(html, case, assets, first, lambda: None)
        expected = {"access", "behavior"} if case == NEGATIVE else {
            "lint:scale", "lint:token", "lint:color"}
        if initial.status != "failed" or initial.root_cause not in expected:
            raise RuntimeError(f"Unexpected C3 fault: {case}, {initial}")

    outcome = bounded_repair(
        html, initial, dest / "repair",
        lambda page, cause, strategy: propose(case, page, cause, strategy),
        lambda page, folder, check_stop: gate(page, case, assets, folder, check_stop),
        lambda cause, strategy: 0, cancelled=stop, current=current,
    )
    if not current():
        raise RuntimeError(f"Original source changed: {case}")
    if outcome["status"] == "repaired":
        repaired = ROOT / outcome["lastCheck"]["report"]
        result = read(repaired)
        vault = repaired.parent / result["candidate"] / "source"
        if not unchanged_behavior(html, (vault / "index.html").read_text(encoding="utf-8")):
            raise RuntimeError(f"Repair changed content or behavior: {case}")
        for asset, value in assets.items():
            if (vault / asset).read_bytes() != value:
                raise RuntimeError(f"Repair changed a design asset: {case}")
    print(f"{case}: {outcome['status']} after {len(outcome['rounds'])} round(s)", flush=True)
    return dict(id=case, kind="recorded" if live else "synthetic", status=outcome["status"],
                rounds=len(outcome["rounds"]), c3Report=outcome["lastCheck"]["report"],
                repairReport=label(dest / "repair/summary.json"))


def corpus(path, jobs, cancel_file):
    baseline, record = intake()
    path.mkdir(parents=True, exist_ok=False)
    names = [LIVE, *FIXTURES, NEGATIVE]
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        cases = list(pool.map(lambda case: run_case(case, path / case, baseline, record, cancel_file),
                              names))
    intake()
    repaired = sum(row["status"] == "repaired" for row in cases)
    passed = len(cases) == 10 and repaired >= 7 and cases[0]["status"] == "repaired"
    save(path / "corpus.json", dict(status="passed" if passed else "failed",
                                   cases=len(cases), repaired=repaired,
                                   originalHashes=14, results=cases))
    print(f"{repaired}/{len(cases)} repaired; 14/14 original evidence files unchanged")
    return 0 if passed else 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--jobs", type=int, choices=range(1, 5), default=2)
    parser.add_argument("--cancel-file", type=Path)
    args = parser.parse_args()
    sys.exit(corpus(args.out.resolve(), args.jobs, args.cancel_file))
