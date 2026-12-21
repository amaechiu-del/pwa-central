import {runLocalAcademyStudioDrafts} from "../src/local-academy-studio-execution.mjs";
import {createLocalStudioDraftTransport} from "../src/local-studio-draft-transport.mjs";
try{
 const [flag,runnerPath,approval,...extra]=process.argv.slice(2);
 if(flag!=="--runner-path"||!runnerPath||approval!=="--execute-local"||extra.length)
  throw Error("Usage: node scripts/run-academy-studio-drafts.mjs --runner-path PINNED_RUNNER --execute-local < input.json");
 const chunks=[];let size=0;
 for await(const chunk of process.stdin){size+=chunk.length;if(size>1024*1024)throw Error("Input too large");chunks.push(chunk);}
 const {template,contextByTopic}=JSON.parse(Buffer.concat(chunks).toString("utf8"));
 if(!contextByTopic||typeof contextByTopic!=="object"||Array.isArray(contextByTopic))throw Error("Original context map required");
 const loadOriginalContext=({topic,kind})=>{
  const entry=Object.hasOwn(contextByTopic,topic.id)?contextByTopic[topic.id]:null;
  return entry&&Object.hasOwn(entry,kind)?entry[kind]:null;
 };
 const result=await runLocalAcademyStudioDrafts({template,loadOriginalContext,executionApproved:true,
  transport:createLocalStudioDraftTransport({runnerPath})});
 process.stdout.write(JSON.stringify(result)+"\n");
}catch(error){console.error("Local academy Studio execution failed: "+error.message);process.exitCode=1;}
