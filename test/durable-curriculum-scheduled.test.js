import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createDurableCurriculumScheduledHandler} from "../src/durable-curriculum-scheduled.js";
import {createCurriculumMonitorLease} from "../src/curriculum-monitor-lease.js";
import {createRegenerationQueue} from "../src/regeneration-queue.js";

const DAY=86400000,T0=Date.parse("2026-12-21T00:00:00Z");
const policy={standard:"DEIS",regions:["Nigeria"],authorities:[{id:"NERDC"}],monitoring:{enabled:true,checkIntervalHours:24}};
const registry=[{id:"math",region:"Nigeria",authorityId:"NERDC",status:"verified",verifiedBy:"synthetic-fixture-only",verifiedAt:"2026-01-01",url:"https://example.invalid/math"}];
const before={sourceId:"DEIS",version:"1",status:"approved",approvedBy:"fixture",approvedAt:"2026-01-01",items:[{id:"parameter",count:10}]};
const after={...before,version:"2",items:[{id:"parameter",count:25}]};
const instruction={previous:before,current:after,artifacts:[{id:"lesson",kind:"lesson",dependsOn:["parameter"]},{id:"pwa",kind:"pwa",dependsOn:["lesson"]}]};
function d1(sql){
 return {prepare(query){return {bind(...args){return {
  async first(){return sql.prepare(query).get(...args)??null;},
  async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};},
  async all(){return {results:sql.prepare(query).all(...args)};}
 };}};},async batch(stmts){
  sql.exec("BEGIN IMMEDIATE");
  try{const out=[];for(const statement of stmts)out.push(await statement.run());sql.exec("COMMIT");return out;}
  catch(error){sql.exec("ROLLBACK");throw error;}
 }};
}
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),"deis-monitor-"));
 const one=new DatabaseSync(join(dir,"monitor.sqlite")),two=new DatabaseSync(join(dir,"monitor.sqlite"));
 for(const name of ["deis-monitor-checkpoints","deis-regeneration-queue"])one.exec(readFileSync(new URL("../schemas/"+name+".sql",import.meta.url),"utf8"));
 t.after(()=>{one.close();two.close();rmSync(dir,{recursive:true,force:true});});
 const db1=d1(one),db2=d1(two),objects=new Map();
 let body={topics:[{id:"fractions",title:"Fractions"}]},now=T0,failPromotion=false,fetches=0,instructions=0,allowed=true,activeRegistry=registry,activePolicy=policy,fetchGate=null;
 const bucket={async get(key){const v=objects.get(key);return v===undefined?null:{json:async()=>JSON.parse(v)};},
  async put(key,value){if(failPromotion&&key.endsWith("latest.json"))throw Error("fixture R2 promotion failure");objects.set(key,structuredClone(value));}};
 const make=()=>createDurableCurriculumScheduledHandler({loadPolicy:async()=>activePolicy,loadRegistry:async()=>activeRegistry,
  resolveDatabase:env=>env.DB,clock:()=>now,
  loadScope:async()=>({authorityId:"NERDC",country:"NG",qualification:"JSS1",subject:"Mathematics",courses:[{academy:"high-school",courseId:"math-all",topicIds:null}]}),
  fetcher:async()=>{fetches++;if(fetchGate)await fetchGate;return new Response(JSON.stringify(body),{headers:{"content-type":"application/json"}});},
  loadRevisions:async()=>{instructions++;return [instruction];},authorizeInstruction:async()=>allowed});
 const tick=(which=1)=>make()({scheduledTime:now},{DB:which===1?db1:db2,DEIS_SNAPSHOTS:bucket},{waitUntil(){}});
 const rows=()=>one.prepare("SELECT * FROM deis_regeneration_jobs ORDER BY job_id").all();
 const checkpoint=()=>one.prepare("SELECT * FROM deis_monitor_checkpoints").get();
 return {one,two,db1,db2,tick,rows,checkpoint,objects,stats:()=>({fetches,instructions}),setTime:value=>now=value,
  change:value=>body=value,failPromotion:value=>failPromotion=value,registry:value=>activeRegistry=value,policy:value=>activePolicy=value,allow:value=>allowed=value,
  gate:value=>fetchGate=value,lease:(which=1)=>createCurriculumMonitorLease(which===1?db1:db2,{clock:()=>now})};
}

test("SQLite persisted daily checkpoint, exact replay, selective revision and removal review",async t=>{
 const f=fixture(t);
 let r=await f.tick();assert.equal(r.status,"completed");assert.equal(r.results[0].affectedJobs,7);
 assert.equal(f.rows().length,9);assert.equal(f.checkpoint().last_completed_at,new Date(T0).toISOString());
 assert.equal(f.checkpoint().last_instruction_completed_at,new Date(T0).toISOString());
 f.setTime(T0+DAY-1);assert.equal((await f.tick(2)).status,"not-due");assert.deepEqual(f.stats(),{fetches:1,instructions:1});
 f.setTime(T0+DAY);r=await f.tick(2);assert.equal(r.results[0].status,"unchanged");assert.equal(f.rows().length,9);
 f.setTime(T0+2*DAY);f.change({topics:[{id:"fractions",title:"Equivalent fractions"}]});r=await f.tick(2);
 assert.equal(r.results[0].affectedJobs,7);assert.equal(f.rows().length,16);
 f.setTime(T0+3*DAY);f.change({topics:[]});r=await f.tick();
 assert.ok(f.rows().some(row=>JSON.parse(row.payload).requiresRemovalReview===true));
 assert.ok(f.rows().every(row=>{const p=JSON.parse(row.payload);return p.executionAuthorized===false&&p.publicationAllowed===false}));
});
test("second connection cannot run while first lock is held; no time-based takeover",async t=>{
 const f=fixture(t);let release,entered;const gate=new Promise(r=>release=r),started=new Promise(r=>entered=r);
 let running=f.lease().runExclusive("deis-curriculum-monitor",async()=>{entered();await gate;return {status:"completed"};});
 await started;
 f.setTime(T0+30*DAY);
 assert.equal((await f.tick(2)).status,"busy-or-recovery-required");assert.equal(f.stats().fetches,0);
 release();await running;assert.equal((await f.tick(2)).status,"completed");
});
test("queue commit before failed snapshot promotion, retry same bytes and skip successful instruction lane",async t=>{
 const f=fixture(t);f.failPromotion(true);
 let r=await f.tick();assert.equal(r.results[0].status,"failed");assert.equal(f.rows().length,9);
 assert.equal(f.checkpoint().last_completed_at,null);assert.equal(f.checkpoint().lock_token,null);
 assert.equal(f.checkpoint().last_instruction_completed_at,new Date(T0).toISOString());
 assert.equal(f.objects.has("deis/snapshots/math/latest.json"),false);
 f.failPromotion(false);f.setTime(T0+1000);r=await f.tick(2);
 assert.equal(r.results[0].status,"initial");assert.equal(r.instructions.status,"not-due");
 assert.equal(f.rows().length,9);assert.equal(f.stats().instructions,1);
 assert.ok(f.objects.has("deis/snapshots/math/latest.json"));assert.equal(f.checkpoint().last_completed_at,new Date(T0+1000).toISOString());
});
test("empty source registry keeps combined checkpoint unset, approved instructions only once a day",async t=>{
 const f=fixture(t);f.registry([]);
 let r=await f.tick();assert.equal(r.status,"no-verified-sources");assert.equal(f.checkpoint().last_completed_at,null);assert.equal(f.rows().length,2);
 f.setTime(T0+1000);r=await f.tick(2);assert.equal(r.instructions.status,"not-due");assert.equal(f.stats().instructions,1);
 f.setTime(T0+DAY);r=await f.tick(2);assert.equal(r.instructions.status,"completed");assert.equal(f.stats().instructions,2);assert.equal(f.rows().length,2);assert.equal(f.stats().fetches,0);
});
test("unapproved instruction is rejected and lock released; later authorized retry works",async t=>{
 const f=fixture(t);f.registry([]);f.allow(false);await assert.rejects(f.tick(),/approval/);
 assert.equal(f.checkpoint().lock_token,null);assert.equal(f.rows().length,0);assert.equal(f.checkpoint().last_instruction_completed_at,null);
 f.allow(true);assert.equal((await f.tick(2)).instructions.status,"completed");assert.equal(f.rows().length,2);
});
test("crash lock recovery requires exact token and affirmative stopped-run authorization",async t=>{
 const f=fixture(t);f.one.prepare("INSERT INTO deis_monitor_checkpoints(monitor_id,lock_token,locked_at,last_completed_at) VALUES (?,?,?,?)").run("deis-curriculum-monitor","crashed",T0,new Date(T0).toISOString());
 f.setTime(T0+2*DAY);assert.equal((await f.tick(2)).status,"busy-or-recovery-required");
 const lease=f.lease(2);
 assert.equal((await lease.recoverStoppedRun({expectedToken:"other",authorizeStoppedRun:async()=>true})).status,"not-owner");
 assert.equal((await lease.recoverStoppedRun({expectedToken:"crashed",authorizeStoppedRun:async()=>false})).status,"authorization-required");
 assert.equal((await lease.recoverStoppedRun({expectedToken:"crashed",authorizeStoppedRun:async row=>row.locked_at===T0})).status,"recovered");
 assert.equal(f.checkpoint().last_completed_at,new Date(T0).toISOString());assert.equal(f.checkpoint().last_recovered_at,T0+2*DAY);
 assert.equal((await f.tick()).status,"completed");
});
test("checkpoint cannot regress; released closure cannot write across runs",async t=>{
 const f=fixture(t);let late;
 await f.lease().runExclusive("deis-curriculum-monitor",async state=>{late=state.complete;await state.complete(new Date(T0).toISOString());});
 await assert.rejects(late(new Date(T0+DAY).toISOString()),/Invalid monitor checkpoint/);
 await assert.rejects(f.lease(2).runExclusive("deis-curriculum-monitor",state=>state.complete(new Date(T0-1).toISOString())),/regressed/);
 assert.equal(f.checkpoint().last_completed_at,new Date(T0).toISOString());assert.equal(f.checkpoint().lock_token,null);
});
test("disabled composed handler touches no database, source, or instruction registry",async()=>{
 const forbidden=()=>{throw Error("unexpected adapter call");};
 const fn=createDurableCurriculumScheduledHandler({loadPolicy:async()=>({monitoring:{enabled:false}}),loadRegistry:forbidden,resolveDatabase:forbidden,loadScope:forbidden,loadRevisions:forbidden,authorizeInstruction:forbidden});
 assert.equal((await fn({}, {}, {waitUntil(){}})).status,"disabled");
});
test("strict persisted conflict blocks novel inserts atomically and exact replay preserves status",async t=>{
 const f=fixture(t),queue=createRegenerationQueue(f.db1);
 const job={jobId:"one",sourceId:"math",targetVersion:"v1",kind:"lesson",status:"queued",publicationAllowed:false,executionAuthorized:false};
 const p=jobs=>({publicationAllowed:false,jobs});
 await queue.enqueue(p([job]),{verifyExisting:true});
 f.one.prepare("UPDATE deis_regeneration_jobs SET status='completed' WHERE job_id=?").run(job.jobId);
 await createRegenerationQueue(f.db2).enqueue(p([job]),{verifyExisting:true});
 assert.equal(f.rows().length,1);assert.equal(f.rows()[0].status,"completed");
 await assert.rejects(queue.enqueue(p([{...job,kind:"course"},{...job,jobId:"two"}]),{verifyExisting:true}),/conflict/);
 assert.equal(f.rows().length,1);
});

test("one database resolver call per enabled invocation binds monitor and queue together",async t=>{
 const f=fixture(t);let resolutions=0;
 const fn=createDurableCurriculumScheduledHandler({loadPolicy:async()=>policy,loadRegistry:async()=>[],
  resolveDatabase:()=>{resolutions++;if(resolutions>1)throw Error("resolver called twice");return f.db1;},
  loadScope:async()=>{throw Error("unexpected scope");},loadRevisions:async()=>[instruction],authorizeInstruction:async()=>true,clock:()=>T0});
 const r=await fn({scheduledTime:T0},{DEIS_SNAPSHOTS:{get(){throw Error("unexpected");},put(){throw Error("unexpected");}}},{waitUntil(){}});
 assert.equal(r.status,"no-verified-sources");assert.equal(resolutions,1);assert.equal(f.rows().length,2);
});
