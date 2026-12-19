import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {createReleaseInventory,verifyReleaseInventory} from "../src/course-release.js";
const p={publicationAllowed:false,files:{"index.html":"hello","icons/192.png":new Uint8Array([1,2,3])}};
test("stable inventory independent of insertion order",async()=>assert.deepEqual(await createReleaseInventory(p,webcrypto),await createReleaseInventory({...p,files:Object.fromEntries(Object.entries(p.files).reverse())},webcrypto)));
test("detect changed content",async()=>{const i=await createReleaseInventory(p,webcrypto);assert.equal(await verifyReleaseInventory(p,i,webcrypto),true);assert.equal(await verifyReleaseInventory({...p,files:{...p.files,"index.html":"changed"}},i,webcrypto),false);});
test("reject traversal",async()=>assert.rejects(createReleaseInventory({...p,files:{"../x":"bad"}},webcrypto)));
test("reject publication bypass",async()=>assert.rejects(createReleaseInventory({...p,publicationAllowed:true},webcrypto)));
