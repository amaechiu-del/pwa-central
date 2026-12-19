import {partitionKey} from "./offline-contract.js";
export function summarizeCourseProgress({partition,course,records}){
 const scope=partitionKey(partition);
 if(!Array.isArray(course?.lessons)||!course.lessons.length||!Array.isArray(records))throw Error("Invalid course progress");
 const ids=new Set(course.lessons.map(l=>l.id));
 if(ids.size!==course.lessons.length||[...ids].some(id=>typeof id!=="string"||!id))throw Error("Invalid lesson identifiers");
 const completed=new Set();
 for(const r of records){if(r.partition!==scope)throw Error("Progress partition mismatch");if(ids.has(r.lessonId)&&r.completed===true)completed.add(r.lessonId);}
 return {moduleId:course.moduleId,totalLessons:ids.size,completedLessons:completed.size,percent:100*completed.size/ids.size,remainingLessonIds:[...ids].filter(id=>!completed.has(id)),officialResult:false};
}
