import test from "node:test";
import assert from "node:assert/strict";
import {createContextHelp} from "../src/context-help.js";
test("hover focus and pinned explanations have predictable precedence",()=>{const h=createContextHelp();assert.equal(h.hover("A").text,"A");assert.equal(h.focus("B").text,"B");assert.equal(h.toggle("C").text,"C");assert.equal(h.hover(null).text,"C");assert.equal(h.toggle("C").text,"B");assert.equal(h.reset().text,null);});
test("independent workspaces and bounded text",()=>{const a=createContextHelp(),b=createContextHelp();a.toggle("A");assert.equal(b.current().text,null);assert.throws(()=>a.hover("<".repeat(4001)));});
