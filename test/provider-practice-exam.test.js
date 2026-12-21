import test from "node:test";
import assert from "node:assert/strict";
import {assemblePracticeExam,scorePracticeExam} from "../src/provider-practice-exam.js";
const q=question=>({question,options:["A","B","C","D"],correctOptionIndex:0,explanation:"A is correct",origin:"original",officialExamMaterial:false});
const course={publicationAllowed:false,reviewStatus:"pending",officialSourceVerified:false,officialRequirements:null,modules:[{topicId:"a",practiceQuestions:{content:{questions:[q("One"),q("Two")]}}},{topicId:"b",practiceQuestions:{content:{questions:[q("Three")]}}}]};
test("balanced draft exam and configurable scoring",()=>{const e=assemblePracticeExam(course,{questionCount:3,passPercent:70});assert.deepEqual(e.questions.map(q=>q.topicId),["a","b","a"]);assert.equal(scorePracticeExam(e,{q1:0,q2:0}).passed,false);assert.equal(scorePracticeExam(e,{q1:0,q2:0,q3:0}).passed,true);assert.equal(e.publicationAllowed,false)});
test("reject insufficient bank, official elevation and invalid answers",()=>{assert.throws(()=>assemblePracticeExam(course,{questionCount:4}));assert.throws(()=>assemblePracticeExam({...course,publicationAllowed:true}));const e=assemblePracticeExam(course,{questionCount:1});assert.equal(scorePracticeExam(e,{}).passed,null);assert.throws(()=>scorePracticeExam(e,{q2:0}));});
