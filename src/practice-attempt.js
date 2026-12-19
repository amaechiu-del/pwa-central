import {partitionKey} from "./offline-contract.js";
export function createPracticeAttempt({partition,attemptId,questionIds,durationSeconds,now}){
 if(typeof attemptId!=="string"||!attemptId||!Array.isArray(questionIds)||!questionIds.length||questionIds.some(id=>typeof id!=="string"||!id)||new Set(questionIds).size!==questionIds.length||!Number.isSafeInteger(durationSeconds)||durationSeconds<1||durationSeconds>86400||!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(now+durationSeconds*1000))throw Error("Invalid attempt");
 return {schemaVersion:1,partition:partitionKey(partition),attemptId,questionIds:[...questionIds],answers:[],startedAt:now,deadline:now+durationSeconds*1000,lastObservedAt:now,status:"active",officialResult:false};
}
export function updatePracticeAttempt(attempt,{partition,now,answer,submit=false}){
 if(attempt?.schemaVersion!==1||attempt.partition!==partitionKey(partition)||attempt.officialResult!==false||!Number.isSafeInteger(now)||now<0)throw Error("Invalid attempt scope or time");
 if(attempt.status==="submitted")return attempt;
 if(attempt.status!=="active")throw Error("Invalid attempt status");
 const observed=Math.max(now,attempt.lastObservedAt);
 const expired=observed>=attempt.deadline;
 const answers=attempt.answers.map(a=>({...a}));
 if(!expired&&!submit&&answer!==undefined){if(!attempt.questionIds.includes(answer.questionId)||!Number.isInteger(answer.optionIndex)||answer.optionIndex<0||answer.optionIndex>5)throw Error("Invalid answer");const i=answers.findIndex(a=>a.questionId===answer.questionId);const record={questionId:answer.questionId,optionIndex:answer.optionIndex};if(i<0)answers.push(record);else answers[i]=record;}
 return {...attempt,answers,lastObservedAt:observed,status:expired||submit?"submitted":"active",submittedAt:expired||submit?observed:null,submissionReason:expired?"expired":submit?"manual":null};
}
