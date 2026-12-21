import test from "node:test";
import assert from "node:assert/strict";
import {createLocalAcademyDraftPlan as plan} from "../src/local-academy-draft-plan.js";
const x={academy:"high-school",courseId:"jss1.math",authorityId:"NERDC",qualification:"JSS1",subject:"Mathematics",country:"NG"};
const a={id:"a",title:"Fraction",objectives:["Explain fractions"]},b={id:"b",title:"Ratio"};
test("original initial graph, provenance, deterministic request scope",()=>{
 const p=plan({...x,currentTopics:[a,b]});
 assert.equal(p.plan.jobs.length,10);assert.equal(p.generationRequests.length,10);
 assert.deepEqual(p,plan({...x,currentTopics:[b,a]}));
 assert.equal(p.syllabus.source.kind,"local-original-template");
 assert.equal(p.officialSourceVerified,false);assert.equal(p.publicationAllowed,false);
 assert.equal(p.instructorReviewRequired,false);
 for(const r of p.generationRequests){assert.equal(r.executionAuthorized,false);assert.equal(r.input.source.officialSourceVerified,false);assert.equal(r.officialRequirements,null);assert.equal(r.publicationAllowed,false);}
});
test("unchanged revisions and selective changes",()=>{
 assert.equal(plan({...x,previousTopics:[a,b],currentTopics:[b,a]}).generationRequests.length,0);
 const p=plan({...x,previousTopics:[a,b],currentTopics:[{...a,title:"Equivalent fractions"},b]});
 assert.equal(p.generationRequests.length,7);
 assert.ok(p.plan.jobs.filter(j=>["lesson","practiceQuestions","visualAids"].includes(j.kind)).every(j=>j.academyScope.topicIds[0]==="a"));
});
test("removal remains a review hold",()=>{
 const p=plan({...x,previousTopics:[a,b],currentTopics:[a]});
 assert.ok(p.plan.jobs.length);assert.ok(p.plan.jobs.every(j=>j.requiresRemovalReview));assert.equal(p.generationRequests.length,0);
});
test("review modes and academy scope validation",()=>{
 assert.equal(plan({...x,currentTopics:[a],reviewMode:"single"}).instructorReviewRequired,true);
 assert.equal(plan({...x,currentTopics:[a],reviewMode:"independent"}).generationRequests[0].reviewMode,"independent");
 assert.throws(()=>plan({...x,academy:"aviation-academy",currentTopics:[a]}));
 assert.throws(()=>plan({...x,currentTopics:[a,a]}));
 assert.throws(()=>plan({...x,currentTopics:[a],reviewMode:"publish"}));
});
