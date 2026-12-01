# Agent Skills capability coverage

This page maps customer goals to public Skills without reproducing low-level SDK methods, HTTP paths, request schemas, or private implementation details. Package versions and available operations change independently; follow the installed package documentation and the current customer-facing reference for exact interfaces.

| Customer goal | Primary Skill | Supporting Skills | Coverage note |
| --- | --- | --- | --- |
| Operate Vira without opening Studio | `vira-mcp` (if connected) or `vira-operator` | `vira-full-lifecycle`, specialist Skills | Discover actual MCP tools; use installed SDK only when the tool is absent, never to bypass a denial |
| Start an integration and choose a supported surface | `vira-get-started` | `vira-integrate-app`, `vira-debug` | Confirm customer scope and surface availability |
| Integrate a JavaScript/TypeScript application | `vira-js-sdk` | `vira-integrate-app`, `vira-framework-integration` | Use the installed npm package documentation |
| Integrate a Python application | `vira-python-sdk` | `vira-integrate-app`, `vira-framework-integration` | Use the installed PyPI package documentation |
| Use Vira from an application framework | `vira-framework-integration` | `vira-js-sdk`, `vira-python-sdk` | Framework examples use real published clients |
| Call the public HTTP API | `vira-http-api` | `vira-debug` | Use the customer deployment's published API reference; do not infer routes |
| Configure an MCP host | `vira-mcp` | `vira-debug` | Check the installed package catalog and live `tools/list` |
| Author a governed behavior | `vira-author-behavior` | `vira-signals`, `vira-strategies` | Keep authoring and runtime authority separate |
| Build and govern a Pack | `vira-build-pack` | `vira-packs` | Check the installed surface and persisted candidate state |
| Instrument a connected AI application with Observe events | `vira-observe` | `vira-integrate-app`, `vira-js-sdk`, `vira-python-sdk` | Event ingestion is not runtime verification or Teach completion |
| Review inbox notifications and conflicts | `vira-mcp` | `vira-full-lifecycle`, `vira-debug`, `vira-author-behavior` | Published MCP 0.1.105 offers scoped Inbox and conflict inspect/read/resolve; effectful tools require operator and server authority |
| Start and inspect optimization | `vira-evaluate` | `vira-mcp`, `vira-full-lifecycle` | The npm 0.1.105 catalog does **not** advertise dedicated optimization start/read/cancel tools; source/npm advertised names match but registered Control API and authorization must be checked separately. Discover actual installed tools and authorized routes; dataset/holdout/release parity is separate |
| Govern real post-model checks | `vira-runtime-verification` | `vira-task-runs`, `vira-runtime`, `vira-evaluate` | Verify actual output-bound receipt or mark unsupported |
| Inspect TaskRun/child execution receipts and traces | `vira-traces` | `vira-runtime`, `vira-debug` | Read server evidence; never synthesize receipt or identity |
| Observe and complete the Teach loop | `vira-observe-teach` | `vira-lifecycle`, `vira-evaluate`, `vira-release`, `vira-runtime` | Covers evidence through next runtime learning cycle |
| Evaluate behavior or response quality | `vira-evaluate` | `vira-evaluate-release` | Evaluation is separate from approval and release |
| Approve or release behavior | `vira-release` | `vira-evaluate-release` | Requires the customer's explicit authority |
| Preserve customer scope and effect authority | vira-integrate-app, vira-runtime | vira-task-runs, vira-debug | Do not combine child task permissions or accept a caller-declared capability as authorization |
| Govern tool calls and external actions | vira-runtime | vira-author-behavior, vira-task-runs | Host approval and server authority must precede a real effect; a Pack is not a permission grant |
| Evaluate and improve candidates without silent activation | vira-evaluate | vira-observe-teach, vira-release | Separate candidate optimization, new evaluation, human approval and release |
| Apply behavior at runtime | `vira-runtime` | `vira-debug` | Verify returned identity and runtime result |
| Try the customer chatbot with Vira behavior OFF or ON | `vira-chatbot` | `vira-framework-integration`, `vira-js-sdk`, `vira-runtime` | Run the Next.js example locally; ON requires customer-provisioned access and an eligible released behavior |
| Orchestrate a TaskRun | `vira-task-runs` | `vira-js-sdk`, `vira-runtime`, `vira-full-lifecycle` | JS and Python TaskRun runners exist; AUTO selects mode; check installed SDK and tenant |
| Navigate Studio | `vira-studio` | `vira-debug` | UI availability has not been verified |
| Diagnose an integration | `vira-debug` | Surface-specific Skill | Use sanitized evidence and fix the earliest failing step |
| Plan a complete lifecycle | `vira-full-lifecycle` | Relevant Skills above | Requires customer scope and separate authorized decisions |

The library contains 28 task-specific Vira Skills. Their guides cover package setup, connection, evidence, authoring, runtime, evaluation, Teach, Packs, release, and trying the OFF/ON chatbot. MCP is a narrower surface than the SDKs in some areas; verify its currently installed tools before choosing it. Studio UI workflows are not claimed as verified. Direct source-code integration is not a supported customer surface.

See [Skill status](skill-status.md), [validation status](validation-status.md), the [capability map](../capability-map.md), and [package references](../reference/sdk-method-inventory.md).
