// Exact URL allowlist; verification must be performed by an authorized reviewer.
export function selectVerifiedSources(policy,registry){
 if(policy?.standard!=="DEIS"||!Array.isArray(policy.regions)||!Array.isArray(registry))throw new Error("Invalid registry configuration");
 const seen=new Set();
 return registry.filter(s=>{
 if(!s||typeof s.id!=="string"||!s.id.trim()||seen.has(s.id))throw new Error("Invalid or duplicate source ID");
 seen.add(s.id);
 if(!policy.regions.includes(s.region)||s.status!=="verified")return false;
 if(!policy.authorities?.some(a=>a.id===s.authorityId)||!s.verifiedBy||!Number.isFinite(Date.parse(s.verifiedAt)))throw new Error("Missing verification evidence");
 const u=new URL(s.url);
 if(u.protocol!=="https:"||u.username||u.password||u.hash||u.port)throw new Error("Unsafe source URL");
 return true;
 }).map(s=>({...s}));
}
export function assertSourceRequest(source,url){
 if(source?.status!=="verified"||typeof url!=="string"||url!==source.url)throw new Error("Source not allowlisted");
 return {url,redirect:"error",credentials:"omit"};
}
