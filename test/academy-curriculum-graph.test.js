import test from "node:test";
import assert from "node:assert/strict";
import {createSyllabusDraft} from "../src/syllabus-draft.js";
import {createAcademyArtifactGraph,createAcademyCurriculumRegeneration} from "../src/academy-curriculum-graph.js";
import {createAcademyGenerationRequest} from "../src/academy-generation-request.js";
import {createStudioDraftEnvelope,createStudioBuilderExecutor} from "../src/studio-deis-bridge.js";

const math=[{id:"fractions",title:"Fractions",objectives:["Compare fractions"]},{id:"geometry",title:"Geometry"}];
const syllabus=(topics=math,hash="a",aviation=false)=>createSyllabusDraft({status:"extracted",source:{sourceId:aviation?"atc":"math",sha256:hash.repeat(64)},content:{topics}},
 {authorityId:aviation?"NCAA-NG":"NERDC",country:"NG",qualification:aviation?"ATC":"JSS1",subject:aviation?"Communication":"Mathematics",version:hash.repeat(64)});
const scope=(current,courses,previous={sourceId:current.sourceId,version:"initial",items:[]})=>({previous,current,courses});
const courses=[{academy:"high-school",courseId:"math-fractions",topicIds:["fractions"]},{academy:"high-school",courseId:"math-geometry",topicIds:["geometry"]}];
const expectedKinds=["syllabus","course","lesson","practiceQuestions","visualAids","mockExam","pwa"].sort();
const plan=(current=syllabus(),selection=courses,previous)=>createAcademyCurriculumRegeneration(scope(current,selection,previous));
const lesson=(p,id="math-fractions")=>p.jobs.find(j=>j.kind==="lesson"&&j.academyScope.courseId===id);

test("each course emits all seven existing artifact kinds without publishing",()=>{
 const p=plan();assert.equal(p.jobs.length,14);
 for(const c of courses){const jobs=p.jobs.filter(j=>j.academyScope.courseId===c.courseId);assert.deepEqual(jobs.map(j=>j.kind).sort(),expectedKinds);
  assert.ok(jobs.every(j=>j.sourceId==="math"&&j.publicationAllowed===false&&j.executionAuthorized===false&&j.reviewRequired===true));
  const pwa=jobs.find(j=>j.kind==="pwa");assert.ok(pwa.dependsOn.includes(jobs.find(j=>j.kind==="mockExam").artifactId));
 }
});
test("only affected course and topic artifacts regenerate",()=>{
 const before=syllabus(),after=syllabus([{...math[0],title:"Comparing fractions"},math[1]],"b");
 const r=plan(after,courses,before);
 assert.equal(r.jobs.length,7);assert.ok(r.jobs.every(j=>j.academyScope.courseId==="math-fractions"));
 const both=[{academy:"high-school",courseId:"math-all",topicIds:null}];
 const changed=plan(after,both,before);
 assert.equal(changed.jobs.length,7);
 assert.ok(!changed.jobs.some(j=>["lesson","practiceQuestions","visualAids"].includes(j.kind)&&j.academyScope.topicIds.includes("geometry")));
 assert.equal(plan(syllabus(math,"c"),courses,before).jobs.length,0);
});
test("all-topic selection automatically includes new topics; removal remains review blocked",()=>{
 const before=syllabus(),all=[{academy:"high-school",courseId:"math-all",topicIds:null}];
 let after=syllabus([...math,{id:"algebra",title:"Algebra"}],"b");
 let r=plan(after,all,before);assert.ok(r.jobs.some(j=>j.kind==="lesson"&&j.academyScope.topicIds[0]==="algebra"));
 after=syllabus([math[1]],"c");r=plan(after,all,before);
 assert.ok(r.jobs.every(j=>j.requiresRemovalReview));
 assert.ok(r.jobs.some(j=>j.kind==="lesson"&&j.academyScope.removedTopicIds.includes("fractions")));
 assert.throws(()=>createAcademyGenerationRequest({job:lesson(r,"math-all"),syllabus:after,instructionVersion:"1"}));
});
test("unmapped topics, wrong academy, duplicate or unknown selections rejected",()=>{
 const s=syllabus();
 for(const selection of [courses.slice(0,1),[...courses,courses[0]], [{academy:"aviation-academy",courseId:"wrong",topicIds:null}],
  [{academy:"high-school",courseId:"bad",topicIds:["unknown"]}],[{academy:"high-school",courseId:"bad",topicIds:["fractions","fractions"]}]])
   assert.throws(()=>createAcademyArtifactGraph(scope(s,selection)));
});
test("aviation uses the same graph with its own source and repository",()=>{
 const s=syllabus([{id:"communication",title:"Communication"}],"d",true);
 const r=plan(s,[{academy:"aviation-academy",courseId:"atc-remedial",topicIds:null}]);
 assert.deepEqual(r.jobs.map(j=>j.kind).sort(),expectedKinds);
 assert.ok(r.jobs.every(j=>j.academyScope.repository==="amaechiu-del/domislink-aviation-academy"&&j.sourceId==="atc"));
 assert.notEqual(r.jobs[0].artifactId,plan().jobs[0].artifactId);
});
test("source, target and topic scope bound into a draft request",()=>{
 const s=syllabus(),job=lesson(plan(s));
 const request=createAcademyGenerationRequest({job,syllabus:s,instructionVersion:"v1"});
 assert.deepEqual(request.input.topics.map(t=>t.id),["fractions"]);assert.equal(request.officialRequirements,null);
 assert.equal(request.input.source.sourceId,"math");assert.deepEqual(request.input.academyScope,job.academyScope);
 assert.equal(request.publicationAllowed,false);assert.equal(request.reviewRequired,true);
 assert.throws(()=>createAcademyGenerationRequest({job,syllabus:syllabus(math,"b"),instructionVersion:"v1"}));
 assert.throws(()=>createAcademyGenerationRequest({job:{...job,academyScope:{...job.academyScope,topicIds:["geometry"]}},syllabus:s,instructionVersion:"v1"}));
 assert.throws(()=>createAcademyGenerationRequest({job:{...job,academyScope:{...job.academyScope,repository:"other/repo"}},syllabus:s,instructionVersion:"v1"}));
});
test("Studio bridge rejects wrong course, module and topic for scoped request",async()=>{
 const s=syllabus(),job=lesson(plan(s)),request=createAcademyGenerationRequest({job,syllabus:s,instructionVersion:"v1"});
 const options={request,courseId:"math-fractions",moduleId:"fractions",topic:"Fractions",context:{body:"Original lesson",workedExample:"One half plus one half equals one.",objectives:["Compare fractions"]}};
 assert.equal((await createStudioDraftEnvelope(options)).job.courseId,"math-fractions");
 for(const change of [{courseId:"math-geometry"},{moduleId:"geometry"},{topic:"Geometry"}])
  await assert.rejects(createStudioDraftEnvelope({...options,...change}),/scope mismatch/);
 const execute=createStudioBuilderExecutor({loadDraftRequest:async()=>({...options,request:{...request,input:{...request.input,academyScope:undefined}}}),transport:()=>assert.fail("Transport must not run")});
 await assert.rejects(execute({...job,executionAuthorized:true}),/scope mismatch/);
});
test("graph bound respects existing queue ceiling",()=>{
 const s=syllabus(Array.from({length:170},(_,i)=>({id:"topic-"+i,title:"Topic "+i})));
 assert.throws(()=>createAcademyArtifactGraph(scope(s,[{academy:"high-school",courseId:"large",topicIds:null}])),/graph limit/);
});
test("course blueprint order does not change persisted plan identity",()=>assert.deepEqual(plan(),plan(syllabus(),[...courses].reverse())));
