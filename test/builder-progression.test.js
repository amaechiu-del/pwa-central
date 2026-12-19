import test from "node:test";
import assert from "node:assert/strict";
import {planBuilderProgression} from "../src/builder-progression.js";
const builders=[{id:"b",kinds:["lesson"],capacity:2,enabled:true,capabilityVerified:true}];
const parent={jobId:"p",kind:"lesson",status:"queued",executionAuthorized:true,dependsOn:[]};
const child={...parent,jobId:"c",dependsOn:["p"]};
test("dependent work waits for completion",()=>{let r=planBuilderProgression({jobs:[parent,child],builders});assert.equal(r.assignments[0].jobId,"p");assert.equal(r.blocked[0].status,"waiting-dependencies");r=planBuilderProgression({jobs:[{...parent,status:"completed"},child],builders});assert.equal(r.assignments[0].jobId,"c");assert.equal(r.executionAuthorized,false);});
test("retry delay and active work prevent allocation",()=>{const r=planBuilderProgression({jobs:[{...parent,nextAttemptAt:2000},{...parent,jobId:"a"}],builders,active:[{jobId:"a",builderId:"b"}],now:1000});assert.equal(r.assignments.length,0);assert.deepEqual(r.blocked.map(x=>x.status),["waiting-retry","active"]);});
