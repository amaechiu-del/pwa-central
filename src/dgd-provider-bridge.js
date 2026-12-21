import {createGraphicsBrief,admitGraphicsDraft} from "./daes-ai-design-contract.js";
// Trusted host adapter must authorize membership and enforce atomic quota,
// replay prevention, provider timeout and durable settlement before returning.
export async function requestGraphicsDraft({prompt,format,requestId,tenantId,actorId,executeAuthorized}={}){
 const valid=v=>typeof v==="string"&&/^[a-zA-Z0-9._-]{1,160}$/.test(v);
 if(![requestId,tenantId,actorId].every(valid)||typeof executeAuthorized!=="function")throw Error("Trusted graphics execution context required");
 const brief=createGraphicsBrief({prompt,format});
 const scope={requestId,tenantId,actorId,capability:"graphics-design-draft"};
 const response=await executeAuthorized(Object.freeze({...scope,brief:Object.freeze(brief),automaticRetry:false,publicationAllowed:false}));
 if(!response||!Object.entries(scope).every(([k,v])=>response[k]===v)||response.authorized!==true||response.settled!==true||response.additionalSpend!==0||response.automaticRetry!==false)throw Error("Graphics execution receipt rejected");
 return admitGraphicsDraft(response.raw);
}
