import {readFile,mkdir,writeFile} from "node:fs/promises";
import {resolve,join,dirname} from "node:path";
import {createLearningVisualPackage} from "../src/learning-visual-package.mjs";
import {verifyReleaseInventory} from "../src/course-release.js";
const document=JSON.parse(await readFile(new URL("../content/learning-visual-drafts.json",import.meta.url),"utf8"));
const pkg=await createLearningVisualPackage(document);
if(!await verifyReleaseInventory(pkg,pkg.inventory))throw Error("Visual integrity failure");
const root=resolve("dist-learning-visuals");
await mkdir(root);
for(const [path,value] of Object.entries(pkg.files)){
 const destination=join(root,path);await mkdir(dirname(destination),{recursive:true});
 await writeFile(destination,value,{flag:"wx"});
}
await writeFile(join(root,"release-inventory.json"),JSON.stringify(pkg.inventory,null,2),{flag:"wx"});
console.log("Local instructor-review visual preview:",root);
