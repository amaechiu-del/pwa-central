// Practice-only scoring; trusted server time required for authoritative attempts.
export function createMockExam({id,questions,count,durationMinutes,passPercent=null}={}){
 if(typeof id!=="string"||!id.trim()||!Array.isArray(questions)||!Number.isInteger(count)||count<1||count>questions.length||!Number.isInteger(durationMinutes)||durationMinutes<1||durationMinutes>480||!(passPercent===null||(Number.isFinite(passPercent)&&passPercent>=0&&passPercent<=100)))throw new Error("Invalid exam settings");
 const ids=new Set();
 const selected=questions.slice(0,count).map(q=>{
 if(typeof q?.id!=="string"||!q.id||ids.has(q.id)||q.classification!=="original-practice"||typeof q.prompt!=="string"||!q.prompt.trim()||!Array.isArray(q.options)||q.options.length<2||!q.options.every(o=>typeof o==="string"&&o.trim())||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>=q.options.length||typeof q.explanation!=="string"||!q.explanation.trim())throw new Error("Invalid practice question");
 ids.add(q.id);return {...q,options:[...q.options]};
 });
 return {id,questions:selected,durationMinutes,passPercent,officialPassMark:null,officialExamMaterial:false,reviewRequired:true,publicationAllowed:false};
}
export function scoreMockExam(exam,{answers,startedAt,submittedAt}={}){
 if(!Number.isSafeInteger(startedAt)||!Number.isSafeInteger(submittedAt)||startedAt<0||submittedAt<startedAt||!answers||typeof answers!=="object"||Array.isArray(answers))throw new Error("Invalid attempt");
 const elapsedMs=submittedAt-startedAt;
 if(elapsedMs>exam.durationMinutes*60000)return {status:"expired",score:null,officialResult:false};
 let correct=0;
 const details=exam.questions.map(q=>{const answer=Object.hasOwn(answers,q.id)?answers[q.id]:null;if(answer!==null&&(!Number.isInteger(answer)||answer<0||answer>=q.options.length))throw new Error("Invalid answer");const ok=answer===q.correctIndex;if(ok)correct++;return {id:q.id,answer,correct:ok,correctIndex:q.correctIndex,explanation:q.explanation};});
 const percent=100*correct/exam.questions.length;
 return {status:"scored",correct,total:exam.questions.length,percent,passed:exam.passPercent===null?null:percent>=exam.passPercent,details,officialResult:false};
}
