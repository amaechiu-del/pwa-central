import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {listLearningModels,getLearningModel,runLearningModel} from "../src/learning-model-registry.js";
import {renderLearningGraphic} from "../src/learning-graphics.js";
import {createLearningVisualDraft,createVisualBuilderExecutor} from "../src/learning-visual-draft.js";
import {createLearningVisualPackage} from "../src/learning-visual-package.mjs";
import {verifyReleaseInventory} from "../src/course-release.js";

const doc=JSON.parse(readFileSync(new URL("../content/learning-visual-drafts.json",import.meta.url),"utf8"));
const lesson=JSON.parse(readFileSync(new URL("../content/jss1-fractions-draft.json",import.meta.url),"utf8")).drafts.lesson;
const visuals=[{id:"frac",modelId:"equivalent-fractions",objective:lesson.objectives[1],
 description:"Compare equal bars",altText:"Same shaded length",parameters:{numerator:2,denominator:3,scale:2}}];

test("ten model registrations produce safe accessible draft diagrams",()=>{
 const models=listLearningModels();assert.equal(models.length,10);
 for(const model of models){
   const r=runLearningModel(model.id),svg=renderLearningGraphic(model.id);
   assert.ok(r.metrics.length);assert.equal(r.publicationAllowed,false);
   assert.match(svg,/^<svg xmlns=/);assert.match(svg,/<title>/);assert.match(svg,/<desc>/);
   assert.doesNotMatch(svg,/<script|<foreignObject| href=| onload=/i);
 }
 const clone=getLearningModel("ohm-law");clone.controls[0].max=1000;
 assert.throws(()=>runLearningModel("ohm-law",{voltage:1000}));
});
test("fraction controls are exact and reject inconsistent or injected inputs",()=>{
 const r=runLearningModel("equivalent-fractions",{numerator:3,denominator:5,scale:3});
 assert.equal(r.graphic.bars[1].segments.filter(x=>x.shaded).length,9);
 assert.equal(r.metrics[1].value,"9/15");
 assert.equal(runLearningModel("fraction-number-line",{a:1,b:2,c:2,d:4}).metrics[0].value,"1/2 = 2/4");
 assert.equal(runLearningModel("fraction-quantity",{groups:5,perGroup:4,selected:3}).metrics[1].value,"12");
 assert.throws(()=>runLearningModel("equivalent-fractions",{numerator:4,denominator:3}));
 assert.throws(()=>runLearningModel("wave",{code:"alert(1)"}));
 assert.throws(()=>runLearningModel("ohm-law",{voltage:"<script>"}));
 assert.throws(()=>runLearningModel("wave",{amplitude:0.123}));
 assert.throws(()=>renderLearningGraphic("wave",{},2));
});
test("scientific models retain exact known results and animation changes marker",()=>{
 assert.equal(runLearningModel("ohm-law",{voltage:12,resistance:6}).metrics[0].value,"2");
 assert.equal(runLearningModel("uniform-motion").metrics[1].value,"100");
 assert.equal(runLearningModel("genetics").metrics[1].value,"50");
 assert.equal(runLearningModel("refraction",{incidentDegrees:60,n1:1.5,n2:1}).metrics[0].value,"Total internal reflection");
 assert.notEqual(renderLearningGraphic("projectile",{},0),renderLearningGraphic("projectile",{},0.6));
 assert.notEqual(renderLearningGraphic("flight-progress",{elapsedSeconds:0}),renderLearningGraphic("flight-progress",{elapsedSeconds:60}));
 assert.doesNotMatch(renderLearningGraphic("wave",{amplitude:0}),/NaN|Infinity/);
});
test("visual draft retains source, exact objective and review boundary",()=>{
 const draft=createLearningVisualDraft({lesson,artifactId:"visual-job",revision:lesson.revision,visuals});
 assert.equal(draft.reviewStatus,"pending");assert.deepEqual(draft.source,lesson.source);
 assert.equal(draft.aids[0].spec.objective,lesson.objectives[1]);
 assert.throws(()=>createLearningVisualDraft({lesson,artifactId:"visual-job",revision:"incorrect",visuals}));
 assert.throws(()=>createLearningVisualDraft({lesson,artifactId:"visual-job",revision:lesson.revision,visuals:[{...visuals[0],svg:"<script/>"}]}));
 assert.throws(()=>createLearningVisualDraft({lesson,artifactId:"visual-job",revision:lesson.revision,visuals:[{...visuals[0],objective:"Unrelated"}]}));
});
test("visual executor enforces direct authorized lesson dependency and source scope",async()=>{
 const exec=createVisualBuilderExecutor({loadVisualRequest:async()=>({lesson,visuals})});
 const job={kind:"visualAids",artifactId:"visual-job",sourceId:lesson.source.sourceId,targetVersion:lesson.revision,
  executionAuthorized:true,publicationAllowed:false,dependsOn:[JSON.stringify([lesson.source.sourceId,lesson.revision,lesson.artifactId])]};
 assert.equal((await exec(job)).aids.length,1);
 await assert.rejects(exec({...job,dependsOn:[]}),/scope mismatch/);
 await assert.rejects(exec({...job,executionAuthorized:false}),/not authorized/);
 await assert.rejects(exec({...job,requiresRemovalReview:true}),/not authorized/);
});
test("visual package local assets are hashed; rejects altered SVG and paths",async()=>{
 const pkg=await createLearningVisualPackage(doc);
 assert.ok(await verifyReleaseInventory(pkg,pkg.inventory));
 assert.equal(Object.keys(pkg.files).filter(p=>p.endsWith(".svg")).length,10);
 assert.equal(JSON.parse(pkg.files["learning-visuals.json"]).activities.length,10);
 const changed=structuredClone(doc);changed.drafts[0].aids[0].svg+="<script/>";
 await assert.rejects(createLearningVisualPackage(changed),/rendering mismatch/);
 const unsafe=structuredClone(doc);unsafe.drafts[0].aids[0].spec.id="../unsafe";
 await assert.rejects(createLearningVisualPackage(unsafe));
});
test("checked-in diagrams are regenerated exactly from original scoped briefs",()=>{
 const r=spawnSync(process.execPath,["scripts/generate-learning-visuals.mjs"],{cwd:new URL("../",import.meta.url),encoding:"utf8"});
 assert.equal(r.status,0,r.stderr);
 assert.equal(r.stdout,readFileSync(new URL("../content/learning-visual-drafts.json",import.meta.url),"utf8"));
 assert.equal(doc.drafts[1].source.sha256,createHash("sha256").update(readFileSync(new URL("../content/learning-labs-authoring-brief.json",import.meta.url))).digest("hex"));
});
