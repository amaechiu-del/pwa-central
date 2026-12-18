// Pure planner; no execution, publication or infrastructure changes.
export function planAffectedArtifacts(changedIds,artifacts){
 if(!Array.isArray(changedIds)||!Array.isArray(artifacts)||changedIds.some(id=>typeof id!=="string"||!id))throw new Error("Invalid graph");
 const graph=new Map();
 for(const a of artifacts){if(typeof a?.id!=="string"||!a.id||graph.has(a.id)||!Array.isArray(a.dependsOn)||a.dependsOn.some(id=>typeof id!=="string"||!id))throw new Error("Invalid artifact");graph.set(a.id,a);}
 const visiting=new Set(),visited=new Set(),ordered=[];
 function visit(id){if(visiting.has(id))throw new Error("Dependency cycle");if(visited.has(id)||!graph.has(id))return;visiting.add(id);for(const d of graph.get(id).dependsOn)visit(d);visiting.delete(id);visited.add(id);ordered.push(graph.get(id));}
 for(const id of graph.keys())visit(id);
 const affected=new Set(changedIds),jobs=[];
 for(const a of ordered){if(affected.has(a.id)||a.dependsOn.some(d=>affected.has(d))){affected.add(a.id);jobs.push({artifactId:a.id,kind:a.kind??"unspecified",dependsOn:a.dependsOn.filter(d=>jobs.some(j=>j.artifactId===d)),status:"queued",publicationAllowed:false,reviewRequired:true});}}
 return jobs;
}
