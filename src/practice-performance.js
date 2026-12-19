import {partitionKey} from "./offline-contract.js";
export function summarizePracticePerformance({partition,attempts,verifiedBanks,attemptVersions}){
 const key=partitionKey(partition);
 if(!Array.isArray(attempts)||attempts.some(a=>a.partition!==key||a.officialResult!==false))throw Error("Invalid history scope");
 const rows=attempts.filter(a=>a.status==="submitted").map(a=>{
 const version=attemptVersions.get(a.attemptId),bank=verifiedBanks.get(version);
 const base={attemptId:a.attemptId,submittedAt:a.submittedAt,version:version??null};
 if(!Array.isArray(bank)||!a.questionIds.length)return {...base,status:"unverified",percent:null};
 const byId=new Map(bank.map(q=>[q.id,q]));
 if(byId.size!==bank.length||new Set(a.questionIds).size!==a.questionIds.length||a.questionIds.some(id=>!byId.has(id)))return {...base,status:"unverified",percent:null};
 let correct=0;
 for(const id of a.questionIds){const q=byId.get(id);if(!Array.isArray(q.options)||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>=q.options.length)return {...base,status:"unverified",percent:null};if(a.answers.find(x=>x.questionId===id)?.optionIndex===q.correctIndex)correct++;}
 return {...base,status:"scored",correct,total:a.questionIds.length,percent:100*correct/a.questionIds.length};
 }).sort((a,b)=>a.submittedAt-b.submittedAt);
 const scores=rows.filter(r=>r.status==="scored").map(r=>r.percent);
 return {history:rows,scoredAttempts:scores.length,unverifiedAttempts:rows.length-scores.length,averagePercent:scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null,bestPercent:scores.length?Math.max(...scores):null,officialResult:false};
}
