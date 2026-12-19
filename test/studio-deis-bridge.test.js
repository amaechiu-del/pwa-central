import test from "node:test";
import assert from "node:assert/strict";
import {createGenerationRequest} from "../src/generation-request.js";
import {createStudioDraftEnvelope,runStudioDraft,createStudioBuilderExecutor} from "../src/studio-deis-bridge.js";
import {createLocalStudioDraftTransport} from "../src/local-studio-draft-transport.mjs";
const request=(kind="lesson")=>createGenerationRequest({
  packet:{status:"ready",publicationAllowed:false,artifactId:"fractions",revision:"2",kind},
  syllabus:{status:"draft",items:[{id:"fractions"}],source:{sourceId:"math",sha256:"a".repeat(64)}},
  instructionVersion:"1",questionCount:1
});
const lesson={body:"Equal parts of a whole.",workedExample:"One half of four is two.",objectives:["Identify halves"]};
const q={question:"What is half of four?",options:["1","2","3","4"],correctOptionIndex:1,explanation:"4 divided by 2 is 2.",origin:"original",officialExamMaterial:false};
const options={courseId:"jss1",moduleId:"fractions",topic:"Fractions",request:request(),context:lesson};
const fixture=async envelope=>({contractVersion:envelope.contractVersion,requestId:envelope.requestId,
  result:envelope.job.kind==="questions"?{questions:envelope.job.context.questions.slice(0,envelope.job.count)}:
    envelope.job.kind==="illustration"?{prompt:"Draw halves"}:{body:"Lesson body"},
  metadata:{engine:"local-original-template",reviewMode:envelope.job.reviewMode,reviewGatePassed:envelope.job.reviewMode==="optional",
    sourceStatus:"unverified",officialClaimsAllowed:false,officialExamMaterial:false,publicationAllowed:false,
    productionApprovalRequired:true,providerCalls:0,additionalSpend:0}});
test("maps canonical artifact types to existing versioned Studio envelope and binds context identity",async()=>{
  const a=await createStudioDraftEnvelope(options);
  assert.equal(a.job.kind,"lesson");assert.match(a.requestId,/^[a-f0-9]{64}$/);
  assert.notEqual(a.requestId,(await createStudioDraftEnvelope({...options,context:{...lesson,body:"Changed"}})).requestId);
  const b=await createStudioDraftEnvelope({...options,request:request("practiceQuestions"),context:{questions:[q]}});
  assert.equal(b.job.kind,"questions");
  assert.equal((await createStudioDraftEnvelope({...options,request:request("visualAids"),context:{visualPrompt:"Draw halves"}})).job.kind,"illustration");
  await assert.rejects(createStudioDraftEnvelope({...options,request:request("pwa")}));
});
test("source provenance and pending review survive optional Studio review",async()=>{
  const r=await runStudioDraft({...options,reviewMode:"optional",transport:fixture});
  assert.deepEqual(r.source,options.request.input.source);assert.equal(r.reviewStatus,"pending");
  assert.equal(r.publicationAllowed,false);assert.equal(r.officialRequirements,null);
});
test("rejects official question claims, incorrect response IDs and provider/publication escalation",async()=>{
  await assert.rejects(createStudioDraftEnvelope({...options,request:request("practiceQuestions"),context:{questions:[{...q,officialExamMaterial:true}]}}));
  for(const change of [{requestId:"wrong"},{metadata:{publicationAllowed:true}},{metadata:{providerCalls:1}}]){
    await assert.rejects(runStudioDraft({...options,transport:async e=>{
      const r=await fixture(e);return {...r,...change,metadata:{...r.metadata,...change.metadata}};
    }}),/rejected/);
  }
});
test("builder adapter rejects scope mismatches and accepts only authorized draft",async()=>{
  const execute=createStudioBuilderExecutor({loadDraftRequest:async()=>options,transport:fixture});
  const job={sourceId:"math",targetVersion:"2",artifactId:"fractions",kind:"lesson",executionAuthorized:true,publicationAllowed:false};
  await assert.rejects(execute({...job,sourceId:"other"}),/scope mismatch/);
  await assert.rejects(execute({...job,executionAuthorized:false}),/not authorized/);
  assert.equal((await execute(job)).reviewStatus,"pending");
});
test("pinned existing AI Studio runner contract integration",{skip:!process.env.DEIS_STUDIO_RUNNER?"Set DEIS_STUDIO_RUNNER to reviewed local AI Studio runner":false},async()=>{
  const transport=createLocalStudioDraftTransport({runnerPath:process.env.DEIS_STUDIO_RUNNER});
  const r=await runStudioDraft({...options,transport});
  assert.match(r.result.body,/Learning objectives/);assert.equal(r.publicationAllowed,false);
  const questions=await runStudioDraft({...options,request:request("practiceQuestions"),context:{questions:[q]},transport});
  assert.deepEqual(questions.result.questions,[q]);
  const visual=await runStudioDraft({...options,request:request("visualAids"),context:{visualPrompt:"Draw halves"},transport});
  assert.match(visual.result.prompt,/Draft classroom visual/);
});
