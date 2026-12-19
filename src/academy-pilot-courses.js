import {createAcademyPathway} from "./academy-pathways.js";
export function createAcademyPilotCourses(fractions,atc){
 if(fractions?.publicationAllowed!==false||atc?.publicationAllowed!==false||fractions.reviewStatus!=="pending"||atc.reviewStatus!=="pending")throw Error("Draft inputs required");
 const lesson=fractions.drafts.lesson,exam=fractions.drafts.mockExam;
 if(lesson.publicationAllowed!==false||exam.publicationAllowed!==false||lesson.officialExamMaterial!==false||exam.officialExamMaterial!==false)throw Error("Original drafts required");
 const school={schemaVersion:1,moduleId:"NG-JSS1-MATH-FRACTIONS",version:"1.0.0",publicationAllowed:false,reviewStatus:"pending",officialAlignmentVerified:false,pathway:createAcademyPathway({academy:"high-school",authority:"NERDC",level:"JSS1",subject:"Mathematics",country:"NG"}),source:fractions.source,lessons:[{id:lesson.artifactId,title:lesson.title,objectives:lesson.objectives,content:lesson.explanation,exercise:"Review the worked examples and complete the practice examination."}],questions:exam.questions.map(q=>({...q,lessonId:lesson.artifactId})),practiceDurationSeconds:exam.durationMinutes*60};
 const aviation={...atc,pathway:createAcademyPathway({academy:"aviation-academy",authority:"NCAA-NG",level:"ATC",subject:"Communication and flight progress",country:"NG"}),practiceDurationSeconds:1500};
 for(const course of [school,aviation]){
 const ids=new Set(course.lessons.map(l=>l.id));
 if(!course.questions.length||course.questions.some(q=>q.classification!=="original-practice"||!ids.has(q.lessonId)))throw Error("Invalid original practice bank");
 }
 return {school,aviation};
}
