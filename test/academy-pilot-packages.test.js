import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createAcademyPilotPackages} from "../src/academy-pilot-packages.mjs";
import {verifyReleaseInventory} from "../src/course-release.js";
import {createCourseZip} from "../src/course-zip.js";
const load=async name=>JSON.parse(await readFile(new URL("../content/"+name+".json",import.meta.url),"utf8"));
const args=await Promise.all(["jss1-fractions-draft","atc-remedial-draft","learning-visual-drafts"].map(load));
test("academy packages deny implicit public asset caching",async()=>{
 await assert.rejects(createAcademyPilotPackages(...args,{origin:"https://example.invalid"}),/Explicit/);
});
test("academy packages preserve scope, content, banks, models and draft status",async()=>{
 const packages=await createAcademyPilotPackages(...args,{origin:"https://example.invalid",publicAssetsApproved:true});
 const counts={"fractions-practice":[1,25,3],"fractions-mock":[1,25,3],"atc-remedial":[10,20,1]};
 for(const [key,p] of Object.entries(packages)){
  const c=JSON.parse(p.files["course.json"]),q=JSON.parse(p.files["questions.json"]),m=JSON.parse(p.files["manifest.webmanifest"]),v=JSON.parse(p.files["labs/learning-visuals.json"]);
  assert.deepEqual([c.lessons.length,q.length,v.activities.length],counts[key]);
  assert.equal(c.publicationAllowed,false);assert.equal(c.officialAlignmentVerified,false);assert.equal(c.reviewStatus,"pending");
  assert.equal(m.scope,"/courses/"+key+"/");assert.equal(m.start_url,m.scope);assert.equal(m.id,m.scope);
  assert.ok(q.every(a=>a.classification==="original-practice"&&a.explanation));
  assert.ok(p.files["icons/192.png"].length);assert.ok(p.files["icons/512.png"].length);
  assert.ok(p.offlineAssetInventory.entries.some(e=>e.path==="labs/learning-visuals.json"));
  assert.ok(await verifyReleaseInventory(p,p.inventory));
  assert.equal((await createCourseZip(p)).readUInt32LE(),0x04034b50);
  if(key.startsWith("fractions")){
   assert.match(c.lessons[0].content,/Worked examples/);assert.match(c.lessons[0].exercise,/Exercises/);
   assert.equal(c.source.sourceId,args[0].source.sourceId);
   assert.ok(v.activities.every(a=>a.modelId.startsWith("fraction")||a.modelId==="equivalent-fractions"));
  }else {assert.deepEqual(v.activities.map(a=>a.modelId),["flight-progress"]);assert.equal(c.source.authorityVerified,false);assert.match(c.source.sha256,/^[a-f0-9]{64}$/);assert.equal(c.officialResult,false);}
 }
 assert.notDeepEqual(JSON.parse(packages["fractions-practice"].files["questions.json"]),JSON.parse(packages["fractions-mock"].files["questions.json"]));
});
