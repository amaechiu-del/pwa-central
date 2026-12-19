import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {retrieveSnapshot} from "../src/source-snapshot.js";
const policy={standard:"DEIS",regions:["Nigeria"],authorities:[{id:"NERDC"}]};
const registry=[{id:"fixture",region:"Nigeria",authorityId:"NERDC",status:"verified",verifiedBy:"fixture",verifiedAt:"2026-12-18",url:"https://example.org/source"}];
const options={policy,registry,sourceId:"fixture",cryptoProvider:webcrypto,fetcher:async()=>new Response("abc",{headers:{"content-type":"text/plain"}})};
test("hashes exact source bytes",async()=>assert.equal((await retrieveSnapshot(options)).metadata.sha256,"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"));
test("rejects oversized body",async()=>assert.rejects(retrieveSnapshot({...options,maxBytes:2}),/byte limit/));
test("rejects unknown source",async()=>assert.rejects(retrieveSnapshot({...options,sourceId:"unknown"}),/Verified source/));
test("rejects unsupported media",async()=>assert.rejects(retrieveSnapshot({...options,fetcher:async()=>new Response("abc",{headers:{"content-type":"image/png"}})}),/media type/));
test("keeps snapshots review-only",async()=>assert.equal((await retrieveSnapshot(options)).metadata.publicationAllowed,false));
test("accepts exact CSV and Office media types with draft provenance",async()=>{
 for(const type of ["text/csv","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]){
   const r=await retrieveSnapshot({...options,fetcher:async()=>new Response("fixture",{headers:{"content-type":type}})});
   assert.equal(r.metadata.mediaType,type);assert.equal(r.metadata.publicationAllowed,false);
 }
});
