/**
 * Read an existing TaskRun without starting a route, admitting a run or executing a tool.
 * The evidence contract is available only when supported by the installed SDK.
 */
import { pathToFileURL } from "node:url";

export function summarizeEvidence(body, taskRunId) {
  const evidence = body?.evidence;
  if (!evidence || evidence.taskRunId !== taskRunId || !Array.isArray(evidence.children)) {
    throw new Error("TASKRUN_EVIDENCE_IDENTITY_OR_SHAPE_INVALID");
  }
  const modes = ["SINGLE","STRATEGY","COMPOUND","HYBRID"];
  const statuses = ["PLANNED","ADMITTED","RUNNING","WAITING_USER","WAITING_HOST","WAITING_APPROVAL","PARTIAL","COMPLETED","FAILED","BLOCKED","CANCELLED"];
  if (!modes.includes(evidence.mode) || !statuses.includes(evidence.status)) {
    throw new Error("TASKRUN_EVIDENCE_STATE_INVALID");
  }
  const preview = evidence.commercialUsagePreview;
  const ledger = evidence.compoundTerminalLedger;
  return {
    taskRunId,
    mode: evidence.mode,
    status: evidence.status,
    stateVersion: Number.isSafeInteger(evidence.stateVersion) && evidence.stateVersion >= 0 ? evidence.stateVersion : null,
    childCount: evidence.children.length,
    commercialUsagePreview: ["SHADOW_NOT_BILLABLE","SHADOW_UNAVAILABLE"].includes(preview?.status) ? preview.status : null,
    compoundTerminalLedger: ["RECONCILIATION_REQUIRED","COMMITTED","TERMINAL_RECONCILED"].includes(ledger?.status) ? ledger.status : null,
    manifestStatus: ["NOT_RECONCILED","LEGACY_UNBOUND","VERIFIED"].includes(ledger?.manifestStatus) ? ledger.manifestStatus : null,
    verifiedFinalAnswer: "not established",
  };
}

export async function readEvidence(client, taskRunId) {
  if (typeof taskRunId !== "string" || !taskRunId.trim()) throw new Error("TASKRUN_ID_REQUIRED");
  if (typeof client?.getTaskRunEvidence !== "function") throw new Error("INSTALLED_SDK_EVIDENCE_UNAVAILABLE");
  const response = await client.getTaskRunEvidence(taskRunId);
  if (response?.status !== 200) throw new Error("TASKRUN_EVIDENCE_READ_FAILED");
  return summarizeEvidence(response.body, taskRunId);
}

async function main() {
  const taskRunId = process.env.VIRA_TASK_RUN_ID?.trim();
  if (!taskRunId || !process.env.VIRA_API_URL || !process.env.VIRA_API_KEY) {
    throw new Error("VIRA_TASK_RUN_ID, VIRA_API_URL and VIRA_API_KEY are required");
  }
  const { ViraClient } = await import("@tryvira/sdk");
  const client = new ViraClient({baseUrl:process.env.VIRA_API_URL,apiKey:process.env.VIRA_API_KEY,failureMode:"throw"});
  console.log(JSON.stringify(await readEvidence(client,taskRunId),null,2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    // SDK errors may contain customer payloads. Keep the default CLI diagnostic generic.
    console.error("VIRA_TASKRUN_EVIDENCE_UNAVAILABLE_OR_DENIED; inspect installed SDK, credential scope and run identity");
    process.exitCode = 1;
  });
}
