import test from "node:test";
import assert from "node:assert/strict";
import {partitionKey} from "../src/offline-contract.js";
import {summarizeCourseProgress} from "../src/course-progress-summary.js";
const partition={appId:"academy",tenantId:"tenant-a",accountId:"student-a"},scope=partitionKey(partition),course={moduleId:"demo",lessons:[{id:"a"},{id:"b"}]};
test("counts completed lessons once",()=>{const r={partition:scope,lessonId:"a",completed:true};const s=summarizeCourseProgress({partition,course,records:[r,r]});assert.equal(s.percent,50);assert.deepEqual(s.remainingLessonIds,["b"]);});
test("rejects foreign progress",()=>assert.throws(()=>summarizeCourseProgress({partition,course,records:[{partition:"other",lessonId:"a",completed:true}]})));
test("empty progress starts at zero",()=>assert.equal(summarizeCourseProgress({partition,course,records:[]}).percent,0));
