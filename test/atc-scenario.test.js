import test from "node:test";
import assert from "node:assert/strict";
import {scenarioFrame,proximityExercise} from "../src/atc-scenario.js";
const a={id:"A",eastNm:0,northNm:0,trackDegrees:90,speedKnots:120,altitudeFeet:5000};
test("frame advances target",()=>assert.ok(Math.abs(scenarioFrame([a],60)[0].eastNm-2)<1e-9));
test("duplicate IDs rejected",()=>assert.throws(()=>scenarioFrame([a,a],0)));
test("exercise detects nearby synthetic pair",()=>assert.equal(proximityExercise(scenarioFrame([a,{...a,id:"B",eastNm:1}],0),{horizontalNm:2,verticalFeet:500}).pairs.length,1));
test("vertical difference excludes pair",()=>assert.equal(proximityExercise(scenarioFrame([a,{...a,id:"B",altitudeFeet:6000}],0),{horizontalNm:2,verticalFeet:500}).pairs.length,0));
