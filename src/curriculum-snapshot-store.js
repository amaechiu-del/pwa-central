// Inject an existing authorized R2 bucket; this module provisions nothing.
export function createCurriculumSnapshotStore(bucket,{cryptoProvider=globalThis.crypto}={}){
 if(!bucket?.get||!bucket?.put)throw Error("Existing bucket binding required");
 const prefix=id=>{if(typeof id!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(id))throw Error("Invalid source ID");return "deis/snapshots/"+id+"/";};
 return {
 async latest(id){const object=await bucket.get(prefix(id)+"latest.json");return object?await object.json():null;},
 async save({snapshot,change,draft}){
 const m=snapshot?.metadata,bytes=snapshot?.bytes;
 if(m?.publicationAllowed!==false||draft?.publicationAllowed!==false||!(bytes instanceof Uint8Array)||m.byteLength!==bytes.length||bytes.length>20*1024*1024)throw Error("Invalid draft snapshot");
 const hash=Array.from(new Uint8Array(await cryptoProvider.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
 if(hash!==m.sha256||change?.currentHash!==hash||change.sourceId!==m.sourceId)throw Error("Snapshot integrity failure");
 const base=prefix(m.sourceId),key=base+hash;
 await bucket.put(key+"/source.bin",bytes);
 await bucket.put(key+"/draft.json",JSON.stringify({metadata:m,change,draft}));
 await bucket.put(base+"latest.json",JSON.stringify(m));
 return {key,sha256:hash,publicationAllowed:false};
 }
 };
}
