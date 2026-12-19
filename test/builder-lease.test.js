import test from "node:test";
import assert from "node:assert/strict";
import {createBuilderLease} from "../src/builder-lease.js";
function fixture(changes=1){const calls=[];const db={prepare(sql){return {bind(...args){calls.push({sql,args});return {run:async()=>({meta:{changes}})};}};}};return {calls,lease:createBuilderLease(db,{clock:()=>1000})};}
test("renewal checks token and expiry",async()=>{const {calls,lease}=fixture();assert.deepEqual(await lease.renew({jobId:"j",token:"t"}),{expiresAt:121000});assert.match(calls[0].sql,/token=\? AND expires_at>\?/);assert.deepEqual(calls[0].args,[121000,"j","t",1000,"j"]);});
test("stale lease cannot transition job",async()=>{const {calls,lease}=fixture(0);assert.equal(await lease.markForReview({jobId:"j",token:"old"}),false);assert.match(calls[0].sql,/EXISTS/);});
test("invalid renewal rejected",async()=>{const {lease,calls}=fixture();await assert.rejects(lease.renew({jobId:"j",token:"t",ttlSeconds:1}));assert.equal(calls.length,0);});
