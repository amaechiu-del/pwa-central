import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync,spawn} from "node:child_process";
import {once} from "node:events";
test("local visual preview delivers actual modules, JSON and SVG with private cache policy",{timeout:15000},async()=>{
 const cwd=await mkdtemp(join(tmpdir(),"learning-visual-http-"));let child;
 try{
  execFileSync(process.execPath,[fileURLToPath(new URL("../scripts/build-learning-visual-preview.mjs",import.meta.url))],{cwd});
  child=spawn(process.execPath,[fileURLToPath(new URL("../src/course-preview-server.mjs",import.meta.url))],{cwd,
   env:{...process.env,DOMISLINK_PREVIEW_DIR:"dist-learning-visuals",DOMISLINK_PREVIEW_PORT:"0"},stdio:["ignore","pipe","pipe"]});
  const origin=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error("Preview startup timeout")),5000);
   child.stdout.once("data",b=>{clearTimeout(timer);const m=String(b).match(/http:\/\/127\.0\.0\.1:\d+/);if(m)resolve(m[0]);else reject(Error("Preview URL missing"));});
   child.once("error",e=>{clearTimeout(timer);reject(e);});
   child.once("exit",c=>{clearTimeout(timer);reject(Error("Preview exited "+c));});
  });
  const home=await fetch(origin);
  assert.match(await home.text(),/DomisLink Learning Lab/);assert.match(home.headers.get("cache-control"),/no-store/);
  assert.match(home.headers.get("content-security-policy"),/default-src 'self'/);
  const metadata=await (await fetch(origin+"/learning-visuals.json")).json();assert.equal(metadata.activities.length,10);
  for(const activity of metadata.activities){
   const r=await fetch(origin+"/visuals/"+activity.id+".svg");assert.equal(r.status,200);assert.match(r.headers.get("content-type"),/image\/svg/);assert.match(await r.text(),/<svg/);
  }
  assert.match((await fetch(origin+"/visual-lab-ui.js")).headers.get("content-type"),/javascript/);
  assert.equal((await fetch(origin+"/not-approved.js")).status,404);
 }finally{if(child&&child.exitCode===null&&child.signalCode===null){const exited=once(child,"exit");child.kill();await exited;}await rm(cwd,{recursive:true,force:true});}
});
