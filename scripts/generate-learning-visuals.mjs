import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createLearningVisualDraft} from "../src/learning-visual-draft.js";
const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
const fractions=JSON.parse(await readFile(new URL("../content/jss1-fractions-draft.json",import.meta.url),"utf8"));
const fractionsBrief=await readFile(new URL("../content/jss1-fractions-authoring-brief.json",import.meta.url));
if(digest(fractionsBrief)!==fractions.source.sha256)throw Error("Fractions source changed; regenerate lesson first");
const lesson=fractions.drafts.lesson;
const models=["equivalent-fractions","fraction-number-line","fraction-quantity"];
const objectives=[1,2,4];
const visualDraft=createLearningVisualDraft({lesson,artifactId:"fractions-visuals",revision:lesson.revision,
 visuals:lesson.visualAids.map((v,i)=>({id:models[i],modelId:models[i],objective:lesson.objectives[objectives[i]],description:v.prompt,altText:v.altText}))});
const sourcePath="content/learning-labs-authoring-brief.json";
const bytes=await readFile(new URL("../"+sourcePath,import.meta.url));
const brief=JSON.parse(bytes.toString("utf8"));
const source={sourceId:brief.sourceId,sha256:digest(bytes),path:sourcePath,sourceType:brief.sourceType,
 authorityVerified:false,officialSourceUrl:null,publicationAllowed:false};
const labs=createLearningVisualDraft({
 lesson:{artifactId:"original-learning-labs",revision:source.sha256,source,objectives:brief.labs.map(l=>l.objective),
  reviewStatus:"pending",publicationAllowed:false},
 artifactId:"learning-labs-visuals",revision:source.sha256,visuals:brief.labs
});
process.stdout.write(JSON.stringify({schemaVersion:1,standard:"DEIS",drafts:[visualDraft,labs],
 officialAlignmentVerified:false,reviewStatus:"pending",publicationAllowed:false},null,2)+"\n");
