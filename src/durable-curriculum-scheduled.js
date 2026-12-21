import {createCurriculumScheduledHandler} from "./cloudflare-curriculum-scheduled.js";
import {createCurriculumMonitorLease} from "./curriculum-monitor-lease.js";
import {createRegenerationQueue} from "./regeneration-queue.js";
import {createCurriculumRevisionProcessor} from "./curriculum-revision-processor.js";
import {createApprovedInstructionCheck} from "./instruction-updater.js";
// Compose existing modules; host controls all bindings and approved registries.
// No new Worker, Cron trigger, secrets, or automatic publication.
export function createDurableCurriculumScheduledHandler({loadPolicy,loadRegistry,resolveDatabase,loadScope,loadRevisions,authorizeInstruction,normalize,documentOptions={},fetcher=globalThis.fetch,clock=Date.now}={}){
 if([loadPolicy,loadRegistry,resolveDatabase,loadScope,loadRevisions,authorizeInstruction].some(fn=>typeof fn!=="function"))throw Error("Trusted scheduler configuration required");
 // Bind once per invocation, even if the trusted host resolver is dynamic.
 // Disabled events still never resolve infrastructure.
 return (controller,env,ctx)=>{
 let resolved;
 const database=()=>resolved??=Promise.resolve().then(()=>resolveDatabase(env));
 const handler=createCurriculumScheduledHandler({
  loadPolicy,loadRegistry,fetcher,
  createLease:async env=>createCurriculumMonitorLease(await database(),{clock}),
  createRevisionProcessor:async({env,store})=>createCurriculumRevisionProcessor({
   store,queue:createRegenerationQueue(await database()),loadScope:source=>loadScope({env,source}),normalize,documentOptions}),
  createInstructionCheck:async({env})=>createApprovedInstructionCheck({
   queue:createRegenerationQueue(await database()),loadRevisions:({now})=>loadRevisions({env,now}),
   authorize:revision=>authorizeInstruction({env,revision})})
 });
 return handler(controller,env,ctx);
 };
}
