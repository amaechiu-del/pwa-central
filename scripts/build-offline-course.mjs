import {readFile,mkdir,writeFile} from "node:fs/promises";
import {join,dirname,resolve} from "node:path";
import {webcrypto} from "node:crypto";
import {createVerifiedOfflineCourse} from "../src/verified-offline-course.js";
import {verifyReleaseInventory} from "../src/course-release.js";
if(process.argv.length!==4||process.argv[2]!=="--approved-public-assets")throw Error("Usage: node scripts/build-offline-course.mjs --approved-public-assets https://staging-origin");
const origin=process.argv[3];
const course=JSON.parse(await readFile(new URL("../content/atc-remedial-draft.json",import.meta.url),"utf8"));
const pkg=await createVerifiedOfflineCourse(course,{origin,name:"DomisLink ATC Training Preview"},{publicAssetsApproved:true,cryptoProvider:webcrypto,recoverablePractice:process.env.DOMISLINK_RECOVERABLE_PRACTICE==="1"});
if(!await verifyReleaseInventory(pkg,pkg.inventory,webcrypto))throw Error("Integrity failure");
const output=resolve("dist-offline-course");
await mkdir(output);
for(const [path,bytes] of Object.entries(pkg.files)){const target=join(output,path);await mkdir(dirname(target),{recursive:true});await writeFile(target,bytes,{flag:"wx"});}
await writeFile(join(output,"release-inventory.json"),JSON.stringify(pkg.inventory,null,2),{flag:"wx"});
console.log("Draft offline candidate:",output,pkg.inventory.releaseId);
