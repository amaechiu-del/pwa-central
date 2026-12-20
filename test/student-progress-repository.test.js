import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createStudentProgressRepository} from "../src/student-progress-repository.js";
let DatabaseSync;try{({DatabaseSync}=await import("node:sqlite"));}catch{}
const schema=await readFile(new URL("../schemas/student-progress.sql",import.meta.url),"utf8");
test("SQLite transaction fixture: revisions, replay, conflict and isolation",{skip:!DatabaseSync},async()=>{
 const db=new DatabaseSync(":memory:");db.exec(schema);
 const adapter={prepare(sql){return {bind(...args){return {all:async()=>({results:db.prepare(sql).all(...args)}),execute:()=>({results:sql.startsWith("SELECT")?db.prepare(sql).all(...args):(db.prepare(sql).run(...args),[])})};}};},
 async batch(statements){db.exec("BEGIN IMMEDIATE");try{const results=statements.map(s=>s.execute());db.exec("COMMIT");return results;}catch(e){db.exec("ROLLBACK");throw e;}}};
 const repo=(tenantId,accountId,appId="academy")=>createStudentProgressRepository(adapter,{appId,tenantId,accountId},{clock:()=>1234});
 try{
 const a=repo("school1","student1"),b=repo("school2","student1"),c=repo("school1","student2"),d=repo("school1","student1","other-app");
 const original={operationId:"operation-00000001",lessonId:"fractions",completed:true,expectedRevision:0};
 assert.equal((await a.synchronize(original)).revision,1);
 assert.deepEqual(await a.list(),[{lessonId:"fractions",completed:true,revision:1,updatedAt:1234}]);
 assert.equal((await a.synchronize(original)).status,"acknowledged");
 assert.equal((await a.synchronize({...original,completed:false})).status,"review-required");
 assert.equal((await a.synchronize({...original,operationId:"operation-00000002"})).status,"review-required");
 const next={...original,operationId:"operation-00000003",completed:false,expectedRevision:1};
 assert.equal((await a.synchronize(next)).revision,2);
 assert.equal((await a.synchronize(original)).status,"acknowledged");
 assert.equal((await a.list())[0].completed,false);assert.equal((await a.list())[0].revision,2);
 for(const isolated of [b,c,d]){assert.deepEqual(await isolated.list(),[]);assert.equal((await isolated.synchronize(original)).revision,1);}
 assert.equal((await a.list())[0].revision,2);
 // A database failure in the progress write must roll back its receipt.
 db.exec("CREATE TRIGGER force_failure BEFORE INSERT ON deis_student_progress WHEN NEW.lesson_id='fail' BEGIN SELECT RAISE(ABORT,'test'); END");
 const bad={...original,operationId:"operation-00000004",lessonId:"fail"};
 await assert.rejects(a.synchronize(bad));
 assert.equal(db.prepare("SELECT count(*) AS n FROM deis_student_operations WHERE operation_id=?").get(bad.operationId).n,0);
 db.exec("DROP TRIGGER force_failure");assert.equal((await a.synchronize(bad)).status,"acknowledged");
 }finally{db.close();}
});
