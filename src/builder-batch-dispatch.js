import {dispatchBuilder} from "./builder-dispatch.js";
export async function dispatchBuilderBatch({jobs,concurrency=3,...options}){
 if(!Array.isArray(jobs)||jobs.length>100||!Number.isInteger(concurrency)||concurrency<1||concurrency>5)throw Error("Invalid batch");
 const ids=new Set();
 for(const job of jobs){if(typeof job?.jobId!=="string"||!job.jobId||ids.has(job.jobId))throw Error("Invalid or duplicate job");ids.add(job.jobId);}
 if(!(options.dependencies instanceof Map))throw Error("Dependency snapshot required");
 const dependencies=new Map(options.dependencies),results=new Array(jobs.length);
 let cursor=0;
 async function worker(){while(cursor<jobs.length){const index=cursor++,job=jobs[index];try{results[index]={jobId:job.jobId,...await dispatchBuilder({...options,dependencies,job})};}catch{results[index]={jobId:job.jobId,status:"dispatch-error",publicationAllowed:false};}}}
 await Promise.all(Array.from({length:Math.min(concurrency,jobs.length)},worker));
 return results;
}
