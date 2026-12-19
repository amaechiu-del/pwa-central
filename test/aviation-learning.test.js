import test from "node:test";
import assert from "node:assert/strict";
import {standardAtmosphere,greatCircle} from "../src/aviation-learning.js";
test("sea level standard conditions",()=>{const r=standardAtmosphere(0);assert.equal(r.pressurePa,101325);assert.equal(r.temperatureC,15);});
test("pressure decreases with altitude",()=>assert.ok(standardAtmosphere(1000).pressurePa<101325));
test("rejects altitude beyond model",()=>assert.throws(()=>standardAtmosphere(12000)));
test("equatorial eastbound degree",()=>{const r=greatCircle({from:{lat:0,lon:0},to:{lat:0,lon:1}});assert.ok(Math.abs(r.distanceNm-60.04)<0.1);assert.equal(r.initialBearingDegrees,90);});
test("coincident points have no bearing",()=>assert.equal(greatCircle({from:{lat:0,lon:0},to:{lat:0,lon:0}}).initialBearingDegrees,null));
test("rejects invalid latitude",()=>assert.throws(()=>greatCircle({from:{lat:91,lon:0},to:{lat:0,lon:0}})));
