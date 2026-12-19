import test from "node:test";
import assert from "node:assert/strict";
import {createCoursePackage} from "../src/course-package.js";
import {readFileSync} from "node:fs";
const c=JSON.parse(readFileSync(new URL("../content/atc-remedial-draft.json",import.meta.url),"utf8"));
test("renders existing ATC course",()=>{const p=createCoursePackage(c);assert.equal(JSON.parse(p.files["course.json"]).lessons.length,10);assert.match(p.files["index.html"],/lesson-9/);});
test("escapes HTML injection",()=>{const p=createCoursePackage({...c,lessons:[{id:"x",title:"<script>alert(1)</script>",content:"<img onerror=alert(1)>"}]});assert.ok(!p.files["index.html"].includes("<script>"));assert.match(p.files["index.html"],/&lt;img/);});
test("rejects duplicate lesson IDs",()=>assert.throws(()=>createCoursePackage({...c,lessons:[c.lessons[0],c.lessons[0]]})));
test("rejects non-draft course",()=>assert.throws(()=>createCoursePackage({...c,publicationAllowed:true})));
