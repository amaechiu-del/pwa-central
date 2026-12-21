// Adapter for the existing Studio DEIS deterministic draft runner; no new API.
// Contract source: amaechiu-del/domislink-ai-studio@7b811fea652fce54958dffd9c879376e74b85c87
const VERSION="deis.generation.v1";
const MAX_BYTES=256*1024;
const kinds=new Map([
  ["deis.lesson.generate","lesson"],
  ["deis.practiceQuestions.generate","questions"],
  ["deis.visualAids.generate","illustration"]
]);
const id=/^[A-Za-z0-9][A-Za-z0-9._-]{0,159}$/;
const hex=/^[a-f0-9]{64}$/;
const nonempty=(value,max)=>typeof value==="string"&&!!value.trim()&&value.length<=max;
const exact=(value,keys)=>value&&typeof value==="object"&&!Array.isArray(value)&&
  Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
function question(q){
  if(!exact(q,["question","options","correctOptionIndex","explanation","origin","officialExamMaterial"])||
     !nonempty(q.question,2000)||!nonempty(q.explanation,4000)||
     q.origin!=="original"||q.officialExamMaterial!==false||
     !Array.isArray(q.options)||q.options.length!==4||
     q.options.some(o=>!nonempty(o,1000))||
     new Set(q.options.map(o=>o.trim().toLowerCase())).size!==4||
     !Number.isInteger(q.correctOptionIndex)||q.correctOptionIndex<0||q.correctOptionIndex>3)
    throw Error("Invalid original practice question");
  return structuredClone(q);
}

export async function createStudioDraftEnvelope({request,courseId,moduleId,topic,context,reviewMode="single",cryptoProvider=globalThis.crypto}={}){
  const kind=kinds.get(request?.taskType);
  if(!kind||request.schemaVersion!==1||request.status!=="draft-request"||
     request.reviewRequired!==true||request.publicationAllowed!==false||
     request.officialExamMaterial!==false||!nonempty(request.requestId,8192)||
     !hex.test(request.input?.source?.sha256??"")||
     !nonempty(request.input?.instructionVersion,128)||
     !id.test(courseId??"")||!id.test(moduleId??"")||!nonempty(topic,250)||
     !["optional","single","independent"].includes(reviewMode))throw Error("Invalid DEIS draft request");
  const scope=request.input.academyScope;
  if(scope!==undefined){
    const topics=request.input.topics;
    if(scope.courseId!==courseId||!Array.isArray(scope.topicIds)||scope.topicIds.length!==1||
       scope.topicIds[0]!==moduleId||!Array.isArray(topics)||topics.length!==1||
       topics[0]?.id!==moduleId||topics[0]?.title!==topic||scope.removedTopicIds?.length!==0)
      throw Error("Academy artifact scope mismatch");
  }
  const count=kind==="questions"?request.input.questionCount:1;
  if(!Number.isSafeInteger(count)||count<1||count>50)throw Error("Studio v1 question limit");
  let content;
  if(kind==="questions"){
    if(!exact(context,["questions"])||!Array.isArray(context.questions)||
       context.questions.length<count||context.questions.length>50)throw Error("Original practice context required");
    const questions=context.questions.map(question);
    if(new Set(questions.map(q=>q.question.trim().toLowerCase().replace(/\s+/g," "))).size!==questions.length)
      throw Error("Duplicate question context");
    content={questions};
  }else if(kind==="illustration"){
    if(!exact(context,["visualPrompt"])||!nonempty(context.visualPrompt,8000))throw Error("Visual prompt required");
    content={visualPrompt:context.visualPrompt};
  }else{
    if(!exact(context,["body","workedExample","objectives"])||!nonempty(context.body,20000)||
       !nonempty(context.workedExample,8000)||!Array.isArray(context.objectives)||
       !context.objectives.length||context.objectives.length>20||
       context.objectives.some(x=>!nonempty(x,500)))throw Error("Original lesson context required");
    content=structuredClone(context);
  }
  const job={courseId,moduleId,topic,kind,count,reviewMode,sourceStatus:"unverified",
    officialExamMaterial:false,publicationAllowed:false,context:content};
  const material=JSON.stringify([request.requestId,request.input.source.sha256,request.input.instructionVersion,job]);
  const digest=await cryptoProvider.subtle.digest("SHA-256",new TextEncoder().encode(material));
  const requestId=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
  const envelope={contractVersion:VERSION,requestId,mode:"draft-only",job};
  if(new TextEncoder().encode(JSON.stringify(envelope)).length>MAX_BYTES)throw Error("Studio envelope exceeds byte limit");
  return envelope;
}

export async function runStudioDraft({transport,signal,...input}){
  if(typeof transport!=="function")throw Error("Trusted Studio transport required");
  const request=structuredClone(input.request);
  const envelope=await createStudioDraftEnvelope({...input,request});
  const response=await transport(structuredClone(envelope),{signal});
  const m=response?.metadata,r=response?.result;
  if(response?.contractVersion!==VERSION||response.requestId!==envelope.requestId||
     !m||m.engine!=="local-original-template"||m.reviewMode!==envelope.job.reviewMode||
     m.reviewGatePassed!==(envelope.job.reviewMode==="optional")||
     m.sourceStatus!=="unverified"||m.officialClaimsAllowed!==false||
     m.officialExamMaterial!==false||m.publicationAllowed!==false||
     m.productionApprovalRequired!==true||m.providerCalls!==0||m.additionalSpend!==0)
    throw Error("Studio draft response rejected");
  let result;
  if(envelope.job.kind==="questions"){
    if(!exact(r,["questions"])||!Array.isArray(r.questions)||r.questions.length!==envelope.job.count)
      throw Error("Studio question count mismatch");
    result={questions:r.questions.map(question)};
  }else{
    const field=envelope.job.kind==="lesson"?"body":"prompt";
    if(!exact(r,[field])||!nonempty(r[field],40000))throw Error("Invalid Studio result");
    result={[field]:r[field]};
  }
  // Studio review options are never interpreted as DEIS publication approval.
  return {schemaVersion:1,requestId:request.requestId,studioRequestId:envelope.requestId,
    artifactId:request.input.artifactId,source:request.input.source,
    ...(request.input.academyScope?{academyScope:structuredClone(request.input.academyScope)}:{}),
    instructionVersion:request.input.instructionVersion,engine:m.engine,
    result,officialRequirements:null,officialExamMaterial:false,reviewRequired:true,
    reviewStatus:"pending",publicationAllowed:false};
}

// Load caller-owned original context using a trusted server adapter, never from
// the untrusted generation payload alone. Compatible with runBuilderTick.
export function createStudioBuilderExecutor({loadDraftRequest,transport}){
  if(typeof loadDraftRequest!=="function"||typeof transport!=="function")throw Error("Trusted Studio adapters required");
  return async(job,{signal}={})=>{
    if(job?.executionAuthorized!==true||job.publicationAllowed!==false)throw Error("Builder execution not authorized");
    const input=await loadDraftRequest(structuredClone(job));
    const r=input?.request;
    if(r?.taskType!=="deis."+job.kind+".generate"||r.input?.artifactId!==job.artifactId||
       r.input?.revision!==job.targetVersion||r.input?.source?.sourceId!==job.sourceId||
       (job.academyScope!==undefined&&(job.requiresRemovalReview!==false||
        JSON.stringify(r.input?.academyScope)!==JSON.stringify(job.academyScope))))
      throw Error("Studio job scope mismatch");
    return runStudioDraft({...input,transport,signal});
  };
}
