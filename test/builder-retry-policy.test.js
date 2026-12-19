import test from "node:test";
import assert from "node:assert/strict";
import {builderReadiness,builderRetry} from "../src/builder-retry-policy.js";
const job={status:"queued",executionAuthorized:true,dependsOn:["lesson"]};
test("authorization and dependencies gate readiness",()=>{assert.equal(builderReadiness({...job,executionAuthorized:false},new Map()),"authorization-required");assert.equal(builderReadiness(job,new Map()),"waiting-dependencies");assert.equal(builderReadiness(job,new Map([["lesson","failed"]])),"dependency-review");assert.equal(builderReadiness(job,new Map([["lesson","completed"]])),"ready");});
test("retry delay and terminal review",()=>{assert.equal(builderRetry({attempts:0,category:"timeout",now:0}).nextAttemptAt,5000);assert.equal(builderRetry({attempts:5,category:"timeout",now:0}).status,"review-required");assert.equal(builderRetry({attempts:0,category:"invalid-input",now:0}).status,"review-required");});
