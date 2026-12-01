/**
 * Public SDK TaskRun mode tester.
 *
 * Route-only by default. Remote routing may consume AI credits. Live Vira access is required, and routing does not
 * prove authorization, release eligibility, execution or model correctness.
 * The script sends no synthetic "successful" receipts.
 *
 * Run from examples/javascript after npm install:
 *   VIRA_API_URL=... VIRA_API_KEY=... VIRA_AI_SYSTEM_ID=... VIRA_CONFIRM_BILLABLE_ROUTING=yes node taskrun-modes.mjs AUTO
 *
 * To request a real admission, explicitly set:
 *   VIRA_CONFIRM_TASKRUN_START=yes
 * Use only an authorized isolated test tenant with eligible released Tasks.
 */
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";

const executionModes = new Set(["SINGLE","STRATEGY","COMPOUND","HYBRID"]);
const states = new Set(["PLANNED","ADMITTED","RUNNING","WAITING_USER","WAITING_HOST","WAITING_APPROVAL","PARTIAL","COMPLETED","FAILED","BLOCKED","CANCELLED"]);

export function confirmedRun(response, taskRunId, expectedStatus) {
  const run = response?.body?.taskRun;
  if (response?.status !== expectedStatus || response?.body?.proposalOnly === true || run?.taskRunId !== taskRunId || !executionModes.has(run.mode) || !states.has(run.status)) {
    throw new Error(expectedStatus === 201 ? "TASKRUN_ADMISSION_NOT_CONFIRMED" : "TASKRUN_READBACK_NOT_CONFIRMED");
  }
  return run;
}

export function operationIdentity(suffix) {
  if (typeof suffix !== "string" || !/^[A-Za-z0-9._-]{1,80}$/.test(suffix)) throw new Error("INVALID_TASKRUN_OPERATION_ID");
  return {taskRunId:"task-run-"+suffix, requestId:"request-"+suffix};
}

async function main() {

const supported = new Set(["AUTO", "SINGLE", "STRATEGY", "COMPOUND", "HYBRID"]);

if (process.argv.includes("--help")) {
  console.log([
    "Usage: node taskrun-modes.mjs [AUTO|SINGLE|STRATEGY|COMPOUND|HYBRID]",
    "Required: VIRA_API_URL, VIRA_API_KEY, VIRA_AI_SYSTEM_ID (authorized real AI System)",
    "Optional: VIRA_TASKRUN_INPUT, VIRA_CONNECTION_ID,",
    "  VIRA_TASKRUN_HOST_CAPABILITIES, VIRA_TASKRUN_HYBRID_PLAN_JSON,",
    "  VIRA_TASKRUN_COMPOUND_PLAN_ID, VIRA_READ_TASKRUN_EVIDENCE=yes",
    "  VIRA_TASKRUN_OPERATION_ID (save and reuse only for the same logical operation)",
    "Default: routing proposal only; NO task execution requested.",
    "Routing requires VIRA_CONFIRM_BILLABLE_ROUTING=yes after scope/budget authorization.",
    "To request admission: VIRA_CONFIRM_TASKRUN_START=yes, VIRA_CONFIRM_NON_PRODUCTION=yes, VIRA_TASKRUN_OPERATION_ID (stable caller-owned operation ID).",
  ].join("\n"));
  process.exit(0);
}

const requestedMode = (process.argv[2] || "AUTO").toUpperCase();
if (!supported.has(requestedMode)) {
  throw new Error("Mode must be AUTO, SINGLE, STRATEGY, COMPOUND or HYBRID");
}
for (const key of ["VIRA_API_URL", "VIRA_API_KEY"]) {
  if (!process.env[key]) throw new Error(key + " is required for live Vira routing");
}

const input = process.env.VIRA_TASKRUN_INPUT ||
  "Summarize this support incident and identify what needs verification";

function optionalHybridPlan() {
  if (!process.env.VIRA_TASKRUN_HYBRID_PLAN_JSON) return undefined;
  const value = JSON.parse(process.env.VIRA_TASKRUN_HYBRID_PLAN_JSON);
  if (!Array.isArray(value) || !value.length ||
      value.some((item) => !item || typeof item.semanticTaskKey !== "string" ||
        !["SINGLE", "STRATEGY"].includes(item.mode))) {
    throw new Error("Hybrid plan must be an array of registered semanticTaskKey and mode pairs");
  }
  return value;
}

const hybridPlan = optionalHybridPlan();
const hostCapabilities = (process.env.VIRA_TASKRUN_HOST_CAPABILITIES || "")
  .split(",").map((value) => value.trim()).filter(Boolean);

const connectionId = process.env.VIRA_CONNECTION_ID;
const aiSystemId = process.env.VIRA_AI_SYSTEM_ID?.trim();
if (!aiSystemId) throw new Error("VIRA_AI_SYSTEM_ID is required for scoped routing");
const routeRequest = {
  aiSystemId,
  input,
  requestedMode,
  ...(connectionId ? { connectionId } : {}),
  ...(hostCapabilities.length ? { hostCapabilities } : {}),
  ...(hybridPlan ? { hybridPlan } : {}),
};

const { ViraClient } = await import("@tryvira/sdk");
const vira = new ViraClient({
  baseUrl: process.env.VIRA_API_URL,
  apiKey: process.env.VIRA_API_KEY,
  failureMode: "throw",
});

if (process.env.VIRA_CONFIRM_BILLABLE_ROUTING !== "yes") {
  throw new Error("Routing may consume AI credits; set VIRA_CONFIRM_BILLABLE_ROUTING=yes after authorizing the scope and budget");
}
const startRequested = process.env.VIRA_CONFIRM_TASKRUN_START === "yes";
if (startRequested && process.env.VIRA_CONFIRM_NON_PRODUCTION !== "yes") throw new Error("AUTHORIZED_TEST_SCOPE_REQUIRED");
const ids = operationIdentity(startRequested ? process.env.VIRA_TASKRUN_OPERATION_ID : process.env.VIRA_TASKRUN_OPERATION_ID || randomUUID());
// Stable per logical operation; routing and admission have distinct identities.
const proposal = await vira.resolveTaskRun({...routeRequest,requestId:"route-"+ids.requestId});
if (proposal?.status !== 200) throw new Error("TASKRUN_ROUTE_NOT_CONFIRMED");
const body = proposal?.body;
const decision = body?.route && typeof body.route === "object" ? body.route : body;
console.log(JSON.stringify({
  stage: "route_proposal",
  requestedMode,
  route: typeof decision?.route === "string" ? decision.route : "UNKNOWN",
  proposedMode: decision?.mode ?? null,
  // Do not echo service reasons that may include customer input.
  requestId: proposal?.requestId ?? null,
}, null, 2));

if (process.env.VIRA_CONFIRM_TASKRUN_START !== "yes") {
  console.log("Route-only: no task admission or execution requested.");
  process.exit(0);
}

if (decision?.route !== "ROUTED") {
  throw new Error("Cannot request admission because Vira did not route this task");
}
if (!process.env.VIRA_CONFIRM_NON_PRODUCTION || process.env.VIRA_CONFIRM_NON_PRODUCTION !== "yes") {
  throw new Error("Set VIRA_CONFIRM_NON_PRODUCTION=yes after verifying an authorized non-production scope");
}

const { taskRunId, requestId } = ids;
const compoundPlanId = process.env.VIRA_TASKRUN_COMPOUND_PLAN_ID;
const admitted = await vira.startTaskRun({
  taskRunId,
  requestId,
  aiSystemId,
  input,
  requestedMode,
  ...(connectionId ? { connectionId } : {}),
  ...(hostCapabilities.length ? { hostCapabilities } : {}),
  ...(hybridPlan ? { hybridPlan } : {}),
  ...(compoundPlanId ? { compoundPlanId } : {}),
  budget: { maxChildren: 4, maxCalls: 8 },
}, { idempotencyKey: "task-run:start:" + requestId });

confirmedRun(admitted, taskRunId, 201);
const readback = await vira.getTaskRun(taskRunId);
const state = confirmedRun(readback, taskRunId, 200);
console.log(JSON.stringify({
  stage: "admission_and_readback",
  requestId: admitted?.requestId ?? null,
  taskRunId,
  persistedStatus: state?.status ?? null,
  persistedMode: state?.mode ?? null,
  stateVersion: state?.stateVersion ?? null,
}, null, 2));

// Optional newer SDK readback. Never fall back after a denial.
if (process.env.VIRA_READ_TASKRUN_EVIDENCE === "yes") {
  if (typeof vira.getTaskRunEvidence !== "function") {
    console.log("TaskRun evidence unavailable in installed SDK");
  } else {
    const evidence = await vira.getTaskRunEvidence(taskRunId);
    if (evidence?.status !== 200 || evidence?.body?.evidence?.taskRunId !== taskRunId) throw new Error("TASKRUN_EVIDENCE_NOT_CONFIRMED");
    // Do not print customer payloads or infer final output verification.
    console.log(JSON.stringify({
      stage: "evidence_readback",
      taskRunId,
      evidenceReturned: evidence?.status === 200 && evidence?.body?.evidence?.taskRunId === taskRunId,
      requestId: evidence?.requestId ?? null,
      verifiedFinalAnswer: "not established",
    }, null, 2));
  }
}

// The API may legitimately return WAITING_USER / BLOCKED / FAILED / PARTIAL.
// Never fabricate success or continue a run with an invented stateVersion.
// Never assume the host may execute external actions because route=ROUTED.

}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    console.error("VIRA_TASKRUN_NOT_CONFIRMED; inspect authorized scope, operation identity and persisted state before retrying");
    process.exitCode = 1;
  });
}
