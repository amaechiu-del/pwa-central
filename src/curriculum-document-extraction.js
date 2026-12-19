import {extractDraft} from "./snapshot-version.js";
export async function extractCurriculumDocument(snapshot,{extractors={},cryptoProvider=globalThis.crypto,maxCharacters=1000000}={}){
 const m=snapshot?.metadata,bytes=snapshot?.bytes;
 if(!m||!(bytes instanceof Uint8Array)||bytes.length!==m.byteLength||bytes.length>20*1024*1024||!Number.isSafeInteger(maxCharacters)||maxCharacters<1||maxCharacters>2000000)throw Error("Invalid extraction input");
 const hash=Array.from(new Uint8Array(await cryptoProvider.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
 if(hash!==m.sha256)throw Error("Snapshot integrity failure");
 const draft=extractDraft(snapshot);
 if(draft.status==="extracted"){if(JSON.stringify(draft.content).length>maxCharacters)throw Error("Extraction exceeds limit");return draft;}
 const supported=["application/pdf","text/html","application/xml","text/xml"];
 if(!supported.includes(m.mediaType)||typeof extractors[m.mediaType]!=="function")return draft;
 const content=await extractors[m.mediaType](bytes,{maxCharacters,allowNetwork:false,allowExternalEntities:false,executeScripts:false});
 if(typeof content!=="string"||content.length>maxCharacters)throw Error("Invalid extracted text");
 return {...draft,status:"extracted",content,externalContentIsData:true,reviewStatus:"pending",publicationAllowed:false};
}
