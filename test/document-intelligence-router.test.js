import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {routeDocument} from "../src/document-intelligence-router.js";
const b=s=>new TextEncoder().encode(s);
test("routes CSV JSON XML and text with draft provenance",async()=>{for(const [mediaType,input,expected] of [["text/csv","a,b",[["a","b"]]],["application/json",'{"topic":"Math"}',{topic:"Math"}],["application/xml","<topic>Math</topic>","Math"],["text/plain; charset=utf-8","Math","Math"]]){const r=await routeDocument(b(input),{mediaType,cryptoProvider:webcrypto});assert.deepEqual(r.content,expected);assert.match(r.sha256,/^[a-f0-9]{64}$/);assert.equal(r.publicationAllowed,false);assert.equal(r.authorityVerified,false);}});
test("unsupported formats and missing providers fail closed",async()=>{await assert.rejects(routeDocument(b("data"),{mediaType:"image/png"}),/Unsupported/);await assert.rejects(routeDocument(b("%PDF-1.7"),{mediaType:"application/pdf"}),/unavailable/);});
