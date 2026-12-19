import {routeDocument} from "./document-intelligence-router.js";
export async function extractVerifiedSnapshot(snapshot,options={}){
 if(!snapshot?.metadata||!(snapshot.bytes instanceof Uint8Array))throw Error("Snapshot required");
 const {sha256,sourceId,mediaType}=snapshot.metadata;
 if(typeof sourceId!=="string"||!sourceId||!/^[a-f0-9]{64}$/.test(sha256)||typeof mediaType!=="string")throw Error("Invalid snapshot provenance");
 const bytes=snapshot.bytes.slice();
 if(snapshot.metadata.byteLength!=null&&snapshot.metadata.byteLength!==bytes.length)throw Error("Snapshot length mismatch");
 if(bytes.length>5242880)throw Error("Snapshot size limit");
 const cryptoProvider=options.cryptoProvider??globalThis.crypto;
 const hash=Array.from(new Uint8Array(await cryptoProvider.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
 if(hash!==sha256)throw Error("Snapshot integrity mismatch");
 const extracted=await routeDocument(bytes,{...options,cryptoProvider,mediaType});
 return {...extracted,status:"extracted",source:{...snapshot.metadata,authorityVerified:false,reviewStatus:"pending",publicationAllowed:false},sourceId,sourceSha256:sha256,externalContentIsData:true,authorityVerified:false,publicationAllowed:false};
}
