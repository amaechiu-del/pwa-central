import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const m=JSON.parse(readFileSync(new URL("../config/deis-atc-remedial-module.json",import.meta.url),"utf8"));
test("ten unique lesson identifiers",()=>{const lessons=m.competencies.flatMap(c=>c.lessons);assert.equal(lessons.length,10);assert.equal(new Set(lessons.map(l=>l.id)).size,10);});
test("instructional duration is 390 minutes",()=>assert.equal(m.competencies.flatMap(c=>c.lessons).reduce((n,l)=>n+l.durationMinutes,0),390));
test("both competencies below target",()=>assert.ok(m.competencies.every(c=>c.observedPercent<m.targetPercent)));
test("balanced examination",()=>assert.equal(m.exam.questionsPerCompetency*m.competencies.length,m.exam.questionCount));
test("draft gates and no provider execution",()=>{assert.equal(m.publicationAllowed,false);assert.equal(m.officialRequirements,null);assert.ok(m.generationRequests.every(j=>!j.publicationAllowed&&!j.providerExecutionAuthorized));});
