import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createLocalAcademyDraftPlan} from "../src/local-academy-draft-plan.js";
import {assembleProviderCourse} from "../src/provider-course-assembly.js";
const p=createLocalAcademyDraftPlan({academy:"high-school",courseId:"math",authorityId:"NERDC",qualification:"JSS1",subject:"Mathematics",country:"NG",currentTopics:[{id:"fractions",title:"Fractions",objectives:[]}]});
const job={...p.plan.jobs.find(j=>j.kind==="course"),executionAuthorized:true};
const results=p.plan.jobs.filter(j=>["lesson","practiceQuestions","visualAids"].includes(j.kind)).map(j=>{
 const result=j.kind==="lesson"?{body:"Fractions"}:j.kind==="visualAids"?{prompt:"Draw halves"}:{questions:[{question:"Half of two?",options:["1","2","3","4"],correctOptionIndex:0,explanation:"Divide by two",origin:"original",officialExamMaterial:false}]};
 return {artifactId:j.artifactId,academyScope:j.academyScope,source:p.syllabus.source,instructionVersion:"v1",engine:"configured-text-provider",reviewStatus:"pending",publicationAllowed:false,officialSourceVerified:false,officialExamMaterial:false,officialRequirements:null,originalityVerified:false,result,outputDigest:createHash("sha256").update(JSON.stringify(result)).digest("hex")};
});
const input={job,syllabus:p.syllabus,instructionVersion:"v1",results};
test("assemble scoped draft without publication",async()=>{const r=await assembleProviderCourse(input);assert.equal(r.modules.length,1);assert.equal(r.publicationAllowed,false);assert.equal(r.modules[0].lesson.content.body,"Fractions")});
test("reject incomplete, modified or mismatched outputs",async()=>{await assert.rejects(assembleProviderCourse({...input,results:results.slice(1)}));for(const change of [{instructionVersion:"v2"},{publicationAllowed:true},{result:{body:"tampered"}}])await assert.rejects(assembleProviderCourse({...input,results:[{...results[0],...change},...results.slice(1)]}));});

test("trusted course executor requires exact lease authorization",async()=>{
 const {createProviderCourseExecutor}=await import("../src/provider-course-assembly.js");
 let loads=0;
 const execute=createProviderCourseExecutor({authorizeCourseJob:async(j,t)=>j.jobId===job.jobId&&t==="approved",loadCourseInputs:async()=>{loads++;return input}});
 await assert.rejects(execute(job,{leaseToken:"wrong"}));
 assert.equal(loads,0);
 const draft=await execute(job,{leaseToken:"approved"});
 assert.equal(draft.publicationAllowed,false);
 assert.equal(loads,1);
});
