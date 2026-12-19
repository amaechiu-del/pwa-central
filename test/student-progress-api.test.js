import test from "node:test";
import assert from "node:assert/strict";
import {createStudentProgressHandler} from "../src/student-progress-api.js";
const operation={operationId:"operation-12345678",lessonId:"lesson1",completed:true,expectedRevision:0};
function fixture(){
 const scopes=[];
 const handler=createStudentProgressHandler({appId:"academy",verifySession:async token=>token==="valid"?{issuer:"https://sso.domislink.com",subject:"student1"}:null,resolveMembership:async x=>({...x,active:x.tenantId==="school1"}),authorizeLesson:async (_,id)=>id==="lesson1",repositoryFactory:(_,scope)=>{scopes.push(scope);return {list:async()=>[],synchronize:async x=>({status:"acknowledged",acknowledgedOperationId:x.operationId})};}});
 const request=(body,tenant="school1",token="valid")=>new Request("https://example.invalid/api/student/progress",{method:body===undefined?"GET":"POST",headers:{"Authorization":"Bearer "+token,"X-Tenant-ID":tenant,"Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)})});
 return {handler,request,scopes};
}
test("valid progress uses verified subject and no-store",async()=>{const f=fixture();const r=await f.handler(f.request(operation));assert.equal(r.status,200);assert.equal(r.headers.get("Cache-Control"),"no-store");assert.equal(f.scopes[0].accountId,"student1");});
test("foreign tenant and invalid credential never open repository",async()=>{const f=fixture();assert.equal((await f.handler(f.request(operation,"school2"))).status,403);assert.equal((await f.handler(f.request(operation,"school1","invalid"))).status,403);assert.equal(f.scopes.length,0);});
test("reject forged account and unauthorized lesson",async()=>{const f=fixture();assert.equal((await f.handler(f.request({...operation,accountId:"other"}))).status,400);assert.equal((await f.handler(f.request({...operation,lessonId:"private"}))).status,403);});
test("authenticated reads are scoped",async()=>{const f=fixture();assert.equal((await f.handler(f.request())).status,200);assert.equal(f.scopes[0].tenantId,"school1");});
