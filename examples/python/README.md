# Python examples

These examples use `tryvira-sdk==0.1.88` and `from vira import ViraClient`.

## Install and configure

```bash
python -m pip install tryvira-sdk==0.1.88
export VIRA_API_URL="https://api.example.invalid"
export VIRA_API_KEY="<server-side-key>"
export VIRA_ORGANIZATION_ID="<organization-id>"
export VIRA_PROJECT_ID="<project-id>"
export VIRA_ENVIRONMENT_ID="<environment-id>"
VIRA_ALLOW_OBSERVE=yes python connect_observe.py
python quality_decision.py
```

`quality_decision.py` demonstrates bounded response quality selection only. It does
not connect an AI system, record observations, or create release evidence. Run
`connect_observe.py` separately to exercise the connection and sanitized observation
example. The ingestion step requires `VIRA_ALLOW_OBSERVE=yes` and sends a synthetic event with the complete organization/project/environment scope; it does not release behavior.

## Try TaskRun mode routing

The published Python client exposes `resolve_task_run` and `start_task_run`. A route proposal is separate from an authorized execution. The new [mode tester](taskrun_modes.py) is **route-only by default**:

```bash
export VIRA_AI_SYSTEM_ID="<actual-ai-system-id>"
# Set only after authorizing the route scope and budget (remote routing may consume AI credits).
export VIRA_CONFIRM_BILLABLE_ROUTING=yes
python taskrun_modes.py AUTO
python taskrun_modes.py SINGLE
python taskrun_modes.py STRATEGY
python taskrun_modes.py COMPOUND
python taskrun_modes.py HYBRID
```

Configure `VIRA_API_URL` and `VIRA_API_KEY` for your own authorized tenant. An eligible registered Task and host capability are required; denied or unsupported routes are valid results. Routing requires the actual scoped AI System and explicit billable-routing consent. Starting a real task additionally requires VIRA_CONFIRM_TASKRUN_START=yes, VIRA_CONFIRM_NON_PRODUCTION=yes and a stable VIRA_TASKRUN_OPERATION_ID (reuse only for the identical logical operation). This example never claims a fabricated completed run.

See [execution modes](../../docs/execution-modes.md) and the [published Python SDK method check](../../scripts/check-published-python-sdk.py).

## Inspect an existing TaskRun without executing

~~~bash
VIRA_TASK_RUN_ID="<actual-task-run-id>" python taskrun_evidence.py
~~~

The reader checks the installed `get_task_run_evidence` capability and outputs only safe evidence status fields. It does not pass JS-only includeResult, start a route or claim final verification. Missing methods and wrong identity stop explicitly.

## Prompt for a coding agent

```text
Integrate tryvira-sdk==0.1.88 into this existing Python application.

Inspect Python version, dependency files, configuration conventions, and the smallest
integration module first. Implement a focused example using ViraClient, connect_once,
and observe. Read VIRA_API_URL, VIRA_API_KEY, VIRA_ORGANIZATION_ID,
VIRA_PROJECT_ID, and VIRA_ENVIRONMENT_ID from the environment.

Use stable idempotency keys, sanitize payloads, preserve the existing error handling,
and verify it with an authorized non-production API call. Do not invent
methods, log secrets, create a fake evaluation receipt, or release behavior. Run the
test and report files, commands, receipts, and unresolved API-contract questions.
```
