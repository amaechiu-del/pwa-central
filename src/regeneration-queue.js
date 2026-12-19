// Requires an authorized existing D1 binding and applied schema.
export function createRegenerationQueue(db){
 if(!db?.prepare||!db?.batch)throw Error("Existing D1 binding required");
 return {
 async enqueue(plan,{verifyExisting=false}={}){
 if(typeof verifyExisting!=="boolean")throw Error("Invalid queue verification option");
 if(plan?.publicationAllowed!==false||!Array.isArray(plan.jobs)||plan.jobs.length>500)throw Error("Invalid draft plan");
 const ids=new Set(),statements=[];
 for(const j of plan.jobs){if(typeof j.jobId!=="string"||!j.jobId||j.jobId.length>2048||ids.has(j.jobId)||j.publicationAllowed!==false||j.executionAuthorized!==false||j.status!=="queued")throw Error("Invalid draft job");ids.add(j.jobId);statements.push(db.prepare("INSERT INTO deis_regeneration_jobs (job_id, source_id, target_version, payload, status) VALUES (?, ?, ?, ?, 'queued') ON CONFLICT(job_id) DO NOTHING").bind(j.jobId,j.sourceId,j.targetVersion,JSON.stringify(j)));}
 if(statements.length)await db.batch(statements);
 if(verifyExisting&&statements.length){
   const r=await db.prepare("SELECT job_id,source_id,target_version,payload FROM deis_regeneration_jobs WHERE job_id IN (SELECT value FROM json_each(?))").bind(JSON.stringify([...ids])).all();
   const stored=new Map(r.results.map(row=>[row.job_id,row]));
   for(const job of plan.jobs){
     const row=stored.get(job.jobId);
     if(!row||row.source_id!==job.sourceId||row.target_version!==job.targetVersion||row.payload!==JSON.stringify(job))
       throw Error("Persisted regeneration job conflict");
   }
 }
 return {requested:statements.length,publicationAllowed:false};
 },
 async list({limit=50}={}){if(!Number.isInteger(limit)||limit<1||limit>100)throw Error("Invalid limit");const r=await db.prepare("SELECT job_id, source_id, target_version, status, payload FROM deis_regeneration_jobs ORDER BY created_at, job_id LIMIT ?").bind(limit).all();return r.results;}
 };
}
