import {partitionKey} from "./offline-contract.js";
import {createPracticeBankVersion,verifyPracticeBankVersion} from "./practice-bank-version.js";
export async function openPracticeBankStore({partition,indexedDB=globalThis.indexedDB,cryptoProvider=globalThis.crypto}){
 const scope=partitionKey(partition);
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open("domislink-practice-banks-v1",1);r.onupgradeneeded=()=>{r.result.createObjectStore("banks");r.result.createObjectStore("associations");};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 const key=id=>JSON.stringify([scope,id]);
 function tx(names,mode,work){return new Promise((resolve,reject)=>{const t=db.transaction(names,mode);let result;t.oncomplete=()=>resolve(result);t.onabort=()=>reject(t.error||Error("Bank transaction aborted"));try{work(t,v=>{result=v;});}catch(e){t.abort();reject(e);}});}
 function read(name,id){return tx([name],"readonly",(t,set)=>{const r=t.objectStore(name).get(key(id));r.onsuccess=()=>set(r.result??null);});}
 return {
 async associate(attemptId,questions){if(typeof attemptId!=="string"||!attemptId||attemptId.length>256)throw Error("Invalid attempt id");const snapshot=await createPracticeBankVersion(questions,cryptoProvider);return tx(["banks","associations"],"readwrite",(t,set)=>{const associations=t.objectStore("associations"),r=associations.get(key(attemptId));r.onsuccess=()=>{if(r.result&&r.result!==snapshot.version){t.abort();return;}t.objectStore("banks").put(snapshot,key(snapshot.version));associations.put(snapshot.version,key(attemptId));set(snapshot.version);};});},
 async load(attemptId){const version=await read("associations",attemptId);if(!version)return null;const snapshot=await read("banks",version);if(!snapshot||snapshot.version!==version||!await verifyPracticeBankVersion(snapshot,cryptoProvider))throw Error("Bank integrity failure");return snapshot;},
 close(){db.close();}
 };
}
