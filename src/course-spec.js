// DEIS draft course specification; does not generate or certify academic content.
export function createCourseSpec(curriculum,{subjectId,grade,courseId,authorityId}={}) {
  for(const v of [subjectId,grade,courseId,authorityId]) if(typeof v!=="string"||!v.trim()||v.length>128)throw new Error("Invalid course identity");
  if(curriculum?.schemaVersion!==1||!Array.isArray(curriculum.subjects)||!curriculum.source?.blobSha)throw new Error("Normalized curriculum required");
  const subject=curriculum.subjects.find(s=>s.id===subjectId);
  if(!subject||!Array.isArray(subject.topics)||!subject.topics.length)throw new Error("Subject topics required");
  return {schemaVersion:1,courseId,grade,authorityId,country:curriculum.country,title:subject.name,source:{...curriculum.source},status:"draft",publicationAllowed:false,officialRequirements:null,units:subject.topics.map(t=>({id:t.id,title:t.name,lessons:(t.subtopics.length?t.subtopics:[t.name]).map((title,i)=>({id:JSON.stringify([courseId,t.id,i]),title,objectives:[],content:null,visualAids:[],practiceQuestions:[],reviewStatus:"pending"}))}))};
}
