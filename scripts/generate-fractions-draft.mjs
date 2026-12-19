// Reproducible local draft, no network, paid provider, or publication.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createSyllabusDraft} from "../src/syllabus-draft.js";
import {createEducationalDraftRequest,runEducationalGeneration} from "../src/educational-generation.js";
import {generateJss1FractionsDraft} from "../src/fractions-draft-generator.js";
const sourcePath="content/jss1-fractions-authoring-brief.json";
const bytes=await readFile(new URL("../"+sourcePath,import.meta.url));
const brief=JSON.parse(bytes.toString("utf8"));
const sha256=createHash("sha256").update(bytes).digest("hex");
const source={sourceId:brief.sourceId,sha256,path:sourcePath,sourceType:brief.sourceType,
 authorityVerified:false,officialSourceUrl:null,publicationAllowed:false};
const syllabus=createSyllabusDraft({status:"extracted",source,content:{topics:brief.topics}},
 {authorityId:brief.authorityId,country:brief.country,qualification:brief.qualification,subject:brief.subject,version:sha256});
const drafts={},requests={};
for(const [kind,artifactId] of [["lesson","fractions-lesson"],["practiceQuestions","fractions-practice"],["mockExam","fractions-mock"]]){
 const request=createEducationalDraftRequest({
  packet:{kind,artifactId,revision:sha256,status:"ready",publicationAllowed:false},
  syllabus,instructionVersion:brief.instructionVersion,topicIds:["fractions"],
  language:brief.language,questionCount:brief.questionCount,
  ...(kind==="mockExam"?{examSettings:{durationMinutes:30,passPercent:null}}:{})
 });
 requests[kind]=request;
 drafts[kind]=await runEducationalGeneration({request,generate:generateJss1FractionsDraft});
}
process.stdout.write(JSON.stringify({schemaVersion:1,standard:"DEIS",generator:"local-original-fractions-v1",
 source,syllabus,requests,drafts,officialAlignmentVerified:false,reviewStatus:"pending",publicationAllowed:false},null,2)+"\n");
