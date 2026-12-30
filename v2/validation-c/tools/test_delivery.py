"""In-memory-sized synthetic inputs for the gate, never production evidence."""
import hashlib
import json
import os
from pathlib import Path
import struct
import tempfile
import unittest
from unittest.mock import patch
import zipfile
import zlib

import delivery


def png(n):
    def chunk(tag, data):
        return (struct.pack(">I", len(data)) + tag + data
                + struct.pack(">I", zlib.crc32(tag + data)))
    return (b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 0, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(bytes([0, n]))) + chunk(b"IEND", b""))


def hashes(root):
    return {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in root.rglob("*") if p.is_file()}


class Delivery(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.live, self.vault, self.evidence, self.target = [
            self.home / name for name in ("live", "vault", "evidence", "out.zip")]
        for name in ("index.html", "DESIGN.md", "design/tokens.css", "nested/图片.bin", "app.js"):
            f = self.live / name
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_bytes(b"fixture:" + name.encode())
        self.snap = delivery.freeze(self.live, self.vault, "fixture-1")
        self.args = (self.snap, self.live, self.evidence)
        self.manifest = json.loads((self.snap / "manifest.json").read_bytes())
        (self.evidence / "screens").mkdir(parents=True)
        (self.evidence / "report.md").write_text("unit test only")
        self.shots = [f"screens/{i}.png" for i in range(6)]
        for i, name in enumerate(self.shots):
            (self.evidence / name).write_bytes(png(i))
        self.result = self.evidence / "result.json"
        self.write_result()

    def write_result(self, **changes):
        files = hashes(self.evidence)
        files.pop("result.json", None)
        result = dict(run=self.manifest["run"], digest=self.manifest["digest"],
                      tests=dict(status="passed", assertions=1),
                      audit=dict(status="passed", errors=0), status="passed",
                      screenshots=self.shots, files=files)
        result.update(changes)
        self.result.write_text(json.dumps(result))

    def refused(self):
        with self.assertRaises((ValueError, OSError)):
            delivery.export(*self.args, self.target)
        self.assertFalse(self.target.exists())

    def test_package_reopen_restore_old_revision(self):
        self.assertEqual(delivery.verify(*self.args), self.manifest)
        before = hashes(self.live)
        delivery.export(*self.args, self.target)
        expanded = self.home / "unpacked"
        with zipfile.ZipFile(self.target) as z:
            self.assertIsNone(z.testzip())
            z.extractall(expanded)
        self.assertEqual(hashes(expanded / "source"), before)
        self.assertEqual(hashes(expanded / "evidence"), hashes(self.evidence))
        self.assertEqual(json.loads((expanded / "manifest.json").read_bytes()), self.manifest)
        (self.live / "app.js").write_text("second edit")
        new = delivery.freeze(self.live, self.vault, "fixture-2")
        self.assertNotEqual(self.snap, new)
        restored = self.home / "restored"
        delivery.restore(self.snap, restored)
        self.assertEqual(hashes(restored), before)
        delivery.verify(self.snap, restored, expanded / "evidence")
        with self.assertRaises(FileExistsError):
            delivery.restore(self.snap, self.live)
        self.assertEqual((self.live / "app.js").read_text(), "second edit")

    def test_same_source_different_run_late_report(self):
        newer = delivery.freeze(self.live, self.vault, "fixture-2")
        self.args = (newer, self.live, self.evidence)
        self.refused()

    def test_reject_stale_or_missing_source(self):
        f = self.live / "design/tokens.css"
        f.write_text("modified")
        self.refused()
        f.unlink()
        self.refused()
        with self.assertRaises(ValueError):
            delivery.freeze(self.live, self.vault, "fixture-2")

    def test_corrupted_snapshot(self):
        f = self.snap / "source/app.js"
        f.chmod(0o600)
        f.write_text("corrupt")
        self.refused()
        with self.assertRaises(ValueError):
            delivery.restore(self.snap, self.home / "restored")
        self.assertFalse((self.home / "restored").exists())

    def test_invalid_decisions(self):
        for changes in [
            {"run": "late"}, {"digest": "late"}, {"status": "failed"},
            {"tests": None}, {"tests": {"status": "skipped", "assertions": 1}},
            {"tests": {"status": "passed", "assertions": 0}},
            {"tests": {"status": "passed", "assertions": True}},
            {"audit": {"status": "passed", "errors": 1}},
            {"audit": {"status": "skipped", "errors": 0}},
            {"audit": {"status": "passed", "errors": False}},
            {"screenshots": self.shots[:-1]}, {"screenshots": self.shots[:1] * 6},
            {"screenshots": [*self.shots[:5], "../bad.png"]}, {"files": {}},
        ]:
            with self.subTest(changes=changes):
                self.write_result(**changes)
                self.refused()
        self.result.write_text('{"status":"failed","status":"passed"}')
        self.refused()
        self.result.unlink()
        self.refused()

    def test_detect_evidence_changes(self):
        report = self.evidence / "report.md"
        report.write_text("forged")
        self.refused()
        report.unlink()
        self.write_result()
        self.refused()
        report.write_text("fixture")
        self.write_result()
        extra = self.evidence / "extra"
        extra.write_text("extra")
        self.refused()
        extra.unlink()
        shot = self.evidence / self.shots[0]
        shot.write_bytes(shot.read_bytes()[:-1])
        self.write_result()
        self.refused()

    def test_forbidden_entries(self):
        for name in [".env", "a.key", "id_rsa", "credentials.json", "api-key.txt",
                     "a\\b", "con.txt", "private.txt", "hard", "link", "dirlink"]:
            with self.subTest(name=name):
                entry = self.live / name
                if name == "hard":
                    os.link(self.live / "index.html", entry)
                elif name in ("link", "dirlink"):
                    entry.symlink_to(self.live / ("index.html" if name == "link" else "design"))
                else:
                    entry.write_text("-----BEGIN PRIVATE KEY-----" if name == "private.txt" else "")
                with self.assertRaises((ValueError, OSError)):
                    delivery.freeze(self.live, self.vault, "bad")
                entry.unlink()
        self.assertEqual(list(self.vault.iterdir()), [self.snap])

    def test_failure_no_fallback_or_partial_zip(self):
        with patch.object(zipfile.ZipFile, "writestr", side_effect=OSError("injected write failure")):
            self.refused()
        self.assertEqual(set(self.home.iterdir()), {self.live, self.vault, self.evidence})

    def test_late_change_during_packaging(self):
        original = zipfile.ZipFile.writestr
        def change(z, *args, **kwargs):
            (self.live / "app.js").write_text("third edit")
            return original(z, *args, **kwargs)
        with patch.object(zipfile.ZipFile, "writestr", change):
            self.refused()

    def test_reject_existing_target_and_nested_output(self):
        self.target.write_bytes(b"existing")
        with self.assertRaises(FileExistsError):
            delivery.export(*self.args, self.target)
        self.assertEqual(self.target.read_bytes(), b"existing")
        with self.assertRaises(ValueError):
            delivery.export(*self.args, self.live / "inside.zip")
        with self.assertRaises(ValueError):
            delivery.freeze(self.live, self.live / "vault", "bad")


if __name__ == "__main__":
    unittest.main()
