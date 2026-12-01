import unittest
from types import SimpleNamespace
from taskrun_modes import confirmed_run, operation_identity


class TaskRunModesTest(unittest.TestCase):
    def test_identity(self):
        self.assertEqual(operation_identity("op1"), {"taskRunId": "task-run-op1", "requestId": "request-op1"})
        for value in (None, "", "a/b", "x" * 81):
            with self.assertRaisesRegex(ValueError, "INVALID_TASKRUN_OPERATION_ID"):
                operation_identity(value)

    def test_admission(self):
        run = {"taskRunId": "task-run-op1", "mode": "COMPOUND", "status": "ADMITTED"}
        self.assertEqual(confirmed_run(SimpleNamespace(status=201, body={"taskRun": run}), run["taskRunId"], 201), run)
        for status, body in (
            (200, {"taskRun": run}),
            (201, {"taskRun": run, "proposalOnly": True}),
            (201, {"taskRun": {**run, "taskRunId": "other"}}),
            (201, {"taskRun": {**run, "mode": "AUTO"}}),
            (403, {"taskRun": run}),
            (201, {}),
        ):
            with self.assertRaisesRegex(RuntimeError, "ADMISSION_NOT_CONFIRMED"):
                confirmed_run(SimpleNamespace(status=status, body=body), run["taskRunId"], 201)

    def test_persisted_failure_is_not_success(self):
        run = {"taskRunId": "task-run-op1", "mode": "COMPOUND", "status": "FAILED"}
        self.assertEqual(confirmed_run(SimpleNamespace(status=200, body={"taskRun": run}), run["taskRunId"], 200)["status"], "FAILED")
        with self.assertRaisesRegex(RuntimeError, "READBACK_NOT_CONFIRMED"):
            confirmed_run(SimpleNamespace(status=404, body={}), run["taskRunId"], 200)
