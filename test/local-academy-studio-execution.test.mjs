import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runLocalAcademyStudioDrafts as run} from "../src/local-academy-studio-execution.mjs";
import {createLocalStudioDraftTransport} from "../src/local-studio-draft-transport.mjs";
const read=path=>JSON.parse(readFileSync(new URL("../"+path,import.meta.url),"utf8"));
const base={academy:"high-school",courseId:"jss1.math",authorityId:"NERDC",qualification:"JSS1",subject:"Mathematics",country:"NG",currentTopics:[{id:"fractions",title:"Fractions"}],questionCount:1};
const lesson={body:"A fraction represents equal parts.",workedExample:"One half of four is two.",objectives:["Identify fractions"]};
const question={question:"What is half of four?",options:["1","2","3","4"],correctOptionIndex:1,explanation:"Four divided by two is two.",origin:"original",officialExamMaterial:false};
const contexts={lesson,practiceQuestions:{questions:[question]},visualAids:{visualPrompt:"Draw equal parts."}};
const fixture=async e=>({contractVersion:e.contractVersion,requestId:e.requestId,result:e.job.kind==="questions"?{questions:e.job.context.questions}:e.job.kind==="lesson"?{body:e.job.context.body}:{prompt:e.job.context.visualPrompt},metadata:{engine:"local-original-template",reviewMode:e.job.reviewMode,reviewGatePassed:e.job.reviewMode==="optional",sourceStatus:"unverified",officialClaimsAllowed:false,officialExamMaterial:false,publicationAllowed:false,productionApprovalRequired:true,providerCalls:0,additionalSpend:0}});
const options={template:base,executionApproved:true,loadOriginalContext:async ({kind})=>contexts[kind],transport:fixture};
test("explicit approval, actual scoped requests, four held aggregates and original context digest",async()=>{
 await assert.rejects(run({...options,executionApproved:false}),/approval/);
 const r=await run(options);
 assert.equal(r.results.length,3);assert.equal(r.held.length,4);assert.equal(r.plannedJobs,7);
 assert.ok(r.held.every(x=>x.reason==="aggregate-builder-required"));
 assert.ok(r.results.every(x=>x.academyScope.courseId===base.courseId&&x.publicationAllowed===false&&x.officialSourceVerified===false&&/^[a-f0-9]{64}$/.test(x.contextSha256)));
 assert.equal(r.results[0].instructorReviewRequired,false);
});
test("missing original context holds, no revision yields no executions, removal review holds all",async()=>{
 const r=await run({...options,loadOriginalContext:async()=>null});
 assert.equal(r.results.length,0);assert.equal(r.held.filter(j=>j.reason==="original-context-required").length,3);
 assert.equal((await run({...options,template:{...base,previousTopics:base.currentTopics}})).plannedJobs,0);
 const removed=await run({...options,template:{...base,previousTopics:base.currentTopics,currentTopics:[]}});
 assert.equal(removed.results.length,0);assert.ok(removed.held.every(j=>j.reason==="removal-review"));
});
test("preflight rejects malformed context, excessive capacity, and official question escalation before calls",async()=>{
 let calls=0;const transport=async e=>{calls++;return fixture(e)};
 await assert.rejects(run({...options,transport,maxJobs:1}),/capacity/);
 await assert.rejects(run({...options,transport,loadOriginalContext:async({kind})=>kind==="practiceQuestions"?{questions:[{...question,officialExamMaterial:true}]}:contexts[kind]}),/original practice/);
 assert.equal(calls,0);
});
test("selected instructor review stays pending, provider or publication escalation rejected",async()=>{
 const r=await run({...options,template:{...base,reviewMode:"independent"}});
 assert.ok(r.results.every(x=>x.instructorReviewRequired&&x.reviewMode==="independent"&&x.reviewStatus==="pending"));
 await assert.rejects(run({...options,transport:async e=>{const r=await fixture(e);r.metadata.providerCalls=1;return r;}}),/rejected/);
});
test("real pinned Studio runner executes tracked fractions and ATC drafts",{skip:!process.env.DEIS_STUDIO_RUNNER},async()=>{
 const f=read("content/jss1-fractions-draft.json"), l=f.drafts.lesson;
 assert.equal(f.officialAlignmentVerified,false);assert.equal(f.publicationAllowed,false);
 const transport=createLocalStudioDraftTransport({runnerPath:process.env.DEIS_STUDIO_RUNNER});
 const bank=f.drafts.practiceQuestions.questions.map(q=>{
  assert.equal(q.classification,"original-practice");assert.equal(q.officialExamMaterial,false);
  return {question:q.prompt,options:q.options,correctOptionIndex:q.correctIndex,explanation:q.explanation,origin:"original",officialExamMaterial:false};
 });
 const schoolContexts={lesson:{body:l.explanation,objectives:l.objectives,workedExample:l.workedExamples.map(e=>e.problem+" "+e.solution+" "+e.explanation).join("\n")},
  practiceQuestions:{questions:bank},visualAids:{visualPrompt:l.visualAids[0].prompt}};
 const school=await run({template:{...base,currentTopics:[{id:"fractions",title:"Fractions",objectives:l.objectives}],questionCount:25},executionApproved:true,transport,loadOriginalContext:async({kind})=>schoolContexts[kind]});
 assert.equal(school.results.length,3);assert.equal(school.results.find(r=>r.result.questions).result.questions.length,25);
 assert.equal(school.held.length,4);
 const atc=read("content/atc-remedial-draft.json");
 const topic=atc.lessons.find(x=>x.id==="FPM-01"), q=atc.questions.find(x=>x.lessonId===topic.id);
 assert.equal(atc.trainingOnly,true);assert.equal(atc.publicationAllowed,false);assert.equal(q.classification,"original-practice");
 const atcContext={lesson:{body:topic.content,objectives:topic.objectives,workedExample:q.prompt+" "+q.options[q.correctIndex]+". "+q.explanation},visualAids:{visualPrompt:"Draft a labelled training example for this existing exercise: "+topic.exercise}};
 const aviation=await run({template:{academy:"aviation-academy",courseId:atc.moduleId,authorityId:"NCAA-NG",qualification:"ATC",subject:"Communication and flight progress",country:"NG",currentTopics:[{id:topic.id,title:topic.title,objectives:topic.objectives}],questionCount:2,reviewMode:"single"},executionApproved:true,transport,loadOriginalContext:async({kind})=>atcContext[kind]??null});
 assert.equal(aviation.results.length,2);assert.equal(aviation.held.length,5);
 assert.ok(aviation.held.some(x=>x.kind==="practiceQuestions"&&x.reason==="original-context-required"));
 assert.ok(aviation.results.every(r=>r.reviewStatus==="pending"&&r.instructorReviewRequired));
 assert.equal(aviation.publicationAllowed,false);assert.equal(aviation.providerCalls,0);
});
