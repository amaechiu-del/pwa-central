import test from "node:test";
import assert from "node:assert/strict";
import {createManifest} from "../src/manifest-factory.js";
const config={origin:"https://example.com",name:"Example",icons:[{src:"/icons/192.png",sizes:"192x192"},{src:"/icons/512.png",sizes:"512x512"}]};
test("generates standalone manifest",()=>assert.equal(createManifest(config).display,"standalone"));
test("rejects cross-origin start",()=>assert.throws(()=>createManifest({...config,startUrl:"//evil.example/"})));
test("rejects out-of-scope start",()=>assert.throws(()=>createManifest({...config,scope:"/course/"})));
test("rejects missing icons",()=>assert.throws(()=>createManifest({...config,icons:[]})));
test("supports scoped course",()=>assert.equal(createManifest({...config,id:"/course/",scope:"/course/",startUrl:"/course/"}).scope,"/course/"));
