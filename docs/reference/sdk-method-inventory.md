# Operation map: Skills → MCP → JavaScript / Python SDK

This is the public *operation selection* reference, not a copied OpenAPI contract. It does not reproduce method signatures, input schemas, or undocumented HTTP routes. **First select the workflow Skill.** If the coding agent already has a Vira MCP server, inspect live `tools/list` and use the corresponding tool. When the tool is absent, use an explicitly documented installed JavaScript/Python method without bypassing a server denial. Check the exact installed method signature and version; **Studio is not an API fallback**.

| User intent | Lead Skills | MCP discovery hints | JavaScript `@tryvira/sdk` | Python `tryvira-sdk` |
| --- | --- | --- | --- | --- |
| Install and inspect | `vira-get-started`, `vira-integrate-app`, `vira-mcp`, `vira-js-sdk`, `vira-python-sdk` | `list_capabilities`, `list_ai_systems`, `get_connection_health`, `list_connection_inventory` | `listCapabilities`, `listAISystems`, `connectionHealth` | `list_capabilities`, `list_ai_systems`, `connection_health` |
| Actor scope / Inbox | `vira-mcp`, `vira-full-lifecycle` | `get_scope`, `list_inbox`, `read_notification_updates`, `mark_inbox_read` | `listInbox`, `markInboxRead`, `readNotificationUpdates` | `list_inbox`, `mark_inbox_read`, `read_notification_updates` |
| Conflict inspection | `vira-author-behavior`, `vira-debug` | `inspect_conflicts`, `get_conflict_inspection`, `resolve_conflict` | `inspectConflicts`, `getConflictInspection`, `resolveConflictInspection` | `inspect_conflicts`, `get_conflict_inspection`, `resolve_conflict_inspection` |
| Scoped optimization | `vira-evaluate`, `vira-full-lifecycle` | Dedicated optimization tools absent from the current snapshot; use documented registered operations via `read_control_api` / `write_control_api` when authorized | `startOptimization`, `getOptimizationRun`, `cancelOptimizationRun` | `start_optimization`, `get_optimization_run`, `cancel_optimization_run` |
| Connect and observe | `vira-observe`, `vira-signals` | `connect_ai_system`, `create_observation`, `create_signal_mapping` | `connectAiSystem`, `observe`, `createSignalMapping` | `connect_ai_system`, `observe`, `create_signal_mapping` |
| Author a behavior | `vira-author-behavior`, `vira-strategies` | `create_semantic_task`, `create_behavior_point`; Program creation via registered API or SDK if not advertised | `createSemanticTask`, `createBehaviorPoint`, `createBehaviorProgram` | Check installed snake_case counterparts |
| Pack lifecycle | `vira-build-pack`, `vira-packs`, `vira-release` | `import_pack`, `install_pack`, `evaluate_pack`, `approve_pack`, `release_pack` | `importPack`, `installPack`, `evaluatePack`, `approvePack`, `releasePack` | `import_pack`, `install_pack`, `evaluate_pack`, `approve_pack`, `release_pack` |
| Run and recover | `vira-task-runs`, `vira-traces` | `resolve_task_run`, `start_task_run`, `get_task_run`, `list_task_run_events`, `retry_task_run` | `resolveTaskRun`, `startTaskRun`, `getTaskRun`, `listTaskRunEvents`, `retryTaskRun` | `resolve_task_run`, `start_task_run`, `get_task_run`, `list_task_run_events`, `retry_task_run` |
| Teach and improve | `vira-observe-teach`, `vira-evaluate` | `submit_teach_evidence`, `get_teach_behavior_set`, `create_teach_proposal`; analysis via SDK/registered API if absent | `submitTeachEvidence`, `createTeachAnalysis`, `getTeachAnalysis`, `createBehaviorRevisionCandidate` | Verify installed Python operations; `create_teach_analysis` and `get_teach_analysis` are documented |
| Inspect evidence | `vira-runtime`, `vira-runtime-verification`, `vira-traces` | `get_task_run_evidence`, `get_evaluation`, `get_job`; trace search via SDK if absent | `searchRuntimeTraces`, `getEvaluation` | Check installed trace/evaluation read methods | 

Inbox and Conflict tools appear in the verified 0.1.105 catalog; dedicated Optimization tools do not. The SDK columns reflect the 2 December maintained source contracts and registry-confirmed release versions. Verify the installed signature before invoking. Effectful tools require exact actor authorization and evidence readback. MCP tool availability is versioned and permission-scoped. The SDKs have independent signatures and capabilities. Do not simply convert camelCase to snake_case and assume parameter parity. Use the [full lifecycle and evidence checkpoints](../agent-first-operation-flow.md).

| Additional intent | Lead Skills | MCP discovery hints | JavaScript source | Python source |
| --- | --- | --- | --- | --- |
| Read run evidence | `vira-task-runs`, `vira-traces` | `get_task_run_evidence` | `getTaskRunEvidence` (optional includeResult, authorized owner only) | `get_task_run_evidence` (no includeResult argument) |
| Persist a Compound plan | `vira-task-runs` | `list_compound_task_plans`, `save_compound_task_plan`, `get_compound_task_plan` | `listCompoundTaskPlans`, `saveCompoundTaskPlan`, `getCompoundTaskPlan` | `list_compound_task_plans`, `save_compound_task_plan`, `get_compound_task_plan` |
| Read rated usage | `vira-traces` | `get_ai_usage_reconciliation` | `getAIUsageReconciliation` | `get_ai_usage_reconciliation` |
| Queue approved SINGLE host action | `vira-task-runs`, `vira-runtime` | `queue_task_run_host_dispatch` | `queueTaskRunHostDispatch(input)` | `queue_task_run_host_dispatch(...)` |
| Managed model completion | `vira-integrate-app` | `execute_managed_chat` | `executeManagedChat` | `execute_managed_chat` |

A route decision is not runtime admission. Pack installation is not release. A queued evaluation is not a PASS. A completed TaskRun is not a post-model verified answer. Each must be read back independently. The four child execution modes are SINGLE, STRATEGY, COMPOUND and HYBRID; AUTO selects a mode according to server eligibility.

[JavaScript runner](../../examples/javascript/taskrun-modes.mjs) · [Python runner](../../examples/python/taskrun_modes.py) · [MCP client](../../examples/frameworks/mcp-client/README.md) · [Studio-less limits](../agent-skills/studio-less-parity.md).

For customer-facing organization-unit, project binding, membership, AI System grants, billing admin and notification operations, see [organization and billing](../organization-and-billing.md). These operations have separate authority from ordinary TaskRun and Pack execution.
