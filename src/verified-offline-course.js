import {createCompleteCoursePackage} from "./complete-course-package.js";
import {createReleaseInventory} from "./course-release.js";
export async function createVerifiedOfflineCourse(course,options,{publicAssetsApproved=false,cryptoProvider=globalThis.crypto}={}){
 if(publicAssetsApproved!==true)throw Error("Explicit public asset approval required");
 const p=await createCompleteCoursePackage(course,options,cryptoProvider);
 p.files["index.html"]=p.files["index.html"].replace("</head>",'<script type="module" src="offline.js"></script></head>');
 p.files["offline.js"]='if("serviceWorker" in navigator)navigator.serviceWorker.register("./service-worker.js").catch(()=>{});';
 const assets=await createReleaseInventory(p,cryptoProvider);
 p.files["service-worker.js"]=`const entries=${JSON.stringify(assets.entries)};const scope=self.registration.scope;const cacheName="domislink-course:"+scope+":"+${JSON.stringify(assets.releaseId)};
 const urls=new Map(entries.map(e=>[new URL(e.path,scope).href,e]));
 self.addEventListener("install",event=>event.waitUntil((async()=>{const cache=await caches.open(cacheName);try{for(const [url,entry] of urls){const r=await fetch(url,{credentials:"omit",redirect:"error",cache:"reload"});const policy=r.headers.get("cache-control")||"";if(!r.ok||r.redirected||!/(^|,)\\s*public\\b/i.test(policy)||/\\b(private|no-store|no-cache)\\b/i.test(policy))throw Error("Asset not public");const bytes=await r.clone().arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");if(bytes.byteLength!==entry.byteLength||hash!==entry.sha256)throw Error("Asset integrity failure");await cache.put(url,r);}}catch(e){await caches.delete(cacheName);throw e;}})()));
 self.addEventListener("fetch",event=>{if(event.request.method!=="GET"||event.request.headers.has("authorization"))return;const url=event.request.mode==="navigate"&&event.request.url===scope?new URL("index.html",scope).href:event.request.url;if(!urls.has(url))return;event.respondWith((async()=>{const cache=await caches.open(cacheName);return await cache.match(url)||fetch(event.request);})());});
 `;
 return {...p,inventory:await createReleaseInventory(p,cryptoProvider),offlineAssetInventory:assets};
}
