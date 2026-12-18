// Planning only: executor identity and capability must come from a trusted registry.
const laneFor={syllabus:"syllabus",course:"lesson",lesson:"lesson",practiceQuestions:"assessment",mockExam:"assessment",visualAids:"visual",pwa:"pwa"};
export function planBuilderPackets({jobs,registry,completedIds=[],activeIds=[],revision}={}){
 if(!Array.isArray(jobs)||!Array.isArray(registry?.lanes)||!Array.isArray(completedIds)||!Array.isArray(activeIds)||typeof revision!=="string"||!revision.trim())throw new Error("Invalid planning input");
 const ids=new Set(),done=new Set(completedIds),active=new Set(activeIds),used=new Set();
 for(const j of jobs){if(typeof j?.artifactId!=="string"||!j.artifactId||ids.has(j.artifactId)||!Array.isArray(j.dependsOn)||j.publicationAllowed!==false)throw new Error("Invalid draft job");ids.add(j.artifactId);}
 const packets=[];
 for(const j of jobs){
 if(done.has(j.artifactId)||active.has(j.artifactId))continue;
 const laneId=Object.hasOwn(laneFor,j.kind)?laneFor[j.kind]:null;
 const lane=registry.lanes.find(l=>l.id===laneId);
 let status="ready";
 if(j.dependsOn.some(d=>!done.has(d)))status="waiting-dependencies";
 else if(!registry.executionEnabled||!lane?.capabilityVerified||typeof lane.assignedExecutor!=="string"||!lane.assignedExecutor.trim())status="waiting-executor";
 else if(used.has(lane.assignedExecutor))status="waiting-capacity";
 else used.add(lane.assignedExecutor);
 packets.push({packetId:JSON.stringify([revision,j.artifactId]),artifactId:j.artifactId,kind:j.kind,revision,laneId,executor:status==="ready"?lane.assignedExecutor:null,status,dependsOn:[...j.dependsOn],reviewRequired:true,publicationAllowed:false});
 }
 return packets;
}
