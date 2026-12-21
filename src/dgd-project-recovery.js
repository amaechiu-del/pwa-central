import {createDesignState} from "./daes-design-state.js";
// Host must supply an authorized partition and storage adapter. No implicit browser storage.
export function createGraphicsProjectStore({storage,tenantId,subjectId}={}){
 const valid=v=>typeof v==="string"&&v.length>0&&v.length<=200;
 if(!valid(tenantId)||!valid(subjectId)||!storage||!["getItem","setItem","removeItem"].every(k=>typeof storage[k]==="function"))throw Error("Invalid project store");
 const key=id=>{if(!valid(id))throw Error("Invalid project ID");return "dgd:"+JSON.stringify([tenantId,subjectId,id])};
 function decode(raw,id){if(typeof raw!=="string"||raw.length>150000)throw Error("Invalid project data");const v=JSON.parse(raw);if(v.schemaVersion!==1||v.tenantId!==tenantId||v.subjectId!==subjectId||v.projectId!==id||!valid(v.title)||!Number.isSafeInteger(v.revision)||v.revision<1)throw Error("Invalid project scope");return {schemaVersion:1,tenantId,subjectId,projectId:id,title:v.title,revision:v.revision,layers:createDesignState(v.layers).snapshot()}}
 function load(id){const raw=storage.getItem(key(id));return raw===null?null:decode(raw,id)}
 return {load,save({projectId,title,layers,expectedRevision=0}){if(!valid(title)||!Number.isSafeInteger(expectedRevision)||expectedRevision<0||expectedRevision>=Number.MAX_SAFE_INTEGER)throw Error("Invalid save");const current=load(projectId);if((current?.revision??0)!==expectedRevision)throw Error("Project revision conflict");const raw=JSON.stringify({schemaVersion:1,tenantId,subjectId,projectId,title,revision:expectedRevision+1,layers:createDesignState(layers).snapshot()});const result=decode(raw,projectId);storage.setItem(key(projectId),raw);return result},remove(projectId){storage.removeItem(key(projectId))}};
}
