import {runCurriculumUpdates} from "./curriculum-update-runner.js";
// Host must supply a durable exclusive lease and an authorized source registry.
export async function runScheduledCurriculumCheck({policy,registry,store,lease,fetcher,now=new Date(),revisionProcessor=null,checkInstructions=null}){
 if(policy?.monitoring?.enabled!==true)return {status:"disabled",publicationAllowed:false};
 const hours=policy.monitoring.checkIntervalHours;
 if(!Number.isInteger(hours)||hours<1||hours>168||!(now instanceof Date)||!Number.isFinite(now.getTime())||typeof lease?.runExclusive!=="function"||
    (checkInstructions!==null&&typeof checkInstructions!=="function"))throw Error("Invalid scheduling configuration");
 return lease.runExclusive("deis-curriculum-monitor",async state=>{
  const due=value=>{
   if(value==null)return true;
   const last=Date.parse(value);
   if(!Number.isFinite(last))throw Error("Invalid checkpoint");
   return now.getTime()-last>=hours*3600000;
  };
  const curriculumDue=due(state.lastCompletedAt);
  const separate=typeof state.completeInstructions==="function";
  const instructionDue=checkInstructions!==null&&(separate?due(state.lastInstructionCompletedAt):curriculumDue);
  if(!curriculumDue&&!instructionDue)return {status:"not-due",publicationAllowed:false};
  const result=curriculumDue?await runCurriculumUpdates({policy,registry,store,fetcher,now,revisionProcessor}):
   {status:"not-due",results:[],publicationAllowed:false};
  if(checkInstructions!==null){
   if(!instructionDue)result.instructions={status:"not-due",publicationAllowed:false};
   else{
    result.instructions=await checkInstructions({now});
    if(separate&&result.instructions?.status==="completed")await state.completeInstructions(now.toISOString());
   }
  }
  if(curriculumDue&&result.status==="completed"&&result.results.every(r=>r.status!=="failed")&&
     (!checkInstructions||!instructionDue||result.instructions?.status==="completed"))await state.complete(now.toISOString());
  return result;
 });
}
