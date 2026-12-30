"""C4 control-flow regressions. The browser corpus lives in corpus.py."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from cases import propose, unchanged_behavior
from corpus import ROOT, intake
from repair import Check, Edit, bounded_repair, sha

BAD = Check("failed", "lint:breakpoint", "original-result.json")
PASSED = Check("passed", "", "trusted-result.json")


class BoundedRepairTests(unittest.TestCase):
    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.out = Path(self.temp.name) / "repair"

    def execute(self, change=lambda value, *_: Edit(value + "!"),
                verify=lambda *_: PASSED, quote=lambda *_: 0, initial=BAD, **config):
        result = bounded_repair("original", initial, self.out, change, verify, quote, **config)
        self.assertEqual(json.loads((self.out / "summary.json").read_bytes()), result)
        self.assertFalse(result["exportApproved"])
        return result

    def test_repairs_only_after_verification(self):
        result = self.execute()
        self.assertEqual((result["status"], len(result["rounds"])), ("repaired", 1))
        self.assertEqual(result["lastCheck"]["report"], "trusted-result.json")
        self.assertEqual(result["rounds"][0]["candidateSha256"], sha("original!"))
        self.assertTrue((self.out / "round-01/request.json").is_file())
        self.assertTrue((self.out / "round-01/round.json").is_file())

    def test_two_same_root_attempts_switch_strategy_and_stop_after_five(self):
        result = self.execute(verify=lambda *_: BAD)
        self.assertEqual(result["status"], "round_limit")
        self.assertEqual([row["strategy"] for row in result["rounds"]],
                         ["primary", "primary", "fallback", "fallback", "fallback"])
        self.assertEqual(len(list(self.out.glob("round-*"))), 5)

    def test_different_root_resets_consecutive_attempt_count(self):
        alternate = Check("failed", "audit", "alternate-result.json")
        outcomes = iter((BAD, alternate, BAD, BAD, PASSED))
        result = self.execute(verify=lambda *_: next(outcomes))
        self.assertEqual([row["strategy"] for row in result["rounds"]], ["primary"] * 5)

    def test_cancel_during_check(self):
        cancel = [False]

        def verify(value, folder, check_stop):
            cancel[0] = True
            check_stop()
            self.fail("check must stop immediately")

        result = self.execute(verify=verify, cancelled=lambda: cancel[0])
        self.assertEqual(result["status"], "cancelled")
        self.assertEqual([entry["status"] for entry in result["rounds"]], ["cancelled"])

    def test_supersession_after_proposal(self):
        latest = [True]

        def change(value, *_):
            latest[0] = False
            return Edit(value + "!")

        result = self.execute(change=change, current=lambda: latest[0],
                              verify=lambda *_: self.fail("superseded candidate was checked"))
        self.assertEqual(result["status"], "superseded")
        self.assertEqual(result["finalHtmlSha256"], sha("original"))

    def test_budget_checked_before_paid_proposal(self):
        result = self.execute(quote=lambda *_: 1, max_cost_micros=0,
                              change=lambda *_: self.fail("proposal exceeded budget"))
        self.assertEqual((result["status"], result["rounds"]), ("budget_exhausted", []))

    def test_unknown_cost_blocks_verification(self):
        result = self.execute(change=lambda value, *_: Edit(value + "!", cost_micros=None),
                              verify=lambda *_: self.fail("unverified cost proceeded"))
        self.assertEqual(result["status"], "budget_exhausted")
        self.assertIsNone(result["spentMicros"])
        self.assertEqual(result["rounds"][0]["status"], "unverified_cost")

    def test_style_advice_alone_does_not_trigger_a_change(self):
        result = self.execute(initial=Check("style_only", "", "style.json"),
                              change=lambda *_: self.fail("style advice started a repair"))
        self.assertEqual((result["status"], result["rounds"]), ("no_repair", []))

    def test_style_only_result_cannot_clear_a_mechanical_failure(self):
        result = self.execute(verify=lambda *_: Check("style_only", "", "style.json"))
        self.assertEqual(result["status"], "evidence_incomplete")

    def test_real_order_adapters_only_edit_style(self):
        baseline, _ = intake()
        page = (ROOT / baseline["source"] / "index.html").read_text(encoding="utf-8")
        first = propose("live-orders-breakpoints", page, "lint:breakpoint", "primary").content
        final = propose("live-orders-breakpoints", first, "audit:mobile-table-header",
                        "primary").content
        self.assertNotEqual(page, first)
        self.assertNotEqual(first, final)
        self.assertTrue(unchanged_behavior(page, final))
        self.assertNotIn("max-width: 52em", final)
        self.assertNotIn("max-width: 44em", final)


if __name__ == "__main__":
    unittest.main(verbosity=2)
