# Python SDK

**Package:** [`tryvira-sdk`](https://pypi.org/project/tryvira-sdk/). **Inspected source manifest:** `0.1.88` (2 December 2026; also confirmed in registry metadata); recheck PyPI before pinning.

**Runtime:** Python 3.10+

**Install:** `python -m pip install tryvira-sdk` (pin a verified PyPI release in reproducible applications).

The installed, PyPI-published package is the authoritative source for current method signatures and request/response types. This repository's public integration guidance intentionally avoids reproducing low-level operation schemas. Read the published package documentation for the version installed by your application.

The Python source is independently versioned; source-manifest and published versions may differ. See [version verification](../published-packages.md).

## Configure a customer-owned Vira deployment

Set `VIRA_API_URL` to the API deployment URL supplied for the customer's Vira account. It is not the application's backend URL or the Studio URL. Keep `VIRA_API_KEY` and scope identifiers in server-side environment or secret storage. Never commit real credentials, expose keys to browser code, or print secrets in logs.

Use an isolated development scope when the customer's account provides one. Production changes require the customer's authorization and controls.

## Integration approach

1. Confirm the installed PyPI version and read its matching public documentation.
2. Configure the customer's endpoint and scoped credentials using a server-side secret mechanism.
3. Check that the operation exists in the installed package before using it.
4. Keep evidence collection, candidate review, evaluation, approval, release, and runtime use as separate governed steps.
5. Preserve returned identities and read persisted state before continuing asynchronous work.
6. Handle failures without logging credentials or private user content.

Python and JavaScript package capabilities may differ. The Python package has its own supported methods; JavaScript, MCP and HTTP coverage may differ. Consult the installed package and [capability map](../capability-map.md).

## Canonical application integration

Use [AUTO TaskRun](../canonical-taskrun.md) for the normal application path. `serve_behavior_projection` is a low-level/diagnostic API, not a canonical chatbot execution endpoint. A returned projection or even a completed child receipt does not establish a provider-generated and post-model-verified answer.

## TaskRun in the published Python client

The published Python client has `resolve_task_run`, `start_task_run`, `get_task_run`, `list_task_run_events`, `continue_task_run`, `retry_task_run` and `cancel_task_run`. Request mappings can select `SINGLE`, `STRATEGY`, `COMPOUND`, `HYBRID` or ask for `AUTO` routing. Pass the real scoped `aiSystemId` for routing and admission. Remote routing may consume AI credits. The prompt-only convenience helper `start_task_run_from_prompt` does not forward all mode-selection options on this client line; use `start_task_run` when requesting an explicit mode.

For a real but route-only-by-default script, see [Python TaskRun modes](../../examples/python/taskrun_modes.py). The repository's [offline method-surface check](../../scripts/check-published-python-sdk.py) verifies the installed published Python package, not tenant eligibility or live runtime success.

Do not invent a `stateVersion` for continuation. A routed task is not proof of an authorized or completed run. [Execution modes](../execution-modes.md) · [Developer checklist](../developer-checklist.md)

## Current Python SDK method reference

| Operation | Python source signature | Boundary |
| --- | --- | --- |
| Run evidence | `get_task_run_evidence(task_run_id)` | Evidence only; no JS-style includeResult option in the inspected Python signature. |
| TaskRun history | `list_task_runs(limit=50, cursor=None)` | Authorized department history; unlike JS, this signature has no session filter pair. A partial result without a cursor is incomplete. |
| Compound plan | `save_compound_task_plan(plan, idempotency_key=...)`, `list_compound_task_plans(limit=100, cursor=None)`, `get_compound_task_plan(plan_id)` | Save does not execute. |
| Queue an approved SINGLE action | `queue_task_run_host_dispatch(task_run_id, child_run_id, ai_system_id, session_id, scope, context, proposal, approval_id)` | Existing exact approval; queue only, no local effect execution. |
| Strategy usage | `get_ai_usage_reconciliation(execution_id)` | Read-only; not billing settlement. |
| Inbox | `list_inbox(limit=..., cursor=..., search=...)`, `read_notification_updates(after_id="latest", count=32)`, `mark_inbox_read(notification_id, idempotency_key=...)` | Mark-read is a write. |
| Conflicts | `inspect_conflicts(proposed=..., active=..., controls=..., inspection_id=..., idempotency_key=...)`, `get_conflict_inspection(inspection_id)`, `resolve_conflict_inspection(inspection_id, status, authority_digest=..., idempotency_key=...)` | Keyword-only inspection arguments; persisted review; no release. |
| Optimization | `start_optimization(request, idempotency_key=...)`, `get_optimization_run(run_id)`, `cancel_optimization_run(run_id, idempotency_key=...)` | Request must carry its own idempotencyKey and required canonical/policy identity. |
| Managed chat | `execute_managed_chat(request)` | Separate authorized billable completion. |

The prompt convenience helper forwards conversation/episode/trace/budget, not explicit connectionId, hostCapabilities or requestedMode in the inspected Python source. Use explicit `start_task_run` for those overrides. Do not mechanically translate JS signatures to Python. See [source checkpoint](../source-capability-update.md).

## Related resources

- [Organization, AI System access and billing](../organization-and-billing.md)

- [Published package versions](../published-packages.md)
- [JavaScript SDK](javascript-sdk.md)
- [MCP catalog](mcp-tools.md)
- [HTTP integration guidance](api.md)
- [Customer-runnable Python framework examples](../../examples/frameworks/README.md)
- [Mode routing example](../../examples/python/taskrun_modes.py)
- [Offline published Python interface verification](../../scripts/check-published-python-sdk.py)
- [Agent Skills](../../skills/README.md)
