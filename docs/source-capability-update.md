# Current source capability checkpoint — 2 December 2026

This page describes public client contracts inspected in the maintained source, not a registry release, hosted deployment, or completed acceptance test. Discover the actual installed SDK methods and MCP schemas before use.

| Client | Current source version | Last recorded registry artifact (27 November) |
| --- | --- | --- |
| JavaScript SDK | 0.1.108 | 0.1.93 |
| MCP | 0.1.105 | 0.1.90 |
| OpenCode | 0.1.91 | 0.1.76 |
| Python SDK | 0.1.88 | 0.1.75 |

## Integration changes to check

| Operation family | Public client contract to discover | Boundary |
| --- | --- | --- |
| AUTO TaskRun | JS `resolveTaskRun` / `startTaskRunFromPrompt`; Python `resolve_task_run` / `start_task_run_from_prompt`; MCP `resolve_task_run` / `start_task_run` | Actual scoped AI System; remote routing may consume AI credits; route is a proposal, not admission |
| Evidence | JS `getTaskRunEvidence`, Python `get_task_run_evidence`, MCP `get_task_run_evidence` | Read-only scoped graph, child receipts, SINGLE completion evidence and optional root usage preview; not automatic final output verification |
| Approved SINGLE host dispatch | MCP `queue_task_run_host_dispatch` | Exact existing human approval, authenticated session, scoped organization unit, AI System, root/child ID and proposal/context; queue only, no local execution or approval issuance |
| Compound plan | JS `saveCompoundTaskPlan`, `listCompoundTaskPlans`, `getCompoundTaskPlan`; MCP `save_compound_task_plan`, `list_compound_task_plans`, `get_compound_task_plan` | Scoped persisted immutable plan; save is not execution |
| Strategy usage | MCP `get_ai_usage_reconciliation` | Read-only exact provider request and rated credit evidence; not settlement, invoice or billing permission |
| Managed completion | MCP `execute_managed_chat` | Separate billable model operation requiring authorized AI System, connection, operation ID and credit admission; not BYOK observation or proof of a verified AUTO answer |
| Signal mapping and notifications | MCP `bind_pack_signal_mappings`, `revoke_signal_mapping`, `read_notification_updates` | Discover exact schemas and authority; do not revoke/bind without explicit authorization |
| Optimization | Registered Control API or installed SDK contract, when supported | Declared dedicated tool implementations do not mean those names are advertised |

## Catalog verification caveat

The historical [published 0.1.90 inventory](reference/mcp-published-tools.json) contains 99 names. The inspected current source allowlist plus its generic API tools yields 102 names, while its catalog-size regression test expects 100. This discrepancy has not been resolved by running the package/server; do not advertise a new exact count or replace the published snapshot on that basis. Only an actual packaged or hosted `tools/list` readback can establish the corresponding catalog.

## Cross-surface differences

The JavaScript evidence signature accepts `getTaskRunEvidence(taskRunId, {includeResult:true})` for an authenticated run owner's completed result. Python and the curated MCP evidence tool do not expose that flag. OpenCode managed COMPOUND/HYBRID delivery validates terminal checkpoint and child evidence; the V1 notice and V2 explicit TUI viewer are not a generic provider post-model verification guarantee. SDKs also expose Inbox, conflict and optimization operations that must not be inferred from MCP name parity. See [method map](reference/sdk-method-inventory.md), [OpenCode](../plugins/opencode/README.md) and [answer handoff](verified-answer-handoff.md).

## Example acceptance

The [JS](../examples/javascript/taskrun-modes.mjs) and [Python](../examples/python/taskrun_modes.py) runners remain route-only by default; an explicit non-production admission opt-in is required. Optional evidence readback is capability-gated. The [Next.js chatbot](../examples/frameworks/node-next/README.md) remains a pending-admission example until real output-bound verification is integrated and accepted. Never substitute an OFF provider response for missing ON output.

Keep existing tested package lockfiles and historical inventory unchanged until registry metadata, artifacts, and clean-consumer tests verify new versions. Do not expose private source code, credentials, or customer evidence.

[Package status](published-packages.md) · [MCP guide](reference/mcp.md) · [TaskRun guide](canonical-taskrun.md)
