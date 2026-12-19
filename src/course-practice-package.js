import {createCoursePackage} from "./course-package.js";
import {createManifest} from "./manifest-factory.js";
export function createPracticePackage(course,manifestOptions){
 const p=createCoursePackage(course);
 const manifest=createManifest(manifestOptions);
 const ids=new Set(),lessonIds=new Set(course.lessons.map(l=>l.id));
 if(!Array.isArray(course.questions)||!course.questions.length||course.questions.length>1000)throw new Error("Invalid question bank");
 const questions=course.questions.map(q=>{if(typeof q.id!=="string"||!q.id||ids.has(q.id)||!lessonIds.has(q.lessonId)||q.classification!=="original-practice"||typeof q.prompt!=="string"||!Array.isArray(q.options)||q.options.length<2||q.options.length>6||!q.options.every(o=>typeof o==="string")||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>=q.options.length||typeof q.explanation!=="string")throw new Error("Invalid question");ids.add(q.id);return {id:q.id,prompt:q.prompt,options:q.options,correctIndex:q.correctIndex,explanation:q.explanation,classification:q.classification};});
 p.files["manifest.webmanifest"]=JSON.stringify(manifest,null,2);
 p.files["questions.json"]=JSON.stringify(questions,null,2);
 p.files["index.html"]=p.files["index.html"].replace("</head>",'<link rel="manifest" href="manifest.webmanifest"><script type="module" src="practice.js"></script></head>').replace("</main>",'<section><h2>Original practice questions</h2><p>Unofficial self-assessment; answers are available locally.</p><form id="practice"></form><div id="result" role="status"></div></section></main>');
 p.files["practice.js"]=`const form=document.querySelector("#practice"),result=document.querySelector("#result");
 try{const response=await fetch("./questions.json");if(!response.ok)throw Error("Unavailable");const questions=await response.json();
 questions.forEach((q,i)=>{const field=document.createElement("fieldset"),legend=document.createElement("legend");legend.textContent=q.prompt;field.append(legend);q.options.forEach((o,j)=>{const label=document.createElement("label"),input=document.createElement("input");input.type="radio";input.name="q"+i;input.value=String(j);label.append(input,document.createTextNode(o));field.append(label,document.createElement("br"));});form.append(field);});
 const button=document.createElement("button");button.type="submit";button.textContent="Score practice";form.append(button);
 form.addEventListener("submit",e=>{e.preventDefault();const data=new FormData(form);let correct=0;result.replaceChildren();questions.forEach((q,i)=>{const answer=data.get("q"+i);const ok=answer!==null&&Number(answer)===q.correctIndex;if(ok)correct++;const line=document.createElement("p");line.textContent=(i+1)+". "+(ok?"Correct: ":"Review: ")+q.explanation;result.append(line);});const score=document.createElement("strong");score.textContent=correct+" / "+questions.length;result.prepend(score);});}catch{result.textContent="Practice questions unavailable.";}
 `;
 return p;
}
