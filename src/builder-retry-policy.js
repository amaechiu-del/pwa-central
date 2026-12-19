export function builderReadiness(job,dependencies,now=Date.now()){
 if(!job||!Array.isArray(job.dependsOn)||!(dependencies instanceof Map)||!Number.isFinite(now))throw Error("Invalid readiness input");
 if(job.executionAuthorized!==true)return "authorization-required";
 if(job.status!=="queued")return "not-queued";
 if(job.dependsOn.some(id=>dependencies.get(id)==="failed"||dependencies.get(id)==="review-required"))return "dependency-review";
 if(job.dependsOn.some(id=>dependencies.get(id)!=="completed"))return "waiting-dependencies";
 if(job.nextAttemptAt!=null&&(!Number.isFinite(job.nextAttemptAt)||job.nextAttemptAt>now))return "waiting-retry";
 return "ready";
}
export function builderRetry({attempts,category,now=Date.now()}){
 if(!Number.isInteger(attempts)||attempts<0||attempts>5||!Number.isFinite(now))throw Error("Invalid retry state");
 const count=attempts+1;
 const retry=["timeout","rate-limit","temporary-unavailable"].includes(category)&&count<6;
 return {attempts:count,status:retry?"queued":"review-required",nextAttemptAt:retry?now+Math.min(300000,5000*2**attempts):null,publicationAllowed:false};
}
