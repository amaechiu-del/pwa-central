import {partitionKey} from "./offline-contract.js";
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
export function adaptiveLearningPlan({partition,courseId,assessmentId,competencies,targetPercent=85}={}){
 const scope=partitionKey(partition);
 if(!id(courseId)||!id(assessmentId)||!Array.isArray(competencies)||!competencies.length||competencies.length>100||!Number.isFinite(targetPercent)||targetPercent<0||targetPercent>100)throw new Error("Invalid learning plan");
 const seen=new Set();
 const results=competencies.map(c=>{if(!id(c.id)||seen.has(c.id)||typeof c.title!=="string"||!c.title.trim()||c.title.length>200||!Number.isFinite(c.earned)||!Number.isFinite(c.maximum)||c.maximum<=0||c.maximum>10000||c.earned<0||c.earned>c.maximum)throw new Error("Invalid competency");seen.add(c.id);return {id:c.id,title:c.title,percent:c.earned/c.maximum*100};});
 return {schemaVersion:1,standard:"DEIS",scope,courseId,assessmentId,targetPercent,officialResult:false,publicationAllowed:false,results,jobs:results.filter(c=>c.percent<targetPercent).sort((a,b)=>a.percent-b.percent).map(c=>({requestId:JSON.stringify([scope,courseId,assessmentId,c.id,targetPercent]),taskType:"deis.remedial.generate",competencyId:c.id,topic:c.title,observedPercent:c.percent,targetPercent,status:"queued",reviewRequired:true,publicationAllowed:false}))};
}
