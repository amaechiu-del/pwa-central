import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import {createLocalAcademyDraftPlan} from "../src/local-academy-draft-plan.js";
import {createStudioProviderEnvelope,createStudioProviderBuilderExecutor} from "../src/studio-provider-builder.js";
import {createRegenerationQueue} from "../src/regeneration-queue.js";
import {runBuilderTick} from "../src/builder-orchestrator.js";
let DatabaseSync;try{({DatabaseSync}=await import("node:sqlite"))}catch{}
const sqlTest=(name,fn)=>test(name,{skip:DatabaseSync?false:"Node SQLite unavailable"},fn);
const hash=v=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
const config=JSON.parse(readFileSync(new URL("../config/deis-builder-lanes.json",import.meta.url)));
const settings={...config,executionEnabled:true,lanes:config.lanes.map(l=>["lesson","assessment","visual"].includes(l.id)?{...l,capabilityVerified:true,assignedExecutor:"studio"}:l)};
const plan=createLocalAcademyDraftPlan({academy:"high-school",courseId:"jss1-maths",authorityId:"NERDC",qualification:"JSS1",subject:"Mathematics",country:"NG",currentTopics:[{id:"fractions",title:"Fractions",objectives:["Identify equivalent fractions"]}],questionCount:1});
const aviation=createLocalAcademyDraftPlan({academy:"aviation-academy",courseId:"ppl-met",authorityId:"NCAA-NG",qualification:"PPL",subject:"Meteorology",country:"NG",currentTopics:[{id:"clouds",title:"Clouds",objectives:["Describe cloud types in training"]}],questionCount:1});
const context={tenantId:"academy-a",actorId:"instructor-a",provider:"openai-responses",model:"configured-model",maxOutputTokens:256,timeoutMs:1000};
const question={question:"What is 1/2 equivalent to?",options:["2/4","1/4","3/4","1/3"],correctOptionIndex:0,explanation:"Multiply numerator and denominator by two.",origin:"original",officialExamMaterial:false};
const makeResult=j=>j.kind==="questions"?{questions:[question]}:j.kind==="lesson"?{body:"Original draft lesson"}:{prompt:"Draft visual prompt"};
const fake=(envelope,c,changes={})=>{
 const {tenantId,actorId,provider,model,maxOutputTokens,timeoutMs}=c,result=makeResult(envelope.job);
 return {contractVersion:envelope.contractVersion,requestId:envelope.requestId,result,metadata:{
  engine:"configured-text-provider",provider,model,requestDigest:hash({tenantId,actorId,provider,model,draft:envelope,maxOutputTokens,timeoutMs}),
  outputDigest:hash(result),reviewMode:envelope.job.reviewMode,reviewGatePassed:envelope.job.reviewMode==="optional",sourceStatus:"unverified",
  origin:"ai-generated-practice-draft",originalityVerified:false,officialClaimsAllowed:false,officialExamMaterial:false,publicationAllowed:false,
  productionApprovalRequired:true,providerCalls:1,additionalSpend:0,automaticRetry:false,...changes}};
};
function fixture(t){
 const sql=new DatabaseSync(":memory:");t.after(()=>sql.close());
 for(const s of ["deis-regeneration-queue","deis-builder-leases","deis-builder-retries","deis-builder-results"])sql.exec(readFileSync(new URL("../schemas/"+s+".sql",import.meta.url),"utf8"));
 const db={prepare(s){return {bind(...a){const stmt=sql.prepare(s);return {all:async()=>({results:stmt.all(...a)}),first:async()=>stmt.get(...a)??null,run:async()=>({meta:{changes:Number(stmt.run(...a).changes)}})}}}},
  async batch(stmts){sql.exec("BEGIN");try{const r=[];for(const s of stmts)r.push(await s.run());sql.exec("COMMIT");return r}catch(e){sql.exec("ROLLBACK");throw e}}};
 const clock=()=>1000;
 const seed=async p=>createRegenerationQueue(db).enqueue(p.plan,{verifyExisting:true});
 const run=(p,executor,authorize=async()=>true)=>runBuilderTick({db,config:settings,registrations:[{id:"studio",capacity:3,enabled:true,capabilityVerified:true,executors:new Map(["lesson","practiceQuestions","visualAids"].map(k=>[k,executor]))}],sourceId:p.syllabus.sourceId,targetVersion:p.syllabus.version,authorize,clock});
 const pending=()=>sql.prepare("SELECT result_json FROM deis_builder_results").all().map(x=>JSON.parse(x.result_json));
 return {sql,db,clock,seed,run,pending};
}
const input=p=>({syllabus:p.syllabus,instructionVersion:"approved-draft-v1",questionCount:1,reviewMode:"optional"});
const scope=(job,leaseToken,extra={})=>({approved:true,jobId:job.jobId,leaseToken,...context,...extra});
const executor=(p,transport,authorizeProviderJob=async(job,token)=>scope(job,token))=>createStudioProviderBuilderExecutor({loadDraftInputs:async()=>input(p),authorizeProviderJob,transport});
test("stable durable-job replay key across instruction revisions and selected brief only",async()=>{
 const job={...plan.plan.jobs.find(j=>j.kind==="lesson"),executionAuthorized:true};
 const a=await createStudioProviderEnvelope({job,...input(plan)}),b=await createStudioProviderEnvelope({job,...input(plan),instructionVersion:"v2",approvedInstruction:"Use worked examples."});
 assert.equal(a.envelope.requestId,b.envelope.requestId);
 assert.equal(JSON.parse(a.envelope.job.brief).objectives[0],"Identify equivalent fractions");
 assert.ok(!a.envelope.job.brief.includes(plan.syllabus.sourceId));
 assert.notEqual(a.request.input.instructionVersion,b.request.input.instructionVersion);
 assert.notEqual(a.envelope.job.brief,b.envelope.job.brief);
 assert.equal(JSON.parse(b.envelope.job.brief).approvedInstruction,"Use worked examples.");
 await assert.rejects(createStudioProviderEnvelope({job,...input(plan),approvedInstruction:"x".repeat(4001)}),/instruction revision/);
 await assert.rejects(createStudioProviderEnvelope({job,...input(aviation)}),/matching syllabus/);
});
sqlTest("existing builder tick processes lesson then questions/visual, stores only pending scoped drafts",async t=>{
 const f=fixture(t);await f.seed(plan);await f.seed(aviation);
 let calls=0;const run=executor(plan,async(e,c)=>{calls++;return fake(e,c)});
 assert.equal((await f.run(plan,run)).results[0].status,"completed");
 const second=await f.run(plan,run);assert.equal(second.results.length,2);assert.ok(second.results.every(r=>r.status==="completed"));
 assert.equal((await f.run(plan,run)).results.length,0);assert.equal(calls,3);
 assert.equal(f.pending().length,3);assert.ok(f.pending().every(r=>r.reviewStatus==="pending"&&!r.publicationAllowed&&!r.officialSourceVerified&&!r.originalityVerified));
 assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM deis_regeneration_jobs WHERE source_id=? AND status='completed'").get(aviation.syllabus.sourceId).n,0);
});
sqlTest("provider timeout or rate limit is reconciled, not automatically retried",async t=>{
 const f=fixture(t);await f.seed(plan);let calls=0;const run=executor(plan,async()=>{calls++;throw Object.assign(Error("ambiguous"),{status:429,name:"TimeoutError"})});
 assert.equal((await f.run(plan,run)).results[0].status,"review-required");
 assert.equal((await f.run(plan,run)).results.length,0);
 assert.equal(calls,1);assert.equal(f.pending().length,0);
 assert.equal(f.sql.prepare("SELECT next_attempt_at FROM deis_builder_retries").get().next_attempt_at,null);
});
sqlTest("strict additional provider grant and response digest prevent unauthorized transport/storage",async t=>{
 const f=fixture(t);await f.seed(plan);let calls=0;
 const run=executor(plan,async()=>{calls++;throw Error("should not call")},async(job,token)=>scope(job,token,{leaseToken:"wrong"}));
 assert.equal((await f.run(plan,run)).results[0].status,"review-required");assert.equal(calls,0);
 const f2=fixture(t);await f2.seed(plan);
 const tampered=executor(plan,async(e,c)=>fake(e,{...c,tenantId:"academy-b"}));
 assert.equal((await f2.run(plan,tampered)).results[0].status,"review-required");assert.equal(f2.pending().length,0);
});
sqlTest("host authorization false blocks provider and storage without consuming draft job",async t=>{
 const f=fixture(t);await f.seed(plan);let calls=0;
 assert.equal((await f.run(plan,executor(plan,async()=>{calls++}),async()=>false)).results.length,0);
 assert.equal(calls,0);assert.equal(f.pending().length,0);
});
// Studio CI supplies exact checked-out repository root. The default central
// workflow never downloads dependencies or contacts any provider.
test("pinned Studio quota + actual provider adapter + academy queue; generated outputs are draft-only",
 {skip:!DatabaseSync||!process.env.DEIS_STUDIO_PROVIDER_ROOT},async t=>{
 const root=pathToFileURL(process.env.DEIS_STUDIO_PROVIDER_ROOT.replace(/\/$/,"")+"/");
 const {createDeisProviderQuota}=await import(new URL("cloudflare-studio/deis/provider-quota.mjs",root));
 const {executeOpenAIDeisDraft}=await import(new URL("cloudflare-studio/deis/openai-text-adapter.mjs",root));
 const f=fixture(t);await f.seed(plan);await f.seed(aviation);
 f.sql.exec(readFileSync(new URL("rapid-build/staging/media/quota-schema.sql",root),"utf8"));
 const w=f.sql.prepare("INSERT INTO studio_media_quota_windows VALUES(?,?,?,?,?,?,0,100000,1,1)");
 w.run("text","openai-responses","configured-model","deis-text","a".repeat(64),1536);
 f.sql.prepare("INSERT INTO studio_media_quota_members VALUES(?,?,?)").run("text",context.tenantId,1536);
 const quota=createDeisProviderQuota({db:f.db,windowId:"text",...context,clock:f.clock,
  verifyRights:s=>({...s,verified:true,providerCapabilityVerified:true,contentRightsVerified:true,additionalSpend:0,automaticOverage:false,evidenceDigest:"b".repeat(64),expiresAt:100000})});
 let calls=0;
 const client={responses:{create:async(p,o)=>{
  calls++;assert.equal(o.maxRetries,0);assert.equal(p.store,false);
  const j=JSON.parse(p.input);
  const output=j.kind==="questions"?{questions:[question]}:j.kind==="illustration"?{visualPrompt:"Draw the concept"}:{body:"Original training draft",workedExample:"Example",objectives:["Understand concept"]};
  return {status:"completed",output:[{type:"message",role:"assistant",content:[{type:"output_text"}]}],output_text:JSON.stringify(output),usage:{output_tokens:64}};
 }}};
 const transport=(request,c)=>executeOpenAIDeisDraft({client,request,...c,...quota,clock:f.clock});
 for(const p of [plan,aviation]){
  const run=executor(p,transport);
  assert.equal((await f.run(p,run)).results[0].status,"completed");
  assert.ok((await f.run(p,run)).results.every(r=>r.status==="completed"));
 }
 assert.equal(calls,6);assert.equal(f.pending().length,6);
 assert.equal(f.sql.prepare("SELECT SUM(units) n FROM studio_media_quota_reservations").get().n,1536);
 assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM studio_media_quota_reservations WHERE status='produced'").get().n,6);
 const job={...plan.plan.jobs.find(j=>j.kind==="lesson"),executionAuthorized:true};
 const {envelope}=await createStudioProviderEnvelope({job,...input(plan)});
 await assert.rejects(transport(envelope,context),/reservation required/);assert.equal(calls,6);
});


sqlTest("tampered provider output cannot enter the course assembly result store",async t=>{
 const f=fixture(t);await f.seed(plan);
 const run=executor(plan,async(e,c)=>{
  const response=fake(e,c);
  response.result.body="Changed after digest calculation";
  return response;
 });
 assert.equal((await f.run(plan,run)).results[0].status,"review-required");
 assert.equal(f.pending().length,0);
 assert.equal((await f.run(plan,run)).results.length,0);
});
sqlTest("provider cannot elevate a draft to official or publishable content",async t=>{
 const f=fixture(t);await f.seed(plan);
 const run=executor(plan,async(e,c)=>fake(e,c,{publicationAllowed:true,officialClaimsAllowed:true}));
 assert.equal((await f.run(plan,run)).results[0].status,"review-required");
 assert.equal(f.pending().length,0);
});
