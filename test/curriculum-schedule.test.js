import test from "node:test";
import assert from "node:assert/strict";
import {runScheduledCurriculumCheck} from "../src/curriculum-schedule.js";
test("disabled schedule needs no lease",async()=>assert.equal((await runScheduledCurriculumCheck({policy:{monitoring:{enabled:false}}})).status,"disabled"));
test("daily interval prevents early run",async()=>{const r=await runScheduledCurriculumCheck({policy:{monitoring:{enabled:true,checkIntervalHours:24}},now:new Date("2026-12-19T12:00:00Z"),lease:{runExclusive:async(k,fn)=>fn({lastCompletedAt:"2026-12-19T00:00:00Z"})}});assert.equal(r.status,"not-due");});
test("enabled schedule requires durable lease adapter",async()=>assert.rejects(runScheduledCurriculumCheck({policy:{monitoring:{enabled:true,checkIntervalHours:24}}})));
