// Internal trusted dispatcher only. Leasing does not authorize AI execution.
export function createBuilderLease(db,{cryptoProvider=globalThis.crypto,clock=Date.now}={}){
 if(!db?.prepare)throw Error("Existing D1 binding required");
 return {
 async acquire({jobId,ownerId,ttlSeconds=120,capacity=null,dependencyJobIds=[],expectedAttempts=null}){
 if(typeof jobId!=="string"||!jobId||typeof ownerId!=="string"||!ownerId||!Number.isInteger(ttlSeconds)||ttlSeconds<10||ttlSeconds>900)throw Error("Invalid lease");
 if(capacity!==null&&(!Number.isInteger(capacity)||capacity<1||capacity>5))throw Error("Invalid builder capacity");
 if(!Array.isArray(dependencyJobIds)||dependencyJobIds.length>500||dependencyJobIds.some(id=>typeof id!=="string"||!id||id===jobId))throw Error("Invalid lease dependencies");
 if(expectedAttempts!==null&&(!Number.isInteger(expectedAttempts)||expectedAttempts<0||expectedAttempts>5))throw Error("Invalid expected attempts");
 const now=clock(),token=cryptoProvider.randomUUID(),expiresAt=now+ttlSeconds*1000;
 const row=await db.prepare("INSERT INTO deis_builder_leases (job_id,owner_id,token,expires_at) SELECT job_id,?,?,? FROM deis_regeneration_jobs WHERE job_id=? AND status='queued' AND NOT EXISTS (SELECT 1 FROM deis_builder_retries r WHERE r.job_id=deis_regeneration_jobs.job_id AND (r.next_attempt_at IS NULL OR r.next_attempt_at>?)) AND (? IS NULL OR (SELECT COUNT(*) FROM deis_builder_leases active WHERE active.owner_id=? AND active.expires_at>?)<?) AND NOT EXISTS (SELECT 1 FROM json_each(?) dep LEFT JOIN deis_regeneration_jobs prerequisite ON prerequisite.job_id=dep.value WHERE prerequisite.job_id IS NULL OR prerequisite.status<>'completed') AND (? IS NULL OR COALESCE((SELECT attempts FROM deis_builder_retries WHERE job_id=deis_regeneration_jobs.job_id),0)=?) ON CONFLICT(job_id) DO UPDATE SET owner_id=excluded.owner_id,token=excluded.token,expires_at=excluded.expires_at WHERE deis_builder_leases.expires_at<=? RETURNING job_id,token,expires_at").bind(ownerId,token,expiresAt,jobId,now,capacity,ownerId,now,capacity,JSON.stringify(dependencyJobIds),expectedAttempts,expectedAttempts,now).first();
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
