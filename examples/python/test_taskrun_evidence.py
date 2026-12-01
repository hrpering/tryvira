import unittest
from types import SimpleNamespace
from taskrun_evidence import read_evidence, summarize_evidence

FIXTURE = {"evidence": {"taskRunId": "run-a", "mode": "COMPOUND", "status": "FAILED",
    "stateVersion": 3, "children": [{"output": "private"}],
    "commercialUsagePreview": {"status": "SHADOW_NOT_BILLABLE"},
    "compoundTerminalLedger": {"status": "TERMINAL_RECONCILED", "manifestStatus": "VERIFIED"}}}


class EvidenceTest(unittest.TestCase):
    def test_safe_existing_run(self):
        calls = []
        def method(*args):
            calls.append(args)
            return SimpleNamespace(status=200, body=FIXTURE)
        summary = read_evidence(SimpleNamespace(get_task_run_evidence=method), "run-a")
        self.assertEqual(calls, [("run-a",)])
        self.assertEqual(summary["status"], "FAILED")
        self.assertEqual(summary["verifiedFinalAnswer"], "not established")
        self.assertEqual(summary["manifestStatus"], "VERIFIED")
        self.assertNotIn("private", str(summary))

    def test_stop(self):
        with self.assertRaisesRegex(RuntimeError, "EVIDENCE_UNAVAILABLE"):
            read_evidence(object(), "run-a")
        with self.assertRaisesRegex(RuntimeError, "READ_FAILED"):
            read_evidence(SimpleNamespace(get_task_run_evidence=lambda _: SimpleNamespace(status=403, body=FIXTURE)), "run-a")
        with self.assertRaisesRegex(ValueError, "IDENTITY_OR_SHAPE_INVALID"):
            summarize_evidence(FIXTURE, "wrong")
