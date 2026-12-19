import test from "node:test";
import assert from "node:assert/strict";
import {recoverPracticeSession} from "../src/practice-recovery.js";
import {updatePracticeAttempt} from "../src/practice-attempt.js";
test("recover original deadline and saved answer",async()=>{let saved=null,now=1000;const partition={appId:"academy",tenantId:"demo",accountId:"local"};const options={partition,attemptId:"release-a",questions:[{id:"q1",options:["a","b"]}],durationSeconds:60,clock:()=>now,openStore:async()=>({load:async()=>saved,create:async a=>saved=a,update:async(id,c)=>saved=updatePracticeAttempt(saved,{...c,partition}),close(){}})};let session=await recoverPracticeSession(options);await session.answer("q1",1);session.close();now=62000;session=await recoverPracticeSession(options);assert.equal(session.attempt.status,"submitted");assert.equal(session.attempt.answers[0].optionIndex,1);assert.equal(session.attempt.deadline,61000);session.close();});
