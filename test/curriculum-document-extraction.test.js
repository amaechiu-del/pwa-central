import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {extractCurriculumDocument} from "../src/curriculum-document-extraction.js";
const bytes=new TextEncoder().encode("<html>Fractions</html>");
const snapshot={bytes,metadata:{mediaType:"text/html",byteLength:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")}};
test("missing parser stays pending",async()=>assert.equal((await extractCurriculumDocument(snapshot)).status,"extractor-required"));
test("trusted adapter returns draft text",async()=>{const r=await extractCurriculumDocument(snapshot,{extractors:{"text/html":async(b,opts)=>{assert.equal(opts.executeScripts,false);return "Fractions";}}});assert.equal(r.content,"Fractions");assert.equal(r.publicationAllowed,false);});
test("reject tampered source",async()=>assert.rejects(extractCurriculumDocument({...snapshot,metadata:{...snapshot.metadata,sha256:"0".repeat(64)}})));
