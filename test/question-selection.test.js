import test from "node:test";
import assert from "node:assert/strict";
import {selectPracticeQuestions} from "../src/question-selection.js";
const bank=[{id:"a",options:["wrong","right"],correctIndex:1},{id:"b",options:["yes","no"],correctIndex:0}];
test("randomizes without losing correct answer",()=>{const original=JSON.stringify(bank);const result=selectPracticeQuestions(bank,{random:()=>0});assert.equal(result[0].id,"b");for(const q of result){const source=bank.find(s=>s.id===q.id);assert.equal(q.options[q.correctIndex],source.options[source.correctIndex]);}assert.equal(JSON.stringify(bank),original);});
test("selects without replacement",()=>assert.equal(selectPracticeQuestions(bank,{count:1}).length,1));
test("rejects duplicate ids and invalid counts",()=>{assert.throws(()=>selectPracticeQuestions([bank[0],bank[0]]));assert.throws(()=>selectPracticeQuestions(bank,{count:3}));});
