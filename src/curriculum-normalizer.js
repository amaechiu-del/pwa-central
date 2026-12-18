// Adapter for recovered TeachMaster subjects/topics_list format.
export function normalizeCurriculum(input,{repository,blobSha,country="NG"}={}) {
  if(typeof repository!=="string"||!/^[\w.-]+\/[\w.-]+$/.test(repository)||typeof blobSha!=="string"||!/^[a-f0-9]{40}$/.test(blobSha)) throw new Error("Source provenance required");
  if(!Array.isArray(input?.subjects)) throw new Error("Subjects required");
  const ids=new Set();
  function label(v){if(typeof v!=="string"||!v.trim())throw new Error("Invalid label");return v.trim();}
  function unique(v){const id=label(v);if(ids.has(id))throw new Error("Duplicate ID "+id);ids.add(id);return id;}
  return {schemaVersion:1,country,status:"draft",publicationAllowed:false,source:{repository,blobSha,path:"curriculum.json",authorityVerified:false,licenseVerified:false},subjects:input.subjects.map(s=>{
    const id=unique(s.id);
    if(!Array.isArray(s.topics_list))throw new Error("Topics required");
    return {id,name:label(s.name),claimedExamBoards:Array.isArray(s.exams)?s.exams.map(label):[],officialRequirements:null,topics:s.topics_list.map(t=>({id:unique(t.id),name:label(t.name),subtopics:Array.isArray(t.subtopics)?t.subtopics.map(label):[],reviewStatus:"pending"}))};
  })};
}
