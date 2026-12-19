import {readFile,mkdir,writeFile} from "node:fs/promises";
import {join,dirname,resolve} from "node:path";
import {webcrypto} from "node:crypto";
import {createCompleteCoursePackage} from "../src/complete-course-package.js";
import {verifyReleaseInventory} from "../src/course-release.js";
const course=JSON.parse(await readFile(new URL("../content/atc-remedial-draft.json",import.meta.url),"utf8"));
const pkg=await createCompleteCoursePackage(course,{origin:"https://example.invalid",name:"DomisLink ATC Training Preview"},webcrypto);
if(!await verifyReleaseInventory(pkg,pkg.inventory,webcrypto))throw Error("Release integrity failure");
const output=resolve("dist-course-preview");
await mkdir(output,{recursive:false});
for(const [path,bytes] of Object.entries(pkg.files)){const target=join(output,path);await mkdir(dirname(target),{recursive:true});await writeFile(target,bytes,{flag:"wx"});}
await writeFile(join(output,"release-inventory.json"),JSON.stringify(pkg.inventory,null,2),{flag:"wx"});
console.log("Draft preview generated:",output,pkg.inventory.releaseId);
