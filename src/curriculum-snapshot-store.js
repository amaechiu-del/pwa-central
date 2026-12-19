// Inject an existing authorized R2 bucket; this module provisions nothing.
export function createCurriculumSnapshotStore(bucket,{cryptoProvider=globalThis.crypto}={}){
 if(!bucket?.get||!bucket?.put)throw Error("Existing bucket binding required");
 const prefix=id=>{if(typeof id!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(id))throw Error("Invalid source ID");return "deis/snapshots/"+id+"/";};
 const keyFor=(id,hash)=>{
   if(!/^[a-f0-9]{64}$/.test(hash??""))throw Error("Invalid snapshot hash");
   return prefix(id)+hash;
 };
 async function readRevision(id,hash){
   const object=await bucket.get(keyFor(id,hash)+"/draft.json");
   if(!object)return null;
   const record=await object.json();
   if(record?.metadata?.sourceId!==id||record.metadata.sha256!==hash||
      record.draft?.publicationAllowed!==false)throw Error("Invalid persisted revision");
   return record;
 }
 async function stage({snapshot,change,draft}){
   const m=snapshot?.metadata,bytes=snapshot?.bytes;
   if(m?.publicationAllowed!==false||draft?.publicationAllowed!==false||!(bytes instanceof Uint8Array)||m.byteLength!==bytes.length||bytes.length>20*1024*1024)throw Error("Invalid draft snapshot");
   const hash=Array.from(new Uint8Array(await cryptoProvider.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
   if(hash!==m.sha256||change?.currentHash!==hash||change.sourceId!==m.sourceId)throw Error("Snapshot integrity failure");
   const key=keyFor(m.sourceId,hash);
   await bucket.put(key+"/source.bin",bytes);
   await bucket.put(key+"/draft.json",JSON.stringify({metadata:m,change,draft}));
   return {key,sha256:hash,publicationAllowed:false};
 }
 async function promote({sourceId,sha256,requireSyllabus=false}){
   const record=await readRevision(sourceId,sha256);
   if(!record||record.metadata.publicationAllowed!==false||
      (requireSyllabus&&(record.draft.syllabus?.version!==sha256||record.draft.syllabus?.sourceId!==sourceId||
       record.draft.syllabus?.publicationAllowed!==false)))throw Error("Staged revision required");
   await bucket.put(prefix(sourceId)+"latest.json",JSON.stringify(record.metadata));
   return {key:keyFor(sourceId,sha256),sha256,publicationAllowed:false};
 }
 return {
   async latest(id){const object=await bucket.get(prefix(id)+"latest.json");return object?await object.json():null;},
   readRevision,stage,promote,
   async save(input){await stage(input);return promote({sourceId:input.snapshot.metadata.sourceId,sha256:input.snapshot.metadata.sha256});}
 };
}
