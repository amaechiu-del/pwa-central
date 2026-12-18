export function compareSnapshots(previous,current){
 const valid=s=>s&&typeof s.sourceId==="string"&&/^[a-f0-9]{64}$/.test(s.sha256);
 if(!valid(current)||(previous&&(!valid(previous)||previous.sourceId!==current.sourceId)))throw new Error("Invalid snapshot identity");
 return {sourceId:current.sourceId,previousHash:previous?.sha256??null,currentHash:current.sha256,status:!previous?"initial":previous.sha256===current.sha256?"unchanged":"changed",semanticChange:null,publicationAllowed:false};
}
export function extractDraft(snapshot){
 const {metadata,bytes}=snapshot??{};
 if(!metadata||!(bytes instanceof Uint8Array)||metadata.byteLength!==bytes.byteLength||!/^[a-f0-9]{64}$/.test(metadata.sha256))throw new Error("Invalid snapshot");
 const base={source:{...metadata},reviewStatus:"pending",publicationAllowed:false};
 if(!["application/json","text/plain"].includes(metadata.mediaType))return {...base,status:"extractor-required",content:null};
 const text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
 return {...base,status:"extracted",content:metadata.mediaType==="application/json"?JSON.parse(text):text};
}
