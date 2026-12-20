import {resolveStudentScope} from "./student-record-scope.js";
import {createStudentProgressRepository} from "./student-progress-repository.js";
const reply=(status,body)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export function createStudentProgressHandler({db,appId,verifySession,resolveMembership,authorizeLesson,repositoryFactory=createStudentProgressRepository}){
 if(typeof authorizeLesson!=="function"||typeof resolveMembership!=="function")throw Error("Lesson authorization required");
 return async request=>{
 const url=new URL(request.url);
 if(url.pathname!=="/api/student/progress")return reply(404,{error:"not-found"});
 if(!["GET","POST"].includes(request.method))return reply(405,{error:"method-not-allowed"});
 const credential=request.headers.get("Authorization");
 if(!credential||!/^Bearer [^\s]+$/.test(credential))return reply(401,{error:"unauthorized"});
 let scope;
 try{scope=await resolveStudentScope({credential:credential.slice(7),appId,tenantId:request.headers.get("X-Tenant-ID"),verifySession,resolveMembership:async input=>{const membership=await resolveMembership(input);if(membership?.role!=="student")throw Error("Student membership required");return membership;}});}
 catch{return reply(403,{error:"access-denied"});}
 let repo;
 try{repo=repositoryFactory(db,scope);}catch{return reply(503,{error:"unavailable"});}
 if(request.method==="GET"){
 try{const records=await repo.list();const allowed=[];for(const record of records){if(await authorizeLesson(scope,record.lessonId)===true)allowed.push(record);}return reply(200,{records:allowed,officialResult:false});}catch{return reply(503,{error:"unavailable"});}
 }
 if(!/^application\/json(?:;|$)/i.test(request.headers.get("Content-Type")??""))return reply(415,{error:"unsupported-media"});
 let body;
 try{
 const reader=request.body.getReader();let size=0;const chunks=[];
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8192){await reader.cancel();return reply(413,{error:"too-large"});}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 body=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
 if(!body||Object.keys(body).some(k=>!["operationId","lessonId","completed","expectedRevision"].includes(k))||typeof body.operationId!=="string"||!/^[A-Za-z0-9_-]{16,128}$/.test(body.operationId)||typeof body.lessonId!=="string"||!body.lessonId.trim()||body.lessonId.length>256||typeof body.completed!=="boolean"||!Number.isSafeInteger(body.expectedRevision)||body.expectedRevision<0||body.expectedRevision>=Number.MAX_SAFE_INTEGER)throw Error("Invalid operation");
 }catch{return reply(400,{error:"invalid-operation"});}
 try{
 if(await authorizeLesson(scope,body.lessonId)!==true)return reply(403,{error:"lesson-access-denied"});
 const result=await repo.synchronize(body);
 return reply(result.status==="acknowledged"?200:409,result);
 }catch{return reply(503,{error:"unavailable"});}
 };
}
