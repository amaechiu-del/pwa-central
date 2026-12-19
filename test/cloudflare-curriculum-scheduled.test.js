import test from "node:test";
import assert from "node:assert/strict";
import {createCurriculumScheduledHandler} from "../src/cloudflare-curriculum-scheduled.js";
test("disabled handler does not access registry or storage",async()=>{let task;const handler=createCurriculumScheduledHandler({loadPolicy:async()=>({monitoring:{enabled:false}}),loadRegistry(){throw Error("unexpected");},createLease(){throw Error("unexpected");}});assert.equal((await handler({}, {}, {waitUntil(p){task=p;}})).status,"disabled");assert.equal((await task).status,"disabled");});
test("enabled handler rejects missing storage binding",async()=>{const handler=createCurriculumScheduledHandler({loadPolicy:async()=>({monitoring:{enabled:true}}),loadRegistry:async()=>[],createLease:async()=>({})});await assert.rejects(handler({scheduledTime:Date.now()},{},{waitUntil(){}}),/bucket binding/);});
