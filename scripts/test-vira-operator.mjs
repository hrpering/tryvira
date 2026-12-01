import test from "node:test";
import assert from "node:assert/strict";
import { GROUPS, OPERATIONS, operation, requireExecutionAuthority, validateUrl, parseArguments, invokeClient, safeSummary, supportedOperations, verifyCredentialScope } from "../skills/vira-operator/scripts/operate.mjs";

test("allowlist is unique and has diverse SDK coverage", () => {
  const all = Object.values(GROUPS).flat();
  assert.ok(all.length > 110, "expected over 110 public SDK operations");
  assert.equal(new Set(all).size, all.length);
  assert.equal(Object.keys(OPERATIONS).length, all.length);
  assert.equal(operation("constructor"), null);
  assert.equal(operation("__proto__"), null);
  assert.equal(operation("request"), null);
});
test("installed SDK capabilities filter unavailable operations", () => {
  const methods=supportedOperations({listPacks:()=>{},startTaskRun:()=>{}});
  assert.deepEqual(methods.map(m=>m.method).sort(),["listPacks","startTaskRun"].sort());
});
test("read-only status is callable without mutation approval", async () => {
  let called = false;
  const result = await invokeClient({getTaskRun: async id => {called=true;return {status:200,body:{taskRunId:id}};}}, "getTaskRun", ["real-id"], {env:{}});
  assert.equal(called,true);
  assert.equal(result.response.body.taskRunId,"real-id");
});
test("mutations are blocked unless explicit confirmation AND scope are present", async () => {
  let called=false;
  const client={releasePack:async()=>{called=true;return {};}};
  await assert.rejects(()=>invokeClient(client,"releasePack",["pack-id"],{env:{}}),/MUTATION_REQUIRES/);
  assert.equal(called,false);
  assert.throws(()=>requireExecutionAuthority({method:"releasePack",confirm:true,acknowledge:"releasePack",env:{VIRA_ALLOW_MUTATIONS:"true"}}),/EXPLICIT_SCOPE/);
  assert.throws(()=>requireExecutionAuthority({method:"releasePack",confirm:true,env:{VIRA_ALLOW_MUTATIONS:"true",VIRA_ORGANIZATION_ID:"o",VIRA_PROJECT_ID:"p",VIRA_ENVIRONMENT_ID:"e"}}),/EXACT_METHOD_ACK/);
});
test("high-impact mutation receives exact-method acknowledgement", async () => {
  let called=false;
  const result=await invokeClient({releasePack:async id=>{called=true;return {status:201,id};}}, "releasePack", ["pack"], {confirm:true,acknowledge:"releasePack",env:{VIRA_ALLOW_MUTATIONS:"true",VIRA_ORGANIZATION_ID:"o",VIRA_PROJECT_ID:"p",VIRA_ENVIRONMENT_ID:"e"}});
  assert.equal(called,true);
  assert.equal(result.response.id,"pack");
});
test("unknown SDK method cannot be invoked, even with confirmation", async () => {
  await assert.rejects(()=>invokeClient({request:async()=>true},"request",[],{confirm:true,env:{VIRA_ALLOW_MUTATIONS:"true"}}),/ALLOWLISTED/);
});
test("proposal-only route is distinct from execution", () => {
  assert.equal(operation("resolveTaskRun").level,"proposal");
  assert.equal(operation("startTaskRun").level,"mutation");
});
test("arguments must use explicit positional array, never an eval expression", () => {
  assert.deepEqual(parseArguments('{"args":[{"requestedMode":"AUTO"}]}'),[{requestedMode:"AUTO"}]);
  assert.throws(()=>parseArguments('{"method":"releasePack"}'),/ARGS_FILE_REQUIRES/);
});
test("url forbids insecure remote service or path with /v1", () => {
  assert.equal(validateUrl("https://example.org/"),"https://example.org");
  assert.equal(validateUrl("http://localhost:4185"),"http://localhost:4185");
  assert.throws(()=>validateUrl("http://example.org"),/HTTPS_REQUIRED/);
  assert.throws(()=>validateUrl("https://example.org/v1"),/CLEAN_DEPLOYMENT_ROOT/);
});
test("content is only visible with explicit permitted output mode", () => {
  const raw={apiKey:"never",body:{content:"authorized response",receiptId:"real"}};
  const output=safeSummary(raw,0,true);
  assert.equal(output.apiKey,"[REDACTED]");
  assert.equal(output.body.content,"authorized response");
  assert.equal(output.body.receiptId,"real");
});
test("status output redacts credentials and customer prompt contents", () => {
  const record=safeSummary({status:200,body:{apiKey:"abc",payload:{secret:"abc"},taskRunId:"id",text:"customer detail"}});
  assert.equal(record.body.apiKey,"[REDACTED]");
  assert.equal(record.body.payload,"[CONTENT_HIDDEN]");
  assert.equal(record.body.taskRunId,"id");
  assert.equal(record.body.text,"[CONTENT_HIDDEN]");
});

test("new SDK operations retain conservative local classification", () => {
  for (const method of ["getTaskRunEvidence","listTaskRuns","listCompoundTaskPlans","getCompoundTaskPlan","getAIUsageReconciliation","listInbox","readNotificationUpdates","getConflictInspection","getOptimizationRun","getAICreditWallet"]) assert.equal(operation(method)?.level,"read",method);
  for (const method of ["saveCompoundTaskPlan","markInboxRead","inspectConflicts"]) assert.equal(operation(method)?.level,"mutation",method);
  for (const method of ["executeManagedChat","bindPackSignalMappings","revokeSignalMapping","resolveConflictInspection","startOptimization","cancelOptimizationRun","reserveAICredits","releaseAICreditReservation"]) assert.equal(operation(method)?.level,"high-impact",method);
});
test("billable route proposal requires authorization, scope and actual AI System",async()=>{
  const env={VIRA_ALLOW_BILLABLE_ROUTING:"true",VIRA_ORGANIZATION_ID:"o",VIRA_PROJECT_ID:"p",VIRA_ENVIRONMENT_ID:"e"};
  let calls=0; const client={resolveTaskRun:async request=>{calls++;return {body:request};}};
  await assert.rejects(()=>invokeClient(client,"resolveTaskRun",[{aiSystemId:"ais"}],{env}),/PROPOSAL_REQUIRES_CONFIRM/);
  await assert.rejects(()=>invokeClient(client,"resolveTaskRun",[{input:"x"}],{confirm:true,env}),/AI_SYSTEM_ID/);
  assert.equal(calls,0);
  await invokeClient(client,"resolveTaskRun",[{aiSystemId:"ais",input:"x"}],{confirm:true,env});
  assert.equal(calls,1);
});
test("owner result retrieval requires explicit content opt-in; missing methods stay unavailable",async()=>{
  let calls=0; const client={getTaskRunEvidence:async()=>{calls++;return {body:{evidence:{}}};}};
  await assert.rejects(()=>invokeClient(client,"getTaskRunEvidence",["run",{includeResult:true}],{env:{}}),/RESULT_READ_REQUIRES/);
  assert.equal(calls,0);
  await invokeClient(client,"getTaskRunEvidence",["run"],{env:{}});
  assert.equal(calls,1);
  await assert.rejects(()=>invokeClient({},"getTaskRunEvidence",["run"],{env:{}}),/METHOD_UNAVAILABLE/);
});

test("customer organization operations use explicit conservative classifications",()=>{
  for (const method of ["listOrganizationUnits","listOrganizationUnitMembers","listProjectOrganizationUnits","listAISystemUnitGrants","listOrganizationBillingAdmins","listNotificationDestinations","previewOrganizationUnitArchive","getPackSignalReadiness","getJob","listEvaluations","listStrategyExecutions"]) assert.equal(operation(method)?.level,"read",method);
  for (const method of ["createOrganizationUnit","archiveOrganizationUnit","setOrganizationUnitMember","bindProjectOrganizationUnit","grantAISystemUnitAccess","revokeAISystemUnitAccess","setOrganizationBillingAdmin","createNotificationDestination","revokeNotificationDestination","queueTaskRunHostDispatch"]) assert.equal(operation(method)?.level,"high-impact",method);
});
test("credential scope preflight stops a wrong or unselected department before a requested operation",async()=>{
  const env={VIRA_ORGANIZATION_ID:"o",VIRA_PROJECT_ID:"p",VIRA_ENVIRONMENT_ID:"e"};
  const base={organizationId:"o",projectId:"p",environmentId:"e"};
  let calls=0;
  const client={resolveCredentialScope:async()=>({...base,organizationUnitId:"dept"}),listPacks:async()=>{calls++;return {status:200};}};
  await assert.rejects(()=>invokeClient(client,"listPacks",[],{env,verifyScope:true}),/DEPARTMENT_MUST_BE_EXPLICIT/);
  await assert.rejects(()=>invokeClient(client,"listPacks",[],{env:{...env,VIRA_ORGANIZATION_UNIT_ID:"other"},verifyScope:true}),/SCOPE_MISMATCH/);
  assert.equal(calls,0);
  await invokeClient(client,"listPacks",[],{env:{...env,VIRA_ORGANIZATION_UNIT_ID:"dept"},verifyScope:true});
  assert.equal(calls,1);
  await assert.rejects(()=>verifyCredentialScope({},env),/CHECK_UNAVAILABLE/);
});
test("notification endpoint secrets remain redacted even with content opt-in",()=>{
  assert.equal(safeSummary({endpoint:"synthetic-secret"},0,true).endpoint,"[REDACTED]");
});
