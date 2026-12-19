import test from "node:test";
import assert from "node:assert/strict";
import {weightBalance,radarPosition} from "../src/loading-radar.js";
test("weighted CG",()=>{const r=weightBalance([{id:"a",weightKg:100,armMeters:1},{id:"b",weightKg:300,armMeters:3}]);assert.equal(r.cgMeters,2.5);assert.equal(r.weightKg,400);assert.equal(r.withinEnvelope,null);});
test("zero weight rejected",()=>assert.throws(()=>weightBalance([{id:"a",weightKg:0,armMeters:1}])));
test("duplicate station rejected",()=>assert.throws(()=>weightBalance([{id:"a",weightKg:1,armMeters:1},{id:"a",weightKg:1,armMeters:2}])));
test("eastbound synthetic movement",()=>{const r=radarPosition({eastNm:0,northNm:0,trackDegrees:90,speedKnots:120,elapsedSeconds:60});assert.ok(Math.abs(r.eastNm-2)<1e-9);assert.ok(Math.abs(r.bearingDegrees-90)<1e-9);});
test("stationary target at origin",()=>assert.equal(radarPosition({eastNm:0,northNm:0,trackDegrees:0,speedKnots:0,elapsedSeconds:60}).bearingDegrees,null));
test("invalid speed rejected",()=>assert.throws(()=>radarPosition({eastNm:0,northNm:0,trackDegrees:0,speedKnots:-1,elapsedSeconds:60})));
