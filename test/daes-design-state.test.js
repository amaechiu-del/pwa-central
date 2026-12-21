import test from "node:test";import assert from "node:assert/strict";import {createDesignState} from "../src/daes-design-state.js";
const layer={id:"a",kind:"text",label:"Hello",x:0,y:0,width:100,height:50};
test("edit history and invalid edits",()=>{const s=createDesignState([layer]);s.select("a");s.update("a",{x:50});assert.equal(s.snapshot()[0].x,50);assert.throws(()=>s.update("a",{x:999}));assert.equal(s.undo(),true);assert.equal(s.snapshot()[0].x,0);assert.equal(s.redo(),true);s.remove("a");assert.equal(s.selected(),null);assert.equal(s.undo(),true);assert.equal(s.snapshot().length,1)});
test("reject duplicate and executable layer types",()=>{assert.throws(()=>createDesignState([layer,layer]));assert.throws(()=>createDesignState([{...layer,kind:"script"}]))});
