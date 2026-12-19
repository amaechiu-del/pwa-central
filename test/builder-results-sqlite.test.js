import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createBuilderResults} from "../src/builder-results.js";
function fixture(){
 const sql=new DatabaseSync(":memory:");
 for(const name of ["deis-regeneration-queue","deis-builder-leases","deis-builder-results"])sql.exec(readFileSync(new URL("../schemas/"+name+".sql",import.meta.url),"utf8"));
 sql.exec("INSERT INTO deis_regeneration_jobs(job_id,source_id,target_version,payload) VALUES ('j','math','2','{}'); INSERT INTO deis_builder_leases VALUES ('j','builder','active',2000)");
 const db={prepare(query){return {bind(...args){return {run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};}};},async batch(statements){sql.exec("BEGIN");try{const rows=statements.map(s=>s.run());sql.exec("COMMIT");return rows;}catch(e){sql.exec("ROLLBACK");throw e;}}};
 return {sql,results:createBuilderResults(db,{clock:()=>1000})};
}
const result={publicationAllowed:false,reviewStatus:"pending",content:"Fractions"};
test("active lease commits result and status together",async()=>{const {sql,results}=fixture();try{assert.equal((await results.complete({jobId:"j",token:"active",result})).accepted,true);assert.equal(sql.prepare("SELECT status FROM deis_regeneration_jobs").get().status,"completed");assert.equal(sql.prepare("SELECT count(*) AS n FROM deis_builder_results").get().n,1);assert.equal((await results.complete({jobId:"j",token:"active",result})).accepted,false);}finally{sql.close();}});
test("stale or expired lease cannot persist result",async()=>{const {sql,results}=fixture();try{assert.equal((await results.complete({jobId:"j",token:"old",result})).accepted,false);sql.exec("UPDATE deis_builder_leases SET expires_at=1000");assert.equal((await results.complete({jobId:"j",token:"active",result})).accepted,false);assert.equal(sql.prepare("SELECT count(*) AS n FROM deis_builder_results").get().n,0);}finally{sql.close();}});
test("failed status update rolls back result insertion",async()=>{const {sql,results}=fixture();try{sql.exec("CREATE TRIGGER fail_update BEFORE UPDATE ON deis_regeneration_jobs BEGIN SELECT RAISE(ABORT,'failure'); END;");await assert.rejects(results.complete({jobId:"j",token:"active",result}));assert.equal(sql.prepare("SELECT count(*) AS n FROM deis_builder_results").get().n,0);}finally{sql.close();}});
