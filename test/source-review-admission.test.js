import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {compileApprovedSourceRegistry,createAuthorizedSourceRegistryLoader} from "../src/source-review-admission.js";
import {selectVerifiedSources} from "../src/source-registry.js";
const config=name=>JSON.parse(readFileSync(new URL("../config/"+name,import.meta.url),"utf8"));
const policy=config("deis-update-policy.json"),candidateDocument=config("deis-official-source-candidates.json");
const candidate=candidateDocument.candidates.find(row=>row.id==="faa-private-airplane-acs-6c");
const bytes=new TextEncoder().encode("synthetic test fixture only");
const digest=createHash("sha256").update(bytes).digest("hex");
const review={candidateId:candidate.id,authorityId:candidate.authorityId,region:candidate.region,url:candidate.url,
 status:"approved",reviewedBy:"test-reviewer",reviewedAt:"2026-01-01T00:00:00Z",documentSha256:digest,
 scope:{academy:"aviation-academy",country:"US",qualification:"PPL",subject:"Private pilot airplane"}};
const run=(overrides={})=>compileApprovedSourceRegistry({policy,candidateDocument,reviewRecords:[review],
 authorizeReview:async()=>true,readApprovedBytes:async()=>bytes,now:new Date("2026-12-21T00:00:00Z"),...overrides});
test("discovery inventory alone admits no sources or monitoring",async()=>{
 assert.deepEqual(await run({reviewRecords:[],authorizeReview:()=>assert.fail(),readApprovedBytes:()=>assert.fail()}),[]);
 assert.equal(policy.monitoring.enabled,false);
 assert.ok(candidateDocument.candidates.every(row=>row.verifiedBy===null&&row.sha256===null&&row.officialRequirements===null));
});
test("authorized exact fixture bytes yield scoped verified source but no publication",async()=>{
 const rows=await run();
 assert.equal(rows.length,1);assert.equal(rows[0].baselineSha256,digest);assert.deepEqual(rows[0].scope,review.scope);
 assert.deepEqual(selectVerifiedSources(policy,rows),rows);
 assert.equal(rows[0].officialRequirements,null);assert.equal(rows[0].publicationAllowed,false);
});
test("reject unauthorized, missing or corrupt archive and duplicate approval",async()=>{
 await assert.rejects(run({authorizeReview:async()=>false}),/not authorized/);
 await assert.rejects(run({readApprovedBytes:async()=>null}),/bytes required/);
 await assert.rejects(run({readApprovedBytes:async()=>new Uint8Array([1])}),/digest mismatch/);
 await assert.rejects(run({reviewRecords:[review,review]}),/approval evidence/);
});
test("reject mismatched authority, URL, region, date and country",async()=>{
 for(const patch of [{authorityId:"NERDC"},{url:review.url+"?other"},{region:"Nigeria"},
 {reviewedAt:"2099-01-01"},{scope:{...review.scope,country:"NG"}},
 {scope:{...review.scope,qualification:"ATC"}},{status:"pending"}]){
  await assert.rejects(run({reviewRecords:[{...review,...patch}]}));
 }
});
test("discovery and historical material cannot be admitted even with synthetic approval",async()=>{
 for(const row of candidateDocument.candidates.filter(row=>row.admissionRole!=="reviewable-document")){
  await assert.rejects(run({reviewRecords:[{...review,candidateId:row.id,authorityId:row.authorityId,region:row.region,url:row.url}]}),/approval evidence/);
 }
});
test("trusted loader delegates only approved records; rejects missing adapter",async()=>{
 const env={fixture:true};
 const loader=createAuthorizedSourceRegistryLoader({loadPolicy:async e=>{assert.equal(e,env);return policy;},
 loadCandidateDocument:async()=>candidateDocument,loadReviewRecords:async()=>[],
 authorizeReview:async()=>assert.fail(),readApprovedBytes:async()=>assert.fail()});
 assert.deepEqual(await loader(env),[]);
 assert.throws(()=>createAuthorizedSourceRegistryLoader({}),/Trusted review adapters/);
});
