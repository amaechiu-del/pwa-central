// Trusted builder adapter for the separate Studio provider-draft contract.
// No HTTP route, provider credentials, live scheduling or automatic publication.
import {createAcademyGenerationRequest} from "./academy-generation-request.js";
const VERSION="deis.provider-draft.v1";
const supported=new Map([["lesson","lesson"],["practiceQuestions","questions"],["visualAids","illustration"]]);
const id=/^[A-Za-z0-9][A-Za-z0-9._-]{0,159}$/;
const hex=/^[a-f0-9]{64}$/;
const validId=v=>typeof v==="string"&&id.test(v);
const digest=v=>typeof v==="string"&&hex.test(v);
const text=(v,n)=>typeof v==="string"&&!!v.trim()&&v.length<=n;
const exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,"0")).join("");
const bytes=v=>new TextEncoder().encode(JSON.stringify(v)).length;

export async function createStudioProviderEnvelope({job,syllabus,instructionVersion,approvedInstruction=null,questionCount=25,reviewMode="optional"}={}){
 if(!supported.has(job?.kind)||job.executionAuthorized!==true||!["optional","single","independent"].includes(reviewMode))
  throw Error("Authorized scoped provider draft required");
 const request=createAcademyGenerationRequest({job,syllabus,instructionVersion,questionCount});
 if(!text(instructionVersion,128)||(approvedInstruction!==null&&!text(approvedInstruction,4000)))throw Error("Invalid instruction revision");
 const scope=request.input.academyScope,topic=request.input.topics[0],kind=supported.get(job.kind);
 const count=kind==="questions"?questionCount:1;
 if(!validId(scope.courseId)||!validId(topic.id)||!text(topic.title,250)||!Number.isSafeInteger(count)||count<1||count>50||
  !Array.isArray(topic.objectives)||topic.objectives.length>100||topic.objectives.some(o=>!text(o,2000)))throw Error("Provider draft limits exceeded");
 // Only the selected topic's educational data is passed; no source URLs,
 // raw source document, learner records, actor identity or credentials.
 const brief=JSON.stringify({subject:scope.subject,qualification:scope.qualification,topic:topic.title.trim(),objectives:topic.objectives,
  instructionVersion,approvedInstruction:approvedInstruction?.trim()??null});
 if(!text(brief,12000))throw Error("Provider brief exceeds limit");
 // Stable replay key per durable job, independent of worker/lease/instruction
 // retry or provider selection. The exact request digest still binds content.
 const requestId=await hash(["deis-provider-job-v1",job.jobId]);
 const envelope={contractVersion:VERSION,requestId,mode:"draft-only",job:{
  courseId:scope.courseId,moduleId:topic.id,topic:topic.title.trim(),kind,count,reviewMode,
  sourceStatus:"unverified",officialExamMaterial:false,publicationAllowed:false,brief}};
 return {request,envelope};
}
function scopedGrant(grant,job,leaseToken){
 if(!grant||grant.approved!==true||grant.jobId!==job.jobId||grant.leaseToken!==leaseToken||
  ![grant.tenantId,grant.actorId,grant.provider,grant.model].every(validId)||
  !Number.isSafeInteger(grant.maxOutputTokens)||grant.maxOutputTokens<1||grant.maxOutputTokens>8192||
  !Number.isSafeInteger(grant.timeoutMs)||grant.timeoutMs<1||grant.timeoutMs>60000)throw Error("Trusted provider job authorization required");
 return {tenantId:grant.tenantId,actorId:grant.actorId,provider:grant.provider,model:grant.model,maxOutputTokens:grant.maxOutputTokens,timeoutMs:grant.timeoutMs};
}
async function inspect(response,envelope,context){
 const {tenantId,actorId,provider,model,maxOutputTokens,timeoutMs}=context;
 const expected=await hash({tenantId,actorId,provider,model,draft:envelope,maxOutputTokens,timeoutMs});
 const m=response?.metadata,r=response?.result,j=envelope.job;
 if(response?.contractVersion!==VERSION||response.requestId!==envelope.requestId||!m||
  m.engine!=="configured-text-provider"||m.provider!==provider||m.model!==model||m.requestDigest!==expected||
  !digest(m.outputDigest)||m.reviewMode!==j.reviewMode||m.reviewGatePassed!==(j.reviewMode==="optional")||
  m.sourceStatus!=="unverified"||m.origin!=="ai-generated-practice-draft"||m.originalityVerified!==false||
  m.officialClaimsAllowed!==false||m.officialExamMaterial!==false||m.publicationAllowed!==false||
  m.productionApprovalRequired!==true||m.providerCalls!==1||m.additionalSpend!==0||m.automaticRetry!==false)throw Error("Provider response scope or authority mismatch");
 if(j.kind==="questions"){
  if(!exact(r,["questions"])||!Array.isArray(r.questions)||r.questions.length!==j.count)throw Error("Provider question count mismatch");
  const seen=new Set();
  for(const q of r.questions){
   if(!exact(q,["question","options","correctOptionIndex","explanation","origin","officialExamMaterial"])||
    !text(q.question,2000)||!text(q.explanation,4000)||q.origin!=="original"||q.officialExamMaterial!==false||
    !Array.isArray(q.options)||q.options.length!==4||q.options.some(v=>!text(v,1000))||
    new Set(q.options.map(v=>v.trim().toLowerCase())).size!==4||!Number.isInteger(q.correctOptionIndex)||
    q.correctOptionIndex<0||q.correctOptionIndex>3)throw Error("Invalid provider practice question");
   const key=q.question.trim().toLowerCase().replace(/\s+/g," ");
   if(seen.has(key))throw Error("Duplicate provider practice question");
   seen.add(key);
  }
 }else{
  const field=j.kind==="lesson"?"body":"prompt";
  if(!exact(r,[field])||!text(r[field],40000))throw Error("Invalid provider draft content");
 }
 if(bytes(r)>240000||await hash(r)!==m.outputDigest)throw Error("Provider output digest mismatch");
 return {result:structuredClone(r),requestDigest:expected,outputDigest:m.outputDigest};
}
export function createStudioProviderBuilderExecutor({loadDraftInputs,authorizeProviderJob,transport}={}){
 if([loadDraftInputs,authorizeProviderJob,transport].some(f=>typeof f!=="function"))throw Error("Trusted provider builder adapters required");
 return async(job,{signal,leaseToken}={})=>{
  // This executor is only registered inside the existing trusted builder tick.
  // On ambiguous failure, never propagate a retryable provider status (429,
  // timeout, 5xx). The dispatcher moves it to review, not automatic retry.
  try{
   if(!supported.has(job?.kind)||job.executionAuthorized!==true||job.publicationAllowed!==false||
    job.requiresRemovalReview!==false||typeof leaseToken!=="string"||!leaseToken||signal?.aborted)throw Error("Provider job denied");
   const context=scopedGrant(await authorizeProviderJob(structuredClone(job),leaseToken),job,leaseToken);
   const input=await loadDraftInputs(structuredClone(job));
   const {request,envelope}=await createStudioProviderEnvelope({...input,job});
   if(signal?.aborted)throw Error("Provider job aborted");
   const response=await transport(structuredClone(envelope),{...context,signal});
   if(signal?.aborted)throw Error("Provider job aborted");
   const checked=await inspect(response,envelope,context);
   const result={schemaVersion:1,requestId:request.requestId,studioRequestId:envelope.requestId,artifactId:job.artifactId,
    source:structuredClone(request.input.source),academyScope:structuredClone(request.input.academyScope),
    instructionVersion:request.input.instructionVersion,briefDigest:await hash(envelope.job.brief),engine:"configured-text-provider",provider:context.provider,model:context.model,
    requestDigest:checked.requestDigest,outputDigest:checked.outputDigest,result:checked.result,origin:"ai-generated-practice-draft",
    originalityVerified:false,officialSourceVerified:false,officialRequirements:null,officialExamMaterial:false,
    reviewMode:envelope.job.reviewMode,instructorReviewRequired:envelope.job.reviewMode!=="optional",
    reviewRequired:true,reviewStatus:"pending",publicationAllowed:false,providerCalls:1,additionalSpend:0,automaticRetry:false};
   if(bytes(result)>250000)throw Error("Provider draft result exceeds storage limit");
   return result;
  }catch{
   throw Error("Provider draft requires review or reconciliation; no automatic retry");
  }
 };
}
