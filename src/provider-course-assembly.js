import {createAcademyGenerationRequest} from "./academy-generation-request.js";
const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,"0")).join("");
// Trusted host must resolve tenant-owned results. No publication or provider calls.
export async function assembleProviderCourse({job,syllabus,instructionVersion,results}={}){
 if(job?.kind!=="course"||job.executionAuthorized!==true)throw Error("Authorized course job required");
 const request=createAcademyGenerationRequest({job,syllabus,instructionVersion});
 const scope=request.input.academyScope;
 if(!Array.isArray(results)||results.length!==scope.topicIds.length*3)throw Error("Incomplete topic outputs");
 const byId=new Map();
 for(const r of results){
  if(!r||byId.has(r.artifactId)||r.engine!=="configured-text-provider"||r.reviewStatus!=="pending"||r.publicationAllowed!==false||r.officialSourceVerified!==false||r.officialExamMaterial!==false||r.originalityVerified!==false||r.officialRequirements!==null||r.instructionVersion!==instructionVersion||r.source?.sourceId!==job.sourceId||r.source?.sha256!==job.targetVersion||await hash(r.result)!==r.outputDigest)throw Error("Invalid draft provenance");
  if(["academy","repository","courseId","authorityId","qualification","subject","country"].some(k=>r.academyScope?.[k]!==scope[k]))throw Error("Draft scope mismatch");
  byId.set(r.artifactId,r);
 }
 const modules=scope.topicIds.map(topicId=>{
  const get=kind=>{
   const r=byId.get(JSON.stringify(["deis-academy",job.sourceId,scope.academy,scope.courseId,kind,topicId]));
   if(!r||r.academyScope.topicIds?.length!==1||r.academyScope.topicIds[0]!==topicId)throw Error("Missing scoped topic output");
   const v=r.result;
   if(kind==="lesson"?typeof v?.body!=="string"||!v.body.trim():kind==="visualAids"?typeof v?.prompt!=="string"||!v.prompt.trim():!Array.isArray(v?.questions)||!v.questions.length)throw Error("Empty topic output");
   return {artifactId:r.artifactId,outputDigest:r.outputDigest,content:structuredClone(v)};
  };
  return {topicId,lesson:get("lesson"),practiceQuestions:get("practiceQuestions"),visualAids:get("visualAids")};
 });
 const draft={schemaVersion:1,artifactId:job.artifactId,source:request.input.source,academyScope:scope,instructionVersion,modules,reviewStatus:"pending",reviewRequired:true,officialSourceVerified:false,officialRequirements:null,officialExamMaterial:false,publicationAllowed:false};
 if(new TextEncoder().encode(JSON.stringify(draft)).length>250000)throw Error("Course exceeds result storage limit");
 return draft;
}

 // Register only in a trusted course lane. The host resolves the tenant-scoped
 // database and verifies the exact job lease before supplying inputs.
export function createProviderCourseExecutor({loadCourseInputs,authorizeCourseJob}={}){
 if(typeof loadCourseInputs!=="function"||typeof authorizeCourseJob!=="function")throw Error("Trusted course adapters required");
 return async(job,{signal,leaseToken}={})=>{
  if(job?.executionAuthorized!==true||job.kind!=="course"||typeof leaseToken!=="string"||!leaseToken||signal?.aborted)throw Error("Course execution denied");
  if(await authorizeCourseJob(structuredClone(job),leaseToken)!==true)throw Error("Course execution denied");
  const inputs=await loadCourseInputs(structuredClone(job),leaseToken);
  if(signal?.aborted)throw Error("Course execution aborted");
  const draft=await assembleProviderCourse({...inputs,job});
  if(signal?.aborted)throw Error("Course execution aborted");
  return draft;
 };
}
