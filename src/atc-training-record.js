const identifier=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(x);
export function createTrainingStrip({id,callsign,departure,destination,level}={}){
 if(!identifier(id)||typeof callsign!=="string"||!/^[A-Z0-9]{2,12}$/.test(callsign)||![departure,destination].every(x=>typeof x==="string"&&/^[A-Z]{4}$/.test(x))||!Number.isInteger(level)||level<0||level>600)throw new Error("Invalid synthetic flight");
 return {schemaVersion:1,id,callsign,departure,destination,level,status:"planned",revision:0,trainingOnly:true};
}
export function advanceTrainingStrip(strip,{expectedRevision,status}={}){
 const next={planned:"active",active:"completed"};
 if(strip?.trainingOnly!==true||!Number.isSafeInteger(strip.revision)||strip.revision<0||strip.revision>=Number.MAX_SAFE_INTEGER||expectedRevision!==strip.revision||next[strip.status]!==status||!status)throw new Error("Invalid training transition");
 return {...strip,status,revision:strip.revision+1};
}
export function scoreTrainingRubric(criteria){
 if(!Array.isArray(criteria)||!criteria.length||criteria.length>100)throw new Error("Invalid rubric");
 let earned=0,maximum=0;const ids=new Set();
 for(const c of criteria){if(!identifier(c.id)||ids.has(c.id)||!Number.isFinite(c.maximum)||c.maximum<=0||c.maximum>1000||!Number.isFinite(c.earned)||c.earned<0||c.earned>c.maximum)throw new Error("Invalid criterion");ids.add(c.id);earned+=c.earned;maximum+=c.maximum;}
 return {earned,maximum,percent:earned/maximum*100,officialResult:false,reviewRequired:true,trainingOnly:true};
}
