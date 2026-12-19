import {partitionKey} from "./offline-contract.js";
import {synchronizeStudentProgress} from "./student-sync-transport.js";
// Store must provide partition-scoped list and atomic compare-and-set.
// Exclusive runner must serialize across tabs for the same partition.
export async function drainStudentSync({partition,store,runExclusive,getSession,fetcher,clock=Date.now,limit=50}){
 const key=partitionKey(partition);
 if(!Number.isInteger(limit)||limit<1||limit>100||typeof runExclusive!=="function"||!store?.list||!store?.compareAndSet)throw Error("Invalid queue adapters");
 return runExclusive(key,async()=>{
 const entries=await store.list(key,limit);
 if(!Array.isArray(entries)||entries.length>limit||entries.some(e=>e.record?.partition!==key))throw Error("Queue scope mismatch");
 const outcomes=[];
 for(const entry of entries){
 if(entry.status!=="pending"||entry.nextAttemptAt>clock())continue;
 const next=await synchronizeStudentProgress({entry,partition,getSession,fetcher,now:clock()});
 const saved=await store.compareAndSet(key,entry,next);
 outcomes.push({operationId:entry.operationId,status:saved===true?next.status:"concurrent-change"});
 if(next.status==="authorization-required"||next.status==="review-required"||saved!==true)break;
 }
 return outcomes;
 });
}
