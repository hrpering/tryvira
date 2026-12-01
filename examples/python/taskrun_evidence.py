"""Read an existing authorized TaskRun without routing or admitting new work."""
from __future__ import annotations

import json
import os
import sys
from collections.abc import Mapping

MODES = {"SINGLE", "STRATEGY", "COMPOUND", "HYBRID"}
STATUSES = {"PLANNED", "ADMITTED", "RUNNING", "WAITING_USER", "WAITING_HOST",
            "WAITING_APPROVAL", "PARTIAL", "COMPLETED", "FAILED", "BLOCKED", "CANCELLED"}


def summarize_evidence(body, task_run_id):
    evidence = body.get("evidence") if isinstance(body, Mapping) else None
    if (not isinstance(evidence, Mapping) or evidence.get("taskRunId") != task_run_id
            or not isinstance(evidence.get("children"), list)):
        raise ValueError("TASKRUN_EVIDENCE_IDENTITY_OR_SHAPE_INVALID")
    if evidence.get("mode") not in MODES or evidence.get("status") not in STATUSES:
        raise ValueError("TASKRUN_EVIDENCE_STATE_INVALID")
    preview = evidence.get("commercialUsagePreview")
    ledger = evidence.get("compoundTerminalLedger")
    preview_status = preview.get("status") if isinstance(preview, Mapping) else None
    ledger_status = ledger.get("status") if isinstance(ledger, Mapping) else None
    manifest_status = ledger.get("manifestStatus") if isinstance(ledger, Mapping) else None
    version = evidence.get("stateVersion")
    return {
        "taskRunId": task_run_id,
        "mode": evidence["mode"],
        "status": evidence["status"],
        "stateVersion": version if type(version) is int and 0 <= version <= 9007199254740991 else None,
        "childCount": len(evidence["children"]),
        "commercialUsagePreview": preview_status if preview_status in {"SHADOW_NOT_BILLABLE", "SHADOW_UNAVAILABLE"} else None,
        "compoundTerminalLedger": ledger_status if ledger_status in {"RECONCILIATION_REQUIRED", "COMMITTED", "TERMINAL_RECONCILED"} else None,
        "manifestStatus": manifest_status if manifest_status in {"NOT_RECONCILED", "LEGACY_UNBOUND", "VERIFIED"} else None,
        "verifiedFinalAnswer": "not established",
    }


def read_evidence(client, task_run_id):
    if not isinstance(task_run_id, str) or not task_run_id.strip():
        raise ValueError("TASKRUN_ID_REQUIRED")
    method = getattr(client, "get_task_run_evidence", None)
    if not callable(method):
        raise RuntimeError("INSTALLED_SDK_EVIDENCE_UNAVAILABLE")
    response = method(task_run_id)
    if getattr(response, "status", None) != 200:
        raise RuntimeError("TASKRUN_EVIDENCE_READ_FAILED")
    return summarize_evidence(response.body, task_run_id)


def main():
    task_run_id = os.environ.get("VIRA_TASK_RUN_ID", "").strip()
    api_url, api_key = os.environ.get("VIRA_API_URL"), os.environ.get("VIRA_API_KEY")
    if not task_run_id or not api_url or not api_key:
        raise RuntimeError("VIRA_TASK_RUN_ID, VIRA_API_URL and VIRA_API_KEY are required")
    from vira import ViraClient
    with ViraClient(api_url, api_key=api_key) as client:
        print(json.dumps(read_evidence(client, task_run_id), indent=2))


if __name__ == "__main__":
    try:
        main()
    except Exception:
        print("VIRA_TASKRUN_EVIDENCE_UNAVAILABLE_OR_DENIED; inspect installed SDK, credential scope and run identity", file=sys.stderr)
        raise SystemExit(1)
