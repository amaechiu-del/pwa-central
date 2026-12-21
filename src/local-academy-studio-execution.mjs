import {createHash} from "node:crypto";
import {createLocalAcademyDraftPlan} from "./local-academy-draft-plan.js";
import {createStudioBuilderExecutor,createStudioDraftEnvelope} from "./studio-deis-bridge.js";

const supported=new Set(["lesson","practiceQuestions","visualAids"]);
const digest=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
// Explicit local operator execution only; reuse the existing scoped job executor.
// Neither a plan nor the absence of instructor review authorizes execution.
export async function runLocalAcademyStudioDrafts({template,loadOriginalContext,transport,executionApproved=false,maxJobs=30,signal}={}){
 if(executionApproved!==true||typeof loadOriginalContext!=="function"||typeof transport!=="function")
  throw Error("Explicit local execution approval and trusted adapters required");
 if(!Number.isInteger(maxJobs)||maxJobs<1||maxJobs>30)throw Error("Invalid local job limit");
 const plan=createLocalAcademyDraftPlan(template);
 const requests=new Map(plan.generationRequests.map(r=>[r.input.artifactId,r]));
 const held=[],ready=[];
 for(const job of plan.plan.jobs){
  const hold=reason=>held.push({artifactId:job.artifactId,kind:job.kind,reason,publicationAllowed:false});
  if(job.requiresRemovalReview){hold("removal-review");continue;}
  if(!supported.has(job.kind)){hold("aggregate-builder-required");continue;}
  const request=requests.get(job.artifactId);
  if(!request)throw Error("Missing scoped generation request");
  const topic=request.input.topics[0];
  const context=await loadOriginalContext({academyScope:structuredClone(request.input.academyScope),kind:job.kind,topic:structuredClone(topic)});
  if(context==null){hold("original-context-required");continue;}
  const input={request,courseId:plan.scope.courseId,moduleId:topic.id,topic:topic.title,
   context:structuredClone(context),reviewMode:plan.reviewMode};
  // Validate every selected envelope before the first runner invocation.
  await createStudioDraftEnvelope(input);
  ready.push({job,input,contextSha256:digest(input.context)});
  if(ready.length>maxJobs)throw Error("Local execution capacity exceeded");
 }
 const byArtifact=new Map(ready.map(r=>[r.job.artifactId,r.input]));
 const execute=createStudioBuilderExecutor({loadDraftRequest:async job=>byArtifact.get(job.artifactId),transport});
 const results=[];
 for(const {job,contextSha256} of ready){
  if(signal?.aborted)throw signal.reason??Error("Local execution aborted");
  const result=await execute({...job,executionAuthorized:true},{signal});
  results.push({...result,contextSha256,contextClassification:"local-original-template",reviewMode:plan.reviewMode,
    instructorReviewRequired:plan.instructorReviewRequired,officialSourceVerified:false,providerCalls:0,additionalSpend:0});
 }
 return {schemaVersion:1,standard:"DEIS",scope:plan.scope,source:plan.syllabus.source,reviewMode:plan.reviewMode,
  plannedJobs:plan.plan.jobs.length,results,held,providerCalls:0,additionalSpend:0,officialSourceVerified:false,
  officialRequirements:null,publicationAllowed:false};
}
