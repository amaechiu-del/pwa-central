import test from "node:test";
import assert from "node:assert/strict";
import {extractOfficeDocument} from "../src/curriculum-office-extraction.js";
const pdf=new TextEncoder().encode("%PDF-1.7");
test("PDF adapter returns draft only",async()=>{const result=await extractOfficeDocument(pdf,{mediaType:"application/pdf",extractors:new Map([["pdf",async(_,opts)=>{assert.equal(opts.allowNetwork,false);return "Curriculum";}]])});assert.equal(result.text,"Curriculum");assert.equal(result.publicationAllowed,false);});
test("missing parser and mismatched signature rejected",async()=>{await assert.rejects(extractOfficeDocument(pdf,{mediaType:"application/pdf"}),/unavailable/);await assert.rejects(extractOfficeDocument(pdf,{mediaType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}),/signature/);});
test("oversized extracted text rejected",async()=>{await assert.rejects(extractOfficeDocument(pdf,{mediaType:"application/pdf",maxCharacters:2,extractors:new Map([["pdf",async()=>"long"]])}),/Invalid extracted/);});
