"""Route public Vira TaskRuns without inventing server outcomes.

By default, this script requests a route proposal only; remote routing may consume AI credits. A live customer Vira
account is required for routing. Admission is an explicit opt-in, with a
second assertion that the endpoint belongs to an authorized test scope.

Usage from examples/python after installing tryvira-sdk==0.1.88:
    python taskrun_modes.py AUTO
    python taskrun_modes.py SINGLE
    python taskrun_modes.py STRATEGY
    python taskrun_modes.py COMPOUND
    python taskrun_modes.py HYBRID

Required environment: VIRA_API_URL, VIRA_API_KEY, VIRA_AI_SYSTEM_ID and
VIRA_CONFIRM_BILLABLE_ROUTING=yes (authorized scope/budget).
Optional evidence readback: VIRA_READ_TASKRUN_EVIDENCE=yes.
Admission additionally requires a stable caller-owned VIRA_TASKRUN_OPERATION_ID.
Optional: VIRA_TASKRUN_INPUT, VIRA_TASKRUN_HOST_CAPABILITIES,
          VIRA_TASKRUN_HYBRID_PLAN_JSON, VIRA_CONNECTION_ID.
"""
from __future__ import annotations

import json
import os
import re
import sys
from collections.abc import Mapping
from uuid import uuid4


MODES = {"AUTO", "SINGLE", "STRATEGY", "COMPOUND", "HYBRID"}
STATES = {"PLANNED", "ADMITTED", "RUNNING", "WAITING_USER", "WAITING_HOST", "WAITING_APPROVAL", "PARTIAL", "COMPLETED", "FAILED", "BLOCKED", "CANCELLED"}


def operation_identity(suffix):
    if not isinstance(suffix, str) or not re.fullmatch(r"[A-Za-z0-9._-]{1,80}", suffix):
        raise ValueError("INVALID_TASKRUN_OPERATION_ID")
    return {"taskRunId": "task-run-" + suffix, "requestId": "request-" + suffix}


def confirmed_run(response, task_run_id, expected_status):
    body = body_mapping(response)
    run = body.get("taskRun")
    if (getattr(response, "status", None) != expected_status or body.get("proposalOnly") is True
            or not isinstance(run, Mapping) or run.get("taskRunId") != task_run_id
            or run.get("mode") not in MODES - {"AUTO"} or run.get("status") not in STATES):
        raise RuntimeError("TASKRUN_ADMISSION_NOT_CONFIRMED" if expected_status == 201 else "TASKRUN_READBACK_NOT_CONFIRMED")
    return run


def require(key: str) -> str:
    value = os.environ.get(key, "")
    if not value.strip():
        raise RuntimeError(f"{key} is required")
    return value


def body_mapping(response: object) -> Mapping:
    body = getattr(response, "body", None)
    return body if isinstance(body, Mapping) else {}


def main() -> None:
    mode = (sys.argv[1] if len(sys.argv) > 1 else "AUTO").upper()
    if mode not in MODES:
        raise SystemExit("Usage: python taskrun_modes.py [AUTO|SINGLE|STRATEGY|COMPOUND|HYBRID]")

    api_url = require("VIRA_API_URL")
    api_key = require("VIRA_API_KEY")
    prompt = os.environ.get("VIRA_TASKRUN_INPUT", "Summarize this support incident and note missing evidence")
    request: dict = {"input": prompt, "requestedMode": mode, "aiSystemId": require("VIRA_AI_SYSTEM_ID")}

    if os.environ.get("VIRA_CONNECTION_ID"):
        request["connectionId"] = os.environ["VIRA_CONNECTION_ID"]
    capabilities = [x.strip() for x in os.environ.get("VIRA_TASKRUN_HOST_CAPABILITIES", "").split(",") if x.strip()]
    if capabilities:
        request["hostCapabilities"] = capabilities
    if os.environ.get("VIRA_TASKRUN_HYBRID_PLAN_JSON"):
        plan = json.loads(os.environ["VIRA_TASKRUN_HYBRID_PLAN_JSON"])
        if not isinstance(plan, list) or not plan or any(
            not isinstance(item, dict)
            or not isinstance(item.get("semanticTaskKey"), str)
            or item.get("mode") not in {"SINGLE", "STRATEGY"} for item in plan
        ):
            raise RuntimeError("Hybrid plan must contain registered task keys with SINGLE/STRATEGY child modes")
        request["hybridPlan"] = plan

    if os.environ.get("VIRA_CONFIRM_BILLABLE_ROUTING") != "yes":
        raise RuntimeError("Routing may consume AI credits; set VIRA_CONFIRM_BILLABLE_ROUTING=yes after authorizing scope and budget")
    start_requested = os.environ.get("VIRA_CONFIRM_TASKRUN_START") == "yes"
    if start_requested and os.environ.get("VIRA_CONFIRM_NON_PRODUCTION") != "yes":
        raise RuntimeError("AUTHORIZED_TEST_SCOPE_REQUIRED")
    ids = operation_identity(require("VIRA_TASKRUN_OPERATION_ID") if start_requested else os.environ.get("VIRA_TASKRUN_OPERATION_ID") or str(uuid4()))
    from vira import ViraClient
    with ViraClient(api_url, api_key=api_key) as client:
        response = client.resolve_task_run({**request, "requestId": "route-" + ids["requestId"]})
        if getattr(response, "status", None) != 200:
            raise RuntimeError("TASKRUN_ROUTE_NOT_CONFIRMED")
        raw = body_mapping(response)
        decision = raw.get("route") if isinstance(raw.get("route"), Mapping) else raw

        print(json.dumps({
            "stage": "route_proposal",
            "requestedMode": mode,
            "route": decision.get("route") if isinstance(decision, Mapping) else None,
            "proposedMode": decision.get("mode") if isinstance(decision, Mapping) else None,
            # Do not echo service reasons that may include customer input.
        }, indent=2))

        if os.environ.get("VIRA_CONFIRM_TASKRUN_START") != "yes":
            print("Route-only; no TaskRun admission requested.")
            return

        if not isinstance(decision, Mapping) or decision.get("route") != "ROUTED":
            raise RuntimeError("Vira did not propose a routable task")
        if os.environ.get("VIRA_CONFIRM_NON_PRODUCTION") != "yes":
            raise RuntimeError("Verify an authorized non-production scope and set VIRA_CONFIRM_NON_PRODUCTION=yes")

        request_id = ids["requestId"]
        task_run_id = ids["taskRunId"]
        admission = {
            "requestId": request_id,
            "taskRunId": task_run_id,
            **request,
            "budget": {"maxChildren": 4, "maxCalls": 8},
        }
        if os.environ.get("VIRA_TASKRUN_COMPOUND_PLAN_ID"):
            admission["compoundPlanId"] = os.environ["VIRA_TASKRUN_COMPOUND_PLAN_ID"]
        submitted = client.start_task_run(admission, idempotency_key=f"task-run:start:{request_id}")
        confirmed_run(submitted, task_run_id, 201)
        state = confirmed_run(client.get_task_run(task_run_id), task_run_id, 200)
        print(json.dumps({
            "stage": "admission_and_readback",
            "taskRunId": task_run_id,
            "requestId": getattr(submitted, "request_id", None),
            "persistedStatus": state.get("status"),
            "persistedMode": state.get("mode"),
            "stateVersion": state.get("stateVersion"),
        }, indent=2))

        if os.environ.get("VIRA_READ_TASKRUN_EVIDENCE") == "yes":
            read_evidence = getattr(client, "get_task_run_evidence", None)
            if not callable(read_evidence):
                print("TaskRun evidence unavailable in installed SDK")
            else:
                evidence = read_evidence(task_run_id)
                proof = body_mapping(evidence).get("evidence")
                if getattr(evidence, "status", None) != 200 or not isinstance(proof, Mapping) or proof.get("taskRunId") != task_run_id:
                    raise RuntimeError("TASKRUN_EVIDENCE_NOT_CONFIRMED")
                # Do not log raw customer payloads or infer final verification.
                print(json.dumps({
                    "stage": "evidence_readback",
                    "taskRunId": task_run_id,
                    "evidenceReturned": getattr(evidence, "body", None) is not None,
                    "requestId": getattr(evidence, "request_id", None),
                    "verifiedFinalAnswer": "not established",
                }, indent=2))

        # Do not assume a COMPLETED status; do not invent continuation state.
        # Actual model and external tool execution remain host-authorized.


if __name__ == "__main__":
    try:
        main()
    except Exception:
        print("VIRA_TASKRUN_NOT_CONFIRMED; inspect authorized scope, operation identity and persisted state before retrying", file=sys.stderr)
        raise SystemExit(1)
