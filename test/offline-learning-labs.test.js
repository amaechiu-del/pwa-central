import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createVerifiedOfflineCourse} from "../src/verified-offline-course.js";
import {verifyReleaseInventory} from "../src/course-release.js";
import {createCourseZip} from "../src/course-zip.js";
test("course embeds trusted labs in the offline inventory and ZIP",async()=>{
 const visualDocument=JSON.parse(await readFile(new URL("../content/learning-visual-drafts.json",import.meta.url),"utf8"));
 const course={moduleId:"draft-labs",publicationAllowed:false,lessons:[{id:"one",title:"Fractions",content:"Compare equal parts."}],questions:[{id:"q1",lessonId:"one",prompt:"One half equals?",options:["2/4","3/4"],correctIndex:0,explanation:"Equal proportions.",classification:"original-practice"}]};
 const pkg=await createVerifiedOfflineCourse(course,{origin:"https://example.invalid",name:"Draft labs"},{publicAssetsApproved:true,visualDocument});
 assert.match(pkg.files["index.html"],/labs\/index.html/);
 assert.match(pkg.files["labs/index.html"],/\.\.\/index.html/);
 assert.ok(pkg.offlineAssetInventory.entries.some(e=>e.path==="labs/learning-visuals.json"));
 assert.ok(pkg.offlineAssetInventory.entries.some(e=>e.path==="labs/visual-lab-ui.js"));
 assert.equal(await verifyReleaseInventory(pkg,pkg.inventory),true);
 assert.equal((await createCourseZip(pkg)).readUInt32LE(0),0x04034b50);
 assert.equal(pkg.publicationAllowed,false);
});
