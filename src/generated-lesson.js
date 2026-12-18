const nonempty=v=>typeof v==="string"&&v.trim().length>0;
export function assembleLessonDraft(request,result){
 if(request?.taskType!=="deis.lesson.generate"||request.publicationAllowed!==false||!nonempty(request.requestId)||!/^[a-f0-9]{64}$/.test(request.input?.source?.sha256))throw new Error("Valid lesson request required");
 if(result?.requestId!==request.requestId||!nonempty(result.title)||!Array.isArray(result.objectives)||!result.objectives.length||!result.objectives.every(nonempty)||!nonempty(result.explanation))throw new Error("Invalid lesson response");
 const count=request.input.questionCount;
 if(!Number.isInteger(count)||count<1||count>100||!Array.isArray(result.questions)||result.questions.length!==count)throw new Error("Question count mismatch");
 const ids=new Set();
 const questions=result.questions.map(q=>{
 if(!nonempty(q?.id)||ids.has(q.id)||!nonempty(q.prompt)||!Array.isArray(q.options)||q.options.length<2||q.options.length>6||!q.options.every(nonempty)||new Set(q.options.map(s=>s.trim())).size!==q.options.length||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>=q.options.length||!nonempty(q.explanation))throw new Error("Invalid question");
 ids.add(q.id);
 return {id:q.id,prompt:q.prompt,options:[...q.options],correctIndex:q.correctIndex,explanation:q.explanation,classification:"original-practice",reviewStatus:"pending"};
 });
 return {schemaVersion:1,requestId:request.requestId,artifactId:request.input.artifactId,title:result.title,objectives:[...result.objectives],explanation:result.explanation,questions,source:{...request.input.source},instructionVersion:request.input.instructionVersion,officialRequirements:null,officialExamMaterial:false,reviewStatus:"pending",publicationAllowed:false};
}
