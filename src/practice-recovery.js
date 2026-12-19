import {createPracticeAttempt} from "./practice-attempt.js";
import {openPracticeAttemptStore} from "./practice-attempt-store.js";
export async function recoverPracticeSession({partition,attemptId,questions,durationSeconds,clock=Date.now,openStore=openPracticeAttemptStore}){
 const ids=questions.map(q=>q.id);
 const store=await openStore({partition});
 try{
 let attempt=await store.load(attemptId);
 if(!attempt){try{attempt=await store.create(createPracticeAttempt({partition,attemptId,questionIds:ids,durationSeconds,now:clock()}));}catch(e){attempt=await store.load(attemptId);if(!attempt)throw e;}}
 if(JSON.stringify(attempt.questionIds)!==JSON.stringify(ids)||attempt.deadline-attempt.startedAt!==durationSeconds*1000)throw Error("Attempt belongs to a different examination version");
 const refresh=()=>store.update(attemptId,{now:clock()});
 attempt=await refresh();
 return {attempt,refresh,answer(questionId,optionIndex){const q=questions.find(q=>q.id===questionId);if(!q||!Number.isInteger(optionIndex)||optionIndex<0||optionIndex>=q.options.length)throw Error("Invalid answer");return store.update(attemptId,{now:clock(),answer:{questionId,optionIndex}});},submit(){return store.update(attemptId,{now:clock(),submit:true});},close(){store.close();}};
 }catch(e){store.close();throw e;}
}
