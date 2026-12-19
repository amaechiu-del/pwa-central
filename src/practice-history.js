import {partitionKey} from "./offline-contract.js";
export function summarizePracticeHistory({partition,attempts}){
 const key=partitionKey(partition);
 if(!Array.isArray(attempts)||attempts.some(a=>a.partition!==key||a.officialResult!==false))throw Error("Invalid practice history scope");
 const submitted=attempts.filter(a=>a.status==="submitted").sort((a,b)=>b.submittedAt-a.submittedAt);
 return {totalAttempts:attempts.length,submittedAttempts:submitted.length,activeAttempts:attempts.filter(a=>a.status==="active").length,history:submitted.map(a=>({attemptId:a.attemptId,submittedAt:a.submittedAt,questionCount:a.questionIds.length,answeredCount:new Set(a.answers.map(x=>x.questionId)).size,elapsedSeconds:Math.max(0,Math.floor((a.submittedAt-a.startedAt)/1000)),submissionReason:a.submissionReason})),officialResult:false};
}
