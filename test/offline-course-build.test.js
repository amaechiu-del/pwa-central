import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
test("offline build requires approval and emits worker",async()=>{const cwd=await mkdtemp(join(tmpdir(),"offline-course-"));try{const script=fileURLToPath(new URL("../scripts/build-offline-course.mjs",import.meta.url));assert.throws(()=>execFileSync(process.execPath,[script],{cwd,stdio:"pipe"}));execFileSync(process.execPath,[script,"--approved-public-assets","https://example.invalid"],{cwd});const dir=join(cwd,"dist-offline-course");assert.match(await readFile(join(dir,"service-worker.js"),"utf8"),/Asset integrity failure/);const i=JSON.parse(await readFile(join(dir,"release-inventory.json"),"utf8"));assert.ok(i.entries.some(e=>e.path==="service-worker.js"));assert.equal(i.publicationAllowed,false);}finally{await rm(cwd,{recursive:true,force:true});}});
