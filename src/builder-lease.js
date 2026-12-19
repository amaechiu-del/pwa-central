// Internal trusted dispatcher only. Leasing does not authorize AI execution.
export function createBuilderLease(db,{cryptoProvider=globalThis.crypto,clock=Date.now}={}){
 if(!db?.prepare)throw Error("Existing D1 binding required");
 return {
 async acquire({jobId,ownerId,ttlSeconds=120}){
 if(typeof jobId!=="string"||!jobId||typeof ownerId!=="string"||!ownerId||!Number.isInteger(ttlSeconds)||ttlSeconds<10||ttlSeconds>900)throw Error("Invalid lease");
 const now=clock(),token=cryptoProvider.randomUUID(),expiresAt=now+ttlSeconds*1000;
 const row=await db.prepare("INSERT INTO deis_builder_leases (job_id,owner_id,token,expires_at) SELECT job_id,?,?,? FROM deis_regeneration_jobs WHERE job_id=? AND status='queued' ON CONFLICT(job_id) DO UPDATE SET owner_id=excluded.owner_id,token=excluded.token,expires_at=excluded.expires_at WHERE deis_builder_leases.expires_at<=? RETURNING job_id,token,expires_at").bind(ownerId,token,expiresAt,jobId,now).first();
 return row?{jobId,ownerId,token,expiresAt,executionAuthorized:false}:null;
 },
 async release({jobId,token}){if(typeof jobId!=="string"||typeof token!=="string")throw Error("Invalid lease identity");const r=await db.prepare("DELETE FROM deis_builder_leases WHERE job_id=? AND token=?").bind(jobId,token).run();return r.meta.changes===1;}
 };
}
