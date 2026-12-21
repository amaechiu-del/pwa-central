// Requires an authorized existing D1 binding and applied schema.
export function createRegenerationQueue(db){
 if(!db?.prepare||!db?.batch)throw Error("Existing D1 binding required");
 return {
 async enqueue(plan,{verifyExisting=false}={}){
 if(typeof verifyExisting!=="boolean")throw Error("Invalid queue verification option");
 if(plan?.publicationAllowed!==false||!Array.isArray(plan.jobs)||plan.jobs.length>500)throw Error("Invalid draft plan");
 const ids=new Set(),statements=[];
 for(const j of plan.jobs){if(typeof j.jobId!=="string"||!j.jobId||j.jobId.length>2048||typeof j.sourceId!=="string"||!j.sourceId||typeof j.targetVersion!=="string"||!j.targetVersion||ids.has(j.jobId)||j.publicationAllowed!==false||j.executionAuthorized!==false||j.status!=="queued")throw Error("Invalid draft job");ids.add(j.jobId);statements.push(db.prepare("INSERT INTO deis_regeneration_jobs (job_id, source_id, target_version, payload, status) VALUES (?, ?, ?, ?, 'queued') ON CONFLICT(job_id) DO NOTHING").bind(j.jobId,j.sourceId,j.targetVersion,JSON.stringify(j)));}
 if(statements.length){
   if(verifyExisting){
     // All-or-none guard: a conflicting existing tuple prevents insertion of
     // *any* novel row in this strict plan. The guard and insert are one statement.
     const input=JSON.stringify(plan.jobs.map(j=>({job_id:j.jobId,source_id:j.sourceId,target_version:j.targetVersion,payload:JSON.stringify(j)})));
     if(new TextEncoder().encode(input).length>512*1024)throw Error("Strict regeneration plan exceeds byte limit");
     await db.batch([db.prepare("WITH incoming AS (SELECT json_extract(value,'$.job_id') AS job_id,json_extract(value,'$.source_id') AS source_id,json_extract(value,'$.target_version') AS target_version,json_extract(value,'$.payload') AS payload FROM json_each(?)) INSERT INTO deis_regeneration_jobs (job_id,source_id,target_version,payload,status) SELECT i.job_id,i.source_id,i.target_version,i.payload,'queued' FROM incoming i WHERE NOT EXISTS (SELECT 1 FROM incoming x JOIN deis_regeneration_jobs j ON j.job_id=x.job_id WHERE j.source_id IS NOT x.source_id OR j.target_version IS NOT x.target_version OR j.payload IS NOT x.payload) ON CONFLICT(job_id) DO NOTHING").bind(input)]);
   }else await db.batch(statements);
 }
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
