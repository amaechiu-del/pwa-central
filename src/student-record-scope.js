import {partitionKey,createProgressRecord} from "./offline-contract.js";
// Server-only boundary. verifySession and resolveMembership must be trusted server adapters.
export async function resolveStudentScope({credential,appId,tenantId,verifySession,resolveMembership}){
 if(typeof verifySession!=="function"||typeof resolveMembership!=="function")throw Error("Identity adapters required");
 const identity=await verifySession(credential);
 if(identity?.issuer!=="https://sso.domislink.com"||typeof identity.subject!=="string"||!identity.subject)throw Error("Unauthorized");
 const membership=await resolveMembership({subject:identity.subject,appId,tenantId});
 if(membership?.active!==true||membership.subject!==identity.subject||membership.tenantId!==tenantId||membership.appId!==appId)throw Error("Forbidden");
 const partition={appId,tenantId,accountId:identity.subject};
 partitionKey(partition);
 return Object.freeze(partition);
}
export function scopedStudentProgress(partition,input,now){
 return createProgressRecord({partition,lessonId:input.lessonId,completed:input.completed,revision:input.revision,updatedAt:now});
}
