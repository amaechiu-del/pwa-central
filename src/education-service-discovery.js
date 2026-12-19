import {validateRegistry} from "./registry.js";
export function resolveEducationApplication(registry,appId,{allowPilot=false}={}){
 if(validateRegistry(registry).length)throw Error("Invalid registry");
 const app=registry.applications.find(a=>a.id===appId);
 if(!app||!(app.status==="active"||(allowPilot&&app.status==="pilot")))throw Error("Application unavailable");
 const host=new URL(app.origin).hostname;
 if(!host.endsWith(".domislink.com")&&host!=="domislink.com")throw Error("Untrusted application origin");
 return Object.freeze({appId:app.id,origin:app.origin,manifestUrl:new URL(app.manifestPath,app.origin).href,issuer:"https://sso.domislink.com",oneLinkOrigin:"https://onelink.domislink.com",repository:app.repository});
}
