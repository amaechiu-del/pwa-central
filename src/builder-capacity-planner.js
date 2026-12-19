// Planning only; actual distributed capacity requires atomic reservations.
export function allocateBuilders({jobs,builders,active=[]}){
 if(!Array.isArray(jobs)||!Array.isArray(builders)||!Array.isArray(active)||jobs.length>1000||builders.length>100)throw Error("Invalid allocation input");
 const pool=new Map();
 for(const b of builders){if(typeof b.id!=="string"||!b.id||pool.has(b.id)||!Array.isArray(b.kinds)||!Number.isInteger(b.capacity)||b.capacity<1||b.capacity>5)throw Error("Invalid builder");pool.set(b.id,{...b,used:0});}
 for(const a of active){const b=pool.get(a.builderId);if(b)b.used++;}
 const seen=new Set(),assignments=[];
 for(const j of jobs){if(typeof j.jobId!=="string"||!j.jobId||seen.has(j.jobId))throw Error("Duplicate or invalid job");seen.add(j.jobId);
 if(j.status!=="queued"||j.executionAuthorized!==true){assignments.push({jobId:j.jobId,status:"not-eligible"});continue;}
 const eligible=[...pool.values()].filter(b=>b.enabled===true&&b.capabilityVerified===true&&b.kinds.includes(j.kind));
 const chosen=eligible.filter(b=>b.used<b.capacity).sort((a,b)=>a.used/a.capacity-b.used/b.capacity||a.id.localeCompare(b.id))[0];
 if(!chosen){assignments.push({jobId:j.jobId,status:eligible.length?"waiting-capacity":"waiting-executor"});continue;}
 chosen.used++;assignments.push({jobId:j.jobId,builderId:chosen.id,status:"planned",executionAuthorized:false});
 }
 return assignments;
}
