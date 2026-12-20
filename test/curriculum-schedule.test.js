import test from "node:test";
import assert from "node:assert/strict";
import {runScheduledCurriculumCheck} from "../src/curriculum-schedule.js";
test("disabled schedule needs no lease",async()=>assert.equal((await runScheduledCurriculumCheck({policy:{monitoring:{enabled:false}}})).status,"disabled"));
test("daily interval prevents early run",async()=>{const r=await runScheduledCurriculumCheck({policy:{monitoring:{enabled:true,checkIntervalHours:24}},now:new Date("2026-12-19T12:00:00Z"),lease:{runExclusive:async(k,fn)=>fn({lastCompletedAt:"2026-12-19T00:00:00Z"})}});assert.equal(r.status,"not-due");});
test("enabled schedule requires durable lease adapter",async()=>assert.rejects(runScheduledCurriculumCheck({policy:{monitoring:{enabled:true,checkIntervalHours:24}}})));

test("empty verified-source registry cannot advance the daily curriculum checkpoint",async()=>{let checkpoint=0,instructions=0;const result=await runScheduledCurriculumCheck({policy:{standard:"DEIS",regions:["Nigeria"],authorities:[],monitoring:{enabled:true,checkIntervalHours:24}},registry:[],store:{latest(){throw Error("unexpected");},save(){throw Error("unexpected");}},fetcher(){throw Error("unexpected");},lease:{runExclusive:async(_,run)=>run({lastCompletedAt:null,complete:async()=>checkpoint++})},checkInstructions:async()=>{instructions++;return {status:"completed"};}});assert.equal(result.status,"no-verified-sources");assert.equal(result.publicationAllowed,false);assert.equal(checkpoint,0);assert.equal(instructions,1);});
