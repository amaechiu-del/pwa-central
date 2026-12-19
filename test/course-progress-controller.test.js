import test from "node:test";
import assert from "node:assert/strict";
import {openCourseProgress} from "../src/course-progress-controller.js";
import {createProgressRecord} from "../src/offline-contract.js";
test("completion survives controller reopening with persistent adapter",async()=>{
 const partition={appId:"a",tenantId:"t",accountId:"u"},course={moduleId:"c",lessons:[{id:"l"}]},records=new Map();
 const openStore=async({partition})=>({list:async()=>[...records.values()],put:async p=>records.set(p.lessonId,createProgressRecord({...p,partition})),close(){}});
 const options={partition,course,openStore,clock:()=>123};
 let c=await openCourseProgress(options);
 assert.equal((await c.setCompleted("l",true)).percent,100);
 await c.close();c=await openCourseProgress(options);
 assert.equal((await c.summary()).percent,100);
 await assert.rejects(c.setCompleted("unknown",true));
 assert.equal((await c.setCompleted("l",false)).percent,0);
 assert.equal(records.get("l").revision,2);
 await c.close();
});
