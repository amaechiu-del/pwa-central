import {openCourseProgress} from "./course-progress-controller.js";
export async function mountCourseProgress({course,partition,root=document}){
 const controller=await openCourseProgress({course,partition});
 const status=root.createElement("p");status.setAttribute("role","status");
 root.querySelector("main").prepend(status);
 const controls=new Map();
 const render=s=>{status.textContent=s.completedLessons+" / "+s.totalLessons+" lessons completed ("+Math.round(s.percent)+"%) — local progress only";for(const [id,input] of controls)input.checked=!s.remainingLessonIds.includes(id);};
 for(const [i,lesson] of course.lessons.entries()){
 const section=root.getElementById("lesson-"+i);if(!section)throw Error("Missing lesson section");
 const label=root.createElement("label"),input=root.createElement("input");input.type="checkbox";label.append(input," Mark lesson complete");section.append(label);controls.set(lesson.id,input);
 input.addEventListener("change",async()=>{const value=input.checked;input.disabled=true;try{render(await controller.setCompleted(lesson.id,value));}catch{input.checked=!value;status.textContent="Progress could not be saved.";}finally{input.disabled=false;}});
 }
 render(await controller.summary());return controller;
}
