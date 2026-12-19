import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createCurriculumSnapshotStore} from "../src/curriculum-snapshot-store.js";
function fixture(){const data=new Map(),bucket={async get(k){return data.has(k)?{json:async()=>JSON.parse(data.get(k))}:null;},async put(k,v){data.set(k,v);}};const bytes=new TextEncoder().encode("curriculum"),sha256=createHash("sha256").update(bytes).digest("hex"),metadata={sourceId:"math",sha256,byteLength:bytes.length,publicationAllowed:false};return {data,bucket,input:{snapshot:{metadata,bytes},change:{sourceId:"math",currentHash:sha256},draft:{publicationAllowed:false}}};}
test("snapshot and latest pointer persist",async()=>{const {bucket,input,data}=fixture(),store=createCurriculumSnapshotStore(bucket);assert.equal(await store.latest("math"),null);await store.save(input);assert.deepEqual(await store.latest("math"),input.snapshot.metadata);assert.equal(data.size,3);});
test("tampered snapshot rejected before writes",async()=>{const {bucket,input,data}=fixture();input.snapshot.bytes[0]^=1;await assert.rejects(createCurriculumSnapshotStore(bucket).save(input));assert.equal(data.size,0);});
test("failed draft write does not promote pointer",async()=>{const {bucket,input,data}=fixture();const put=bucket.put;bucket.put=async(k,v)=>{if(k.endsWith("/draft.json"))throw Error("write failure");return put(k,v);};const store=createCurriculumSnapshotStore(bucket);await assert.rejects(store.save(input));assert.equal(await store.latest("math"),null);assert.equal(data.size,1);});
test("unsafe source paths rejected",async()=>{const {bucket}=fixture();await assert.rejects(createCurriculumSnapshotStore(bucket).latest("../math"));});
