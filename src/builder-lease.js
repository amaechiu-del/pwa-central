// Internal trusted dispatcher only. Leasing does not authorize AI execution.
export function createBuilderLease(db,{cryptoProvider=globalThis.crypto,clock=Date.now}={}){
 if(!db?.prepare)throw Error("Existing D1 binding required");
 return {
 async acquire({jobId,ownerId,ttlSeconds=120}){
 if(typeof jobId!=="string"||!jobId||typeof ownerId!=="string"||!ownerId||!Number.isInteger(ttlSeconds)||ttlSeconds<10||ttlSeconds>900)throw Error("Invalid lease");
 const now=clock(),token=cryptoProvider.randomUUID(),expiresAt=now+ttlSeconds*1000;
 const row=await db.prepare("INSERT INTO deis_builder_leases (job_id,owner_id,token,expires_at) SELECT job_id,?,?,? FROM deis_regeneration_jobs WHERE job_id=? AND status='queued' AND NOT EXISTS (SELECT 1 FROM deis_builder_retries r WHERE r.job_id=deis_regeneration_jobs.job_id AND (r.next_attempt_at IS NULL OR r.next_attempt_at>?)) ON CONFLICT(job_id) DO UPDATE SET owner_id=excluded.owner_id,token=excluded.token,expires_at=excluded.expires_at WHERE deis_builder_leases.expires_at<=? RETURNING job_id,token,expires_at").bind(ownerId,token,expiresAt,jobId,now,now).first();
 return row?{jobId,ownerId,token,expiresAt,executionAuthorized:false}:null;
 },
 async renew({jobId,token,ttlSeconds=120}){
 if(typeof jobId!=="string"||typeof token!=="string"||!Number.isInteger(ttlSeconds)||ttlSeconds<10||ttlSeconds>900)throw Error("Invalid renewal");
 const now=clock(),expiresAt=now+ttlSeconds*1000;
 const r=await db.prepare("UPDATE deis_builder_leases SET expires_at=? WHERE job_id=? AND token=? AND expires_at>? AND EXISTS (SELECT 1 FROM deis_regeneration_jobs WHERE job_id=? AND status='queued')").bind(expiresAt,jobId,token,now,jobId).run();
 return r.meta.changes===1?{expiresAt}:null;
 },
 async markForReview({jobId,token}){
 if(typeof jobId!=="string"||typeof token!=="string")throw Error("Invalid lease identity");
 const r=await db.prepare("UPDATE deis_regeneration_jobs SET status='review-required' WHERE job_id=? AND status='queued' AND EXISTS (SELECT 1 FROM deis_builder_leases WHERE job_id=? AND token=? AND expires_at>?)").bind(jobId,jobId,token,clock()).run();
 return r.meta.changes===1;
 },
 async release({jobId,token}){if(typeof jobId!=="string"||typeof token!=="string")throw Error("Invalid lease identity");const r=await db.prepare("DELETE FROM deis_builder_leases WHERE job_id=? AND token=?").bind(jobId,token).run();return r.meta.changes===1;}
 };
}
