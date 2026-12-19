import {allocateBuilders} from "./builder-capacity-planner.js";
export function planBuilderProgression({jobs,builders,active=[],now=Date.now()}){
 if(!Array.isArray(jobs)||jobs.length>1000||!Number.isFinite(now))throw Error("Invalid progression input");
 const dependencies=new Map();
 for(const job of jobs){if(typeof job.jobId!=="string"||!job.jobId||dependencies.has(job.jobId)||!Array.isArray(job.dependsOn))throw Error("Invalid job graph");dependencies.set(job.jobId,job);}
 const activeIds=new Set(active.map(a=>a.jobId));
 const ready=[],blocked=[];
 for(const job of jobs){
 if(activeIds.has(job.jobId)){blocked.push({jobId:job.jobId,status:"active"});continue;}
 if(job.status!=="queued"||job.executionAuthorized!==true){blocked.push({jobId:job.jobId,status:"not-eligible"});continue;}
 if(job.dependsOn.some(id=>["failed","review-required"].includes(dependencies.get(id)?.status))){blocked.push({jobId:job.jobId,status:"dependency-review"});continue;}
 if(job.dependsOn.some(id=>dependencies.get(id)?.status!=="completed")){blocked.push({jobId:job.jobId,status:"waiting-dependencies"});continue;}
 if(job.nextAttemptAt!=null&&(!Number.isFinite(job.nextAttemptAt)||job.nextAttemptAt>now)){blocked.push({jobId:job.jobId,status:"waiting-retry"});continue;}
 ready.push(job);
 }
 return {assignments:allocateBuilders({jobs:ready,builders,active}),blocked,executionAuthorized:false};
}
