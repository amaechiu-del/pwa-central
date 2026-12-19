import test from "node:test";
import assert from "node:assert/strict";
import {renderFractionSvg,uniformAcceleration} from "../src/educational-svg.js";
test("renders eight segments",()=>assert.equal((renderFractionSvg(3,8).match(/<rect /g)||[]).length,8));
test("provides accessible fraction label",()=>assert.match(renderFractionSvg(3,8),/aria-label="3 of 8 equal parts shaded"/));
test("rejects invalid fraction",()=>assert.throws(()=>renderFractionSvg(4,3)));
test("calculates constant acceleration",()=>assert.deepEqual(uniformAcceleration({initialVelocity:0,acceleration:2,duration:10}).samples.at(-1),{t:10,velocity:20,displacement:100}));
test("includes initial sample",()=>assert.equal(uniformAcceleration({initialVelocity:5,acceleration:0,duration:2}).samples[0].velocity,5));
test("bounds simulation steps",()=>assert.throws(()=>uniformAcceleration({initialVelocity:0,acceleration:2,duration:10,steps:1001})));
