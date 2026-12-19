import test from "node:test";
import assert from "node:assert/strict";
import {createCurriculumRegeneration} from "../src/curriculum-regeneration.js";
const previous={sourceId:"math",version:"1",items:[{id:"fractions",title:"Fractions"}]};
const artifacts=[{id:"lesson",kind:"lesson",dependsOn:["fractions"]},{id:"exam",kind:"mockExam",dependsOn:["lesson"]},{id:"other",dependsOn:["geometry"]}];
test("selective regeneration",()=>{const r=createCurriculumRegeneration({previous,current:{...previous,version:"2",items:[{id:"fractions",title:"Advanced fractions"}]},artifacts});assert.deepEqual(r.jobs.map(j=>j.artifactId),["lesson","exam"]);assert.ok(r.jobs.every(j=>!j.executionAuthorized&&!j.publicationAllowed));});
test("unchanged curriculum produces no jobs",()=>assert.deepEqual(createCurriculumRegeneration({previous,current:{...previous,version:"2"},artifacts}).jobs,[]));
test("removed topic requires review",()=>assert.ok(createCurriculumRegeneration({previous,current:{...previous,version:"2",items:[]},artifacts}).jobs.every(j=>j.requiresRemovalReview)));
