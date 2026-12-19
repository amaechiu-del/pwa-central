import test from "node:test";
import assert from "node:assert/strict";
import {extractRestrictedXml} from "../src/curriculum-xml-parser.js";
const b=s=>new TextEncoder().encode(s);
test("extract nested curriculum text",()=>assert.equal(extractRestrictedXml(b("<course><topic>Fractions &amp; ratios</topic><topic>Geometry</topic></course>")),"Fractions & ratios Geometry"));
test("reject external entities and malformed documents",()=>{for(const s of ['<!DOCTYPE x SYSTEM "https://example.invalid"><x/>',"<x>&external;</x>","<x><y></x>","<x/><y/>","<x a='1'/>"])assert.throws(()=>extractRestrictedXml(b(s)));});
