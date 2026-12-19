import test from "node:test";
import assert from "node:assert/strict";
import {attitudeIndication,dmeSlantRange,relativeBearing} from "../src/instrument-training.js";
test("horizon rotates opposite roll",()=>assert.equal(attitudeIndication({pitch:5,roll:30}).horizonRotationDegrees,-30));
test("rejects invalid pitch",()=>assert.throws(()=>attitudeIndication({pitch:100,roll:0})));
test("DME horizontal range at equal elevation",()=>assert.equal(dmeSlantRange({horizontalNm:10,verticalFeet:0}).slantRangeNm,10));
test("DME directly above station",()=>assert.ok(Math.abs(dmeSlantRange({horizontalNm:0,verticalFeet:6076.11549}).slantRangeNm-1)<1e-8));
test("relative bearing wraps north",()=>assert.equal(relativeBearing({heading:350,bearingToStation:10}).relativeBearingDegrees,20));
test("left bearing has negative signed deviation",()=>assert.equal(relativeBearing({heading:90,bearingToStation:60}).signedDeviationDegrees,-30));
