// Draft-only examination assembly from validated course modules.
export function assemblePracticeExam(course,{durationMinutes=30,passPercent=null,questionCount=25}={}){
 if(course?.publicationAllowed!==false||course.reviewStatus!=="pending"||course.officialSourceVerified!==false||course.officialRequirements!==null||!Array.isArray(course.modules)||!course.modules.length)throw Error("Draft course required");
 if(!Number.isInteger(durationMinutes)||durationMinutes<1||durationMinutes>240||!Number.isInteger(questionCount)||questionCount<1||questionCount>200||(passPercent!==null&&(!Number.isInteger(passPercent)||passPercent<1||passPercent>100)))throw Error("Invalid exam settings");
 const seen=new Set(),banks=[];
 for(const m of course.modules){
  if(!Array.isArray(m.practiceQuestions?.content?.questions))throw Error("Missing question bank");
  const bank=[];
  for(const q of m.practiceQuestions.content.questions){
   if(typeof q.question!=="string"||!q.question.trim()||typeof q.explanation!=="string"||!q.explanation.trim()||q.officialExamMaterial!==false||q.origin!=="original"||!Array.isArray(q.options)||q.options.length!==4||q.options.some(x=>typeof x!=="string"||!x.trim())||new Set(q.options.map(x=>x.trim().toLowerCase())).size!==4||!Number.isInteger(q.correctOptionIndex)||q.correctOptionIndex<0||q.correctOptionIndex>3)throw Error("Invalid practice question");
   const key=q.question.trim().toLowerCase().replace(/\s+/g," ");
   if(seen.has(key))continue;
   seen.add(key);bank.push({...structuredClone(q),topicId:m.topicId});
  }
  banks.push(bank);
 }
 const questions=[];
 for(let i=0;questions.length<questionCount;i++){
  let added=false;
  for(const bank of banks){if(bank[i]&&questions.length<questionCount){questions.push({...bank[i],id:"q"+(questions.length+1)});added=true}}
  if(!added)throw Error("Insufficient unique questions");
 }
 return {schemaVersion:1,courseArtifactId:course.artifactId,source:structuredClone(course.source),academyScope:structuredClone(course.academyScope),instructionVersion:course.instructionVersion,durationMinutes,passPercent,questions,officialRequirements:null,officialSourceVerified:false,officialExamMaterial:false,originalityVerified:false,reviewStatus:"pending",publicationAllowed:false};
}
export function scorePracticeExam(exam,answers){
 if(exam?.publicationAllowed!==false||!Array.isArray(exam.questions)||!exam.questions.length||!answers||typeof answers!=="object"||Array.isArray(answers))throw Error("Invalid practice attempt");
 const ids=new Set(exam.questions.map(q=>q.id));
 if(ids.size!==exam.questions.length||Object.keys(answers).some(k=>!ids.has(k)||!Number.isInteger(answers[k])||answers[k]<0||answers[k]>3))throw Error("Invalid answers");
 const feedback=exam.questions.map(q=>({id:q.id,correct:Object.hasOwn(answers,q.id)&&answers[q.id]===q.correctOptionIndex,explanation:q.explanation}));
 const correct=feedback.filter(q=>q.correct).length,total=feedback.length;
 return {correct,total,percent:100*correct/total,passed:exam.passPercent===null?null:100*correct>=exam.passPercent*total,feedback,officialResult:false};
}
