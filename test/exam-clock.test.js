import test from "node:test";
import assert from "node:assert/strict";
import {createExamClock} from "../src/exam-clock.js";
test("deadline fires once and resists clock rollback",()=>{let now=0,calls=0;const c=createExamClock({durationSeconds:60,clock:()=>now,onExpire:()=>calls++});now=30000;assert.equal(c.tick().remainingSeconds,30);now=1000;assert.equal(c.tick().remainingSeconds,30);now=60000;assert.equal(c.tick().expired,true);c.tick();assert.equal(calls,1);assert.equal(c.finish(),false);});
test("manual finish prevents automatic callback",()=>{let now=0;const c=createExamClock({durationSeconds:1,clock:()=>now,onExpire:()=>assert.fail()});assert.equal(c.finish(),true);now=2000;c.tick();assert.equal(c.finish(),false);});
test("rejects invalid duration",()=>assert.throws(()=>createExamClock({durationSeconds:0})));
