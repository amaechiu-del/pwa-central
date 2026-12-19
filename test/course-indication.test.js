import test from "node:test";
import assert from "node:assert/strict";
import {vorIndication,ilsIndication} from "../src/course-indication.js";
test("outbound radial centered FROM",()=>{const r=vorIndication({radial:90,course:90});assert.equal(r.flag,"FROM");assert.ok(r.deviation===0);});
test("reciprocal inbound centered TO",()=>{const r=vorIndication({radial:270,course:90});assert.equal(r.flag,"TO");assert.ok(r.deviation===0);});
test("quadrature flag ambiguous",()=>assert.equal(vorIndication({radial:180,course:90}).flag,"OFF"));
test("invalid signal hides needle",()=>assert.equal(vorIndication({radial:90,course:90,signalValid:false}).deviation,null));
test("ILS centered",()=>{const r=ilsIndication({localizerErrorDegrees:0,glideErrorDegrees:0});assert.ok(r.localizer===0&&r.glideSlope===0);});
test("ILS limits deflection",()=>assert.equal(ilsIndication({localizerErrorDegrees:10,glideErrorDegrees:1}).localizer,-1));
