---
name: vira-task-runs
license: "Vira Agent Skill Installation & Application Use License v1.0; see LICENSE"
description: "Guide a customer through the governed TaskRun journey using the current public JavaScript and Python SDK documentation."
---

# Run Vira tasks

Use this Skill when a customer wants to route or run a governed task, inspect its progress, provide an authorized continuation, or recover a failed run. TaskRuns are a runtime execution workflow; they do not create or release behavior artifacts. The installed public JavaScript and Python SDK documentation is the source for exact calls and data shapes. This Skill explains the end-to-end decision flow without copying the operation contract into this repository.

## Activate this skill when
A task involves a Vira TaskRun or the user asks how to start, inspect, continue, cancel, or retry one. Use `vira-js-sdk` for application configuration, `vira-runtime` for runtime authority, and `vira-full-lifecycle` if the task belongs to a wider authoring/evaluation/release process.

## Inputs and preconditions

- The customer's own Vira API endpoint, server-side key, and authorized scope.
- The current published JavaScript package documentation for the installed version.
- An established application connection, the real scoped AI System ID (`aiSystemId`) for admission, and a user request whose scope is understood.
- The user must provide explicit authorization before admitting work that may cause external effects.
- A bounded budget and a plan for protecting private input in logs.

Use an isolated development scope when available. Production use remains subject to the customer's access, policy, and approval controls. Do not point a live run at a system without the user's authorization.

## Workflow

1. **Check support.** Confirm that the installed package and customer scope support TaskRuns. Python has corresponding TaskRun methods, and inspected MCP source advertises `resolve_task_run`, `start_task_run`, `get_task_run`, `get_task_run_evidence`, `list_task_run_events`, `continue_task_run`, `cancel_task_run`, and `retry_task_run`; use them only when the running MCP `tools/list` exposes the exact schema. Do not infer raw HTTP parity from either client.
2. **Review the request.** Resolve ambiguity and confirm the intended outcome, boundaries, and budget before admitting work.
3. **Use AUTO admission for ordinary application requests.** A separate proposal-only route is optional and useful for diagnostics; remote routing may consume AI credits. If explicitly requested and authorized, inspect its result. Clarification, denial, abstention, or unsupported-host outcomes are stops, not invitations to bypass the boundary.
4. **Authorize admission.** Start only after the user has approved the request and the customer scope is verified. Persist one operation identity and use the documented idempotency mechanism for retried mutations. The example runners require VIRA_TASKRUN_OPERATION_ID for admission; reuse it only for the identical logical operation and read the same run after an unknown result.
5. **Read back progress.** Retain server-issued identifiers. When advertised, inspect `get_task_run_evidence` separately from status/events; a returned evidence envelope is not a verified final answer unless it binds the actual provider output, released artifact and post-model PASS. Re-read persisted state before continuing, cancelling, or retrying. Use only the current server-provided state/cursor values and the exact supported transitions for the installed version.
6. **Continue with new input only when received.** Do not invent a user's missing answer, approval, or actor identity. Confirm the user authorized each effectful continuation.
7. **Recover conservatively.** Follow the installed documentation's retryable states and preserve the server's plan. For timeouts or unknown mutation results, read the same run before issuing another operation.
8. **Report the result.** Summarize the last persisted status, redacted identifiers, external effects if any, and any required human action. Never claim completion from a queued response alone.

## Implementation details

**The normal entry is AUTO TaskRun.** Do not place direct projection-to-model in an application response path.

1. **AUTO is a routing request**, not a fifth execution mode. The four eligible execution modes: SINGLE (one task), STRATEGY (one task's released graph), COMPOUND (multiple registered tasks), HYBRID (eligible mixed children). Only the server selects actual mode and eligibility.
2. For routing use JS `resolveTaskRun({input,requestedMode:"AUTO",aiSystemId,connectionId})` or Python `resolve_task_run({"input":text,"requestedMode":"AUTO","aiSystemId":system_id,"connectionId":connection_id})`. ROUTED is **proposal-only** and can still deny, abstain, clarify or report unsupported host. Do not invent client `hostCapabilities` as a permission source. The SDK/Studio integration should resolve the connected host's verified capability attestation automatically; callers should not paste a `hostCapabilityAttestationId`. If the server cannot resolve one, the run remains unsupported/fail closed.
3. For authorized admission use JS `startTaskRun({taskRunId,requestId,aiSystemId,input,requestedMode:"AUTO",connectionId,budget},opts)` or Python `start_task_run({...},idempotency_key=key)`; read `getTaskRun`/`get_task_run` and actual event/child receipts.
4. WAITING_USER/HOST/APPROVAL, PARTIAL, BLOCKED, FAILED and CANCELLED are distinct; continue/retry/cancel with actual stateVersion and idempotency. A child completion is not final provider post-model PASS. For `WAITING_APPROVAL`, use the server approval operation for the exact pending proposal and pass its one-shot `approvalId` on the next authorization; never resume with a caller boolean or reuse an approval for different arguments.
5. Execute the published [JS](https://github.com/hrpering/tryvira/blob/main/examples/javascript/taskrun-modes.mjs) or [Python](https://github.com/hrpering/tryvira/blob/main/examples/python/taskrun_modes.py) route-only runner; real admission requires non-production authorization and a stable operation identity. Negative: missing Strategy materialization or second Compound task must fail closed.
[Modes](https://github.com/hrpering/tryvira/blob/main/docs/execution-modes.md).

The public JS/Python mode runners demonstrate routing, optional admission and one readback, **not child completion polling, provider invocation, or final output-bound verification**. For such claims use a separately connected acceptance runner with real evidence.

Standalone `.skill` archives include `references/repo/examples/javascript/taskrun-modes.mjs` and `references/repo/examples/python/taskrun_modes.py`; the corresponding standalone `taskrun-evidence.mjs` and `taskrun_evidence.py` readers are included as well. Install the actual published SDK in the execution environment; these runners do not bundle package binaries or credentials.

## Source-supported evidence and dispatch

Remote routing may consume AI credits; route-only does not mean free. Use the real authorized AI System before routing. For installed versions exposing `getTaskRunEvidence` / `get_task_run_evidence`, inspect this read separately from status and events. The evidence graph can contain child receipts and rated credit evidence; it is not an invoice or authorization, and does not prove a final verified answer without output binding. `queue_task_run_host_dispatch`, if advertised, is a SINGLE-only queue operation requiring an existing human approval for the exact authenticated session/proposal and child run; do not call it as a generic continue or approval operation. Preserve scope and the immutable plan. See [source capability notes](https://github.com/hrpering/tryvira/blob/main/docs/source-capability-update.md).

## Acceptance-grade TaskRun evidence

For any recording, show the **real** request, requestedMode, server-selected mode, selected scoped task(s), persisted status, stateVersion, child statuses and returned receipt references. AUTO is a routing request, not a fifth execution mode.

- SINGLE runs one eligible task.
- STRATEGY runs one task's eligible released step graph; distinguish provider, compose and verification steps from simulation.
- COMPOUND coordinates multiple independently eligible tasks and never pools their permissions.
- HYBRID coordinates separately eligible SINGLE and STRATEGY children.
- AUTO selects an eligible mode; do not fabricate a second task to force a mode for a screenshot.

Route proposal is not admission. After a real admission, use getTaskRun and listTaskRunEvents to inspect persisted state and check again after worker processing. A COMPLETED TaskRun is execution evidence, **not** a separately verified final provider answer. Matching final output digest and actual post-model PASS are required for a verified-answer claim. The public Next.js sample does not provide that handoff.

For a recording, follow the public [Skills demonstration](https://github.com/hrpering/tryvira/blob/main/docs/agent-skills/video-workflow.md). Without authorized non-production Vira access, show only the offline and route-only evidence actually available.

## Deliverable and failure handling

Stop for unsupported surface, missing scope, ambiguous request, denial, missing authorization, stale state, or unclear recovery conditions. Ask the customer to consult the current SDK documentation or an authorized operator rather than guessing operation names, payloads, or status transitions. TaskRun completion does not publish a Strategy, create a behavior resource, approve a Pack, or release a behavior revision.

## References

- [Published JavaScript SDK](https://www.npmjs.com/package/@tryvira/sdk)
- [JavaScript SDK Skill](https://github.com/hrpering/tryvira/blob/main/skills/vira-js-sdk/SKILL.md)
- [Runtime Skill](https://github.com/hrpering/tryvira/blob/main/skills/vira-runtime/SKILL.md)
- [Full lifecycle Skill](https://github.com/hrpering/tryvira/blob/main/skills/vira-full-lifecycle/SKILL.md)
