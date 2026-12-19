export function createSyllabusDraft(extraction,{authorityId,country,qualification,subject,version}={}){
 for(const value of [authorityId,country,qualification,subject,version])if(typeof value!=="string"||!value.trim()||value.length>128)throw new Error("Invalid syllabus identity");
 if(extraction?.status!=="extracted"||!extraction.source?.sourceId||!/^[a-f0-9]{64}$/.test(extraction.source.sha256)||!Array.isArray(extraction.content?.topics)||extraction.content.topics.length>5000)throw new Error("Structured source topics required");
 const ids=new Set();
 const items=extraction.content.topics.map(t=>{
 if(typeof t?.id!=="string"||!t.id.trim()||t.id.length>256||ids.has(t.id)||typeof t.title!=="string"||!t.title.trim()||t.title.length>1000)throw new Error("Invalid or duplicate topic");
 ids.add(t.id);
 const objectives=t.objectives??[];
 if(!Array.isArray(objectives)||objectives.length>100||objectives.some(o=>typeof o!=="string"||!o.trim()||o.length>2000))throw new Error("Invalid objectives");
 return {id:t.id,title:t.title,objectives:[...objectives],officialRequirements:null};
 });
 return {schemaVersion:1,sourceId:extraction.source.sourceId,version,authorityId,country,qualification,subject,source:{...extraction.source},items,officialRequirements:null,status:"draft",publicationAllowed:false,reviewRequired:true};
}
