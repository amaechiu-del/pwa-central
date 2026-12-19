// Internal adapter; caller must authenticate builder and validate generated content.
export function createBuilderResults(db,{clock=Date.now}={}){
 if(!db?.prepare||!db?.batch)throw Error("Existing D1 binding required");
 return {async complete({jobId,token,result}){
 if(typeof jobId!=="string"||!jobId||typeof token!=="string"||!token||result?.publicationAllowed!==false||result?.reviewStatus!=="pending")throw Error("Invalid draft result");
 const payload=JSON.stringify(result);
 if(new TextEncoder().encode(payload).length>250000)throw Error("Result exceeds limit");
 const now=clock();
 const insert=db.prepare("INSERT INTO deis_builder_results(job_id,lease_token,result_json) SELECT j.job_id,l.token,? FROM deis_regeneration_jobs j JOIN deis_builder_leases l ON l.job_id=j.job_id WHERE j.job_id=? AND j.status='queued' AND l.token=? AND l.expires_at>? ON CONFLICT(job_id) DO NOTHING").bind(payload,jobId,token,now);
 const update=db.prepare("UPDATE deis_regeneration_jobs SET status='completed' WHERE job_id=? AND status='queued' AND EXISTS (SELECT 1 FROM deis_builder_results WHERE job_id=? AND lease_token=? AND result_json=?) AND EXISTS (SELECT 1 FROM deis_builder_leases WHERE job_id=? AND token=? AND expires_at>?)").bind(jobId,jobId,token,payload,jobId,token,now);
 const rows=await db.batch([insert,update]);
 return {accepted:rows[1].meta.changes===1,publicationAllowed:false};
 }};
}
