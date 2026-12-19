const nonempty=(v,max=40000)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
const normalized=s=>s.trim().toLowerCase().replace(/\s+/g," ");

// Shared validation for lessons, practice banks and mock exams. Topic-scoped
// generation requires explicit original-practice provenance from the generator.
export function assemblePracticeQuestions(questions,count,{topicIds=null,lessonId=null}={}){
 if(!Number.isInteger(count)||count<1||count>100||!Array.isArray(questions)||questions.length!==count)
   throw Error("Question count mismatch");
 const ids=new Set(),prompts=new Set();
 return questions.map(q=>{
   if(!nonempty(q?.id,256)||ids.has(q.id)||!nonempty(q.prompt,2000)||prompts.has(normalized(q.prompt))||
      !Array.isArray(q.options)||q.options.length<2||q.options.length>6||!q.options.every(o=>nonempty(o,1000))||
      new Set(q.options.map(normalized)).size!==q.options.length||
      !Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>=q.options.length||
      !nonempty(q.explanation,4000)||q.officialExamMaterial===true||
      (topicIds&&(!topicIds.includes(q.topicId)||q.origin!=="original"||q.officialExamMaterial!==false)))
     throw Error("Invalid question");
   ids.add(q.id);prompts.add(normalized(q.prompt));
   return {id:q.id,prompt:q.prompt,options:[...q.options],correctIndex:q.correctIndex,
     answer:q.options[q.correctIndex],explanation:q.explanation,classification:"original-practice",
     officialExamMaterial:false,reviewStatus:"pending",
     ...(topicIds?{topicId:q.topicId}:{}),...(lessonId?{lessonId}:{})};
 });
}
export function assembleLessonDraft(request,result){
 if(request?.taskType!=="deis.lesson.generate"||request.publicationAllowed!==false||!nonempty(request.requestId)||
   !/^[a-f0-9]{64}$/.test(request.input?.source?.sha256))throw Error("Valid lesson request required");
 if(result?.requestId!==request.requestId||!nonempty(result.title,500)||!Array.isArray(result.objectives)||
   !result.objectives.length||result.objectives.length>20||!result.objectives.every(o=>nonempty(o,1000))||
   !nonempty(result.explanation))throw Error("Invalid lesson response");
 const questions=assemblePracticeQuestions(result.questions,request.input.questionCount);
 return {schemaVersion:1,requestId:request.requestId,artifactId:request.input.artifactId,title:result.title,
   objectives:[...result.objectives],explanation:result.explanation,questions,source:{...request.input.source},
   instructionVersion:request.input.instructionVersion,officialRequirements:null,officialExamMaterial:false,
   reviewStatus:"pending",publicationAllowed:false};
}
