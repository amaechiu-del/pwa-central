// Requires an authorized existing D1 binding and applied schema.
export function createRegenerationQueue(db){
 if(!db?.prepare||!db?.batch)throw Error("Existing D1 binding required");
 return {
 async enqueue(plan){
 if(plan?.publicationAllowed!==false||!Array.isArray(plan.jobs)||plan.jobs.length>500)throw Error("Invalid draft plan");
 const ids=new Set(),statements=[];
 for(const j of plan.jobs){if(typeof j.jobId!=="string"||!j.jobId||j.jobId.length>2048||ids.has(j.jobId)||j.publicationAllowed!==false||j.executionAuthorized!==false||j.status!=="queued")throw Error("Invalid draft job");ids.add(j.jobId);statements.push(db.prepare("INSERT INTO deis_regeneration_jobs (job_id, source_id, target_version, payload, status) VALUES (?, ?, ?, ?, 'queued') ON CONFLICT(job_id) DO NOTHING").bind(j.jobId,j.sourceId,j.targetVersion,JSON.stringify(j)));}
 if(statements.length)await db.batch(statements);
 return {requested:statements.length,publicationAllowed:false};
 },
 async list({limit=50}={}){if(!Number.isInteger(limit)||limit<1||limit>100)throw Error("Invalid limit");const r=await db.prepare("SELECT job_id, source_id, target_version, status, payload FROM deis_regeneration_jobs ORDER BY created_at, job_id LIMIT ?").bind(limit).all();return r.results;}
 };
}
