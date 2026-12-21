import {createLearningVisualDraft} from "./learning-visual-draft.js";
import {createAcademyGenerationRequest} from "./academy-generation-request.js";
// Model selections come from a trusted course configuration, never AI prompt code.
export function assembleCourseVisuals({job,syllabus,instructionVersion,course,selections}={}){
 if(job?.kind!=="course"||job.executionAuthorized!==true||course?.artifactId!==job.artifactId||course.publicationAllowed!==false||course.reviewStatus!=="pending"||course.source?.sha256!==job.targetVersion||course.source?.sourceId!==job.sourceId||course.instructionVersion!==instructionVersion)throw Error("Scoped course draft required");
 const request=createAcademyGenerationRequest({job,syllabus,instructionVersion});
 if(!Array.isArray(selections)||!selections.length||selections.length>20||!Array.isArray(course.modules))throw Error("Bounded visual selections required");
 const seen=new Set();
 const drafts=selections.map(({topicId,visuals},i)=>{
  if(seen.has(topicId))throw Error("Duplicate topic selection");seen.add(topicId);
  const topic=request.input.topics.find(t=>t.id===topicId),module=course.modules.find(m=>m.topicId===topicId);
  if(!topic||!module||module.lesson?.artifactId!==JSON.stringify(["deis-academy",job.sourceId,job.academyScope.academy,job.academyScope.courseId,"lesson",topicId]))throw Error("Missing scoped lesson");
  return createLearningVisualDraft({lesson:{artifactId:module.lesson.artifactId,revision:job.targetVersion,source:request.input.source,objectives:topic.objectives,instructionVersion,reviewStatus:"pending",publicationAllowed:false},artifactId:"course-visual-"+(i+1),revision:job.targetVersion,visuals});
 });
 const result={schemaVersion:1,courseArtifactId:job.artifactId,source:request.input.source,academyScope:request.input.academyScope,drafts,reviewStatus:"pending",publicationAllowed:false,officialAlignmentVerified:false};
 if(new TextEncoder().encode(JSON.stringify(result)).length>250000)throw Error("Visual package exceeds limit");
 return result;
}
