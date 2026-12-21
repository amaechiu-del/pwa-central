import test from "node:test";
import assert from "node:assert/strict";
import {adaptiveWorkspace} from "../src/adaptive-workspace.js";
const destinations=Array.from({length:6},(_,i)=>({id:"d"+i,label:"Destination "+i}));
test("adaptive mobile tablet desktop navigation",()=>{for(const [width,navigation] of [[360,"bottom"],[800,"rail"],[1440,"drawer"]])assert.equal(adaptiveWorkspace({width,destinations,activeId:"d5"}).navigation,navigation);const r=adaptiveWorkspace({width:360,destinations,activeId:"d5",reducedMotion:true});assert.equal(r.primary.length,4);assert.equal(r.overflow[1].active,true);assert.equal(r.motionMs,0);assert.equal(r.minTouchTarget,48)});
test("reject invalid or duplicate navigation",()=>{assert.throws(()=>adaptiveWorkspace({width:360,destinations,activeId:"unknown"}));assert.throws(()=>adaptiveWorkspace({width:360,destinations:[destinations[0],destinations[0]],activeId:"d0"}))});
