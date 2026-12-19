import {builderReadiness} from "./builder-retry-policy.js";
// Trusted internal caller only; authorization must come from authenticated server-side state.
export async function dispatchBuilder({job,dependencies,ownerId,leases,results,executors,authorize,clock=Date.now}){
 if(typeof authorize!=="function"||!await authorize(job,ownerId))return {status:"authorization-required"};
 const readiness=builderReadiness(job,dependencies,clock());
 if(readiness!=="ready")return {status:readiness};
 const execute=executors instanceof Map?executors.get(job.kind):null;
 if(typeof execute!=="function")return {status:"executor-unavailable"};
 const lease=await leases.acquire({jobId:job.jobId,ownerId,ttlSeconds:120});
 if(!lease)return {status:"lease-unavailable"};
 try{
 const result=await execute(job,{signal:AbortSignal.timeout(90000),leaseToken:lease.token});
 if(result?.publicationAllowed!==false||result?.reviewStatus!=="pending")throw Error("Draft result required");
 const saved=await results.complete({jobId:job.jobId,token:lease.token,result});
 return {status:saved.accepted?"completed":"lease-lost",publicationAllowed:false};
 }catch{
 const marked=await leases.markForReview({jobId:job.jobId,token:lease.token});
 return {status:marked?"review-required":"lease-lost",publicationAllowed:false};
 }finally{await leases.release({jobId:job.jobId,token:lease.token});}
}
