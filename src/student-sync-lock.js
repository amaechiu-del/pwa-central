export function createStudentSyncLock(locks=globalThis.navigator?.locks){
 if(typeof locks?.request!=="function")throw Error("Cross-tab locking unavailable");
 return (partitionKey,task)=>{
 if(typeof partitionKey!=="string"||!partitionKey||typeof task!=="function")throw Error("Invalid synchronization lock");
 return locks.request("domislink-student-sync:"+partitionKey,{mode:"exclusive"},()=>task());
 };
}
