# Vira examples

| Example | What it demonstrates |
| --- | --- |
| [TaskRun modes: JS](javascript/taskrun-modes.mjs) | route-only by default for SINGLE, STRATEGY, COMPOUND, HYBRID and AUTO; optional live admission with server-returned state |
| [TaskRun modes: Python](python/taskrun_modes.py) | same five choices with Python's published client; route-only by default |
| [TaskRun evidence: JS](javascript/taskrun-evidence.mjs) · [Python](python/taskrun_evidence.py) | read existing scoped evidence, safe status and reconciliation summary; no new routing or admission |
| [Structured dual-prompt scenario fixtures](scenarios/README.md) | 12 synthetic tasks, 24 copyable prompts, behavior checks and negative cases; schema tested offline |
| [Use-case prompts by complexity](../docs/use-cases.md) | 12 beginner-to-advanced scenarios and negative cases; these are not runnable integrations |
| [JavaScript lifecycle walkthrough](javascript/end-to-end-lifecycle.mjs) | connect, capability discovery, evidence, Task/Point authoring, and semantic/runtime separation; the optional Pack section is a partial lifecycle skeleton |
| [Agent-first operational walkthrough](agent-first/README.md) | Skills choose lifecycle stages; installed MCP or JS/Python SDK performs server-authorized operations; no fake live receipts |
| [JavaScript](javascript/) | `@tryvira/sdk` `0.1.108` (current example) connect/observe, capability discovery, canonical authoring, runtime and response quality |
| [Python](python/) | `tryvira-sdk` `0.1.88` integration + response quality |
| [Semantic + runtime](semantic-runtime/) | semantic selection followed by governed runtime resolution |
| [MCP](mcp/) | `@tryvira/mcp` `0.1.105` host configuration, live tool discovery, semantic/runtime resolution, basic authoring, and Teach evidence/proposal creation |
| [Marketing Pack](packs/marketing-starter/) | 26 evaluated-design scenarios, budget-aware marketing launch behavior and governed materialization/evaluation/release |
| [Strategy integration](strategy/) | references to the published SDK/API contracts |

See also the [Observe → Signal → Teach → runtime verification walkthrough](observe-signal-verify/README.md). This walkthrough describes the supported lifecycle; no live service run is included.

## Newer source capability checkpoints

See [source capability notes](../docs/source-capability-update.md) for TaskRun evidence, approved SINGLE host dispatch, Compound plan persistence and managed usage. The JS/Python mode runners can optionally read TaskRun evidence when the installed client exposes the method; this is not a verified final chatbot response. Example dependency pins and lockfiles are regenerated from the verified public releases; installed capability checks remain necessary. Remote routing may consume AI credits; use a real authorized AI System and VIRA_CONFIRM_BILLABLE_ROUTING=yes only after scope/budget authorization.

## Evidence-first integration sequence

Start with local Pack validation or the read-only MCP example. With a provisioned development scope, inspect capabilities and AI Systems; use the canonical AUTO TaskRun example for routing and optional admission. If available, inspect the actual TaskRun evidence alongside status and events. Do not report verified ON output until the provider response and output-bound post-model receipt match. See the [last recorded registry/source version comparison](../docs/published-packages.md) before changing any example pins.

## JavaScript starting points

```text
javascript/connect-observe.mjs
javascript/taskrun-modes.mjs
javascript/canonical-authoring.mjs
javascript/end-to-end-lifecycle.mjs
javascript/quality-decision.mjs
```

`canonical-authoring.mjs` demonstrates:

```text
listCapabilities
→ createSemanticTask
→ createBehaviorPoint
```

`end-to-end-lifecycle.mjs` additionally demonstrates that semantic resolution is not authority, runtime can legitimately deny before an eligible release exists, and Pack import must not be confused with production verification/release. This file is not a full production-release demo: it does not create/evaluate/release a complete Pack or complete the later Teach loop.

[Package-version and compatibility policy](../docs/example-package-compatibility.md) distinguishes the current starters from deliberately hash-locked framework samples.

The [execution modes guide](../docs/execution-modes.md) distinguishes a single task from a multi-step Strategy, multiple Compound tasks, Hybrid child modes and AUTO selection. Admission requires real registered and released resources, role/scope and host eligibility; a route proposal and local build are separate from actual TaskRun execution.

**Verification scope:** the Next.js pinned npm client has [offline TaskRun request contract tests](frameworks/node-next/test/taskrun-sdk.test.mjs). The Python version has an [offline exported-method check](../scripts/check-published-python-sdk.py). Neither establishes hosted tenant acceptance.

For the lifecycle walkthrough see the [Developer guide](../docs/developer-guide.md). For the public surface see [Capability map](../docs/capability-map.md). For direct Task/Point authoring see [Canonical authoring](../docs/canonical-authoring.md). For Pack validation/materialization/verification see [Packs](../docs/packs.md).

Every example directory includes a copy/paste English prompt for a coding agent. The
prompts require contract discovery, scoped credentials, real receipts, negative-path
tests, and explicit approval before release; they are not instructions to fabricate
success or bypass Vira authority.

The Next.js example optionally reads owner-scoped completed managed COMPOUND/HYBRID outputs in a separate local result panel. It is not a general verified chatbot answer or a live acceptance claim. See [configuration and limitations](frameworks/node-next/README.md).
