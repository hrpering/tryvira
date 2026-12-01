# JavaScript and TypeScript examples

These examples use the published `@tryvira/sdk` `0.1.108` line and the hosted API contract. Supply your
own scoped credentials through environment variables and keep payloads synthetic.

## Choose an example

| File | Use it when | Expected result |
| --- | --- | --- |
| `taskrun-modes.mjs` | route and optionally admit SINGLE/STRATEGY/COMPOUND/HYBRID/AUTO tasks | route proposal or real server rejection by default; never a fabricated COMPLETED result |
| `taskrun-evidence.mjs` | inspect an existing authorized TaskRun without routing or executing | safe evidence summary, if supported by the installed SDK |
| `connect-observe.mjs` | adding Vira to an existing agent | connection and one sanitized observation receipt |
| `canonical-authoring.mjs` | defining a Task and Behavior Point | scoped canonical objects are created or returned |
| `end-to-end-lifecycle.mjs` | learning the connection → evidence → authoring → runtime path (Pack approval/release are not completed) | each authority boundary is visible; no implicit release |
| `quality-decision.mjs` | comparing response candidates | a candidate is selected or the system abstains |

## Beyond connecting: where Observe fits

[Observe guide](../../docs/observe.md) documents what event families can be collected and when accepted events can become governed Signal or Teach evidence. [Signal lifecycle](../../docs/signals.md) and [runtime verification](../../docs/runtime-verification.md) explain why a logged model response does not itself prove correctness. The [retail-media evidence walkthrough](../observe-signal-verify/README.md) demonstrates these boundaries step by step.

## Run

```bash
npm install
export VIRA_API_URL="https://api.example.invalid"
export VIRA_API_KEY="<server-side-key>"
export VIRA_ORGANIZATION_ID="<organization-id>"
export VIRA_PROJECT_ID="<project-id>"
export VIRA_ENVIRONMENT_ID="<environment-id>"
VIRA_ALLOW_OBSERVE=yes node connect-observe.mjs
```

Use a new idempotency key for a new operation and reuse the same key only when
retrying that operation. A denied or abstained runtime result is a valid outcome and
must not be bypassed by calling the model or tool through another path.

## Request a TaskRun routing decision

Install the published version and provide your **own** authorized Vira API URL and server-side key. By default this does not start an execution:

```bash
node taskrun-modes.mjs --help
VIRA_AI_SYSTEM_ID="<actual-ai-system-id>" VIRA_CONFIRM_BILLABLE_ROUTING=yes VIRA_TASKRUN_INPUT="Summarize this incident" node taskrun-modes.mjs AUTO
```

Use `SINGLE` for one task, `STRATEGY` for a multi-step eligible task, `COMPOUND` for multiple registered tasks, `HYBRID` for a mixed child plan, or `AUTO` to request mode selection. Routing may return clarification, denial or unsupported host. Remote routing can consume AI credits. Set `VIRA_CONFIRM_BILLABLE_ROUTING=yes` only after authorizing the scope/budget and use a real AI System. A real task admission additionally requires `VIRA_CONFIRM_TASKRUN_START=yes` and `VIRA_CONFIRM_NON_PRODUCTION=yes`, plus a stable `VIRA_TASKRUN_OPERATION_ID` (reuse only for the identical logical operation), after verifying an authorized development scope. For multi-task execution, the account must already have eligible registered tasks and host capabilities; this script does not create them.

[Full mode guide](../../docs/execution-modes.md) · [Offline published-SDK tests](../frameworks/node-next/test/taskrun-sdk.test.mjs)

## Inspect existing evidence without a new route

~~~bash
VIRA_TASK_RUN_ID="<actual-task-run-id>" node taskrun-evidence.mjs
~~~

The reader checks for the installed `getTaskRunEvidence` method. It does not request raw result content, billable routing, new admission or host execution. Missing methods and wrong identity stop explicitly. A COMPLETED status or a verified reconciliation manifest is not a final post-model PASS. The offline tests exercise safe summaries and failure paths, not a live service.

## Prompt for a coding agent

```text
Integrate @tryvira/sdk@0.1.108 into this existing Node.js application.

First inspect the package manager, Node version, module system, and existing config.
Implement the smallest safe example: connectOnce, retain systemId/connectionId,
submit one sanitized model.response observation, and print only request IDs and safe
status fields. Read VIRA_API_URL, VIRA_API_KEY, VIRA_ORGANIZATION_ID,
VIRA_PROJECT_ID, and VIRA_ENVIRONMENT_ID from the environment.

Do not invent SDK methods, hard-code credentials, create a Pack, approve/release
behavior, or bypass a denied/abstained runtime decision. Use idempotency keys for every
mutation. Run the example and a focused test, then report the exact files changed,
expected receipts, and any unsupported contract.
```
