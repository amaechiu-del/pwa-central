import {createGenerationRequest,GENERATION_INSTRUCTIONS} from "./generation-request.js";
import {assembleLessonDraft,assemblePracticeQuestions} from "./generated-lesson.js";
import {createMockExam} from "./mock-exam.js";
const kinds=new Set(["lesson","practiceQuestions","mockExam"]);
const text=(s,max=2048)=>typeof s==="string"&&s.trim().length>0&&s.length<=max;
const hash=/^[a-f0-9]{64}$/;
const languageCode=/^[a-z]{2,3}(?:-[A-Z]{2})?$/;
const kindOf=r=>typeof r?.taskType==="string"?r.taskType.split(".")[1]:null;
const identity=input=>JSON.stringify(["deis.educational.v1",input.artifactId,input.revision,
 input.kind,input.instructionVersion,input.source.sourceId,input.source.sha256,input.authorityId,
 input.subject,input.qualification,input.topicIds,input.language,input.questionCount,input.examSettings]);

function validateSettings(settings){
 if(!settings||!Number.isInteger(settings.durationMinutes)||settings.durationMinutes<1||settings.durationMinutes>480||
  !(settings.passPercent===null||(Number.isFinite(settings.passPercent)&&settings.passPercent>=0&&settings.passPercent<=100)))
   throw Error("Invalid training exam settings");
 return {durationMinutes:settings.durationMinutes,passPercent:settings.passPercent};
}
function assertRequest(r){
 const i=r?.input,k=kindOf(r);
 if(r?.schemaVersion!==1||r.educationalContractVersion!==1||!kinds.has(k)||r.taskType!=="deis."+k+".generate"||
   r.status!=="draft-request"||r.instructions!==GENERATION_INSTRUCTIONS||r.reviewRequired!==true||r.publicationAllowed!==false||r.officialExamMaterial!==false||
   !i||i.kind!==k||!text(i.artifactId,512)||!text(i.revision,128)||!text(i.instructionVersion,128)||
   !text(i.authorityId,128)||!text(i.subject,128)||!text(i.qualification,128)||
   !text(i.source?.sourceId,128)||!hash.test(i.source?.sha256??"")||!languageCode.test(i.language??"")||
   !Number.isInteger(i.questionCount)||i.questionCount<1||i.questionCount>100||
   !Array.isArray(i.topics)||!Array.isArray(i.topicIds)||i.topics.length!==i.topicIds.length||
   !i.topics.length||i.topics.length>20||i.questionCount<i.topicIds.length||new Set(i.topicIds).size!==i.topicIds.length||
   i.topics.some((t,n)=>!text(t?.id,256)||t.id!==i.topicIds[n]||!text(t.title,1000)||
     !Array.isArray(t.objectives)||t.objectives.length>100||t.objectives.some(o=>!text(o,2000))||
     t.officialRequirements!==null)||
   (k!=="mockExam"&&i.examSettings!==null)||r.requestId!==identity(i)||r.requestId.length>8192)
   throw Error("Invalid educational generation request");
 if(k==="mockExam")validateSettings(i.examSettings);
 return i;
}

// The original generation contract remains available for other artifacts.
// This stricter constructor binds topic selection, language and training exam
// settings into the request identity, not merely the prompt text.
export function createEducationalDraftRequest({packet,syllabus,instructionVersion,topicIds,
 language="en",questionCount=25,examSettings=null}={}){
 if(!kinds.has(packet?.kind)||syllabus?.version!==packet.revision||
   syllabus?.publicationAllowed!==false||syllabus?.reviewRequired!==true||
   syllabus.sourceId!==syllabus.source?.sourceId||!Array.isArray(syllabus.items)||
   !Array.isArray(topicIds)||!topicIds.length||topicIds.length>20||
   new Set(topicIds).size!==topicIds.length||(packet.kind!=="mockExam"&&examSettings!==null))throw Error("Scoped draft syllabus and topics required");
 const selected=topicIds.map(id=>{
   const matches=syllabus.items.filter(t=>t.id===id);
   if(matches.length!==1)throw Error("Unknown or ambiguous syllabus topic");
   return structuredClone(matches[0]);
 });
 const base=createGenerationRequest({packet,syllabus:{...syllabus,items:selected},instructionVersion,questionCount});
 const input={...structuredClone(base.input),kind:packet.kind,topicIds:[...topicIds],language,
   examSettings:packet.kind==="mockExam"?validateSettings(examSettings??{durationMinutes:30,passPercent:null}):null};
 const r={...base,educationalContractVersion:1,input,requestId:identity(input)};
 assertRequest(r);return r;
}
function validateList(values,keys,max){
 if(!Array.isArray(values)||values.length<1||values.length>max)throw Error("Required complete lesson component");
 return values.map(value=>{
   if(!value||!keys.every(k=>text(value[k],8000)))throw Error("Invalid lesson component");
   return Object.fromEntries(keys.map(k=>[k,value[k]]));
 });
}
export function assembleEducationalDraft(request,response){
 const input=assertRequest(request),kind=input.kind;
 if(response?.requestId!==request.requestId||!text(response.title,500)||response.origin!=="original"||
    response.officialExamMaterial!==false||response.publicationAllowed!==false||
    response.officialRequirements!=null)throw Error("Untrusted educational draft response");
 const questions=assemblePracticeQuestions(response.questions,input.questionCount,{
   topicIds:input.topicIds,lessonId:kind==="lesson"?input.artifactId:null
 });
 if(input.topicIds.some(id=>!questions.some(q=>q.topicId===id)))throw Error("Missing topic coverage");
 const scope={schemaVersion:1,educationalContractVersion:1,requestId:request.requestId,kind,
   artifactId:input.artifactId,revision:input.revision,instructionVersion:input.instructionVersion,
   authorityId:input.authorityId,subject:input.subject,qualification:input.qualification,
   language:input.language,topicIds:[...input.topicIds],source:structuredClone(input.source),
   title:response.title,origin:"original",officialRequirements:null,officialAlignmentVerified:false,
   officialExamMaterial:false,reviewRequired:true,reviewStatus:"pending",publicationAllowed:false};
 if(kind==="lesson"){
   const lesson=assembleLessonDraft(request,response);
   return {...lesson,...scope,questions,
     workedExamples:validateList(response.workedExamples,["problem","solution","explanation"],20),
     visualAids:validateList(response.visualAids,["title","prompt","altText"],20),
     exercises:validateList(response.exercises,["prompt","answer","explanation"],20)};
 }
 if(kind==="practiceQuestions")return {...scope,questions};
 const exam=createMockExam({id:input.artifactId,questions,count:input.questionCount,...input.examSettings});
 return {...scope,...exam,trainingOnly:true,officialResult:false,reviewStatus:"pending"};
}

// Provider must be explicitly injected by an authenticated trusted host. This
// does not activate an AI API; deterministic local generators also implement it.
export async function runEducationalGeneration({request,generate,signal}){
 assertRequest(request);
 if(typeof generate!=="function")throw Error("Trusted educational generator required");
 signal?.throwIfAborted();
 const original=structuredClone(request);
 const maxBytes=250000;
 if(new TextEncoder().encode(JSON.stringify(original)).length>maxBytes)throw Error("Educational request exceeds limit");
 const response=await generate(structuredClone(original),{signal});
 signal?.throwIfAborted();
 const draft=assembleEducationalDraft(original,response);
 if(new TextEncoder().encode(JSON.stringify(draft)).length>maxBytes)throw Error("Educational draft exceeds storage limit");
 return draft;
}
export function createEducationalBuilderExecutor({loadRequest,generate}){
 if(typeof loadRequest!=="function"||typeof generate!=="function")throw Error("Trusted educational adapters required");
 return async(job,{signal}={})=>{
   if(job?.executionAuthorized!==true||job.publicationAllowed!==false||job.requiresRemovalReview===true)
     throw Error("Builder execution not authorized");
   const request=await loadRequest(structuredClone(job));
   const input=assertRequest(request);
   if(input.kind!==job.kind||input.artifactId!==job.artifactId||input.revision!==job.targetVersion||
      input.source.sourceId!==job.sourceId)throw Error("Educational job scope mismatch");
   return runEducationalGeneration({request,generate,signal});
 };
}
