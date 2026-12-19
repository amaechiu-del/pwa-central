import {createVisualAidSpec} from "./visual-aid-spec.js";
import {getLearningModel,runLearningModel} from "./learning-model-registry.js";
import {renderLearningGraphic} from "./learning-graphics.js";

const safeId=/^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/;
const hex=/^[a-f0-9]{64}$/;
const allowed=new Set(["id","modelId","objective","description","altText","parameters"]);

export function createLearningVisualDraft({lesson,artifactId,revision,visuals}={}){
 if(lesson?.reviewStatus!=="pending"||lesson.publicationAllowed!==false||
   typeof lesson.source?.sourceId!=="string"||!hex.test(lesson.source?.sha256??"")||
   !safeId.test(artifactId??"")||typeof revision!=="string"||!revision||
   lesson.revision!==revision||!Array.isArray(visuals)||!visuals.length||visuals.length>20)
   throw Error("Scoped visual draft required");
 const ids=new Set();
 const aids=visuals.map(v=>{
   if(!v||Object.keys(v).some(k=>!allowed.has(k))||!safeId.test(v.id??"")||ids.has(v.id))
     throw Error("Invalid or duplicate visual aid");
   ids.add(v.id);
   const model=getLearningModel(v.modelId);
   const computed=runLearningModel(model.id,v.parameters);
   const spec=createVisualAidSpec({lesson,id:v.id,type:model.type,objective:v.objective,
     description:v.description,altText:v.altText,parameters:computed.values});
   return {spec,modelId:model.id,title:model.title,metrics:computed.metrics,assumptions:computed.assumptions,
     svg:renderLearningGraphic(model.id,computed.values),trainingOnly:true,publicationAllowed:false};
 });
 const result={schemaVersion:1,standard:"DEIS",artifactId,revision,source:structuredClone(lesson.source),
   lessonId:lesson.artifactId,instructionVersion:lesson.instructionVersion??null,aids,officialAlignmentVerified:false,
   officialRequirements:null,reviewRequired:true,reviewStatus:"pending",publicationAllowed:false};
 if(new TextEncoder().encode(JSON.stringify(result)).length>250000)throw Error("Visual draft exceeds storage limit");
 return result;
}

// Compatible with the current builder dispatch and visualAids/simulation lanes.
// The trusted loader resolves a completed lesson dependency, not arbitrary HTML.
export function createVisualBuilderExecutor({loadVisualRequest}){
 if(typeof loadVisualRequest!=="function")throw Error("Trusted visual request loader required");
 return async(job,{signal}={})=>{
   if(job?.executionAuthorized!==true||job.publicationAllowed!==false||job.requiresRemovalReview===true||
     !["visualAids","visualAid","simulation"].includes(job.kind))throw Error("Visual execution not authorized");
   signal?.throwIfAborted();
   const input=await loadVisualRequest(structuredClone(job));
   const lesson=input?.lesson;
   if(lesson?.source?.sourceId!==job.sourceId||lesson.revision!==job.targetVersion||
     !Array.isArray(job.dependsOn)||!job.dependsOn.includes(JSON.stringify([job.sourceId,job.targetVersion,lesson.artifactId])))
     throw Error("Visual lesson dependency scope mismatch");
   const draft=createLearningVisualDraft({lesson,revision:job.targetVersion,artifactId:job.artifactId,visuals:input.visuals});
   signal?.throwIfAborted();
   return draft;
 };
}
