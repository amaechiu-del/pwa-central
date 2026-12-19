import test from "node:test";
import assert from "node:assert/strict";
import {createPracticeAttempt,updatePracticeAttempt} from "../src/practice-attempt.js";
const partition={appId:"academy",tenantId:"demo",accountId:"learner"};
const create=()=>createPracticeAttempt({partition,attemptId:"a",questionIds:["q1","q2"],durationSeconds:60,now:1000});
test("recover answers and original deadline",()=>{let a=updatePracticeAttempt(create(),{partition,now:2000,answer:{questionId:"q1",optionIndex:1}});a=JSON.parse(JSON.stringify(a));a=updatePracticeAttempt(a,{partition,now:61000,answer:{questionId:"q2",optionIndex:0}});assert.equal(a.status,"submitted");assert.equal(a.submissionReason,"expired");assert.equal(a.answers.length,1);assert.equal(updatePracticeAttempt(a,{partition,now:62000}),a);});
test("rejects foreign partition",()=>assert.throws(()=>updatePracticeAttempt(create(),{partition:{...partition,accountId:"other"},now:2000})));
test("clock rollback cannot reduce observed time",()=>{const a=updatePracticeAttempt(create(),{partition,now:3000});assert.equal(updatePracticeAttempt(a,{partition,now:2000}).lastObservedAt,3000);});
