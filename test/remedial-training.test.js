import test from "node:test";
import assert from "node:assert/strict";
import {planRemedialTraining} from "../src/remedial-training.js";
const sample={standard:"DEIS",trainingOnly:true,officialResult:false,reviewRequired:true,total:88,criteria:[{name:"Flight progress management",maximum:20,earned:16},{name:"Situational awareness",maximum:20,earned:18},{name:"Communication",maximum:20,earned:15},{name:"Traffic organization",maximum:15,earned:15},{name:"Coordination",maximum:15,earned:15},{name:"Procedural knowledge",maximum:10,earned:9}]};
test("88 percent sample and prioritized gaps",()=>{const r=planRemedialTraining(sample);assert.equal(r.score.percent,88);assert.deepEqual(r.jobs.map(j=>j.topic),["Communication","Flight progress management"]);});
test("reject forged total",()=>assert.throws(()=>planRemedialTraining({...sample,total:99})));
test("reject official result",()=>assert.throws(()=>planRemedialTraining({...sample,officialResult:true})));
test("configurable target",()=>assert.equal(planRemedialTraining(sample,{targetPercent:75}).jobs.length,0));
test("no automatic publication",()=>assert.equal(planRemedialTraining(sample).publicationAllowed,false));
