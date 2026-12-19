import {partitionKey} from "./offline-contract.js";
import {updatePracticeAttempt} from "./practice-attempt.js";
export async function openPracticeAttemptStore({partition,indexedDB=globalThis.indexedDB}){
 const scope={...partition},key=partitionKey(scope);
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open("domislink-practice-attempts-v1",1);r.onupgradeneeded=()=>r.result.createObjectStore("attempts");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 const idFor=id=>{if(typeof id!=="string"||!id||id.length>256)throw Error("Invalid attempt id");return JSON.stringify([key,id]);};
 function transact(mode,work){return new Promise((resolve,reject)=>{const tx=db.transaction("attempts",mode),store=tx.objectStore("attempts");let result;tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error("Attempt transaction aborted"));try{work(store,v=>{result=v;},tx);}catch(e){tx.abort();reject(e);}});}
 return {
 create(attempt){if(attempt.partition!==key||attempt.status!=="active"||attempt.officialResult!==false)throw Error("Invalid attempt");return transact("readwrite",(s,set)=>{s.add(attempt,idFor(attempt.attemptId));set(attempt);});},
 list(){return transact("readonly",(s,set)=>{const rows=[],r=s.openCursor();r.onsuccess=()=>{const c=r.result;if(!c){set(rows);return;}if(c.value.partition===key)rows.push(c.value);c.continue();};});},
 load(id){return transact("readonly",(s,set)=>{const r=s.get(idFor(id));r.onsuccess=()=>set(r.result??null);});},
 update(id,change){return transact("readwrite",(s,set,tx)=>{const k=idFor(id),r=s.get(k);r.onsuccess=()=>{try{if(!r.result)throw Error("Unknown attempt");const next=updatePracticeAttempt(r.result,{...change,partition:scope});s.put(next,k);set(next);}catch{tx.abort();}};});},
 remove(id){return transact("readwrite",s=>{s.delete(idFor(id));});},
 close(){db.close();}
 };
}
