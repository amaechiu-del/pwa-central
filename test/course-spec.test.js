import test from "node:test";
import assert from "node:assert/strict";
import {createCourseSpec} from "../src/course-spec.js";
const curriculum={schemaVersion:1,country:"NG",source:{blobSha:"02ca7d23b6bc22f90b26c80679337fbb2f1c4b33"},subjects:[{id:"math",name:"Mathematics",topics:[{id:"fractions",name:"Fractions",subtopics:["Addition","Subtraction"]}]}]};
const options={subjectId:"math",grade:"JSS1",courseId:"ng-jss1-math",authorityId:"NERDC"};
test("creates two lesson drafts",()=>assert.equal(createCourseSpec(curriculum,options).units[0].lessons.length,2));
test("requires review and leaves requirements unset",()=>{const c=createCourseSpec(curriculum,options);assert.equal(c.publicationAllowed,false);assert.equal(c.officialRequirements,null);assert.equal(c.units[0].lessons[0].content,null);});
test("preserves source",()=>assert.equal(createCourseSpec(curriculum,options).source.blobSha,curriculum.source.blobSha));
test("rejects missing subject",()=>assert.throws(()=>createCourseSpec(curriculum,{...options,subjectId:"unknown"})));
