---
name: vira-js-sdk
license: "Vira Agent Skill Installation & Application Use License v1.0; see LICENSE"
description: "Implement or debug a Vira integration using the published JavaScript or TypeScript SDK."
---

# JavaScript / TypeScript SDK

Use the actually published `@tryvira/sdk`; check the registry version before installing or pinning. The maintained source manifest declares 0.1.108 as of 2 December 2026 but that alone is not proof of npm publication. Verify method names and signatures against the public SDK reference and installed package types. Use `ViraClient`, scoped env configuration, stable idempotency keys for retried mutations, and explicit error handling. Semantic resolve is not authorization. Never invent an SDK method from another surface. For TaskRun routing and state transitions, hand off to `vira-task-runs`; Python has corresponding TaskRun methods; inspect HTTP and MCP independently.

The inspected JavaScript source exposes canonical `connectAiSystem`, `recordUserFeedback` and `recordBusinessOutcome` plus older `connectOnce`, `feedback` and `outcome` compatibility aliases. Check the installed package types before choosing a name.

The SDK needs `VIRA_API_URL`, the Vira API deployment root supplied by the operator, as `baseUrl` (do not append `/v1` and do not use the Studio URL). Keep `VIRA_API_KEY` server-side. If the URL is missing, ask for it; do not guess a host.

## Activate this skill when
Implementing or debugging Vira calls in JavaScript/TypeScript with `@tryvira/sdk`. Do not use it for MCP server setup or pure HTTP integrations.

## Inputs and preconditions
Inspect Node version, installed SDK version/types, module system, `VIRA_API_URL`, `VIRA_API_KEY` availability (never print the value), current Vira client construction, config source, and exact operation. Resolve method names and signatures from the installed package and public reference, not memory.

## Workflow
1. Confirm registry latest when version freshness matters; inspect the installed declaration for the actual project's contract.
2. Reuse the existing client/config pattern and read scoped values from environment/secret storage.
3. Implement the narrow operation with explicit scope, request validation, error handling, and stable idempotency for retries.
4. For Pack flows, use supported manifest/archive input, direct variables map, wait for 202 materialization, and pass a persisted evaluationId bound to the exact digest.
5. Build the integration and, when the user provides an authorized isolated non-production scope, run it against the actual Vira API and report returned request IDs/statuses. Do not present static checks, source review, or build output as evidence of live Vira behavior.

## Agent-first surface handoff

If the host already exposes Vira MCP, use the matching discovered tool for lifecycle operations and use this Skill for JS application integration details. Use the JavaScript SDK for a missing MCP operation or when an existing JavaScript application calls Vira directly. Never use SDK as a fallback for denied MCP authority. Preserve exact scope, idempotency and persisted receipt identity across paths. [Shared operation flow](https://github.com/hrpering/tryvira/blob/main/docs/agent-first-operation-flow.md).

## Implementation details

**Canonical customer path: AUTO TaskRun.** The SDK does not forward a requested mode through the convenience helper, so use the explicit admission method below.

1. JS route-only: `resolveTaskRun({input,requestedMode:"AUTO",aiSystemId,connectionId})`. Admit only with authorization: `startTaskRun({taskRunId,requestId,aiSystemId,input,requestedMode:"AUTO",connectionId,budget},{idempotencyKey})`. Read actual `getTaskRun` and `listTaskRunEvents`.
2. Continue/retry/cancel using the **current server stateVersion** and idempotency key; never issue a new task to get around WAITING or a timeout. `startTaskRunFromPrompt` does not forward `requestedMode`; prefer explicit `startTaskRun` when needed.
3. Observe with actual **organizationId, projectId, environmentId**, `aiSystemId`, `connectionId`, `eventId`, consent and minimized fields. Missing any of the three scope fields fails under the published JS SDK. Use the scoped runnable example in `skills/vira-observe/examples/observe-once.mjs`. Pack: `importPack({manifest,objects})`, `installPack(packId,variablesMap)`, `evaluatePack(packId,{evaluationId:realId})`. Keep separate approval/release.
4. Direct `resolveRuntime` and `serveBehaviorProjection` are **diagnostics only**, not normal chatbot entry points. A TaskRun `COMPLETED` status is not a provider-verified answer.
[Runnable SDK runner](https://github.com/hrpering/tryvira/blob/main/examples/javascript/taskrun-modes.mjs) · [Verification](https://github.com/hrpering/tryvira/blob/main/docs/runtime-verification.md).

## Newer source checkpoints

Remote routing can consume credits: get explicit user authorization for the budget and use a real AI System. Inspect `getTaskRunEvidence(taskRunId)` when installed. Only request `{includeResult:true}` for an authorized run owner with a need to inspect content; verify terminal identity and exact evidence separately. Do not log raw results. Inspect SDK types for Compound plan save/list/read, Inbox, conflict resolution, provider-backed optimization, credit reconciliation and signal mapping. `apiCredentialProvider` must return a Vira API key, not an OAuth identity JWT. See the [SDK reference](https://github.com/hrpering/tryvira/blob/main/docs/reference/javascript-sdk.md).

## Deliverable and failure handling
Provide compilable JS/TS matching the installed types, test command/results, and any required separate approval step. Stop on unsupported method, missing scope, or authorization denial; never substitute an API/MCP method as an SDK method.

## References

- [javascript-sdk](https://github.com/hrpering/tryvira/blob/main/docs/reference/javascript-sdk.md)
- [capability-map](https://github.com/hrpering/tryvira/blob/main/docs/capability-map.md)
- [auth-and-scope](https://github.com/hrpering/tryvira/blob/main/docs/auth-and-scope.md)
- [quickstart](https://github.com/hrpering/tryvira/blob/main/docs/quickstart.md)
- [published SDK method inventory](https://github.com/hrpering/tryvira/blob/main/docs/reference/sdk-method-inventory.md)
