// Local example of owner-scoped SDK result readback. Not a model-output verifier.
// Uses only the public TaskRun response fields; no provider or tool invocation.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const modes = new Set(["SINGLE","STRATEGY","COMPOUND","HYBRID"]);
const states = new Set(["PLANNED","ADMITTED","RUNNING","WAITING_USER","WAITING_HOST","WAITING_APPROVAL","PARTIAL","COMPLETED","FAILED","BLOCKED","CANCELLED"]);
const identityFields = ["taskRunId","requestId","organizationId","projectId","environmentId","organizationUnitId","aiSystemId","conversationId"];
const scopeFields = ["organizationId","projectId","environmentId","organizationUnitId"];
const id = x => typeof x === "string" && x.length > 0 && x.length <= 500 && x === x.trim();
const digest = x => typeof x === "string" && /^[0-9a-f]{64}$/.test(x) && x !== "0".repeat(64);
const object = x => x !== null && typeof x === "object" && !Array.isArray(x);
const fail = () => { throw new Error("MANAGED_TASKRUN_RESULT_NOT_CONFIRMED"); };

export function localReadbackRequest(request) {
  try {
    const url = new URL(request.url);
    const local = ["localhost","127.0.0.1","[::1]"].includes(url.hostname);
    const origin = request.headers.get("origin");
    return local && (!origin || origin === url.origin);
  } catch { return false; }
}

// Process-local, expiring bearer ticket for this local demo; no arbitrary run IDs
// from the browser. Restart invalidates tickets. This is not end-user auth.
export function createReadbackTickets({now = Date.now, secret = randomBytes(32)} = {}) {
  const mac = value => createHmac("sha256",secret).update(value).digest("base64url");
  return {
    issue(identity) {
      if (!identityFields.every(k=>id(identity[k])) || !modes.has(identity.mode)) fail();
      const encoded = Buffer.from(JSON.stringify({...identity,expiresAt:now()+30*60*1000})).toString("base64url");
      return encoded+"."+mac(encoded);
    },
    read(ticket) {
      if (typeof ticket !== "string" || ticket.length > 8192 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(ticket)) fail();
      const [body,signature] = ticket.split(".");
      const expected = Buffer.from(mac(body));
      const actual = Buffer.from(signature);
      if (expected.length !== actual.length || !timingSafeEqual(expected,actual)) fail();
      const parsed = JSON.parse(Buffer.from(body,"base64url").toString("utf8"));
      if (!object(parsed) || !identityFields.every(k=>id(parsed[k])) || !modes.has(parsed.mode) || !Number.isSafeInteger(parsed.expiresAt) || parsed.expiresAt <= now()) fail();
      return parsed;
    },
  };
}

export async function confirmReadbackScope(client, config) {
  const expected = config?.scope;
  if (!expected || !scopeFields.every(k=>id(expected[k])) || !id(config.aiSystemId) || typeof client?.resolveCredentialScope !== "function") fail();
  const actual = await client.resolveCredentialScope(expected,{requireDepartment:true});
  if (!scopeFields.every(k=>actual?.[k]===expected[k])) fail();
  return expected;
}

export function confirmedState(response, identity, expectedStatus = 200) {
  const run = response?.body?.taskRun;
  if (response?.status !== expectedStatus || response?.body?.proposalOnly === true || !object(run)
      || !identityFields.every(k=>id(identity[k]) && run[k] === identity[k])
      || !modes.has(run.mode) || (identity.mode && run.mode !== identity.mode)
      || !states.has(run.status) || !Number.isSafeInteger(run.stateVersion) || run.stateVersion < 0) fail();
  if (identity.minimumVersion !== undefined && (!Number.isSafeInteger(identity.minimumVersion) || run.stateVersion < identity.minimumVersion)) fail();
  if (identity.planDigest !== undefined && run.planDigest !== identity.planDigest) fail();
  if (identity.authorityDigest !== undefined && run.authorityDigest !== identity.authorityDigest) fail();
  if (identity.selectedTaskKeys !== undefined && (!Array.isArray(run.selectedTaskKeys)
      || run.selectedTaskKeys.length !== identity.selectedTaskKeys.length
      || new Set(run.selectedTaskKeys).size !== run.selectedTaskKeys.length
      || identity.selectedTaskKeys.some(k=>!run.selectedTaskKeys.includes(k)))) fail();
  if (run.stateVersion===identity.minimumVersion && Object.hasOwn(identity,"initialCheckpoint")
      && (run.checkpoint?.executionDigest ?? null)!==identity.initialCheckpoint) fail();
  return run;
}

export function bindAdmission(response, identity) {
  const run=confirmedState(response,identity,201);
  const binding={...identity,mode:run.mode,minimumVersion:run.stateVersion};
  if (["COMPOUND","HYBRID"].includes(run.mode)) {
    if (response.body.proposalOnly!==false || run.status!=="ADMITTED"
        || !digest(run.planDigest) || !digest(run.authorityDigest)
        || !Array.isArray(run.selectedTaskKeys) || run.selectedTaskKeys.length<2
        || run.selectedTaskKeys.some(k=>!id(k)) || new Set(run.selectedTaskKeys).size!==run.selectedTaskKeys.length) fail();
    return {...binding,planDigest:run.planDigest,authorityDigest:run.authorityDigest,selectedTaskKeys:[...run.selectedTaskKeys],
      initialCheckpoint:run.checkpoint?.executionDigest ?? null};
  }
  return binding;
}

// Published result envelopes carry content digests. Recompute over ordered JSON
// and compare to the independent state and evidence reads. Reject oversized
// values instead of silently truncating a purported complete output.
function contentDigest(value) {
  const json = JSON.stringify(value,(_,item)=>object(item)
    ? Object.fromEntries(Object.entries(item).sort(([a],[b])=>a.localeCompare(b))) : item);
  if (typeof json !== "string" || Buffer.byteLength(json) > 256*1024) fail();
  return createHash("sha256").update(json).digest("hex");
}

export function confirmedManagedOutput(response, state) {
  const evidence = response?.body?.evidence, result = response?.body?.result;
  if (response?.status !== 200 || !object(evidence) || !object(result) || state.status !== "COMPLETED"
      || !["COMPOUND","HYBRID"].includes(state.mode) || result.status !== "COMPLETED" || result.clientExecutionAllowed !== false
      || !identityFields.every(k=>id(state[k]) && result[k] === state[k])) fail();
  const checkpoint = state.checkpoint?.executionDigest;
  if (![state.planDigest,state.authorityDigest,checkpoint,result.resultDigest].every(digest)) fail();
  const expected = {taskRunId:state.taskRunId,organizationUnitId:state.organizationUnitId,aiSystemId:state.aiSystemId,
    mode:state.mode,status:"COMPLETED",stateVersion:state.stateVersion,planDigest:state.planDigest,
    authorityDigest:state.authorityDigest,checkpointExecutionDigest:checkpoint};
  if (!Object.entries(expected).every(([k,v])=>evidence[k]===v && result[k]===v)) fail();
  const {resultDigest,...envelope}=result;
  if (contentDigest(envelope)!==resultDigest || !Array.isArray(evidence.children) || !Array.isArray(result.outputs)
      || !result.outputs.length || result.outputs.length > 32 || result.outputs.length!==evidence.children.length) fail();
  const keys = state.selectedTaskKeys;
  if (!Array.isArray(keys) || keys.length<2 || keys.some(k=>!id(k)) || new Set(keys).size!==keys.length) fail();
  const nodes = new Set(), receipts = new Set(), selected = new Set();
  const outputs = result.outputs.map(out=>{
    if (!object(out) || ![out.nodeKey,out.semanticTaskKey,out.receiptId].every(id)
        || nodes.has(out.nodeKey) || receipts.has(out.receiptId) || !digest(out.outputDigest)
        || out.output === null || out.output === undefined || contentDigest(out.output)!==out.outputDigest) fail();
    const matches = evidence.children.filter(c=>c?.nodeKey===out.nodeKey);
    const child = matches[0];
    if (matches.length!==1 || child.semanticTaskKey!==out.semanticTaskKey || child.receiptId!==out.receiptId
        || child.outputDigest!==out.outputDigest || child.status!=="COMPLETED" || child.scopeEvidenceStatus!=="VERIFIED") fail();
    nodes.add(out.nodeKey);receipts.add(out.receiptId);selected.add(out.semanticTaskKey);
    return {nodeKey:out.nodeKey,semanticTaskKey:out.semanticTaskKey,output:out.output};
  });
  if (state.mode==="COMPOUND" ? outputs.length!==1 || outputs[0].nodeKey!=="compound-plan" : outputs.length!==keys.length || selected.size!==keys.length || keys.some(k=>!selected.has(k))) fail();
  return {outputs, resultDigest, clientExecutionAllowed:false, finalAnswerVerified:false};
}

export async function readExistingTaskRun(client, identity) {
  const state = confirmedState(await client.getTaskRun(identity.taskRunId),identity);
  const taskRun = {id:state.taskRunId,status:state.status,selectedMode:state.mode};
  if (state.status!=="COMPLETED" || !["COMPOUND","HYBRID"].includes(state.mode)) return {taskRun};
  if (typeof client.getTaskRunEvidence!=="function") fail();
  const managedResult = confirmedManagedOutput(await client.getTaskRunEvidence(identity.taskRunId,{includeResult:true}),state);
  // A retry or concurrent state transition invalidates this read, not a reason
  // to execute again. Check the current persisted version after reading output.
  const latest = confirmedState(await client.getTaskRun(identity.taskRunId),identity);
  if (latest.status!==state.status || latest.stateVersion!==state.stateVersion || latest.mode!==state.mode
      || latest.planDigest!==state.planDigest || latest.authorityDigest!==state.authorityDigest
      || latest.checkpoint?.executionDigest!==state.checkpoint?.executionDigest) fail();
  return {taskRun,managedResult};
}
