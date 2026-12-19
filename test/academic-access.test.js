import test from "node:test";
import assert from "node:assert/strict";
import {resolveAcademicAccess} from "../src/academic-access.js";
const setup=(role,targetAccountId,assigned=true)=>({credential:"token",appId:"academy",tenantId:"school",targetAccountId,verifySession:async()=>({issuer:"https://sso.domislink.com",subject:"actor"}),resolveMembership:async x=>({...x,active:x.subject!=="outsider",role:x.subject==="actor"?role:"student"}),resolveAssignment:async()=>assigned});
test("student can write own progress only",async()=>{assert.equal((await resolveAcademicAccess(setup("student"))).canWriteProgress,true);await assert.rejects(resolveAcademicAccess(setup("student","other")));});
test("instructor reads assigned students only",async()=>{assert.equal((await resolveAcademicAccess(setup("instructor","other"))).canWriteProgress,false);await assert.rejects(resolveAcademicAccess(setup("instructor","other",false)));});
test("administrator cannot cross membership boundary",async()=>{assert.equal((await resolveAcademicAccess(setup("administrator","other"))).canIssueOfficialResult,false);await assert.rejects(resolveAcademicAccess(setup("administrator","outsider")));});
test("mismatched tenant membership rejected",async()=>{const x=setup("administrator","other");x.resolveMembership=async m=>({...m,active:true,role:"administrator",tenantId:"foreign"});await assert.rejects(resolveAcademicAccess(x));});
