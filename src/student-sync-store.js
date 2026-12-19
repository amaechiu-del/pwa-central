export async function openStudentSyncStore(factory=globalThis.indexedDB){
 if(!factory)throw Error("IndexedDB unavailable");
 const db=await new Promise((resolve,reject)=>{
 const r=factory.open("domislink-student-sync",1);
 r.onupgradeneeded=()=>r.result.createObjectStore("operations",{keyPath:["partition","operationId"]});
 r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 });
 function transaction(mode,work){
 return new Promise((resolve,reject)=>{
 const tx=db.transaction("operations",mode),s=tx.objectStore("operations");let result;
 tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error??Error("Transaction aborted"));
 try{work(s,v=>{result=v;});}catch(e){tx.abort();reject(e);}
 });
 }
 const valid=(key,e)=>{if(typeof key!=="string"||e?.record?.partition!==key||typeof e.operationId!=="string"||e.kind!=="learning-progress")throw Error("Queue scope mismatch");};
 return {
 enqueue(key,entry){valid(key,entry);return transaction("readwrite",(s,set)=>{s.add({partition:key,operationId:entry.operationId,entry});set(true);});},
 list(key,limit){if(!Number.isInteger(limit)||limit<1||limit>100)throw Error("Invalid limit");return transaction("readonly",(s,set)=>{const rows=[];const r=s.openCursor(IDBKeyRange.bound([key],[key,[]],false,true));r.onsuccess=()=>{const c=r.result;if(!c||rows.length>=limit){set(rows);return;}if(c.value.entry.status==="pending")rows.push(c.value.entry);c.continue();};});},
 compareAndSet(key,previous,next){valid(key,previous);valid(key,next);if(previous.operationId!==next.operationId)throw Error("Operation mismatch");return transaction("readwrite",(s,set)=>{const r=s.get([key,previous.operationId]);r.onsuccess=()=>{if(!r.result||JSON.stringify(r.result.entry)!==JSON.stringify(previous)){set(false);return;}s.put({partition:key,operationId:next.operationId,entry:next});set(true);};});},
 clear(key){return transaction("readwrite",(s,set)=>{s.delete(IDBKeyRange.bound([key],[key,[]],false,true));set(true);});},
 close(){db.close();}
 };
}
