import test from "node:test";
import assert from "node:assert/strict";
import {normalizeCurriculum} from "../src/curriculum-normalizer.js";
const source={repository:"amaechiu-del/domislink-pwa",blobSha:"02ca7d23b6bc22f90b26c80679337fbb2f1c4b33"};
const input={subjects:[{id:"mathematics",name:"Mathematics",exams:["WAEC"],topics_list:[{id:"math_001",name:"Number Systems",subtopics:["Fractions"]}]}]};
test("preserves provenance and topics",()=>{const d=normalizeCurriculum(input,source);assert.equal(d.source.blobSha,source.blobSha);assert.equal(d.subjects[0].topics[0].subtopics[0],"Fractions");});
test("does not imply official approval",()=>{const d=normalizeCurriculum(input,source);assert.equal(d.publicationAllowed,false);assert.equal(d.subjects[0].officialRequirements,null);});
test("rejects missing provenance",()=>assert.throws(()=>normalizeCurriculum(input)));
test("rejects duplicate identifiers",()=>assert.throws(()=>normalizeCurriculum({subjects:[...input.subjects,...input.subjects]},source)));
