import test from "node:test";
import assert from "node:assert/strict";
import {createRegenerationQueue} from "../src/regeneration-queue.js";
function fixture(){const batches=[];const db={prepare(sql){return {bind(...args){return {sql,args,all:async()=>({results:[]})};}};},async batch(s){batches.push(s);}};return {queue:createRegenerationQueue(db),batches};}
const job={jobId:"job1",sourceId:"math",targetVersion:"2",status:"queued",publicationAllowed:false,executionAuthorized:false};
test("draft jobs use bound parameters and conflict protection",async()=>{const {queue,batches}=fixture();assert.equal((await queue.enqueue({publicationAllowed:false,jobs:[job]})).requested,1);assert.match(batches[0][0].sql,/ON CONFLICT\(job_id\) DO NOTHING/);assert.equal(batches[0][0].args[0],"job1");});
test("reject authorized execution and duplicate IDs before writes",async()=>{const {queue,batches}=fixture();await assert.rejects(queue.enqueue({publicationAllowed:false,jobs:[{...job,executionAuthorized:true}]}));await assert.rejects(queue.enqueue({publicationAllowed:false,jobs:[job,job]}));assert.equal(batches.length,0);});
test("empty plan does not write",async()=>{const {queue,batches}=fixture();await queue.enqueue({publicationAllowed:false,jobs:[]});assert.equal(batches.length,0);});
test("bounded queue listing",async()=>{const {queue}=fixture();await assert.rejects(queue.list({limit:101}));assert.deepEqual(await queue.list(),[]);});
test("strict verification rejects missing or mismatched persisted job before checkpoint",async()=>{
  let rows=[];
  const db={prepare(sql){return {bind(...args){return {sql,args,all:async()=>({results:rows})};}};},async batch(){}};
  const queue=createRegenerationQueue(db);
  const plan={publicationAllowed:false,jobs:[job]};
  await assert.rejects(queue.enqueue(plan,{verifyExisting:true}),/conflict/);
  rows=[{job_id:job.jobId,source_id:job.sourceId,target_version:job.targetVersion,payload:JSON.stringify(job)}];
  assert.equal((await queue.enqueue(plan,{verifyExisting:true})).requested,1);
  rows[0].payload=JSON.stringify({...job,status:"completed"});
  await assert.rejects(queue.enqueue(plan,{verifyExisting:true}),/conflict/);
});
