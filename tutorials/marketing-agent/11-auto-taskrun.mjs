/**
 * Canonical app-facing step after a reviewed, evaluated and released Pack.
 *
 * Real Vira API only: AUTO TaskRun admission and persisted state readback.
 * Does not manufacture provider output, validation results or child receipts.
 * Last-mile verified chat output must be supplied by the actual connected
 * provider/verification boundary, which is not exposed by this sample.
 */
import { required, vira } from "./_client.mjs";
import { requireSafeTutorialScope } from "./guard.mjs";

requireSafeTutorialScope();
if (process.env.VIRA_TUTORIAL_CONFIRM_AUTO_TASKRUN !== "true") {
  throw new Error(
    "Set VIRA_TUTORIAL_CONFIRM_AUTO_TASKRUN=true only after approving an eligible released Pack and confirming authorized non-production host capabilities",
  );
}
const connectionId = required("VIRA_CONNECTION_ID");
const aiSystemId = required("VIRA_AI_SYSTEM_ID");
const input = process.env.VIRA_TUTORIAL_TASKRUN_PROMPT ||
  "Build a full-funnel launch plan for a B2B membership product without inventing campaign results.";
const suffix = required("VIRA_TASKRUN_OPERATION_ID");
if (!/^[A-Za-z0-9._-]{1,80}$/.test(suffix)) throw new Error("INVALID_TASKRUN_OPERATION_ID");
const taskRunId = "marketing-taskrun-" + suffix;
const requestId = "marketing-request-" + suffix;

const admitted = await vira.startTaskRun({
  taskRunId, requestId, aiSystemId, input, requestedMode: "AUTO", connectionId,
  budget: { maxChildren: 4, maxCalls: 8 },
}, { idempotencyKey: "tutorial:taskrun:start:" + requestId });
const run = admitted?.body?.taskRun;
const modes = new Set(["SINGLE","STRATEGY","COMPOUND","HYBRID"]);
const states = new Set(["PLANNED","ADMITTED","RUNNING","WAITING_USER","WAITING_HOST","WAITING_APPROVAL","PARTIAL","COMPLETED","FAILED","BLOCKED","CANCELLED"]);
if (admitted?.status !== 201 || admitted?.body?.proposalOnly === true || !run || run.taskRunId !== taskRunId || !modes.has(run.mode) || !states.has(run.status)) {
  console.log(JSON.stringify({
    admitted: false,
    // Do not expose the raw route or failure reason.
    requestId: admitted?.requestId ?? null,
  }, null, 2));
  throw new Error("TASKRUN_NOT_ADMITTED");
}
const read = await vira.getTaskRun(taskRunId);
const state = read?.body?.taskRun;
if (read?.status !== 200 || !state || state.taskRunId !== taskRunId || !modes.has(state.mode) || !states.has(state.status)) {
  throw new Error("TASKRUN_READBACK_NOT_CONFIRMED");
}
const events = await vira.listTaskRunEvents(taskRunId);
if (events?.status !== 200) throw new Error("TASKRUN_EVENTS_NOT_CONFIRMED");
console.log(JSON.stringify({
  admitted: true,
  taskRunId,
  selectedMode: state.mode,
  status: state.status,
  stateVersion: state.stateVersion ?? null,
  eventCount: Array.isArray(events?.body?.events) ? events.body.events.length : null,
  verifiedProviderResponse: false,
  reason: "No separately verified provider/chat output is exposed by this public TaskRun sample.",
}, null, 2));
// Do not invent stateVersion, an execution/verification receipt or a chatbot reply.
