import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {extractVerifiedSnapshot} from "../src/document-snapshot-routing.js";
const bytes=new TextEncoder().encode("Fractions");
const sha256=Buffer.from(await webcrypto.subtle.digest("SHA-256",bytes)).toString("hex");
test("verified snapshot preserves provenance",async()=>{const r=await extractVerifiedSnapshot({bytes,metadata:{sha256,sourceId:"math",mediaType:"text/plain"}},{cryptoProvider:webcrypto});assert.equal(r.content,"Fractions");assert.equal(r.sourceSha256,sha256);assert.equal(r.publicationAllowed,false);});
test("tampering rejected before parser runs",async()=>{await assert.rejects(extractVerifiedSnapshot({bytes,metadata:{sha256:"0".repeat(64),sourceId:"math",mediaType:"text/html"}},{cryptoProvider:webcrypto,parseDocument:()=>{throw Error("parser called");}}),/integrity mismatch/);});
