import {createLearningVisualPackage} from "./learning-visual-package.mjs";
import {createCourseBrand} from "./course-brand.js";
import {selectPracticeQuestions} from "./question-selection.js";
import {readFile} from "node:fs/promises";
import {createCompleteCoursePackage} from "./complete-course-package.js";
import {createReleaseInventory} from "./course-release.js";
export async function createVerifiedOfflineCourse(course,options,{publicAssetsApproved=false,cryptoProvider=globalThis.crypto,practiceDurationSeconds=1500,brand=null,visualDocument=null,recoverablePractice=false,randomizeQuestions=false,practiceQuestionCount=course.questions.length}={}){
 if(publicAssetsApproved!==true)throw Error("Explicit public asset approval required");
 const theme=brand===null?null:createCourseBrand(brand);
 const p=await createCompleteCoursePackage(course,theme?{...options,themeColor:theme.colors.primary,backgroundColor:theme.colors.background}:options,cryptoProvider);
 if(theme){p.files["course.css"]+="\n"+theme.css;p.files["brand.json"]=JSON.stringify({schemaVersion:theme.schemaVersion,name:theme.name,colors:theme.colors},null,2);}
 p.files["index.html"]=p.files["index.html"].replace("</head>",'<script type="module" src="offline.js"></script></head>');
 p.files["offline.js"]='if("serviceWorker" in navigator)navigator.serviceWorker.register("./service-worker.js").catch(()=>{});';
 for(const name of ["course-progress-ui.js","course-progress-controller.js","course-progress-summary.js","progress-store.js","offline-contract.js"])p.files[name]=await readFile(new URL(name,import.meta.url),"utf8");
 p.files["progress-init.js"]='import {mountCourseProgress} from "./course-progress-ui.js";\ntry{const course=await (await fetch("./course.json")).json();await mountCourseProgress({course,partition:{appId:"course-preview",tenantId:"local-demo",accountId:course.moduleId}});}catch(e){const p=document.createElement("p");p.textContent="Local progress unavailable";document.querySelector("main").prepend(p);}';
 p.files["index.html"]=p.files["index.html"].replace("</head>",'<script type="module" src="progress-init.js"></script></head>');
 if(!Number.isSafeInteger(practiceDurationSeconds)||practiceDurationSeconds<1||practiceDurationSeconds>86400)throw Error("Invalid practice duration");
 p.files["exam-clock.js"]=await readFile(new URL("exam-clock.js",import.meta.url),"utf8");
 p.files["practice.js"]='import {createExamClock} from "./exam-clock.js";\n'+p.files["practice.js"].replace('form.append(button);','form.append(button);const timer=document.createElement("p");timer.setAttribute("aria-label","Practice time remaining");form.prepend(timer);const clock=createExamClock({durationSeconds:'+practiceDurationSeconds+',onExpire:()=>form.requestSubmit()});let interval;const update=()=>{const s=clock.tick();timer.textContent="Time remaining: "+Math.floor(s.remainingSeconds/60)+":"+String(s.remainingSeconds%60).padStart(2,"0");};interval=setInterval(update,250);update();form.addEventListener("submit",()=>{clock.finish();clearInterval(interval);},{once:true});').replace('result.prepend(score);','result.prepend(score);for(const input of form.querySelectorAll("input,button"))input.disabled=true;');
 if(typeof randomizeQuestions!=="boolean")throw Error("Invalid randomization setting");
 if(randomizeQuestions){p.files["questions.json"]=JSON.stringify(selectPracticeQuestions(JSON.parse(p.files["questions.json"]),{count:practiceQuestionCount}),null,2);}
 else if(practiceQuestionCount!==course.questions.length)throw Error("Question count selection requires randomization");
 if(recoverablePractice===true){
 for(const name of ["practice-attempt.js","practice-attempt-store.js","practice-recovery.js","recoverable-practice-ui.js","practice-bank-version.js","practice-bank-store.js","practice-performance.js","practice-performance-ui.js"])p.files[name]=await readFile(new URL(name,import.meta.url),"utf8");
 const bankInventory=await createReleaseInventory(p,cryptoProvider);
 p.files["practice.js"]='import {mountRecoverablePractice} from "./recoverable-practice-ui.js";\nconst form=document.querySelector("#practice"),result=document.querySelector("#result");try{const response=await fetch("./questions.json");if(!response.ok)throw Error("Unavailable");const questions=await response.json();await mountRecoverablePractice({form,result,questions,partition:{appId:"course-preview",tenantId:"local-demo",accountId:'+JSON.stringify(course.moduleId)+'},attemptId:'+JSON.stringify(bankInventory.releaseId)+',durationSeconds:'+practiceDurationSeconds+'});}catch{result.textContent="Practice recovery unavailable."; }';
 }
 for(const name of ["course-search.js","course-search-ui.js"])p.files[name]=await readFile(new URL(name,import.meta.url),"utf8");
 p.files["search-init.js"]='import {mountCourseSearch} from "./course-search-ui.js";try{const response=await fetch("./course.json");if(!response.ok)throw Error("Unavailable");mountCourseSearch({course:await response.json()});}catch{const p=document.createElement("p");p.textContent="Lesson search unavailable.";document.querySelector("main").prepend(p);}';
 p.files["index.html"]=p.files["index.html"].replace("</head>",'<script type="module" src="search-init.js"></script></head>');
 if(visualDocument!==null){
 const lab=await createLearningVisualPackage(visualDocument);
 for(const [name,value] of Object.entries(lab.files)){
 const target="labs/"+name;
 if(Object.hasOwn(p.files,target))throw Error("Visual asset collision");
 p.files[target]=value;
 }
 p.files["index.html"]=p.files["index.html"].replace("</main>",'<section><h2>Interactive laboratories</h2><p><a href="labs/index.html">Open learning activities</a></p></section></main>');
 p.files["labs/index.html"]=p.files["labs/index.html"].replace("</body>",'<p><a href="../index.html">Return to course</a></p></body>');
 }
 const assets=await createReleaseInventory(p,cryptoProvider);
 p.files["service-worker.js"]=`const entries=${JSON.stringify(assets.entries)};const scope=self.registration.scope;const cacheName="domislink-course:"+scope+":"+${JSON.stringify(assets.releaseId)};
 const urls=new Map(entries.map(e=>[new URL(e.path,scope).href,e]));
 self.addEventListener("install",event=>event.waitUntil((async()=>{const cache=await caches.open(cacheName);try{for(const [url,entry] of urls){const r=await fetch(url,{credentials:"omit",redirect:"error",cache:"reload"});const policy=r.headers.get("cache-control")||"";if(!r.ok||r.redirected||!/(^|,)\\s*public\\b/i.test(policy)||/\\b(private|no-store|no-cache)\\b/i.test(policy))throw Error("Asset not public");const bytes=await r.clone().arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");if(bytes.byteLength!==entry.byteLength||hash!==entry.sha256)throw Error("Asset integrity failure");await cache.put(url,r);}}catch(e){await caches.delete(cacheName);throw e;}})()));
 self.addEventListener("fetch",event=>{if(event.request.method!=="GET"||event.request.headers.has("authorization"))return;const url=event.request.mode==="navigate"&&event.request.url===scope?new URL("index.html",scope).href:event.request.url;if(!urls.has(url))return;event.respondWith((async()=>{const cache=await caches.open(cacheName);return await cache.match(url)||fetch(event.request);})());});
 `;
 return {...p,inventory:await createReleaseInventory(p,cryptoProvider),offlineAssetInventory:assets};
}
