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
