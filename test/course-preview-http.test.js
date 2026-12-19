import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync,spawn} from "node:child_process";
import {once} from "node:events";
test("generated offline course HTTP acceptance", {timeout:30000},async()=>{
 const cwd=await mkdtemp(join(tmpdir(),"course-http-"));let child;
 try{
 const build=fileURLToPath(new URL("../scripts/build-offline-course.mjs",import.meta.url));
 execFileSync(process.execPath,[build,"--approved-public-assets","https://example.invalid"],{cwd});
 child=spawn(process.execPath,[fileURLToPath(new URL("../src/course-preview-server.mjs",import.meta.url))],{cwd,stdio:["ignore","pipe","pipe"]});
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Preview startup timeout")),5000);child.stdout.once("data",()=>{clearTimeout(timer);resolve();});child.once("error",e=>{clearTimeout(timer);reject(e);});child.once("exit",code=>{clearTimeout(timer);reject(Error("Preview exited "+code));});});
 const base="http://127.0.0.1:8788";
 const home=await fetch(base);assert.equal(home.status,200);assert.match(await home.text(),/lesson-9/);
 const course=await (await fetch(base+"/course.json")).json();assert.equal(course.lessons.length,10);
 const questions=await (await fetch(base+"/questions.json")).json();assert.equal(questions.length,20);assert.ok(questions.every(q=>q.explanation));
 const manifest=await (await fetch(base+"/manifest.webmanifest")).json();assert.equal(manifest.icons.length,2);
 for(const size of [192,512]){const r=await fetch(base+"/icons/"+size+".png");assert.equal(r.status,200);const b=Buffer.from(await r.arrayBuffer());assert.equal(b.readUInt32BE(16),size);assert.equal(b.readUInt32BE(20),size);}
 for(const path of ["/practice.js","/offline.js","/service-worker.js"]){const r=await fetch(base+path);assert.equal(r.status,200);assert.match(r.headers.get("cache-control"),/public/);}
 assert.equal((await fetch(base+"/api/private")).status,404);
 }finally{if(child&&child.exitCode===null&&child.signalCode===null){const exited=once(child,"exit");child.kill();await exited;}await rm(cwd,{recursive:true,force:true});}
});
