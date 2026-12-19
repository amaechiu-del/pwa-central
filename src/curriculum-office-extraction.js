const formats=new Map([["application/pdf","pdf"],["application/vnd.openxmlformats-officedocument.wordprocessingml.document","docx"],["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","xlsx"]]);
// Extractors must run in an independently enforced network-isolated sandbox.
export async function extractOfficeDocument(bytes,{mediaType,extractors,maxBytes=5242880,maxCharacters=1000000}={}){
 const kind=formats.get(mediaType);
 if(!kind||!(bytes instanceof Uint8Array)||bytes.length<4||bytes.length>maxBytes)throw Error("Unsupported document or size");
 const signature=kind==="pdf"?[37,80,68,70,45]:[80,75,3,4];
 if(!signature.every((v,i)=>bytes[i]===v))throw Error("Document signature mismatch");
 const extract=extractors instanceof Map?extractors.get(kind):null;
 if(typeof extract!=="function")throw Error("Extractor unavailable");
 const result=await extract(bytes,{signal:AbortSignal.timeout(15000),maxCharacters,allowNetwork:false,allowMacros:false,maxExpandedBytes:20000000});
 if(typeof result!=="string"||result.length>maxCharacters)throw Error("Invalid extracted text");
 return {kind,text:result,reviewStatus:"pending",publicationAllowed:false};
}
