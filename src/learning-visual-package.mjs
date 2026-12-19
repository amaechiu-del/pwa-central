// Node build-time assembler for the existing PWA factory. No publication,
// install cache, deployment, or remote assets; Batch 6 can embed these files.
import {readFile} from "node:fs/promises";
import {createReleaseInventory} from "./course-release.js";
import {getLearningModel,runLearningModel} from "./learning-model-registry.js";
import {renderLearningGraphic} from "./learning-graphics.js";
const modules=["visual-lab-ui.js","learning-model-registry.js","learning-graphics.js","visual-aid-spec.js",
 "educational-svg.js","science-lab.js","science-models.js","atc-scenario.js","loading-radar.js"];
export async function createLearningVisualPackage(document){
 if(document?.reviewStatus!=="pending"||document.publicationAllowed!==false||
   !Array.isArray(document.drafts)||!document.drafts.length||document.drafts.length>20)throw Error("Invalid visual package");
 const files={},activities=[],ids=new Set();
 for(const draft of document.drafts){
   if(draft?.reviewStatus!=="pending"||draft.publicationAllowed!==false||
     !/^[a-f0-9]{64}$/.test(draft.source?.sha256??"")||typeof draft.source?.sourceId!=="string"||
     !Array.isArray(draft.aids)||!draft.aids.length||draft.aids.length>20)throw Error("Invalid review draft");
   for(const aid of draft.aids){
     const s=aid?.spec;
     if(!s||s.publicationAllowed!==false||s.reviewStatus!=="pending"||
       s.source?.sha256!==draft.source?.sha256||s.source?.sourceId!==draft.source?.sourceId||
       typeof s.objective!=="string"||!s.objective.trim()||s.objective.length>4000||
       typeof s.description!=="string"||!s.description.trim()||s.description.length>4000||
       typeof s.altText!=="string"||!s.altText.trim()||s.altText.length>4000||
       s.type!==getLearningModel(aid.modelId).type||s.lessonId!==draft.lessonId||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/.test(s.id)||ids.has(s.id))
       throw Error("Invalid or conflicting visual specification");
     ids.add(s.id);
     const computed=runLearningModel(aid.modelId,s.parameters),svg=renderLearningGraphic(aid.modelId,computed.values);
     if(svg!==aid.svg)throw Error("Visual rendering mismatch");
     files["visuals/"+s.id+".svg"]=svg;
     activities.push({id:s.id,modelId:aid.modelId,objective:s.objective,description:s.description,
       parameters:computed.values,source:{...s.source},publicationAllowed:false});
   }
 }
 if(activities.length>100)throw Error("Visual activity limit exceeded");
 files["index.html"]=await readFile(new URL("visual-lab-preview.html",import.meta.url),"utf8");
 files["lab.css"]=await readFile(new URL("visual-lab-preview.css",import.meta.url),"utf8");
 for(const name of modules)files[name]=await readFile(new URL(name,import.meta.url),"utf8");
 files["learning-visuals.json"]=JSON.stringify({schemaVersion:1,reviewStatus:"pending",publicationAllowed:false,activities},null,2);
 const pkg={schemaVersion:1,publicationAllowed:false,files};
 return {...pkg,inventory:await createReleaseInventory(pkg)};
}
