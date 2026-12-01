"""Offline check for the installed, published tryvira-sdk contract.

This validates the Python method surface only. No Vira server, API key,
external model, released behavior or tool authorization is simulated.
"""
from __future__ import annotations

import re
from importlib.metadata import version
from pathlib import Path

from vira import ViraClient

requirements_path = Path(__file__).resolve().parents[1] / "examples/frameworks/python_fastapi/requirements.txt"
requirements = requirements_path.read_text(encoding="utf8")
match = re.search(r"^tryvira-sdk==(\S+)$", requirements, re.M)
if not match:
    raise RuntimeError("FastAPI SDK version pin missing")
expected = match.group(1)
actual = version("tryvira-sdk")
if actual != expected:
    raise RuntimeError(f"Installed Python SDK does not match the tested FastAPI example pin: {actual} vs {expected}")

methods = (
    "connect_once",
    "test_connection",
    "observe",
    "evaluate_quality",
    "list_capabilities",
    "create_semantic_task",
    "create_behavior_point",
    "resolve_semantic",
    "resolve_runtime",
    "serve_behavior_projection",
    "import_pack",
    "install_pack",
    "evaluate_pack",
    "approve_pack",
    "release_pack",
    "submit_teach_evidence",
    "resolve_task_run",
    "start_task_run",
    "start_task_run_from_prompt",
    "get_task_run",
    "list_task_run_events",
    "continue_task_run",
    "retry_task_run",
    "cancel_task_run",
    "list_task_runs",
    "get_task_run_evidence",
    "list_compound_task_plans",
    "save_compound_task_plan",
    "get_compound_task_plan",
    "queue_task_run_host_dispatch",
    "resolve_credential_scope",
    "list_organization_units",
    "list_organization_unit_members",
    "list_project_organization_units",
    "list_ai_system_unit_grants",
    "grant_ai_system_unit_access",
    "revoke_ai_system_unit_access",
    "list_organization_billing_admins",
    "set_organization_billing_admin",
    "list_notification_destinations",
    "create_notification_destination",
    "revoke_notification_destination",
    "create_organization_unit",
    "preview_organization_unit_archive",
    "archive_organization_unit",
    "set_organization_unit_member",
    "bind_project_organization_unit",
    "get_ai_credit_wallet",
    "list_ai_credit_budgets",
    "list_ai_usage_receipts",
    "get_ai_usage_summary",
    "reserve_ai_credits",
    "release_ai_credit_reservation",
    "get_ai_usage_reconciliation",
    "get_job",
    "get_conflict_inspection",
    "inspect_conflicts",
    "resolve_conflict_inspection",
    "start_optimization",
    "get_optimization_run",
    "cancel_optimization_run",
    "list_evaluations",
    "read_notification_updates",
)
for name in methods:
    if not callable(getattr(ViraClient, name, None)):
        raise RuntimeError(f"Published Python SDK missing method: {name}")

print(f"PUBLISHED_PYTHON_SDK_METHODS_PASS version={actual} methods={len(methods)} (offline only)")


# Cross-check the actual published Python SDK with the Skill's emitted
# scoped event using a fully local transport. This is SDK serialization
# testing, NOT server-side Observe admission or model verification.
from importlib.util import module_from_spec, spec_from_file_location
from typing import Any
import json as _json
skill_builder = Path(__file__).resolve().parents[1] / "skills" / "vira-observe" / "examples" / "observe_once.py"
spec = spec_from_file_location("skill_observe_example", skill_builder)
module = module_from_spec(spec)
assert spec is not None and spec.loader is not None
spec.loader.exec_module(module)
input_scope = {
    "organizationId": "org-a", "projectId": "project-a", "environmentId": "sandbox",
    "eventId": "event-a", "aiSystemId": "system-a", "connectionId": "connection-a"
}
event = module.build_event(input_scope)
received: list[Any] = []
def offline_transport(url, method, headers, body, timeout):
    received.append({"url":url,"method":method,"headers":dict(headers),"body":_json.loads(body)})
    return 202, {"x-request-id":"offline-serialization-test"}, b'{"accepted":true}'
with ViraClient("https://api.example.invalid",api_key="offline-only",transport=offline_transport) as client:
    response = client.observe(event, idempotency_key=event["eventId"])
assert response is not None and response.status == 202
assert len(received)==1
assert received[0]["method"]=="POST" and received[0]["url"].endswith("/v1/observations")
assert received[0]["headers"]["idempotency-key"] == event["eventId"]
for required_field in ("organizationId","projectId","environmentId","eventId","eventType","aiSystemId","connectionId"):
    assert received[0]["body"][required_field] == event[required_field]
for missing in ("organizationId","projectId","environmentId"):
    broken = dict(event)
    broken.pop(missing)
    try:
        with ViraClient("https://api.example.invalid",api_key="offline-only",transport=offline_transport) as client:
            client.observe(broken)
        raise AssertionError("Published Python SDK silently accepted missing scope")
    except ValueError as error:
        assert str(error)=="SDK_OBSERVATION_FIELD_REQUIRED"
print("PUBLISHED_PYTHON_SKILL_OBSERVE_ENVELOPE_PASS (mock transport, no live Vira API)")


# Current release: evidence is a scoped GET, not a new run or a JS-style result option.
from inspect import signature
assert "include_result" not in signature(ViraClient.get_task_run_evidence).parameters
assert callable(getattr(ViraClient, "get_task_run_evidence", None))
evidence_calls = []
def evidence_transport(url, method, headers, body, timeout):
    evidence_calls.append((url, method))
    return 200, {"x-request-id": "offline-evidence-test"}, b'{"evidence":{"taskRunId":"synthetic-run","children":[]}}'
with ViraClient("https://api.example.invalid", api_key="offline-only", transport=evidence_transport) as client:
    evidence = client.get_task_run_evidence("synthetic-run")
assert evidence is not None and evidence.status == 200
assert len(evidence_calls) == 1
assert evidence_calls[0][1] == "GET"
assert evidence_calls[0][0].endswith("/v1/task-runs/synthetic-run/evidence")
print("PUBLISHED_PYTHON_TASKRUN_EVIDENCE_SERIALIZATION_PASS (offline only)")
