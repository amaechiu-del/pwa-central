import test from "node:test";
import assert from "node:assert/strict";
import {createLessonPacket} from "../src/lesson-prompt.js";
const course={schemaVersion:1,status:"draft",courseId:"math",source:{blobSha:"abc"},units:[{lessons:[{id:"l1",title:"Fractions"}]}]};
test("creates queued review-only packet",()=>{const p=createLessonPacket(course,{lessonId:"l1"});assert.equal(p.status,"queued");assert.equal(p.publicationAllowed,false);});
test("rejects unknown lesson",()=>assert.throws(()=>createLessonPacket(course,{lessonId:"unknown"})));
test("bounds question count",()=>assert.throws(()=>createLessonPacket(course,{lessonId:"l1",questionCount:51})));
test("keeps source title in data",()=>assert.equal(createLessonPacket(course,{lessonId:"l1"}).input.title,"Fractions"));
