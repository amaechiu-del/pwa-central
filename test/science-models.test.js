import test from "node:test";
import assert from "node:assert/strict";
import {waveModel,molecularMass,monohybridCross} from "../src/science-models.js";
test("wave wavelength",()=>assert.equal(waveModel({frequency:170,speed:340}).wavelength,2));
test("rejects zero frequency",()=>assert.throws(()=>waveModel({frequency:0,speed:340})));
test("water molecular mass",()=>assert.ok(Math.abs(molecularMass({atoms:[{symbol:"H",count:2},{symbol:"O",count:1}],atomicMasses:{H:1.008,O:15.999}}).mass-18.015)<1e-9));
test("rejects missing atomic mass",()=>assert.throws(()=>molecularMass({atoms:[{symbol:"H",count:2}],atomicMasses:{}})));
test("heterozygous cross",()=>assert.deepEqual(monohybridCross("Aa","Aa").genotypePercent,{AA:25,Aa:50,aa:25}));
test("recessive cross",()=>assert.equal(monohybridCross("aa","aa").dominantPhenotypePercent,0));
