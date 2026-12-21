import {createLocalAcademyDraftPlan} from "../src/local-academy-draft-plan.js";
try {
 const chunks=[];let size=0;
 for await(const chunk of process.stdin){size+=chunk.length;if(size>262144)throw Error("Input too large");chunks.push(chunk);}
 const plan=createLocalAcademyDraftPlan(JSON.parse(Buffer.concat(chunks).toString("utf8")));
 process.stdout.write(JSON.stringify(plan)+"\n");
} catch(error){console.error("DEIS local plan failed: "+error.message);process.exitCode=1;}
