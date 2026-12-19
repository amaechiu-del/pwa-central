import test from "node:test";
import assert from "node:assert/strict";
import {adaptiveLearningPlan} from "../src/adaptive-learning.js";
const sample={partition:{appId:"school",tenantId:"t1",accountId:"a1"},courseId:"math",assessmentId:"exam1",competencies:[{id:"fractions",title:"Fractions",earned:6,maximum:10},{id:"algebra",title:"Algebra",earned:9,maximum:10}]};
test("only below-target competencies queued",()=>assert.deepEqual(adaptiveLearningPlan(sample).jobs.map(j=>j.competencyId),["fractions"]));
test("tenant scope changes request identity",()=>assert.notEqual(adaptiveLearningPlan(sample).jobs[0].requestId,adaptiveLearningPlan({...sample,partition:{...sample.partition,tenantId:"t2"}}).jobs[0].requestId));
test("duplicate competency rejected",()=>assert.throws(()=>adaptiveLearningPlan({...sample,competencies:[sample.competencies[0],sample.competencies[0]]})));
test("invalid score rejected",()=>assert.throws(()=>adaptiveLearningPlan({...sample,competencies:[{...sample.competencies[0],earned:11}]})));
test("draft only",()=>assert.equal(adaptiveLearningPlan(sample).jobs[0].publicationAllowed,false));
