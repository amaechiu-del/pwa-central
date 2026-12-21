import test from "node:test";import assert from "node:assert/strict";import {createSplitPane} from "../src/daes-split-pane.js";
test("bounded resizing and keyboard alternatives",()=>{const p=createSplitPane();assert.equal(p.fromPointer(900,1000),80);assert.equal(p.key("ArrowLeft"),75);assert.equal(p.key("Home"),20);assert.equal(p.reset(),50);assert.throws(()=>p.fromPointer(1,0));});
