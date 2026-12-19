import test from "node:test";
import assert from "node:assert/strict";
import {parseCurriculumCsv} from "../src/curriculum-csv-parser.js";
const b=s=>new TextEncoder().encode(s);
test("quoted curriculum rows",()=>assert.deepEqual(parseCurriculumCsv(b('subject,topic\r\nMath,"Fractions, ratios"\r\nEnglish,"A ""quote"""')),[["subject","topic"],["Math","Fractions, ratios"],["English",'A "quote"']]));
test("malformed rows fail closed",()=>{for(const s of ['a,b\nc','"unfinished','"a"x','a"b'])assert.throws(()=>parseCurriculumCsv(b(s)));});
test("row and column limits",()=>{assert.throws(()=>parseCurriculumCsv(b("a,b"),{maxColumns:1}));assert.throws(()=>parseCurriculumCsv(b("a\nb"),{maxRows:1}));});
