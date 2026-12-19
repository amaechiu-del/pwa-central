import {chromium} from "playwright";
import assert from "node:assert/strict";
import {spawn,execFileSync} from "node:child_process";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {once} from "node:events";
const cwd=await mkdtemp(join(tmpdir(),"deis-visual-"));
let server,browser;
try{
 execFileSync(process.execPath,[fileURLToPath(new URL("./build-learning-visual-preview.mjs",import.meta.url))],{cwd});
 server=spawn(process.execPath,[fileURLToPath(new URL("../src/course-preview-server.mjs",import.meta.url))],{
   cwd,env:{...process.env,DOMISLINK_PREVIEW_DIR:"dist-learning-visuals",DOMISLINK_PREVIEW_PORT:"0"},stdio:["ignore","pipe","pipe"]});
 const base=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error("Preview startup timeout")),5000);
   server.stdout.once("data",b=>{clearTimeout(timer);const m=String(b).match(/http:\/\/127\.0\.0\.1:\d+/);if(m)resolve(m[0]);else reject(Error("Preview origin missing"));});
   server.once("error",e=>{clearTimeout(timer);reject(e);});
   server.once("exit",code=>{clearTimeout(timer);reject(Error("Preview exited "+code));});
 });
 const options={headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{})};
 browser=await chromium.launch(options);
 const page=await browser.newPage({viewport:{width:1100,height:850}});
 const errors=[],foreign=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.on("request",r=>{if(!r.url().startsWith(base+"/"))foreign.push(r.url());});
 const response=await page.goto(base);assert.match(response.headers()["cache-control"],/no-store/);
 await page.getByText("10 activities available").waitFor();
 assert.equal(await page.locator("#lab-picker option").count(),10);
 assert.equal(await page.locator("#graphic svg").count(),1);
 await page.getByLabel("Numerator",{exact:true}).fill("2");
 assert.match(await page.locator("#results").innerText(),/2\/2/);
 await page.getByLabel("Numerator",{exact:true}).fill("4");
 await page.getByRole("alert").waitFor();
 await page.getByRole("button",{name:"Reset"}).click();assert.equal(await page.getByRole("alert").count(),0);
 const select=title=>page.getByLabel("Choose a learning activity").selectOption({label:title});
 await select("Compare fractions on a number line");assert.equal(await page.locator("#graphic svg").count(),1);
 await select("Fraction of a quantity");await page.getByLabel("Selected groups").fill("2");
 assert.match(await page.locator("#results").innerText(),/Selected counters\s+6/);
 await select("Ball trajectory in a virtual laboratory");
 await page.getByRole("button",{name:"Play",exact:true}).click();
 await page.waitForFunction(()=>Number(document.getElementById("progress").value)>15);
 await page.getByRole("button",{name:"Pause",exact:true}).click();
 const stopped=await page.locator("#progress").inputValue();
 await page.waitForTimeout(120);assert.equal(await page.locator("#progress").inputValue(),stopped);
 await select("Ideal resistor model");
 await page.getByLabel("Model voltage (V)").fill("12");await page.getByLabel("Model resistance (Ω)").fill("6");
 assert.match(await page.locator("#results").innerText(),/Current\s+2 A/);
 await select("Monohybrid inheritance");await page.getByLabel("First parent").selectOption("aa");
 assert.match(await page.locator("#results").innerText(),/Aa\s+50 %/);
 await select("Synthetic flight progress");const before=await page.locator("#results").innerText();
 await page.getByLabel("Simulated elapsed time (s)").fill("60");assert.notEqual(await page.locator("#results").innerText(),before);
 const asset=await page.request.get(base+"/visuals/progress-sim.svg");assert.equal(asset.status(),200);
 assert.match(asset.headers()["content-type"],/image\/svg/);
 if(process.env.DEIS_VISUAL_SCREENSHOT)await page.screenshot({path:process.env.DEIS_VISUAL_SCREENSHOT,fullPage:true});
 await page.setViewportSize({width:360,height:740});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);assert.deepEqual(foreign,[]);
 console.log("PASS: 10 activities, fraction controls, invalid reset, animation pause, science and synthetic aviation models, mobile layout, local-only assets");
}finally{
 await browser?.close();
 if(server&&server.exitCode===null&&server.signalCode===null){const exited=once(server,"exit");server.kill();await exited;}
 await rm(cwd,{recursive:true,force:true});
}
