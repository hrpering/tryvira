import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { confirmedManagedOutput, createReadbackTickets, readExistingTaskRun, localReadbackRequest, bindAdmission } from "../src/managed-result.mjs";
import {createSupportHandler} from "../src/support-handler.mjs";

const scope={organizationId:"org-example",projectId:"project-example",environmentId:"env-example",organizationUnitId:"unit-example"};
const identity={...scope,aiSystemId:"system-example",taskRunId:"run-example",requestId:"request-example",conversationId:"conversation-example",mode:"HYBRID"};
const hash=value=>createHash("sha256").update(JSON.stringify(value,(_,item)=>item&&typeof item==="object"&&!Array.isArray(item)?Object.fromEntries(Object.entries(item).sort(([a],[b])=>a.localeCompare(b))):item)).digest("hex");
function fixture(overrides={}) {
  const state={...identity,status:"COMPLETED",stateVersion:4,planDigest:"a".repeat(64),authorityDigest:"b".repeat(64),checkpoint:{executionDigest:"c".repeat(64)},selectedTaskKeys:["support.summary","support.next_steps"],...overrides};
  const outputs=state.mode==="COMPOUND"?[{nodeKey:"compound-plan",semanticTaskKey:"compound-plan",receiptId:"receipt-1",output:{summary:"Synthetic output"}}]:state.selectedTaskKeys.map((semanticTaskKey,i)=>({nodeKey:"node-"+i,semanticTaskKey,receiptId:"receipt-"+i,output:{summary:"Synthetic output "+i}}));
  for(const o of outputs)o.outputDigest=hash(o.output);
  const result={...Object.fromEntries(Object.keys(identity).map(k=>[k,state[k]])),status:state.status,stateVersion:state.stateVersion,planDigest:state.planDigest,authorityDigest:state.authorityDigest,checkpointExecutionDigest:state.checkpoint.executionDigest,clientExecutionAllowed:false,outputs};
  const evidence={taskRunId:state.taskRunId,organizationUnitId:state.organizationUnitId,aiSystemId:state.aiSystemId,mode:state.mode,status:state.status,stateVersion:state.stateVersion,planDigest:state.planDigest,authorityDigest:state.authorityDigest,checkpointExecutionDigest:state.checkpoint.executionDigest,children:outputs.map(({output,...rest})=>({...rest,status:"COMPLETED",scopeEvidenceStatus:"VERIFIED"}))};
  return {state,envelope:{status:200,body:{evidence,result:{...result,resultDigest:hash(result)}}}};
}
test("both managed modes expose separately labelled results, not chatbot answers",()=>{
  for(const mode of ["COMPOUND","HYBRID"]){const f=fixture({mode});const r=confirmedManagedOutput(f.envelope,f.state);assert.equal(r.finalAnswerVerified,false);assert.equal(r.clientExecutionAllowed,false);assert.equal(r.outputs.length,mode==="COMPOUND"?1:2);}
});
test("tampered result, stale checkpoint, wrong identity and unverified children are rejected",()=>{
  const cases=[
    f=>{f.envelope.body.result.outputs[0].output.summary="changed"},
    f=>{f.envelope.body.result.resultDigest="f".repeat(64)},
    f=>{f.envelope.body.evidence.checkpointExecutionDigest="d".repeat(64)},
    f=>{f.envelope.body.result.organizationUnitId="other"},
    f=>{f.envelope.body.evidence.children[0].scopeEvidenceStatus="LEGACY_UNBOUND"},
    f=>{f.envelope.body.evidence.children.pop()},
    f=>{f.envelope.body.evidence.stateVersion=3},
    f=>{f.envelope.body.result.clientExecutionAllowed=true},
    f=>{f.state.status="FAILED"},
  ];
  for(const tamper of cases){const f=fixture();tamper(f);assert.throws(()=>confirmedManagedOutput(f.envelope,f.state),/NOT_CONFIRMED/);}
});
test("read-only lookup never requests raw result for pending, failed or SINGLE runs",async()=>{
  for(const state of [{status:"RUNNING",mode:"HYBRID"},{status:"FAILED",mode:"HYBRID"},{status:"COMPLETED",mode:"SINGLE"}]){
    const f=fixture(state);let calls=0;
    const r=await readExistingTaskRun({getTaskRun:async()=>({status:200,body:{taskRun:f.state}}),getTaskRunEvidence:async()=>{calls++;throw Error("unexpected")}}, {...identity,mode:state.mode});
    assert.equal(r.managedResult,undefined);assert.equal(calls,0);
  }
});
test("readback rejects a concurrent state change after the owner result read",async()=>{
  const f=fixture();let reads=0;
  const client={getTaskRun:async()=>({status:200,body:{taskRun:{...f.state,stateVersion:reads++===0?4:5}}}),getTaskRunEvidence:async(id,options)=>{assert.equal(id,identity.taskRunId);assert.deepEqual(options,{includeResult:true});return f.envelope}};
  await assert.rejects(()=>readExistingTaskRun(client,identity),/NOT_CONFIRMED/);
});
test("tickets are scoped, tamper resistant, expire and die on process replacement",()=>{
  let now=100;const t=createReadbackTickets({now:()=>now,secret:Buffer.alloc(32,7)});
  const token=t.issue(identity);assert.equal(t.read(token).taskRunId,identity.taskRunId);
  assert.throws(()=>t.read(token+"x"),/NOT_CONFIRMED/);
  assert.throws(()=>createReadbackTickets({secret:Buffer.alloc(32,8)}).read(token),/NOT_CONFIRMED/);
  now+=30*60*1000;assert.throws(()=>t.read(token),/NOT_CONFIRMED/);
});
test("viewer is limited to local same-origin requests",()=>{
  assert.equal(localReadbackRequest(new Request("http://localhost:3000/api/support",{headers:{origin:"http://localhost:3000"}})),true);
  assert.equal(localReadbackRequest(new Request("http://localhost:3000/api/support",{headers:{origin:"https://other.example"}})),false);
  assert.equal(localReadbackRequest(new Request("https://public.example/api/support")),false);
});
test("route issues a local readback ticket, reads the same run, and never calls a model or re-admits",async()=>{
  let starts=0, reads=0, evidenceReads=0, f;
  const config={baseUrl:"https://api.example.invalid",apiKey:"test-only",scope,aiSystemId:identity.aiSystemId,managedReadback:true};
  const client={resolveCredentialScope:async()=>scope,startTaskRun:async input=>{starts++;f=fixture({...scope,...input,mode:"HYBRID"});return {status:201,body:{proposalOnly:false,taskRun:{...f.state,status:"ADMITTED",stateVersion:1,checkpoint:undefined}}}},getTaskRun:async()=>{reads++;return {status:200,body:{taskRun:f.state}}},getTaskRunEvidence:async()=>{evidenceReads++;return f.envelope}};
  const handle=createSupportHandler({getViraConfig:()=>config,createVira:()=>client,runAgent:async()=>{throw Error("no model")}});
  const req=body=>new Request("http://localhost:3000/api/support",{method:"POST",headers:{"content-type":"application/json","idempotency-key":"synthetic-operation"},body:JSON.stringify(body)});
  const response=await handle(req({viraMode:"on",observe:false,showRuntimeCheck:true,messages:[{role:"user",content:"Synthetic request"}]}));
  assert.equal(response.status,202);const admission=await response.json();assert.ok(admission.readbackToken);assert.equal(admission.answer,undefined);
  const output=await handle(req({action:"readback",readbackToken:admission.readbackToken}));
  assert.equal(output.status,200);assert.equal(output.headers.get("cache-control"),"no-store");const result=await output.json();assert.equal(result.status,"MANAGED_TASKRUN_RESULT_AVAILABLE");assert.equal(result.managedResult.finalAnswerVerified,false);assert.equal(result.answer,undefined);assert.equal(starts,1);assert.equal(evidenceReads,1);assert.equal(reads,3);
  const tampered=await handle(req({action:"readback",readbackToken:admission.readbackToken+"x"}));assert.equal(tampered.status,409);assert.equal(starts,1);assert.equal(evidenceReads,1);
});
test("disabled or mismatched credential scope cannot retrieve output",async()=>{
  const config={scope,aiSystemId:identity.aiSystemId,managedReadback:false};
  const req=new Request("http://localhost:3000/api/support",{method:"POST",body:JSON.stringify({action:"readback",readbackToken:"fake"})});
  const handle=createSupportHandler({getViraConfig:()=>config,createVira:()=>{throw Error("must not initialize")}});
  assert.equal((await handle(req)).status,403);
  const f=fixture();
  await assert.rejects(()=>readExistingTaskRun({getTaskRun:async()=>({status:200,body:{taskRun:{...f.state,organizationUnitId:"other"}}})},identity),/NOT_CONFIRMED/);
});

test("managed readback remains bound to the admission plan and authority",async()=>{
  const f=fixture();
  const admitted={status:201,body:{proposalOnly:false,taskRun:{...f.state,status:"ADMITTED",stateVersion:1,checkpoint:undefined}}};
  const binding=bindAdmission(admitted,identity);
  assert.equal(binding.planDigest,f.state.planDigest);
  for (const state of [{...f.state,planDigest:"d".repeat(64)},{...f.state,authorityDigest:"e".repeat(64)},{...f.state,stateVersion:0},{...f.state,selectedTaskKeys:["other","support.next_steps"]}]) {
    await assert.rejects(()=>readExistingTaskRun({getTaskRun:async()=>({status:200,body:{taskRun:state}})},binding),/NOT_CONFIRMED/);
  }
});
