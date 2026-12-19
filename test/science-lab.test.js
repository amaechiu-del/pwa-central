import test from "node:test";
import assert from "node:assert/strict";
import {projectile,ohmLaw,refraction} from "../src/science-lab.js";
test("projectile returns to ground",()=>{const p=projectile({speed:10,angleDegrees:45,gravity:10});assert.ok(Math.abs(p.range-10)<1e-9);assert.ok(p.samples.at(-1).y<1e-9);});
test("rejects invalid gravity",()=>assert.throws(()=>projectile({speed:10,angleDegrees:45,gravity:0})));
test("Ohm law current and power",()=>{const r=ohmLaw({voltage:12,resistance:6});assert.equal(r.current,2);assert.equal(r.power,24);});
test("rejects zero resistance",()=>assert.throws(()=>ohmLaw({voltage:12,resistance:0})));
test("normal incidence",()=>assert.equal(refraction({incidentDegrees:0,n1:1,n2:1.5}).refractedDegrees,0));
test("total internal reflection",()=>assert.equal(refraction({incidentDegrees:60,n1:1.5,n2:1}).totalInternalReflection,true));
