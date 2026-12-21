import {createGenerationRequest} from "./generation-request.js";
import {createAcademyPathway} from "./academy-pathways.js";

const allowedKinds=new Set(["syllabus","course","lesson","practiceQuestions","visualAids","mockExam","pwa"]);
const perTopic=new Set(["lesson","practiceQuestions","visualAids"]);

// Called by the trusted scoped job loader. Planning does not grant execution.
// Validate job/syllabus identity and narrow the draft input to assigned topics.
export function createAcademyGenerationRequest({job,syllabus,instructionVersion,questionCount=25}={}){
 const scope=job?.academyScope;
 if(!scope||!allowedKinds.has(job.kind)||job.publicationAllowed!==false||job.reviewRequired!==true||
    job.requiresRemovalReview!==false||job.status!=="queued"||
    job.jobId!==JSON.stringify([job.sourceId,job.targetVersion,job.artifactId])||
    syllabus?.status!=="draft"||syllabus.publicationAllowed!==false||
    syllabus.sourceId!==job.sourceId||syllabus.version!==job.targetVersion||
    syllabus.source?.sourceId!==job.sourceId||syllabus.source?.sha256!==job.targetVersion||
    syllabus.officialRequirements!==null||!Array.isArray(syllabus.items)||
    !Array.isArray(scope.topicIds)||!Array.isArray(scope.removedTopicIds)||scope.removedTopicIds.length||
    !scope.topicIds.length||new Set(scope.topicIds).size!==scope.topicIds.length||
    (perTopic.has(job.kind)&&scope.topicIds.length!==1)||
    ["authorityId","qualification","subject","country"].some(k=>scope[k]!==syllabus[k]))
   throw Error("Scoped draft job and matching syllabus required");
 const pathway=createAcademyPathway({academy:scope.academy,authority:scope.authorityId,level:scope.qualification,subject:scope.subject,country:scope.country});
 if(pathway.repository!==scope.repository||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,159}$/.test(scope.courseId??""))
   throw Error("Invalid academy target");
 const topic=perTopic.has(job.kind)?scope.topicIds[0]:null;
 if(job.artifactId!==JSON.stringify(["deis-academy",job.sourceId,scope.academy,scope.courseId,job.kind,topic]))
   throw Error("Artifact scope mismatch");
 const topics=new Map(syllabus.items.map(t=>[t.id,t]));
 if(topics.size!==syllabus.items.length||scope.topicIds.some(t=>!topics.has(t)))throw Error("Missing or duplicate syllabus topics");
 const selected=scope.topicIds.map(id=>structuredClone(topics.get(id)));
 if(selected.some(t=>t.officialRequirements!==null))throw Error("Unverified official requirements must remain unset");
 const request=createGenerationRequest({packet:{status:"ready",publicationAllowed:false,artifactId:job.artifactId,revision:job.targetVersion,kind:job.kind},
  syllabus:{...syllabus,items:selected},instructionVersion,questionCount});
 return {...request,input:{...request.input,academyScope:structuredClone(scope),officialRequirements:null},
  officialRequirements:null,publicationAllowed:false};
}
