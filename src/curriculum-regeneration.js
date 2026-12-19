import {detectCurriculumChanges} from "./curriculum-diff.js";
import {planAffectedArtifacts} from "./regeneration-graph.js";
export function createCurriculumRegeneration({previous,current,artifacts}){
 const diff=detectCurriculumChanges(previous,current);
 const jobs=planAffectedArtifacts(diff.changes.map(c=>c.id),artifacts).map(job=>({...job,jobId:JSON.stringify([diff.sourceId,diff.toVersion,job.artifactId]),sourceId:diff.sourceId,targetVersion:diff.toVersion,requiresRemovalReview:diff.changes.some(c=>c.type==="removed"),executionAuthorized:false}));
 return {schemaVersion:1,diff,jobs,publicationAllowed:false};
}
