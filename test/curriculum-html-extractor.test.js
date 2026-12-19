import test from "node:test";
import assert from "node:assert/strict";
import {extractCurriculumHtml} from "../src/curriculum-html-extractor.js";
const b=s=>new TextEncoder().encode(s);
test("requires injected parser",()=>assert.throws(()=>extractCurriculumHtml(b("<p>Math</p>")),/parser/));
test("removes noncontent nodes before reading text",()=>{let removed=false;const doc={querySelectorAll:s=>{assert.match(s,/script/);return [{remove(){removed=true;}}];},body:{get textContent(){assert.ok(removed);return " Math   Fractions ";}}};assert.equal(extractCurriculumHtml(b("<p>Math</p>"),{parseDocument:()=>doc}),"Math Fractions");});
test("reject oversized input before parser invocation",()=>assert.throws(()=>extractCurriculumHtml(b("long"),{maxCharacters:2,parseDocument:()=>{throw Error("unexpected");}}),/size limit/));
