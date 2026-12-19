import {partitionKey} from "./offline-contract.js";
export async function resolveAcademicAccess({credential,appId,tenantId,targetAccountId,verifySession,resolveMembership,resolveAssignment}){
 const identity=await verifySession(credential);
 if(identity?.issuer!=="https://sso.domislink.com"||typeof identity.subject!=="string"||!identity.subject)throw Error("Unauthorized");
 const actor=await resolveMembership({subject:identity.subject,appId,tenantId});
 const valid=(m,subject)=>m?.active===true&&m.subject===subject&&m.appId===appId&&m.tenantId===tenantId;
 if(!valid(actor,identity.subject)||!["student","instructor","administrator"].includes(actor.role))throw Error("Forbidden");
 const accountId=targetAccountId??identity.subject;
 const partition={appId,tenantId,accountId};partitionKey(partition);
 if(accountId!==identity.subject){
 if(actor.role==="student")throw Error("Forbidden");
 const target=await resolveMembership({subject:accountId,appId,tenantId});
 if(!valid(target,accountId)||target.role!=="student")throw Error("Forbidden");
 if(actor.role==="instructor"&&await resolveAssignment({appId,tenantId,instructorId:identity.subject,studentId:accountId})!==true)throw Error("Forbidden");
 }
 return Object.freeze({partition:Object.freeze(partition),actorId:identity.subject,role:actor.role,canRead:true,canWriteProgress:actor.role==="student"&&accountId===identity.subject,canIssueOfficialResult:false});
}
