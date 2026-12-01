import test from "node:test";
import assert from "node:assert/strict";
import {confirmedRun,operationIdentity} from "./taskrun-modes.mjs";
const run={taskRunId:"task-run-op1",mode:"COMPOUND",status:"ADMITTED"};
test("operation identity is deterministic and rejects unsafe or missing IDs",()=>{
  assert.deepEqual(operationIdentity("op1"),{taskRunId:"task-run-op1",requestId:"request-op1"});
  assert.deepEqual(operationIdentity("op1"),operationIdentity("op1"));
  for(const id of [undefined,"","a/b","x".repeat(81)]) assert.throws(()=>operationIdentity(id),/INVALID_TASKRUN_OPERATION_ID/);
});
test("only a scoped real admission with the exact ID and execution mode passes",()=>{
  assert.equal(confirmedRun({status:201,body:{taskRun:run}},run.taskRunId,201),run);
  for(const response of [
    {status:200,body:{taskRun:run}},
    {status:201,body:{taskRun:run,proposalOnly:true}},
    {status:201,body:{taskRun:{...run,taskRunId:"different"}}},
    {status:201,body:{taskRun:{...run,mode:"AUTO"}}},
    {status:403,body:{taskRun:run}},
    {status:201,body:{}},
  ]) assert.throws(()=>confirmedRun(response,run.taskRunId,201),/ADMISSION_NOT_CONFIRMED/);
});
test("a persisted read distinguishes failures from fabricated success",()=>{
  const failed={...run,status:"FAILED"};
  assert.equal(confirmedRun({status:200,body:{taskRun:failed}},run.taskRunId,200).status,"FAILED");
  assert.throws(()=>confirmedRun({status:404,body:{}},run.taskRunId,200),/READBACK_NOT_CONFIRMED/);
  assert.throws(()=>confirmedRun({status:200,body:{taskRun:{...run,status:"SUCCESS"}}},run.taskRunId,200),/READBACK_NOT_CONFIRMED/);
});
