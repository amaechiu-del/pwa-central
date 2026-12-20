import {selectVerifiedSources} from "./source-registry.js";
import {retrieveSnapshot} from "./source-snapshot.js";
import {compareSnapshots,extractDraft} from "./snapshot-version.js";
export async function runCurriculumUpdates({policy,registry,store,fetcher=globalThis.fetch,now=new Date(),concurrency=3,revisionProcessor=null}){
 if(!Number.isInteger(concurrency)||concurrency<1||concurrency>5||!store?.latest||!store?.save)throw Error("Invalid update configuration");
 if(revisionProcessor!==null&&typeof revisionProcessor!=="function")throw Error("Invalid revision processor");
 if(policy?.monitoring?.enabled!==true)return {status:"disabled",results:[],publicationAllowed:false};
 const sources=selectVerifiedSources(policy,registry),results=[];
 if(!sources.length)return {status:"no-verified-sources",results,publicationAllowed:false,reviewRequired:true};
 for(let i=0;i<sources.length;i+=concurrency){
 results.push(...await Promise.all(sources.slice(i,i+concurrency).map(async source=>{
 try{const previous=await store.latest(source.id);const snapshot=await retrieveSnapshot({policy,registry,sourceId:source.id,fetcher,now});const change=compareSnapshots(previous,snapshot.metadata);
 if(revisionProcessor)return await revisionProcessor({source,snapshot,previous,change});
 if(change.status==="unchanged")return change;
 const draft=extractDraft(snapshot);await store.save({snapshot,change,draft});return {...change,extractionStatus:draft.status,reviewStatus:"pending"};
 }catch{return {sourceId:source.id,status:"failed",publicationAllowed:false};}
 })));
 }
 return {status:"completed",results,publicationAllowed:false};
}
