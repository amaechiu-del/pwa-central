import test from "node:test";
import assert from "node:assert/strict";
import {allocateBuilders} from "../src/builder-capacity-planner.js";
const builder={id:"a",kinds:["lesson"],capacity:2,enabled:true,capabilityVerified:true};
const job={jobId:"j",kind:"lesson",status:"queued",executionAuthorized:true};
test("active work consumes capacity",()=>{const r=allocateBuilders({jobs:[job,{...job,jobId:"k"}],builders:[builder],active:[{builderId:"a"}]});assert.equal(r[0].builderId,"a");assert.equal(r[0].executionAuthorized,false);assert.equal(r[1].status,"waiting-capacity");});
test("unverified builders and unauthorized jobs excluded",()=>{assert.equal(allocateBuilders({jobs:[job],builders:[{...builder,capabilityVerified:false} ]})[0].status,"waiting-executor");assert.equal(allocateBuilders({jobs:[{...job,executionAuthorized:false}],builders:[builder]})[0].status,"not-eligible");});
