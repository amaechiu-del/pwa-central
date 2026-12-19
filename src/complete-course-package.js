import {createCourseIcons} from "./course-icons.js";
import {createPracticePackage} from "./course-practice-package.js";
import {createReleaseInventory} from "./course-release.js";
export async function createCompleteCoursePackage(course,options,cryptoProvider=globalThis.crypto){
 const scope=options.scope??"/";
 const icons=[192,512].map(size=>({src:scope+"icons/"+size+".png",sizes:size+"x"+size,type:"image/png",purpose:"any maskable"}));
 const p=createPracticePackage(course,{...options,icons});
 Object.assign(p.files,createCourseIcons());
 return {...p,inventory:await createReleaseInventory(p,cryptoProvider)};
}
