# Next.js + OpenAI Agents: canonical AUTO TaskRun integration

![Illustration of the real public OFF provider response versus ON pending TaskRun status](../../../assets/vira-on-off.svg)

*Conceptual UI illustration. It does not claim a verified ON provider response or a benchmark result.*

This application demonstrates two **different, honest** boundaries. **OFF** runs the configured OpenAI Agent as an ungoverned baseline. **ON** submits the exact user request through the published JavaScript SDK's **AUTO TaskRun** admission. It does **not** directly call `resolveRuntime` or `behavior-projection`, nor does it invoke the provider with a prompt assembled from a projection.

> **Boundary:** ON displays actual admission/status. An optional local-only owner result viewer can read completed COMPOUND/HYBRID outputs from the current published JS SDK. This is not a general independently verified final chatbot answer; the app never synthesizes a missing ON response or falls back to OFF.

## Run locally

Use Node.js 22.6+:

```bash
cd examples/frameworks/node-next
npm ci
cp .env.example .env.local
# Configure OPENAI_API_KEY for OFF baseline.
npm run dev -- --hostname 127.0.0.1
```

Open the local URL printed by Next.js. OFF sends your input to the configured model. The route is meant for local development, is **not authenticated for end users**, and should not be deployed publicly without identity, rate limiting and authorization controls.

## Test ON with a provisioned Vira tenant

Set `VIRA_API_URL`, `VIRA_API_KEY`, `VIRA_ORGANIZATION_ID`, `VIRA_PROJECT_ID`, `VIRA_ENVIRONMENT_ID` the real `VIRA_AI_SYSTEM_ID` and `VIRA_CONNECTION_ID` on the **server only**. The account must have an eligible released Task/Behavior and the server-attested host capabilities for any Strategy or Compound execution.

Use the same prompt in ON:

1. The chat route submits `startTaskRun` with `requestedMode: "AUTO"`, bounded budget, unique idempotency identity, required real AI System ID (`VIRA_AI_SYSTEM_ID`) and the real connection ID when configured.
2. The server performs semantic routing, selects the eligible execution mode and admits/persists a TaskRun. It may reject or abstain, which is a valid outcome.
3. The route reads the persisted TaskRun state and returns HTTP 202 **pending verified chatbot response**. It does not create a provider answer or post-model receipt.
4. The UI displays the server-selected mode and persisted TaskRun status. If the local readback viewer is explicitly enabled, use **Read existing TaskRun** to check the same run without submitting a new request.

A released Pack is not sufficient by itself to guarantee a live chat response: the provider and post-model verifier must be integrated into the same canonical boundary.

## Try examples at different levels

| Example user input | Related behavior source |
| --- | --- |
| “Suggest a four-person eggplant dinner.” | [Recipe preferences Pack](../../packs/recipe-preferences/README.md) |
| “Compare ROAS from 7-day click vs 30-day click plus view.” | [Retail-media Pack](../../packs/retail-media-review/README.md) |
| “Investigate support complaints and inventory risk.” | [Operations Pack](../../packs/operations-orchestration/README.md) |

These inputs are illustrative. The relevant task needs to be actually registered, evaluated and released in the account for routing to select it. The demo uses the tasks and behavior actually registered in your Vira environment.

## Creating or reusing a scoped connection

When authorized for a non-production environment, set `VIRA_TUTORIAL_NON_PRODUCTION=true`, `VIRA_ALLOW_CONNECT=true` and a unique `VIRA_CONNECT_IDEMPOTENCY_KEY`, then run `npm run vira:connect`. Use the actual returned connection ID. These environment flags are assertions by the operator, not security controls that verify the remote deployment.

## Optional managed result viewer (local only)

Use a provisioned non-production owner credential, real `VIRA_ORGANIZATION_UNIT_ID`, and set `VIRA_DEMO_MANAGED_RESULT_READBACK=true`. Bind Next.js to 127.0.0.1 and do not expose this unauthenticated sample through a tunnel, reverse proxy or public host. The server matches the configured credential scope before issuing a process-local expiring readback ticket. The browser retains the ticket only in memory; it is not a substitute for end-user authentication. Restarting the server invalidates it.

The explicit readback uses `getTaskRun` and, only for COMPLETED COMPOUND/HYBRID, `getTaskRunEvidence(taskRunId, {includeResult:true})`. It checks scope, run/request/conversation identity, checkpoint/state, child receipts and output/result digests before rendering the returned output in a separate result panel. It reads state again to reject a concurrent retry or transition. It never admits another run, invokes a model, runs a tool, or inserts the result into the assistant message history. Pending, failed, SINGLE and STRATEGY runs do not expose raw result content through this viewer. Unavailable or invalid evidence fails closed. The server's owner authorization remains authoritative.

This is an output-bound **managed execution result**, not a general post-model PASS or a verified chatbot response. See [source capability notes](../../../docs/source-capability-update.md) and [answer handoff](../../../docs/verified-answer-handoff.md).

## Contract and testing

```bash
npm test
npm run build
```

The unit tests verify OFF has no Vira dependency, ON submits AUTO TaskRun, no direct projection call occurs, no provider call bypasses verification, and denied/missing configuration fails closed. Additional tests cover both managed modes, tampered output, wrong scope, stale state, expiring tickets and no re-admission. **Tests use synthetic transport responses** to exercise the application boundary; they are not a live Vira tenant, provider or verifier acceptance.

For the complete intended request path and missing last-mile integration, see [canonical AUTO TaskRun](../../../docs/canonical-taskrun.md) and [per-example verification](../../../docs/example-verification.md). For low-level diagnostic APIs, see [Runtime](../../../docs/runtime.md).

This example does not use tools or perform external effects. Do not put secrets in browser code or logs.
