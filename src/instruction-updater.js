import {detectCurriculumChanges,planRegeneration} from "./curriculum-diff.js";
// Caller must supply revisions from an authenticated, authorized registry.
export function planInstructionUpdate(previous,current,dependencies){
 for(const revision of [previous,current]){
 if(revision?.status!=="approved"||typeof revision.approvedBy!=="string"||!revision.approvedBy.trim()||!Number.isFinite(Date.parse(revision.approvedAt)))throw new Error("Approved instruction revision required");
 }
 const diff=detectCurriculumChanges(previous,current);
 if(diff.changes.length&&previous.version===current.version)throw new Error("Changed instructions require a new version");
 return {...diff,kind:"instruction-update",jobs:planRegeneration(diff,dependencies),publicationAllowed:false};
}

// Compatible with the durable builder queue and transitive dependency planner.
import {createCurriculumRegeneration} from "./curriculum-regeneration.js";
export function createInstructionRegeneration({previous,current,artifacts}){
 planInstructionUpdate(previous,current,[]);
 // Prevent collision with curriculum source/version tuple keys.
 const sourceId="instruction:"+current.sourceId;
 return createCurriculumRegeneration({
   previous:{...previous,sourceId},current:{...current,sourceId},artifacts
 });
}

// Trusted registry and explicit approval check are required; no parsed document
// can be supplied directly to this closure as an instruction revision.
export function createApprovedInstructionCheck({loadRevisions,authorize,queue}){
 if(typeof loadRevisions!=="function"||typeof authorize!=="function"||!queue?.enqueue)
   throw Error("Trusted instruction adapters required");
 return async({now})=>{
   const revisions=await loadRevisions({now});
   if(!Array.isArray(revisions)||revisions.length>100)throw Error("Invalid approved instruction revisions");
   const plans=[];
   const scopes=new Set();
   for(const revision of revisions){
     const {previous,current,artifacts}=revision;
     if(scopes.has(current?.sourceId))throw Error("Duplicate instruction scope");
     scopes.add(current?.sourceId);
     if(await authorize(structuredClone(revision))!==true)throw Error("Instruction approval required");
     plans.push(createInstructionRegeneration({previous,current,artifacts}));
   }
   // Validate every revision before writing anything; queue inserts are idempotent.
   let requested=0;
   for(const plan of plans){await queue.enqueue(plan,{verifyExisting:true});requested+=plan.jobs.length;}
   return {status:"completed",requested,publicationAllowed:false};
 };
}
