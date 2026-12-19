import {openPracticeAttemptStore} from "./practice-attempt-store.js";
import {openPracticeBankStore} from "./practice-bank-store.js";
import {summarizePracticePerformance} from "./practice-performance.js";
export async function mountPracticePerformance({root,partition}){
 const attemptsStore=await openPracticeAttemptStore({partition});let banks;
 try{
 banks=await openPracticeBankStore({partition});
 const attempts=await attemptsStore.list(),verifiedBanks=new Map(),attemptVersions=new Map();
 for(const a of attempts.filter(a=>a.status==="submitted")){try{const snapshot=await banks.load(a.attemptId);if(snapshot){verifiedBanks.set(snapshot.version,snapshot.bank);attemptVersions.set(a.attemptId,snapshot.version);}}catch{/* Unverified records remain unscored. */}}
 const summary=summarizePracticePerformance({partition,attempts,verifiedBanks,attemptVersions});
 const heading=document.createElement("h2");heading.textContent="Practice performance";
 const stats=document.createElement("p");stats.textContent="Scored attempts: "+summary.scoredAttempts+"; unverified: "+summary.unverifiedAttempts+"; average: "+(summary.averagePercent===null?"Unavailable":summary.averagePercent.toFixed(1)+"%")+"; best: "+(summary.bestPercent===null?"Unavailable":summary.bestPercent.toFixed(1)+"%");
 const list=document.createElement("ol");for(const row of summary.history){const li=document.createElement("li");li.textContent=new Date(row.submittedAt).toLocaleString()+" — "+(row.percent===null?"Unverified":row.correct+" / "+row.total+" ("+row.percent.toFixed(1)+"%)");list.append(li);}
 root.replaceChildren(heading,stats,list);return summary;
 }finally{attemptsStore.close();banks?.close();}
}
