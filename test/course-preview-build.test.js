import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
test("build writes real preview assets without overwriting",async()=>{const cwd=await mkdtemp(join(tmpdir(),"deis-preview-"));try{const script=fileURLToPath(new URL("../scripts/build-course-preview.mjs",import.meta.url));execFileSync(process.execPath,[script],{cwd});const dir=join(cwd,"dist-course-preview");assert.match(await readFile(join(dir,"index.html"),"utf8"),/Draft training/);const inventory=JSON.parse(await readFile(join(dir,"release-inventory.json"),"utf8"));assert.ok(inventory.entries.some(e=>e.path==="icons/512.png"));assert.throws(()=>execFileSync(process.execPath,[script],{cwd,stdio:"pipe"}));}finally{await rm(cwd,{recursive:true,force:true});}});
