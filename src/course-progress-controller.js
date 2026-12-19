import {openProgressStore} from "./progress-store.js";
import {summarizeCourseProgress} from "./course-progress-summary.js";
export async function openCourseProgress({partition,course,openStore=openProgressStore,clock=Date.now}){
 const identity={...partition};
 const snapshot={moduleId:course.moduleId,lessons:course.lessons.map(l=>({id:l.id}))};
 summarizeCourseProgress({partition:identity,course:snapshot,records:[]});
 const store=await openStore({partition:identity});
 let tail=Promise.resolve();
 function serialize(fn){const result=tail.then(fn);tail=result.catch(()=>{});return result;}
 async function summary(){return summarizeCourseProgress({partition:identity,course:snapshot,records:await store.list()});}
 return {
 summary:()=>serialize(summary),
 setCompleted(lessonId,completed){return serialize(async()=>{
 if(!snapshot.lessons.some(l=>l.id===lessonId)||typeof completed!=="boolean")throw Error("Invalid lesson completion");
 const prior=(await store.list()).find(r=>r.lessonId===lessonId);
 await store.put({lessonId,completed,revision:(prior?.revision??0)+1,updatedAt:clock()});
 return summary();
 });},
 close:()=>serialize(()=>store.close())
 };
}
