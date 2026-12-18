// Inputs are normalized snapshots with stable item IDs and JSON content.
function canonical(v){if(Array.isArray(v))return v.map(canonical);if(v&&typeof v==="object")return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));return v;}
function index(items){if(!Array.isArray(items))throw new Error("Items required");const m=new Map();for(const item of items){if(typeof item?.id!=="string"||!item.id.trim()||m.has(item.id))throw new Error("Invalid or duplicate ID");m.set(item.id,item);}return m;}
export function detectCurriculumChanges(previous,current){
 if(!previous?.sourceId||previous.sourceId!==current?.sourceId||!previous.version||!current.version)throw new Error("Matching source and versions required");
 const a=index(previous.items),b=index(current.items),changes=[];
 for(const [id,item] of b){if(!a.has(id))changes.push({id,type:"added"});else if(JSON.stringify(canonical(a.get(id)))!==JSON.stringify(canonical(item)))changes.push({id,type:"modified"});}
 for(const id of a.keys())if(!b.has(id))changes.push({id,type:"removed"});
 return {sourceId:current.sourceId,fromVersion:previous.version,toVersion:current.version,changes,reviewRequired:changes.length>0,publicationAllowed:false};
}
export function planRegeneration(diff,dependencies){
 if(!Array.isArray(diff?.changes)||!Array.isArray(dependencies))throw new Error("Changes and dependencies required");
 const affected=new Set(diff.changes.map(c=>c.id));
 return dependencies.filter(d=>Array.isArray(d.sourceItemIds)&&d.sourceItemIds.some(id=>affected.has(id))).map(d=>({artifactId:d.artifactId,sourceId:diff.sourceId,targetVersion:diff.toVersion,status:"queued",reviewRequired:true,publicationAllowed:false}));
}
