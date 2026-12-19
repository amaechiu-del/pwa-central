import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createBuilderRetryStore} from "../src/builder-retry-store.js";
function fixture(){
 const sql=new DatabaseSync(":memory:");
 for(const name of ["deis-regeneration-queue","deis-builder-leases","deis-builder-retries"])sql.exec(readFileSync(new URL("../schemas/"+name+".sql",import.meta.url),"utf8"));
 sql.exec("INSERT INTO deis_regeneration_jobs(job_id,source_id,target_version,payload) VALUES ('j','math','2','{}'); INSERT INTO deis_builder_leases VALUES ('j','builder','active',2000)");
 const db={prepare(query){return {bind(...args){return {run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};}};},async batch(statements){sql.exec("BEGIN");try{const rows=statements.map(s=>s.run());sql.exec("COMMIT");return rows;}catch(e){sql.exec("ROLLBACK");throw e;}}};
 return {sql,store:createBuilderRetryStore(db,{clock:()=>1000})};
}
test("retry persisted once per lease",async()=>{const {sql,store}=fixture();try{const args={jobId:"j",token:"active",attempts:0,category:"timeout"};assert.equal((await store.record(args)).accepted,true);assert.equal(sql.prepare("SELECT next_attempt_at FROM deis_builder_retries").get().next_attempt_at,6000);assert.equal((await store.record(args)).accepted,false);}finally{sql.close();}});
test("stale token cannot schedule retry",async()=>{const {sql,store}=fixture();try{assert.equal((await store.record({jobId:"j",token:"old",attempts:0,category:"timeout"})).accepted,false);assert.equal(sql.prepare("SELECT count(*) AS n FROM deis_builder_retries").get().n,0);}finally{sql.close();}});
test("permanent failure transitions to review",async()=>{const {sql,store}=fixture();try{assert.equal((await store.record({jobId:"j",token:"active",attempts:0,category:"invalid-input"})).accepted,true);assert.equal(sql.prepare("SELECT status FROM deis_regeneration_jobs").get().status,"review-required");}finally{sql.close();}});
