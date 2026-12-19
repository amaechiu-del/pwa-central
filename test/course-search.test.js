import test from "node:test";
import assert from "node:assert/strict";
import {searchCourseLessons} from "../src/course-search.js";
const course={lessons:[{id:"a",title:"Physics",content:"Fractions in measurements"},{id:"b",title:"Fractions",content:"Mathematics"}]};
test("title ranks above body",()=>assert.deepEqual(searchCourseLessons(course,"FRACTIONS").map(x=>x.lessonId),["b","a"]));
test("empty and unmatched queries",()=>{assert.deepEqual(searchCourseLessons(course," "),[]);assert.deepEqual(searchCourseLessons(course,"biology"),[]);});
test("result limit",()=>assert.equal(searchCourseLessons(course,"fractions",{limit:1}).length,1));
