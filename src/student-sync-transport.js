import {partitionKey} from "./offline-contract.js";
import {applySyncResult} from "./sync-policy.js";
export async function synchronizeStudentProgress({entry,partition,getSession,fetcher=fetch,now=Date.now()}){
 const key=partitionKey(partition);
 if(entry?.record?.partition!==key||entry.kind!=="learning-progress"||entry.status!=="pending")throw Error("Progress scope mismatch");
 if(entry.nextAttemptAt>now)return entry;
 const session=await getSession();
 if(!session||session.accountId!==partition.accountId||session.tenantId!==partition.tenantId||session.appId!==partition.appId||typeof session.accessToken!=="string"||!session.accessToken)return applySyncResult(entry,{httpStatus:401,now});
 let response;
 try{
 response=await fetcher("/api/student/progress",{method:"POST",credentials:"omit",redirect:"error",cache:"no-store",headers:{"Authorization":"Bearer "+session.accessToken,"X-Tenant-ID":partition.tenantId,"Content-Type":"application/json"},body:JSON.stringify({operationId:entry.operationId,lessonId:entry.record.lessonId,completed:entry.record.completed,expectedRevision:entry.record.revision}),signal:AbortSignal.timeout(15000)});
 }catch{return applySyncResult(entry,{httpStatus:null,now});}
 let acknowledgedOperationId;
 if(response.ok){try{const body=await response.json();if(body.status==="acknowledged"&&body.revision===entry.record.revision+1)acknowledgedOperationId=body.acknowledgedOperationId;}catch{}}
 return applySyncResult(entry,{httpStatus:response.status,acknowledgedOperationId,now});
}
