import test from "node:test";
import assert from "node:assert/strict";
import {planAffectedArtifacts} from "../src/regeneration-graph.js";
const graph=[{id:"pwa",dependsOn:["lesson","exam"]},{id:"exam",dependsOn:["lesson"]},{id:"lesson",dependsOn:["topic"]},{id:"unrelated",dependsOn:["other"]}];
test("orders transitive regeneration",()=>assert.deepEqual(planAffectedArtifacts(["topic"],graph).map(j=>j.artifactId),["lesson","exam","pwa"]));
test("excludes unaffected content",()=>assert.equal(planAffectedArtifacts(["unknown"],graph).length,0));
test("rejects cycles",()=>assert.throws(()=>planAffectedArtifacts(["a"],[{id:"a",dependsOn:["b"]},{id:"b",dependsOn:["a"]}])));
test("rejects duplicate IDs",()=>assert.throws(()=>planAffectedArtifacts([], [graph[0],graph[0]])));
test("preserves review gate",()=>assert.ok(planAffectedArtifacts(["topic"],graph).every(j=>j.reviewRequired&&!j.publicationAllowed)));
