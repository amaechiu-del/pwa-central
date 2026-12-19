import {runCurriculumUpdates} from "./curriculum-update-runner.js";
// Host must supply a durable exclusive lease and an authorized source registry.
export async function runScheduledCurriculumCheck({policy,registry,store,lease,fetcher,now=new Date(),revisionProcessor=null,checkInstructions=null}){
 if(policy?.monitoring?.enabled!==true)return {status:"disabled",publicationAllowed:false};
 const hours=policy.monitoring.checkIntervalHours;
 if(!Number.isInteger(hours)||hours<1||hours>168||!Number.isFinite(now.getTime())||typeof lease?.runExclusive!=="function")throw Error("Invalid scheduling configuration");
 return lease.runExclusive("deis-curriculum-monitor",async state=>{
 const last=state.lastCompletedAt==null?null:Date.parse(state.lastCompletedAt);
 if(last!==null&&!Number.isFinite(last))throw Error("Invalid checkpoint");
 if(last!==null&&now.getTime()-last<hours*3600000)return {status:"not-due",publicationAllowed:false};
 const result=await runCurriculumUpdates({policy,registry,store,fetcher,now,revisionProcessor});
 if(checkInstructions!==null){
 if(typeof checkInstructions!=="function")throw Error("Invalid instruction updater");
 result.instructions=await checkInstructions({now});
 }
 if(result.status==="completed"&&result.results.every(r=>r.status!=="failed")&&(!checkInstructions||result.instructions?.status==="completed"))await state.complete(now.toISOString());
 return result;
 });
}
