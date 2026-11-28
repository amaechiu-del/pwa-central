// Public, non-sensitive application data only. Namespace is not a security boundary.
import {openOfflineDatabase} from './offline-storage.js';
const slug=/^[a-z0-9][a-z0-9-]{0,62}$/;
export function localDatabaseName(application,partition){
 if(typeof application!=='string'||typeof partition!=='string'||!slug.test(application)||!slug.test(partition))throw Error('Invalid local storage namespace');
 return 'domislink-local:v1:'+application+':'+partition;
}
export async function openLocalEngine({application,partition,privateRecords=false}={}){
 if(privateRecords!==false)throw Error('Private offline records are not authorized');
 const name=localDatabaseName(application,partition);
 const db=await openOfflineDatabase(name);
 db.onversionchange=()=>db.close();
 return Object.freeze({name,db,close:()=>db.close(),privateRecordsAuthorized:false,sixMonthGuaranteed:false});
}
