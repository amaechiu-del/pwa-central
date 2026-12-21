import {createAcademyPathway} from "./academy-pathways.js";
import {createCurriculumRegeneration} from "./curriculum-regeneration.js";

const safe=(value,max=128)=>typeof value==="string"&&value.trim()===value&&value.length>0&&value.length<=max;
const courseIdPattern=/^[A-Za-z0-9][A-Za-z0-9._-]{0,159}$/;
const topicIndex=items=>{
 if(!Array.isArray(items)||items.length>5000)throw Error("Invalid syllabus topics");
 const ids=new Set();
 for(const item of items){if(!safe(item?.id,256)||ids.has(item.id))throw Error("Invalid or duplicate syllabus topic");ids.add(item.id);}
 return ids;
};
const idFor=(source,academy,course,kind,topic=null)=>JSON.stringify(["deis-academy",source,academy,course,kind,topic]);

// Trusted host supplies course blueprints, never source document instructions.
// Use both revisions so removed topics remain in the impact graph.
export function createAcademyArtifactGraph({previous,current,courses}={}){
 if(!safe(current?.sourceId)||previous?.sourceId!==current.sourceId||current.status!=="draft"||
    current.publicationAllowed!==false||current.officialRequirements!==null||
    current.source?.sourceId!==current.sourceId||current.source?.sha256!==current.version||
    !/^[a-f0-9]{64}$/.test(current.version??"")||!Array.isArray(courses)||!courses.length||courses.length>100)
  throw Error("Provenanced syllabus and course blueprints required");
 const oldIds=topicIndex(previous.items),newIds=topicIndex(current.items);
 const allIds=[...new Set([...oldIds,...newIds])].sort(),all=new Set(allIds);
 const graph=[],seenCourses=new Set(),covered=new Set();
 const push=(artifact)=>{
  if(all.has(artifact.id)||graph.length>=500)throw Error("Artifact collision or graph limit");
  graph.push(artifact);
 };
 if(courses.some(b=>!b||typeof b.academy!=="string"||!courseIdPattern.test(b.courseId??"")))throw Error("Invalid course ID");
 const ordered=[...courses].sort((a,b)=>{const x=JSON.stringify([a.academy,a.courseId]),y=JSON.stringify([b.academy,b.courseId]);return x<y?-1:x>y?1:0;});
 for(const blueprint of ordered){
  const pathway=createAcademyPathway({academy:blueprint.academy,authority:current.authorityId,level:current.qualification,subject:current.subject,country:current.country});
  const courseKey=JSON.stringify([pathway.academy,blueprint.courseId]);
  if(seenCourses.has(courseKey))throw Error("Duplicate course blueprint");
  seenCourses.add(courseKey);
  const chosen=blueprint.topicIds===null?allIds:blueprint.topicIds;
  if(!Array.isArray(chosen)||(!chosen.length&&allIds.length)||chosen.length>5000||
     new Set(chosen).size!==chosen.length||chosen.some(t=>!all.has(t)))throw Error("Invalid course topic selection");
  const topics=[...chosen].sort();
  topics.forEach(t=>covered.add(t));
  const id=(kind,topic=null)=>idFor(current.sourceId,pathway.academy,blueprint.courseId,kind,topic);
  const make=(kind,sourceTopics,dependsOn,topic=null)=>{
   const artifact={id:id(kind,topic),kind,dependsOn,
    academyScope:{academy:pathway.academy,repository:pathway.repository,courseId:blueprint.courseId,authorityId:current.authorityId,
     qualification:current.qualification,subject:current.subject,country:current.country,
     topicIds:sourceTopics.filter(t=>newIds.has(t)),removedTopicIds:sourceTopics.filter(t=>!newIds.has(t))}};
   push(artifact);return artifact.id;
  };
  const syllabus=make("syllabus",topics,topics);
  const lessons=[],questions=[],visuals=[];
  for(const t of topics){
   const lesson=make("lesson",[t],[t],t);lessons.push(lesson);
   questions.push(make("practiceQuestions",[t],[lesson],t));
   visuals.push(make("visualAids",[t],[lesson],t));
  }
  // Course and exam are aggregates. An unrelated unchanged lesson is not queued
  // merely because its course's syllabus changed.
  const course=make("course",topics,[syllabus,...lessons]);
  const exam=make("mockExam",topics,questions);
  make("pwa",topics,[course,exam,...questions,...visuals]);
 }
 // Never advance a revised source while silently ignoring an unmapped topic.
 if(allIds.some(t=>!covered.has(t)))throw Error("Unmapped syllabus topic");
 return graph;
}

export function createAcademyCurriculumRegeneration(input){
 const artifacts=createAcademyArtifactGraph(input);
 const plan=createCurriculumRegeneration({previous:input.previous,current:input.current,artifacts});
 const byId=new Map(artifacts.map(a=>[a.id,a]));
 return {...plan,jobs:plan.jobs.map(job=>({...job,academyScope:structuredClone(byId.get(job.artifactId).academyScope)})),
  officialRequirements:null,publicationAllowed:false};
}
