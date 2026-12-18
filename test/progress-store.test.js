import test from "node:test";
import assert from "node:assert/strict";
import {openProgressStore} from "../src/progress-store.js";
test("rejects unavailable IndexedDB",async()=>assert.rejects(openProgressStore({partition:{appId:"school",tenantId:"a",accountId:"b"},indexedDB:null}),/unavailable/));
test("rejects invalid partition before opening storage",async()=>assert.rejects(openProgressStore({partition:{appId:"school"},indexedDB:null}),/partition/));
