import {selectVerifiedSources,assertSourceRequest} from "./source-registry.js";
// Requires trusted server-side registry and network egress controls. Never expose as a public URL fetcher.
export async function retrieveSnapshot({policy,registry,sourceId,fetcher=globalThis.fetch,cryptoProvider=globalThis.crypto,maxBytes=5*1024*1024,now=new Date()}={}){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>20*1024*1024)throw new Error("Invalid byte limit");
 const source=selectVerifiedSources(policy,registry).find(s=>s.id===sourceId);
 if(!source)throw new Error("Verified source required");
 const {url,...options}=assertSourceRequest(source,source.url);
 const response=await fetcher(url,{...options,signal:AbortSignal.timeout(15000)});
 if(!response.ok||response.redirected)throw new Error("Source retrieval failed");
 const mediaType=(response.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
 if(!["application/pdf","application/json","text/html","application/xml","text/xml","text/plain","text/csv","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"].includes(mediaType))throw new Error("Unsupported media type");
 if(Number(response.headers.get("content-length"))>maxBytes)throw new Error("Source exceeds byte limit");
 if(!response.body)throw new Error("Missing source body");
 const reader=response.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes)throw new Error("Source exceeds byte limit");chunks.push(value);}}catch(e){await reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 const hash=Array.from(new Uint8Array(await cryptoProvider.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
 return {metadata:{sourceId,url,mediaType,sha256:hash,byteLength:size,retrievedAt:now.toISOString(),reviewStatus:"pending",publicationAllowed:false},bytes};
}
