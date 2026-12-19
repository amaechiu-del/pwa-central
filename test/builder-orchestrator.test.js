import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {compileBuilderRegistry} from "../src/builder-registry.js";
import {createCurriculumRegeneration} from "../src/curriculum-regeneration.js";
import {createRegenerationQueue} from "../src/regeneration-queue.js";
import {runBuilderTick,loadBuilderSnapshot} from "../src/builder-orchestrator.js";
import {createBuilderLease} from "../src/builder-lease.js";
import {createBuilderResults} from "../src/builder-results.js";

const defaultConfig=JSON.parse(readFileSync(new URL("../config/deis-builder-lanes.json",import.meta.url)));
const config={...defaultConfig,executionEnabled:true,lanes:defaultConfig.lanes.map(l=>
  ["lesson","assessment"].includes(l.id)?{...l,capabilityVerified:true,assignedExecutor:"builder"}:l)};
const pending=()=>({publicationAllowed:false,reviewStatus:"pending",content:"original draft"});
const register=(executor=pending)=>[{id:"builder",capacity:1,enabled:true,capabilityVerified:true,
  executors:new Map([["lesson",executor],["mockExam",executor]])}];

test("registry requires both lane and provider verification, shares executor capacity",()=>{
  assert.deepEqual(compileBuilderRegistry(defaultConfig,register()),[]);
  assert.deepEqual(compileBuilderRegistry(config,[{...register()[0],capabilityVerified:false}]),[]);
  const [b]=compileBuilderRegistry(config,register());
  assert.equal(b.capacity,1);assert.deepEqual(b.kinds,["lesson","mockExam"]);
  assert.throws(()=>compileBuilderRegistry(config,[...register(),...register()]),/registration/);
});
test("disabled by default without opening storage",async()=>{
  const r=await runBuilderTick({config:defaultConfig,registrations:register(),db:null});
  assert.equal(r.status,"disabled");assert.equal(r.publicationAllowed,false);
});

// Node's actual SQLite engine, using the D1 prepare/bind/first/run/all/batch contract.
// Node 22.13+ or 24 required for SQL integration tests; no network or real database.
let DatabaseSync;
try {({DatabaseSync}=await import("node:sqlite"));} catch {}
const sqlTest=(name,fn)=>test(name,{skip:DatabaseSync?false:"Node SQLite unavailable (requires Node 22.13+)"},fn);
function fixture(t){
  const sqlite=new DatabaseSync(":memory:");
  t.after(()=>sqlite.close());
  for(const name of ["deis-regeneration-queue","deis-builder-leases","deis-builder-retries","deis-builder-results"])
    sqlite.exec(readFileSync(new URL("../schemas/"+name+".sql",import.meta.url),"utf8"));
  const db={
    prepare(sql){return {bind(...args){
      const stmt=sqlite.prepare(sql);
      return {all:async()=>({results:stmt.all(...args)}),first:async()=>stmt.get(...args)??null,
        run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};
    }};},
    async batch(stmts){
      sqlite.exec("BEGIN");try{const rows=[];for(const stmt of stmts)rows.push(await stmt.run());sqlite.exec("COMMIT");return rows;}
      catch(e){sqlite.exec("ROLLBACK");throw e;}
    }
  };
  let now=1000;const clock=()=>now;
  async function seed(sourceId,remove=false){
    const previous={sourceId,version:"1",items:[{id:"topic",title:"Old"}]};
    const current={sourceId,version:"2",items:remove?[]:[{id:"topic",title:"New"}]};
    const plan=createCurriculumRegeneration({previous,current,artifacts:[
      {id:"lesson",kind:"lesson",dependsOn:["topic"]},{id:"exam",kind:"mockExam",dependsOn:["lesson"]}
    ]});
    await createRegenerationQueue(db).enqueue(plan);return plan.jobs;
  }
  const run=(sourceId,registrations=register(),authorize=async()=>true)=>runBuilderTick({
    db,config,registrations,sourceId,targetVersion:"2",authorize,clock
  });
  return {sqlite,db,clock,advance:ms=>now+=ms,seed,run};
}
sqlTest("durable curriculum plan completes parent then child, never publishes",async t=>{
  const f=fixture(t);const jobs=await f.seed("math");await f.seed("aviation");
  const first=await f.run("math");assert.equal(first.results[0].jobId,jobs[0].jobId);
  assert.equal(first.results[0].status,"completed");
  const second=await f.run("math");assert.equal(second.results[0].jobId,jobs[1].jobId);
  assert.equal(second.results[0].status,"completed");
  const rows=f.sqlite.prepare("SELECT result_json FROM deis_builder_results").all();
  assert.equal(rows.length,2);assert.ok(rows.every(r=>JSON.parse(r.result_json).publicationAllowed===false));
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM deis_regeneration_jobs WHERE source_id='aviation' AND status='queued'").get().n,2);
});
sqlTest("retry state survives new tick, respects delay and reaches review limit",async t=>{
  const f=fixture(t);await f.seed("math");
  const error=Object.assign(new Error("limit"),{status:429});
  let calls=0;const registrations=register(async()=>{calls++;throw error;});
  for(let n=1;n<=6;n++){
    const r=await f.run("math",registrations);
    assert.equal(r.results[0].status,n===6?"review-required":"retry-scheduled");
    assert.equal(f.sqlite.prepare("SELECT attempts FROM deis_builder_retries").get().attempts,n);
    assert.equal((await f.run("math",registrations)).results.length,0);
    f.advance(300001);
  }
  assert.equal(calls,6);assert.equal((await f.run("math")).results.length,0);
});
sqlTest("atomic lease capacity across scopes, dependency and retry guards, stale token rejected",async t=>{
  const f=fixture(t);const [a,child]=await f.seed("math");const [b]=await f.seed("aviation");
  const lease=createBuilderLease(f.db,{clock:f.clock});
  const request=jobId=>({jobId,ownerId:"builder",capacity:1,expectedAttempts:0});
  assert.equal(await lease.acquire({...request(child.jobId),dependencyJobIds:[a.jobId]}),null);
  assert.equal(await lease.acquire({...request(a.jobId),expectedAttempts:1}),null);
  const [la,lb]=await Promise.all([lease.acquire(request(a.jobId)),lease.acquire(request(b.jobId))]);
  assert.ok(la);assert.equal(lb,null);
  assert.equal((await f.run("aviation")).results.length,0);
  f.advance(120001);
  const replacement=await lease.acquire(request(a.jobId));assert.ok(replacement);
  assert.notEqual(replacement.token,la.token);
  assert.equal((await createBuilderResults(f.db,{clock:f.clock}).complete({jobId:a.jobId,token:la.token,result:pending()})).accepted,false);
  assert.equal(await lease.release({jobId:a.jobId,token:la.token}),false);
  assert.equal(await lease.release(replacement),true);
  assert.ok(await lease.acquire(request(b.jobId)));
});
sqlTest("authorization is strict and removal is blocked before any provider invocation",async t=>{
  const f=fixture(t);await f.seed("math");await f.seed("removed",true);
  let called=0;const registrations=register(()=>{called++;return pending();});
  assert.equal((await f.run("math",registrations,async()=>"yes")).results.length,0);
  assert.equal((await f.run("math",registrations,async(_,builder)=>builder===null)).results[0].status,"authorization-required");
  assert.equal((await f.run("removed",registrations)).results.length,0);
  assert.equal(called,0);
});
sqlTest("missing or cyclic dependencies and tampered persisted authority fail closed",async t=>{
  const f=fixture(t);const jobs=await f.seed("math");
  const update=f.sqlite.prepare("UPDATE deis_regeneration_jobs SET payload=? WHERE job_id=?");
  update.run(JSON.stringify({...jobs[0],dependsOn:["exam"]}),jobs[0].jobId);
  await assert.rejects(f.run("math"),/cycle/);
  update.run(JSON.stringify({...jobs[0],dependsOn:["not-in-scope"]}),jobs[0].jobId);
  await assert.rejects(f.run("math"),/Missing scoped dependency/);
  update.run(JSON.stringify({...jobs[0],executionAuthorized:true}),jobs[0].jobId);
  await assert.rejects(loadBuilderSnapshot(f.db,{sourceId:"math",targetVersion:"2",builderIds:["builder"],now:f.clock()}),/Invalid persisted/);
});

import {createEducationalDraftRequest,createEducationalBuilderExecutor} from "../src/educational-generation.js";
import {generateJss1FractionsDraft} from "../src/fractions-draft-generator.js";
import {createSyllabusDraft} from "../src/syllabus-draft.js";
sqlTest("real educational executor completes lesson then mock with scoped draft records",async t=>{
  const f=fixture(t);await f.seed("math");
  const syllabus=createSyllabusDraft({status:"extracted",source:{sourceId:"math",sha256:"a".repeat(64)},
    content:{topics:[{id:"topic",title:"Fractions"}]}},
    {authorityId:"NERDC",country:"NG",qualification:"JSS1",subject:"Mathematics",version:"2"});
  const executor=createEducationalBuilderExecutor({
    loadRequest:async job=>createEducationalDraftRequest({
      packet:{kind:job.kind,artifactId:job.artifactId,status:"ready",publicationAllowed:false,revision:job.targetVersion},
      syllabus,instructionVersion:"1",topicIds:["topic"],questionCount:25}),
    generate:generateJss1FractionsDraft
  });
  assert.equal((await f.run("math",register(executor))).results[0].status,"completed");
  assert.equal((await f.run("math",register(executor))).results[0].status,"completed");
  const drafts=f.sqlite.prepare("SELECT result_json FROM deis_builder_results").all().map(r=>JSON.parse(r.result_json));
  assert.equal(drafts.length,2);assert.ok(drafts.every(d=>d.questions.length===25&&d.reviewStatus==="pending"&&d.publicationAllowed===false));
  assert.ok(drafts.some(d=>d.kind==="lesson"&&d.workedExamples.length===6));
  assert.ok(drafts.some(d=>d.kind==="mockExam"&&d.officialPassMark===null));
});

import {createVisualBuilderExecutor} from "../src/learning-visual-draft.js";
sqlTest("visual lane consumes completed scoped lesson and stores generated diagram",async t=>{
 const f=fixture(t);
 const sourceId="math-visual",targetVersion="2";
 const plan=createCurriculumRegeneration({previous:{sourceId,version:"1",items:[{id:"topic",title:"Old"}]},
  current:{sourceId,version:targetVersion,items:[{id:"topic",title:"Fractions"}]},
  artifacts:[{id:"lesson",kind:"lesson",dependsOn:["topic"]},{id:"visual",kind:"visualAids",dependsOn:["lesson"]}]});
 await createRegenerationQueue(f.db).enqueue(plan);
 const lesson={artifactId:"lesson",revision:targetVersion,source:{sourceId,sha256:"a".repeat(64)},
  objectives:["Compare fractions"],reviewStatus:"pending",publicationAllowed:false};
 const visual=createVisualBuilderExecutor({loadVisualRequest:async()=>({lesson,visuals:[{
  id:"bars",modelId:"equivalent-fractions",objective:"Compare fractions",description:"Equivalent bars",altText:"Equal shaded lengths"
 }]})});
 const cfg={...config,lanes:config.lanes.map(l=>l.id==="visual"?{...l,capabilityVerified:true,assignedExecutor:"builder"}:l)};
 const registrations=[{...register()[0],executors:new Map([["lesson",async()=>lesson],["visualAids",visual]])}];
 const run=()=>runBuilderTick({db:f.db,config:cfg,registrations,sourceId,targetVersion,authorize:async()=>true,clock:f.clock});
 assert.equal((await run()).results[0].jobId,plan.jobs[0].jobId);
 assert.equal((await run()).results[0].status,"completed");
 const rows=f.sqlite.prepare("SELECT result_json FROM deis_builder_results").all().map(r=>JSON.parse(r.result_json));
 const draft=rows.find(r=>r.artifactId==="visual");
 assert.equal(draft.aids[0].modelId,"equivalent-fractions");assert.match(draft.aids[0].svg,/<svg/);
 assert.equal(draft.publicationAllowed,false);
});
