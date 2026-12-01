import test from "node:test";
import assert from "node:assert/strict";
import {readEvidence,summarizeEvidence} from "./taskrun-evidence.mjs";

const fixture={evidence:{taskRunId:"run-a",mode:"COMPOUND",status:"FAILED",stateVersion:3,children:[{output:"private"}],commercialUsagePreview:{status:"SHADOW_NOT_BILLABLE"},compoundTerminalLedger:{status:"TERMINAL_RECONCILED",manifestStatus:"VERIFIED"}},result:{outputs:[{output:"private"}]}};
test("evidence reader uses an existing run and does not expose private content",async()=>{
  let args;
  const summary=await readEvidence({getTaskRunEvidence:async(...a)=>{args=a;return {status:200,body:fixture};}},"run-a");
  assert.deepEqual(args,["run-a"]);
  assert.equal(summary.status,"FAILED");
  assert.equal(summary.verifiedFinalAnswer,"not established");
  assert.equal(summary.manifestStatus,"VERIFIED");
  assert.doesNotMatch(JSON.stringify(summary),/private/);
});
test("missing capability, denial and wrong identity stop without fallback",async()=>{
  await assert.rejects(()=>readEvidence({},"run-a"),/EVIDENCE_UNAVAILABLE/);
  await assert.rejects(()=>readEvidence({getTaskRunEvidence:async()=>({status:403,body:fixture})},"run-a"),/READ_FAILED/);
  assert.throws(()=>summarizeEvidence(fixture,"wrong"),/IDENTITY_OR_SHAPE_INVALID/);
});
