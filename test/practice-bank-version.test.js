import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {createPracticeBankVersion,verifyPracticeBankVersion} from "../src/practice-bank-version.js";
const q={id:"q",prompt:"Question",options:["A","B"],correctIndex:0,explanation:"A",classification:"original-practice"};
test("stable identity and verification",async()=>{const a=await createPracticeBankVersion([q],webcrypto);assert.equal(a.version,(await createPracticeBankVersion([q],webcrypto)).version);assert.equal(await verifyPracticeBankVersion(a,webcrypto),true);});
test("option order changes identity",async()=>{const a=await createPracticeBankVersion([q],webcrypto);const b=await createPracticeBankVersion([{...q,options:["B","A"],correctIndex:1}],webcrypto);assert.notEqual(a.version,b.version);assert.equal(await verifyPracticeBankVersion({...a,bank:b.bank},webcrypto),false);});
