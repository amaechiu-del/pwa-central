import {transactionComplete} from './offline-storage.js';
const prefix='public-record:';
const categories=new Set(['public-catalog','public-course','public-reference']);
const idPattern=/^[a-zA-Z0-9_-]{1,80}$/;
export function preparePublicRecord(record){
 if(!record||Object.keys(record).length!==4||!['id','category','text','updatedAt'].every(k=>Object.hasOwn(record,k))||typeof record.id!=='string'||!idPattern.test(record.id)||!categories.has(record.category)||typeof record.text!=='string'||!Number.isSafeInteger(record.updatedAt)||record.updatedAt<0)throw Error('Invalid public record');
 const value={key:prefix+record.category+':'+record.id,category:record.category,id:record.id,text:record.text,updatedAt:record.updatedAt};
 if(value.text.length>65536||new TextEncoder().encode(JSON.stringify(value)).length>65536)throw Error('Public record exceeds byte limit');
 return value;
}
// Atomic budget check and write in one IndexedDB transaction. Public content classification is the caller's responsibility.
export async function putPublicRecord(db,record){
 const value=preparePublicRecord(record);
 const tx=db.transaction('metadata','readwrite');
 const done=transactionComplete(tx);
 const store=tx.objectStore('metadata');
 const request=store.openCursor();
 let bytes=new TextEncoder().encode(JSON.stringify(value)).length,count=1,denied=false;
 request.onsuccess=()=>{
  try{
   const cursor=request.result;
   if(cursor){
    if(typeof cursor.key==='string'&&cursor.key.startsWith(prefix)&&cursor.key!==value.key){
     count++;bytes+=new TextEncoder().encode(JSON.stringify(cursor.value)).length;
     if(count>256||bytes>4194304){denied=true;tx.abort();return;}
    }
    cursor.continue();
   }else store.put(value);
  }catch{denied=true;tx.abort();}
 };
 try{await done;}catch(error){if(denied)throw Error('Public storage budget exceeded or invalid existing record');throw error;}
 return {key:value.key,stored:true,privateRecordsAuthorized:false};
}
