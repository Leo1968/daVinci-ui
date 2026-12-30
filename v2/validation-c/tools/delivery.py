"""Local static-site delivery gate. The verifier, its evidence store and vault
must be outside the agent's write scope. Digests detect changes, not authorship.
All source and report files are captured in memory for this single-page pilot.
"""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import tempfile
import unicodedata
import zipfile
import zlib


_SENSITIVE = re.compile(
    r"(^|[._-])(secrets?|credentials?|passwords?|api[-_]?keys?|private[-_]?keys?"
    r"|access[-_]?tokens?|id_(rsa|ed25519|ecdsa)|auth)([._-]|$)"
    r"|\.(key|pem|p12|pfx|jks|kdbx|keystore|env)$", re.I
)


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _name(name):
    normalized = unicodedata.normalize("NFKC", name).casefold()
    _require(normalized and not normalized.startswith((".", " "))
             and not normalized.endswith((".", " "))
             and not re.search(r'[\x00-\x1f\x7f<>:"/\\|?*]', normalized)
             and not re.match(r"^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)", normalized)
             and not _SENSITIVE.search(normalized), f"unsafe entry: {name!r}")
    return normalized


def _tree(root: Path) -> dict[str, bytes]:
    """Read regular, single-link files only. Never follow a link in the tree."""
    def read_dir(fd, prefix=""):
        seen = set()
        for name in sorted(os.listdir(fd)):
            key = _name(name)
            _require(key not in seen, f"ambiguous path: {prefix}{name}")
            seen.add(key)
            rel = prefix + name
            item = os.stat(name, dir_fd=fd, follow_symlinks=False)
            directory = stat.S_ISDIR(item.st_mode)
            _require(directory or (stat.S_ISREG(item.st_mode) and item.st_nlink == 1),
                     f"link or special file: {rel}")
            flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
            child = os.open(name, flags | (os.O_DIRECTORY if directory else 0), dir_fd=fd)
            try:
                _require(os.path.samestat(item, os.fstat(child)), f"replaced entry: {rel}")
                if directory:
                    read_dir(child, rel + "/")
                else:
                    with os.fdopen(child, "rb", closefd=False) as stream:
                        data = stream.read()
                    _require(not re.search(rb"-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----", data),
                             f"private key in {rel}")
                    files[rel] = data
            finally:
                os.close(child)

    files = {}
    top = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        read_dir(top)
    finally:
        os.close(top)
    _require(files, f"empty tree: {root}")
    return files


def _hashes(files):
    return {name: hashlib.sha256(data).hexdigest() for name, data in files.items()}


def _json(data):
    return json.dumps(data, sort_keys=True, separators=(",", ":")).encode()


def _load(blob):
    def unique(pairs):
        result = dict(pairs)
        _require(len(result) == len(pairs), "duplicate JSON key")
        return result
    data = json.loads(blob, object_pairs_hook=unique)
    _require(isinstance(data, dict), "JSON object required")
    return data


def _manifest(run, source):
    _require(type(run) is str and run.strip(), "missing run")
    for required in ("index.html", "DESIGN.md", "design/tokens.css"):
        _require(source.get(required, b"").strip(), f"missing or empty: {required}")
    body = {"run": run, "files": _hashes(source)}
    return {**body, "digest": hashlib.sha256(_json(body)).hexdigest()}


def _write(root, files, readonly=False):
    for rel, data in files.items():
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as stream:
            stream.write(data)
        if readonly:
            path.chmod(0o444)


def _outside(target, *trees):
    dest = target.resolve()
    for tree in trees:
        _require(not dest.is_relative_to(tree.resolve()), "output inside input tree")


def freeze(source: Path, vault: Path, run: str) -> Path:
    _outside(vault, source)
    files = _tree(source)
    manifest = _manifest(run, files)
    vault.mkdir(parents=True, exist_ok=True)
    candidate = Path(tempfile.mkdtemp(prefix="candidate-", dir=vault))
    try:
        _write(candidate / "source", files, readonly=True)
        _require(_tree(source) == files, "source changed during freeze")
        _write(candidate, {"manifest.json": _json(manifest)}, readonly=True)
        _snapshot(candidate)
        return candidate
    except BaseException:
        shutil.rmtree(candidate)
        raise


def _snapshot(candidate):
    files = _tree(candidate)
    _require("manifest.json" in files, "missing manifest")
    manifest = _load(files["manifest.json"])
    source = {k[7:]: v for k, v in files.items() if k.startswith("source/")}
    _require(source and len(source) + 1 == len(files), "unexpected snapshot contents")
    _require(manifest == _manifest(manifest.get("run"), source), "corrupt snapshot")
    return manifest, source, files


def _png(data):
    """Check PNG structure, lengths and checksums; visual review is separate."""
    _require(data.startswith(b"\x89PNG\r\n\x1a\n"), "invalid PNG")
    offset, pixels = 8, False
    while offset + 12 <= len(data):
        size = int.from_bytes(data[offset:offset + 4], "big")
        end = offset + size + 12
        tag = data[offset + 4:offset + 8]
        _require(end <= len(data) and
                 zlib.crc32(data[offset + 4:end - 4]) == int.from_bytes(data[end - 4:end], "big"),
                 "corrupt PNG chunk")
        if offset == 8:
            _require(tag == b"IHDR" and size == 13
                     and int.from_bytes(data[16:20], "big") and int.from_bytes(data[20:24], "big"),
                     "invalid PNG header")
        pixels |= tag == b"IDAT" and size > 0
        if tag == b"IEND":
            _require(end == len(data) and size == 0 and pixels, "incomplete PNG")
            return
        offset = end
    raise ValueError("incomplete PNG")


def _checked(candidate, live, evidence):
    manifest, source, files = _snapshot(candidate)
    _require(_tree(live) == source, "stale candidate")
    reports = _tree(evidence)
    _require("result.json" in reports and reports.get("report.md", b"").strip(), "missing report")
    result = _load(reports["result.json"])
    _require(all(result.get(k) == manifest[k] for k in ("run", "digest")), "stale evidence")
    _require(result.get("status") == "passed", "decision not passed")
    tests, audit = result.get("tests"), result.get("audit")
    _require(isinstance(tests, dict) and tests.get("status") == "passed"
             and type(tests.get("assertions")) is int and tests["assertions"] > 0, "tests not passed")
    _require(isinstance(audit, dict) and audit.get("status") == "passed"
             and type(audit.get("errors")) is int and audit["errors"] == 0, "audit not passed")
    _require(result.get("files") == _hashes({k: v for k, v in reports.items() if k != "result.json"}),
             "evidence files differ")
    shots = result.get("screenshots")
    _require(isinstance(shots, list) and len(shots) == 6 and
             all(type(k) is str and k.endswith(".png") and k in reports for k in shots)
             and len(set(shots)) == 6, "six PNG paths required")
    for k in shots:
        _png(reports[k])
    return manifest, {**files, **{"evidence/" + k: v for k, v in reports.items()}}


def verify(candidate: Path, live: Path, evidence: Path) -> dict:
    return _checked(candidate, live, evidence)[0]


def export(candidate: Path, live: Path, evidence: Path, target: Path) -> Path:
    _outside(target, candidate, live, evidence)
    _, contents = _checked(candidate, live, evidence)
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as staging:
        tmp = Path(staging) / "package.zip"
        with zipfile.ZipFile(tmp, "x", compression=zipfile.ZIP_DEFLATED) as archive:
            for path, data in contents.items():
                archive.writestr(path, data)
        with zipfile.ZipFile(tmp) as archive:
            _require(archive.namelist() == list(contents) and
                     all(archive.read(k) == v for k, v in contents.items()), "ZIP verification failed")
        _require(_checked(candidate, live, evidence)[1] == contents, "inputs changed during export")
        os.link(tmp, target)  # publish atomically, reject any existing destination
    return target


def restore(candidate: Path, target: Path) -> Path:
    _outside(target, candidate)
    _, source, _ = _snapshot(candidate)
    target.mkdir(parents=True, exist_ok=False)
    try:
        _write(target, source)
        _require(_tree(target) == source, "restored files differ")
        return target
    except BaseException:
        shutil.rmtree(target)
        raise
