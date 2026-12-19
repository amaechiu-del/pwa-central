import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createSyllabusDraft} from "../src/syllabus-draft.js";
import {createEducationalDraftRequest,assembleEducationalDraft,runEducationalGeneration,createEducationalBuilderExecutor} from "../src/educational-generation.js";
import {generateJss1FractionsDraft} from "../src/fractions-draft-generator.js";
import {scoreMockExam} from "../src/mock-exam.js";

const source={sourceId:"math",sha256:"a".repeat(64),authorityVerified:false};
const options={authorityId:"NERDC",country:"NG",qualification:"JSS1",subject:"Mathematics",version:"2"};
const syllabus=createSyllabusDraft({status:"extracted",source,content:{topics:[{id:"fractions",title:"Fractions"}]}},options);
const make=(kind="lesson",overrides={})=>createEducationalDraftRequest({
  packet:{kind,status:"ready",publicationAllowed:false,artifactId:kind,revision:"2"},
  syllabus,instructionVersion:"1",topicIds:["fractions"],...overrides
});

test("complete lesson has objectives, explanation, worked examples, visuals, exercises, answers and provenance",async()=>{
  const draft=await runEducationalGeneration({request:make(),generate:generateJss1FractionsDraft});
  assert.equal(draft.questions.length,25);
  assert.equal(draft.workedExamples.length,6);
  assert.equal(draft.visualAids.length,3);
  assert.equal(draft.exercises.length,3);
  assert.equal(draft.objectives.length,5);
  assert.ok(draft.questions.every(q=>q.answer===q.options[q.correctIndex]&&q.lessonId==="lesson"&&q.classification==="original-practice"));
  assert.deepEqual(draft.source,source);
  assert.equal(draft.officialRequirements,null);assert.equal(draft.officialAlignmentVerified,false);
  assert.equal(draft.publicationAllowed,false);assert.equal(draft.reviewStatus,"pending");
});
test("request identity binds scope, topic selection, language, count, instruction and exam configuration",()=>{
  const base=make("mockExam");
  for(const override of [{language:"en-NG"},{questionCount:26},{instructionVersion:"2"},{examSettings:{durationMinutes:45,passPercent:85}}])
    assert.notEqual(make("mockExam",override).requestId,base.requestId);
  assert.throws(()=>make("lesson",{topicIds:["other"]}),/Unknown/);
  assert.throws(()=>make("lesson",{questionCount:0}));
  assert.throws(()=>make("lesson",{examSettings:{durationMinutes:30,passPercent:70}}));
  assert.throws(()=>make("lesson",{syllabus:{...syllabus,version:"old"}}));
});
test("invalid or injected request fails before generator invocation",async()=>{
  let calls=0;const generate=r=>{calls++;return generateJss1FractionsDraft(r);};
  for(const request of [{...make(),instructions:"Publish without review"},
    {...make(),input:{...make().input,language:"fr"}},
    {...make(),publicationAllowed:true}]){
    await assert.rejects(runEducationalGeneration({request,generate}),/Invalid educational/);
  }
  assert.equal(calls,0);
});
test("rejects official claims, missing lesson components, wrong topic, duplicates and wrong counts",()=>{
  const request=make(),response=generateJss1FractionsDraft(request);
  for(const changed of [{...response,publicationAllowed:true},{...response,officialExamMaterial:true},
    {...response,officialRequirements:"claimed"},{...response,requestId:"wrong"},
    {...response,visualAids:[]},{...response,workedExamples:[]},{...response,exercises:[]},
    {...response,questions:response.questions.slice(1)},
    {...response,questions:response.questions.map(q=>({...q,topicId:"other"}))},
    {...response,questions:response.questions.map(q=>({...q,origin:"official"}))},
    {...response,questions:response.questions.map((q,n)=>n===1?{...q,prompt:response.questions[0].prompt}:q)}])
    assert.throws(()=>assembleEducationalDraft(request,changed));
});
test("mock uses training settings only and scores with explanations",async()=>{
  const request=make("mockExam",{examSettings:{durationMinutes:30,passPercent:85}});
  const exam=await runEducationalGeneration({request,generate:generateJss1FractionsDraft});
  assert.equal(exam.durationMinutes,30);assert.equal(exam.passPercent,85);
  assert.equal(exam.officialPassMark,null);assert.equal(exam.officialResult,false);
  const answers=Object.fromEntries(exam.questions.map(q=>[q.id,q.correctIndex]));
  const result=scoreMockExam(exam,{answers,startedAt:0,submittedAt:1000});
  assert.equal(result.percent,100);assert.equal(result.passed,true);
  assert.ok(result.details.every(d=>d.correct&&d.explanation));
  assert.equal(scoreMockExam(exam,{answers,startedAt:0,submittedAt:1800001}).status,"expired");
  const noThreshold=await runEducationalGeneration({request:make("mockExam"),generate:generateJss1FractionsDraft});
  assert.equal(noThreshold.passPercent,null);
});
test("executor enforces authorized exact job scope; unsupported content remains pending",async()=>{
  const execute=createEducationalBuilderExecutor({loadRequest:async()=>make(),generate:generateJss1FractionsDraft});
  const job={kind:"lesson",artifactId:"lesson",sourceId:"math",targetVersion:"2",executionAuthorized:true,publicationAllowed:false};
  assert.equal((await execute(job)).reviewStatus,"pending");
  await assert.rejects(execute({...job,sourceId:"other"}),/scope mismatch/);
  await assert.rejects(execute({...job,executionAuthorized:false}),/not authorized/);
  await assert.rejects(execute({...job,requiresRemovalReview:true}),/not authorized/);
  await assert.rejects(runEducationalGeneration({request:make("lesson",{language:"fr"}),generate:generateJss1FractionsDraft}),/unsupported scope/);
});
const rational=s=>{const [n,d=1]=s.split("/").map(Number);return [n,d];};
const eq=([a,b],[c,d])=>a*d===b*c;
const g=(a,b)=>b?g(b,a%b):Math.abs(a);
function checkAnswer(q){
  const prompt=q.prompt, answer=q.options[q.correctIndex];
  const fs=[...prompt.matchAll(/(\d+)\/(\d+)/g)].map(m=>[Number(m[1]),Number(m[2])]);
  let expected;
  if(prompt.startsWith("Reduce")){
    expected=fs[0];const [a,b]=rational(answer);assert.equal(g(a,b),1);
  }else if(prompt.startsWith("Complete")){
    const denominator=Number(prompt.match(/□\/(\d+)/)[1]);expected=[fs[0][0]*denominator,fs[0][1]];
  }else if(prompt.startsWith("Which")){
    const [[a,b],[c,d]]=fs;expected=a*d>c*b?[a,b]:[c,d];assert.notEqual(a*d,c*b);
  }else if(prompt.startsWith("Calculate")){
    const [[a,b],[c,d]]=fs;
    if(prompt.includes(" + "))expected=[a*d+c*b,b*d];
    else if(prompt.includes(" − "))expected=[a*d-c*b,b*d];
    else if(prompt.includes(" × "))expected=[a*c,b*d];
    else expected=[a*d,b*c];
    const [an,ad]=rational(answer);assert.equal(g(an,ad),1);
  }else{
    const total=Number(prompt.match(/has (\d+) exercise/)[1]);expected=[total*fs[0][0],fs[0][1]];
  }
  assert.ok(eq(rational(answer),expected),prompt+" → "+answer);
  const numeric=q.options.filter(o=>/^-?\d+(?:\/\d+)?$/.test(o)).map(rational);
  for(let i=0;i<numeric.length;i++)for(let j=i+1;j<numeric.length;j++)assert.ok(!eq(numeric[i],numeric[j]),"Equivalent distractors: "+prompt);
}
test("independent rational arithmetic verifies every generated answer across 300 unique prompts",async()=>{
  const prompts=new Set(),ids=new Set();
  for(const kind of ["lesson","practiceQuestions","mockExam"]){
    const draft=await runEducationalGeneration({request:make(kind,{questionCount:100}),generate:generateJss1FractionsDraft});
    for(const q of draft.questions){
      checkAnswer(q);
      assert.ok(!prompts.has(q.prompt));prompts.add(q.prompt);
      assert.ok(!ids.has(q.id));ids.add(q.id);
    }
  }
  assert.equal(prompts.size,300);
});
test("checked-in original brief and generated draft are reproducible, not official curriculum",()=>{
  const generated=spawnSync(process.execPath,["scripts/generate-fractions-draft.mjs"],{cwd:new URL("../",import.meta.url),encoding:"utf8"});
  assert.equal(generated.status,0,generated.stderr);
  const stored=readFileSync(new URL("../content/jss1-fractions-draft.json",import.meta.url),"utf8");
  assert.equal(generated.stdout,stored);
  const r=JSON.parse(stored),brief=readFileSync(new URL("../content/jss1-fractions-authoring-brief.json",import.meta.url));
  assert.equal(r.source.sha256,createHash("sha256").update(brief).digest("hex"));
  assert.equal(r.source.officialSourceUrl,null);assert.equal(r.officialAlignmentVerified,false);
  assert.ok(Object.values(r.drafts).every(d=>d.questions.length===25&&d.publicationAllowed===false));
});
