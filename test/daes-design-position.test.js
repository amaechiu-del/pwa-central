import test from "node:test";import assert from "node:assert/strict";import {positionLayer} from "../src/daes-design-position.js";
test("snap and clamp to canvas",()=>{assert.deepEqual(positionLayer({width:100,height:50},26,-5,10),{x:30,y:0});assert.deepEqual(positionLayer({width:100,height:50},999,999,10),{x:900,y:950});assert.throws(()=>positionLayer({width:100,height:50},0,0,0))});
