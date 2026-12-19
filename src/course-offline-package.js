import {createPracticePackage} from "./course-practice-package.js";
export function createOfflineCoursePackage(course,manifestOptions,{releaseId,publicAssetsApproved=false}={}){
 if(publicAssetsApproved!==true||typeof releaseId!=="string"||!/^[a-f0-9]{64}$/.test(releaseId))throw new Error("Public asset approval and release digest required");
 const p=createPracticePackage(course,manifestOptions);
 p.files["index.html"]=p.files["index.html"].replace("</head>",'<script type="module" src="offline.js"></script></head>');
 p.files["offline.js"]='if("serviceWorker" in navigator){navigator.serviceWorker.register("./service-worker.js").catch(()=>{});}';
 const assets=Object.keys(p.files).map(x=>"./"+x);
 p.files["service-worker.js"]=`const assets=${JSON.stringify(assets)}.map(p=>new URL(p,self.registration.scope).href);
 const cacheName="domislink-course:"+self.registration.scope+":"+${JSON.stringify(releaseId)};
 self.addEventListener("install",event=>event.waitUntil((async()=>{const cache=await caches.open(cacheName);try{for(const url of assets){const response=await fetch(url,{credentials:"omit",redirect:"error",cache:"reload"});const policy=response.headers.get("cache-control")||"";if(!response.ok||response.redirected||!/(^|,)\\s*public\\b/i.test(policy)||/\\b(private|no-store|no-cache)\\b/i.test(policy))throw Error("Asset not public");await cache.put(url,response);}}catch(error){await caches.delete(cacheName);throw error;}})()));
 self.addEventListener("fetch",event=>{if(event.request.method!=="GET"||event.request.headers.has("authorization")||!assets.includes(event.request.url))return;event.respondWith((async()=>{const cache=await caches.open(cacheName);return await cache.match(event.request.url)||fetch(event.request);})());});
 `;
 return {...p,offlinePolicy:{publicAssetsOnly:true,releaseId,privateDataCached:false}};
}
