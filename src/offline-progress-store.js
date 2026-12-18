import {partitionKey,createProgressRecord} from "./offline-contract.js";
export async function openProgressStore(partition,{indexedDB=globalThis.indexedDB}={}) {
  const identity=partitionKey(partition);
  if(!indexedDB) throw new Error("IndexedDB unavailable");
  const db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open("domislink-progress-v1",1);
    request.onupgradeneeded=()=>{const store=request.result.createObjectStore("progress",{keyPath:"key"});store.createIndex("partition","partition");};
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error("Database upgrade blocked"));
  });
  db.onversionchange=()=>db.close();
  function transact(mode,operation) {
    return new Promise((resolve,reject)=>{
      const tx=db.transaction("progress",mode);
      let result;
      tx.oncomplete=()=>resolve(result);
      tx.onabort=()=>reject(tx.error||new Error("Transaction aborted"));
      try {operation(tx.objectStore("progress"),value=>{result=value;});} catch(error){tx.abort();reject(error);}
    });
  }
  return {
    save(input){const record=createProgressRecord({...input,partition:{appId:JSON.parse(identity)[0],tenantId:JSON.parse(identity)[1],accountId:JSON.parse(identity)[2]}});return transact("readwrite",(store,done)=>{store.put(record);done(record);});},
    list(){return transact("readonly",(store,done)=>{const request=store.index("partition").getAll(identity);request.onsuccess=()=>done(request.result);});},
    clear(){return transact("readwrite",(store,done)=>{const request=store.index("partition").openCursor(identity);request.onsuccess=()=>{const cursor=request.result;if(cursor){cursor.delete();cursor.continue();}else done(undefined);};});},
    close(){db.close();}
  };
}
