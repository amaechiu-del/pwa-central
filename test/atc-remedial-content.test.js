import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const c=read("../content/atc-remedial-draft.json"),m=read("../config/deis-atc-remedial-module.json");
test("curriculum coverage",()=>assert.deepEqual(c.lessons.map(l=>l.id),m.competencies.flatMap(x=>x.lessons.map(l=>l.id))));
test("question coverage",()=>{assert.equal(c.questions.length,20);assert.equal(new Set(c.questions.map(q=>q.id)).size,20);for(const l of c.lessons)assert.equal(c.questions.filter(q=>q.lessonId===l.id).length,2);});
test("valid original practice answers",()=>{for(const q of c.questions){assert.ok(Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<q.options.length);assert.equal(q.classification,"original-practice");}});
test("draft only",()=>{assert.equal(c.publicationAllowed,false);assert.equal(c.officialAlignmentVerified,false);});
