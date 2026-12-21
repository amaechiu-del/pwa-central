import {createDesignState} from "./daes-design-state.js";
// Provider output is untrusted declarative data, never executable markup.
export function admitGraphicsDraft(raw){
 if(typeof raw!=="string"||raw.length>100000)throw Error("Invalid design response");
 const v=JSON.parse(raw);
 if(!v||v.schemaVersion!==1||typeof v.title!=="string"||!v.title.trim()||v.title.length>120||Object.keys(v).some(k=>!["schemaVersion","title","layers"].includes(k))||!Array.isArray(v.layers)||!v.layers.length)throw Error("Invalid graphics draft");
 const allowed=["id","kind","label","x","y","width","height","fill","fontSize"];
 for(const o of v.layers){if(!o||Object.keys(o).some(k=>!allowed.includes(k))||o.fill!==undefined&&(typeof o.fill!=="string"||!/^#[0-9a-fA-F]{6}$/.test(o.fill)))throw Error("Unsupported layer property")}
 return {schemaVersion:1,title:v.title,layers:createDesignState(v.layers).snapshot(),reviewStatus:"pending",publicationAllowed:false};
}
export function createGraphicsBrief({prompt,format="square"}={}){
 if(typeof prompt!=="string"||!prompt.trim()||prompt.length>4000||!["square","portrait","landscape"].includes(format))throw Error("Invalid brief");
 return {schemaVersion:1,capability:"graphics-design-draft",prompt:prompt.trim(),format,coordinateSpace:{width:1000,height:1000},allowedKinds:["text","rectangle","ellipse"],publicationAllowed:false};
}
