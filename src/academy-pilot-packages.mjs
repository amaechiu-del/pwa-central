import {createHash} from "node:crypto";
import {createAcademyPilotCourses} from "./academy-pilot-courses.js";
import {createVerifiedOfflineCourse} from "./verified-offline-course.js";

export async function createAcademyPilotPackages(fractions,atc,visualDocument,{origin,publicAssetsApproved=false}={}){
 if(publicAssetsApproved!==true)throw Error("Explicit public asset approval required");
 const {school,aviation}=createAcademyPilotCourses(fractions,atc);
 aviation.source={sourceId:"deis-original-atc-remedial",path:"content/atc-remedial-draft.json",
  sourceType:"original-training-draft",hashEncoding:"JSON.stringify UTF-8",sha256:createHash("sha256").update(JSON.stringify(atc)).digest("hex"),
  authorityVerified:false,officialSourceUrl:null,publicationAllowed:false};
 const practice=fractions.drafts.practiceQuestions;
 if(practice?.publicationAllowed!==false||practice.reviewStatus!=="pending"||practice.officialExamMaterial!==false)throw Error("Original practice draft required");
 const lesson=fractions.drafts.lesson;
 const schoolLesson=school.lessons[0];
 schoolLesson.content=[
  "Objectives",...lesson.objectives,"Lesson",lesson.explanation,
  "Worked examples",...lesson.workedExamples.map(e=>e.problem+"\nSolution: "+e.solution+"\n"+e.explanation)
 ].join("\n\n");
 schoolLesson.exercise=["Exercises",...lesson.exercises.map(e=>e.prompt+"\nAnswer: "+e.answer+"\n"+e.explanation)].join("\n\n");
 const schoolPractice={...school,moduleId:school.moduleId+"-PRACTICE",questions:practice.questions.map(q=>({...q,lessonId:schoolLesson.id}))};
 const selectVisuals=(sourceId,modelIds)=>{
  const drafts=visualDocument.drafts.filter(d=>d.source?.sourceId===sourceId).map(d=>({...d,aids:d.aids.filter(a=>modelIds.includes(a.modelId))})).filter(d=>d.aids.length);
  const selected=drafts.flatMap(d=>d.aids.map(a=>a.modelId));
  if(selected.length!==modelIds.length||modelIds.some(id=>!selected.includes(id)))throw Error("Missing or duplicate course visual");
  return {...visualDocument,drafts};
 };
 const fractionVisuals=selectVisuals("deis-original-jss1-fractions",["equivalent-fractions","fraction-number-line","fraction-quantity"]);
 const aviationVisuals=selectVisuals("deis-original-virtual-lab-brief",["flight-progress"]);
 const specs=[
  {key:"fractions-practice",course:schoolPractice,name:"JSS1 Fractions Practice",visuals:fractionVisuals},
  {key:"fractions-mock",course:school,name:"JSS1 Fractions Mock Exam",visuals:fractionVisuals},
  {key:"atc-remedial",course:aviation,name:"ATC Remedial Training",visuals:aviationVisuals}
 ];
 return Object.fromEntries(await Promise.all(specs.map(async ({key,course,name,visuals})=>{
  const scope="/courses/"+key+"/";
  const p=await createVerifiedOfflineCourse(course,{origin,name,id:scope,scope,startUrl:scope},{publicAssetsApproved:true,visualDocument:visuals,recoverablePractice:true,practiceDurationSeconds:course.practiceDurationSeconds});
  return [key,p];
 })));
}
