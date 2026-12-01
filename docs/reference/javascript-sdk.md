# JavaScript / TypeScript SDK

**Package:** [`@tryvira/sdk`](https://www.npmjs.com/package/@tryvira/sdk). **Inspected source manifest:** `0.1.108` (2 December 2026; also confirmed in registry metadata); recheck npm before pinning.

**Runtime:** Node.js 20+

**Install:** `npm install @tryvira/sdk` (then pin the registry-verified version in a lockfile).

The installed, registry-published npm package is the authoritative source for the current method signatures and request/response types. This repository's public integration guidance intentionally avoids reproducing low-level operation schemas. Read the package README and type declarations for the exact version installed in your application.

The inspected source also provides `connectAiSystem`, `recordUserFeedback`, and `recordBusinessOutcome` as canonical helper names, alongside older `connectOnce`, `feedback`, and `outcome` aliases. Check the installed package exports before using the newer names. See [version verification](../published-packages.md).

## Configure a customer-owned Vira deployment

Configure `VIRA_API_URL` with the API deployment URL supplied for the customer's Vira account. It is not the application's backend URL or the Studio URL. Keep `VIRA_API_KEY` and scope identifiers in server-side environment or secret storage; never place them in a browser bundle, source control, chat, or logs. This repository contains no shared endpoint or credentials.

Example configuration with placeholders:

```dotenv
VIRA_API_URL=<customer-vira-api-url>
VIRA_API_KEY=<customer-server-side-key>
VIRA_ORGANIZATION_ID=<customer-organization>
VIRA_PROJECT_ID=<customer-project>
VIRA_ENVIRONMENT_ID=<customer-environment>
```

Use an isolated development scope when the customer's account provides one. Production changes require the customer's authorization and controls.

## Integration approach

1. Confirm the installed npm version and read its matching package documentation and types.
2. Configure the customer's endpoint and scoped credentials on a trusted server.
3. Check which operations are supported by that release and account before using them.
4. Keep evidence collection, candidate review, evaluation, approval, release, and runtime use as separate governed steps.
5. Preserve returned identities and read persisted state before continuing asynchronous work.
6. Handle errors without logging credentials or private user content.

The JavaScript package currently documents capabilities beyond those documented by every other integration surface. Python, HTTP and MCP provide their own method sets and compatibility requirements. For TaskRun operations, follow the npm documentation and the [`vira-task-runs` Skill](../../skills/vira-task-runs/SKILL.md); this reference does not publish an HTTP route or payload contract.

## Canonical application integration

Use [AUTO TaskRun](../canonical-taskrun.md) for user-facing chatbot/agent requests. In this SDK, `resolveRuntime` and `serveBehaviorProjection` are advanced/diagnostic surfaces. Do not assemble a customer ON response from a projection and bypass real child execution or verification.

## TaskRun modes and version-matched examples

The published `@tryvira/sdk` line exposes `resolveTaskRun` and `startTaskRun` for task routing/admission. The requested mode can be `SINGLE`, `STRATEGY`, `COMPOUND`, `HYBRID` or `AUTO`; AUTO asks for a mode recommendation instead of being an execution mode.

Use a real scoped `aiSystemId` for routing as well as admission; remote routing may consume AI credits. Admission requires a real scoped `aiSystemId` in both `startTaskRun` and `startTaskRunFromPrompt`. The client also exposes `getTaskRun`, `listTaskRunEvents`, `continueTaskRun`, `retryTaskRun` and `cancelTaskRun`. For explicit mode selection use `startTaskRun` rather than assuming `startTaskRunFromPrompt` forwards a `requestedMode` option.

Run the [route-only by default example](../../examples/javascript/taskrun-modes.mjs) after installing the pinned SDK and configuring a provisioned customer endpoint. The [Next.js test suite](../../examples/frameworks/node-next/test/taskrun-sdk.test.mjs) asserts exact method availability and request serialization against its pinned published npm dependency with an offline transport.

**No test here claims live service execution.** Admission needs a real eligible released task, scope, policy and host support; persisted state is required for continuations. [Execution modes](../execution-modes.md) · [Developer checklist](../developer-checklist.md)

## Current SDK method reference

| Operation | JavaScript source signature | Boundary |
| --- | --- | --- |
| Inspect run evidence | `getTaskRunEvidence(taskRunId, {includeResult?: boolean})` | Default is evidence-only. Request result explicitly only as the authenticated run owner; result is not universal post-model verification. |
| TaskRun history | `listTaskRuns({limit, cursor, aiSystemId, conversationId})` | For session filtering provide both IDs; paginate, do not present a partial result as complete. |
| Persist Compound plan | `saveCompoundTaskPlan(plan, {idempotencyKey})` | Immutable scoped plan; no execution. |
| Read Compound plan | `listCompoundTaskPlans({limit, cursor})`, `getCompoundTaskPlan(planId)` | Read-only. |
| Queue an approved SINGLE action | `queueTaskRunHostDispatch(input)` | Exact existing approval, authenticated session and scope; queues only, never executes or creates approval. Read evidence afterwards. |
| Strategy usage | `getAIUsageReconciliation(executionId)` | Read-only provider/credit evidence. |
| Inbox | `listInbox({limit, cursor, search})`, `readNotificationUpdates({afterId, count})`, `markInboxRead(notificationId, {idempotencyKey})` | Mark-read changes state. |
| Conflicts | `inspectConflicts({proposed, active, controls, id}, {idempotencyKey})`, `getConflictInspection(id)`, `resolveConflictInspection(id, status, {authorityDigest, idempotencyKey})` | Inspection persists; resolution is APPROVED or REJECTED, not release. |
| Optimization | `startOptimization(input, options)`, `getOptimizationRun(runId)`, `cancelOptimizationRun(runId, options)` | Provider-backed; approved dataset/holdout, separate evaluation/release. |
| Signals | `getPackSignalReadiness(packId)`, `bindPackSignalMappings(packId, {aiSystemId, connectionId, approve})`, `revokeSignalMapping(mappingId, expectedMappingDigest)` | Explicit authorization, exact mapping digest. |

Use the matching installed package contract (the current release version was confirmed in the registry). For credential rotation, source accepts `apiCredentialProvider` returning a Vira customer API key; the deprecated `accessTokenProvider` alias does not accept identity-provider JWTs. See [source checkpoint](../source-capability-update.md).

## Related resources

- [Organization, AI System access and billing](../organization-and-billing.md)

- [Published package versions](../published-packages.md)
- [Python SDK](python-sdk.md)
- [MCP catalog](mcp-tools.md)
- [HTTP integration guidance](api.md)
- [Capability map](../capability-map.md)
- [Customer-runnable Next.js chatbot](../../examples/frameworks/node-next/README.md)
- [Agent Skills](../../skills/README.md)
