import {partitionKey,createProgressRecord} from "./offline-contract.js";
export async function openProgressStore({partition,indexedDB=globalThis.indexedDB}={}) {
  const identity={...partition};
  const key=partitionKey(identity);
  if(!indexedDB) throw new Error("IndexedDB unavailable");
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open("domislink-learning-progress-v1",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("progress",{keyPath:"key"}).createIndex("partition","partition");
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>resolve(req.result);
    req.onblocked=()=>reject(new Error("Database upgrade blocked"));
  });
  db.onversionchange=()=>db.close();
  function transact(mode,operation){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction("progress",mode);
      let result;
      tx.oncomplete=()=>resolve(result);
      tx.onabort=()=>reject(tx.error||new Error("Transaction aborted"));
      try{operation(tx.objectStore("progress"),value=>{result=value;});}
      catch(error){tx.abort();reject(error);}
    });
  }
  return {
    put(progress){const record=createProgressRecord({...progress,partition:identity});return transact("readwrite",store=>store.put(record));},
    list(){return transact("readonly",(store,done)=>{const req=store.index("partition").getAll(key);req.onsuccess=()=>done(req.result);});},
    clear(){return transact("readwrite",store=>{const req=store.index("partition").openCursor(key);req.onsuccess=()=>{const cursor=req.result;if(cursor){cursor.delete();cursor.continue();}};});},
    close(){db.close();}
  };
}
