import {builderRetry} from "./builder-retry-policy.js";
export function createBuilderRetryStore(db,{clock=Date.now}={}){
 if(!db?.prepare||!db?.batch)throw Error("D1 binding required");
 return {async record({jobId,token,attempts,category}){
 if(typeof jobId!=="string"||!jobId||typeof token!=="string"||!token||typeof category!=="string"||category.length>80)throw Error("Invalid retry");
 const now=clock(),next=builderRetry({attempts,category,now});
 const insert=db.prepare("INSERT INTO deis_builder_retries(job_id,attempts,next_attempt_at,category,lease_token) SELECT j.job_id,?,?,?,l.token FROM deis_regeneration_jobs j JOIN deis_builder_leases l ON l.job_id=j.job_id WHERE j.job_id=? AND j.status='queued' AND l.token=? AND l.expires_at>? AND (?=0 OR EXISTS(SELECT 1 FROM deis_builder_retries WHERE job_id=j.job_id AND attempts=?)) ON CONFLICT(job_id) DO UPDATE SET attempts=excluded.attempts,next_attempt_at=excluded.next_attempt_at,category=excluded.category,lease_token=excluded.lease_token WHERE deis_builder_retries.attempts=? AND deis_builder_retries.lease_token<>excluded.lease_token").bind(next.attempts,next.nextAttemptAt,category,jobId,token,now,attempts,attempts,attempts);
 const update=db.prepare("UPDATE deis_regeneration_jobs SET status=? WHERE job_id=? AND status='queued' AND EXISTS(SELECT 1 FROM deis_builder_retries WHERE job_id=? AND lease_token=? AND attempts=?) AND EXISTS(SELECT 1 FROM deis_builder_leases WHERE job_id=? AND token=? AND expires_at>?)").bind(next.status,jobId,jobId,token,next.attempts,jobId,token,now);
 const rows=await db.batch([insert,update]);
 return {...next,accepted:rows[0].meta.changes===1};
 }};
}
