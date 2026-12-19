import {runScheduledCurriculumCheck} from "./curriculum-schedule.js";
import {createCurriculumSnapshotStore} from "./curriculum-snapshot-store.js";
// Host supplies trusted configuration and durable lease. No routes or triggers are provisioned.
export function createCurriculumScheduledHandler({loadPolicy,loadRegistry,createLease,fetcher=globalThis.fetch,createRevisionProcessor=null,createInstructionCheck=null}){
 if([loadPolicy,loadRegistry,createLease].some(fn=>typeof fn!=="function"))throw Error("Trusted adapters required");
 return async function scheduled(controller,env,ctx){
 const task=(async()=>{
 const policy=await loadPolicy(env);
 if(policy?.monitoring?.enabled!==true)return {status:"disabled",publicationAllowed:false};
 if(!Number.isFinite(controller?.scheduledTime))throw Error("Invalid scheduled time");
 const registry=await loadRegistry(env);
 const lease=await createLease(env);
 const store=createCurriculumSnapshotStore(env.DEIS_SNAPSHOTS);
 const revisionProcessor=createRevisionProcessor?await createRevisionProcessor({env,store,policy,registry}):null;
 const checkInstructions=createInstructionCheck?await createInstructionCheck({env,policy}):null;
 return runScheduledCurriculumCheck({policy,registry,lease,store,fetcher,revisionProcessor,checkInstructions,now:new Date(controller.scheduledTime)});
 })();
 ctx.waitUntil(task);
 return task;
 };
}
