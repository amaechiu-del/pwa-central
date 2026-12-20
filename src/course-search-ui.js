import {searchCourseLessons} from "./course-search.js";
export function mountCourseSearch({course,root=document.querySelector("main")}){
 const section=document.createElement("section"),label=document.createElement("label"),input=document.createElement("input"),status=document.createElement("p"),results=document.createElement("ul");
 input.type="search";input.maxLength=500;label.textContent="Search lessons ";label.append(input);status.setAttribute("role","status");section.append(label,status,results);root.prepend(section);
 input.addEventListener("input",()=>{const matches=searchCourseLessons(course,input.value);results.replaceChildren();status.textContent=input.value.trim()?matches.length+" matching lessons":"";for(const match of matches){const li=document.createElement("li"),link=document.createElement("a");link.textContent=match.title;link.href="#lesson-"+course.lessons.findIndex(l=>l.id===match.lessonId);li.append(link);results.append(li);}});
 return section;
}
