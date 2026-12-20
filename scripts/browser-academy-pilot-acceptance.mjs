import {chromium} from "playwright";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {once} from "node:events";
import {createAcademyPilotPackages} from "../src/academy-pilot-packages.mjs";
import {verifyReleaseInventory} from "../src/course-release.js";

const load=async name=>JSON.parse(await readFile(new URL("../content/"+name+".json",import.meta.url),"utf8"));
const packages=await createAcademyPilotPackages(await load("jss1-fractions-draft"),await load("atc-remedial-draft"),await load("learning-visual-drafts"),{origin:"https://example.invalid",publicAssetsApproved:true});
const assets=new Map();
for(const [key,p] of Object.entries(packages)){
 assert.ok(await verifyReleaseInventory(p,p.inventory));
 const scope="/courses/"+key+"/";
 for(const [name,data] of Object.entries(p.files))assets.set(scope+name,data);
 assets.set(scope,p.files["index.html"]);
}
const types={html:"text/html; charset=utf-8",js:"text/javascript",json:"application/json",css:"text/css",webmanifest:"application/manifest+json",png:"image/png",svg:"image/svg+xml"};
// Loopback only, fixture content only: never deploy this test origin.
const server=createServer((req,res)=>{
 if(req.method!=="GET"||!assets.has(req.url)){res.writeHead(404,{"Cache-Control":"no-store"});res.end();return;}
 const ext=req.url.endsWith("/")?"html":req.url.split(".").pop();
 res.writeHead(200,{"Content-Type":types[ext]??"application/octet-stream","Cache-Control":"public, max-age=0","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});
 res.end(assets.get(req.url));
});
server.listen(0,"127.0.0.1");await once(server,"listening");
const base="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();
 page.setDefaultTimeout(20000);
 const errors=[],foreign=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.on("request",r=>{if(!r.url().startsWith(base+"/"))foreign.push(r.url());});
 for(const [key,p] of Object.entries(packages)){
  const scope="/courses/"+key+"/", bank=JSON.parse(p.files["questions.json"]), course=JSON.parse(p.files["course.json"]), labs=JSON.parse(p.files["labs/learning-visuals.json"]);
  const manifest=JSON.parse(p.files["manifest.webmanifest"]);
  await page.goto(base+scope);
  await page.getByRole("button",{name:"Score practice",exact:true}).waitFor();
  assert.equal(await page.locator("#practice fieldset").count(),bank.length);
  assert.equal(await page.locator('main > section[id^="lesson-"]').count(),course.lessons.length);
  assert.equal(await page.locator("#result strong").count(),0,"new course must have no submitted score");
  const search=page.getByRole("searchbox",{name:"Search lessons"});
  await search.fill(course.lessons[0].title);
  const result=search.locator("xpath=../..").locator('a[href="#lesson-0"]');
  await result.waitFor();await result.click();assert.equal(new URL(page.url()).hash,"#lesson-0");
  assert.equal(await page.locator("#lesson-0").count(),1);
  for(const icon of manifest.icons){const response=await page.request.get(base+icon.src);assert.equal(response.status(),200);assert.match(response.headers()["content-type"],/image\/png/);}
  const manifestResponse=await page.request.get(base+scope+"manifest.webmanifest");
  assert.equal((await manifestResponse.json()).scope,scope);
  await page.evaluate(async()=>{await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error("Service worker timeout")),30000))]);});
  await page.goto(base+scope);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button",{name:"Score practice",exact:true}).waitFor();
  for(let i=0;i<bank.length;i++)await page.locator("#practice fieldset").nth(i).locator('input[value="'+bank[i].correctIndex+'"]').check();
  await page.getByRole("button",{name:"Score practice",exact:true}).click();
  await page.locator("#result strong").waitFor();
  assert.equal(await page.locator("#result strong").innerText(),bank.length+" / "+bank.length);
  assert.equal(await page.locator("#result p").count(),bank.length);
  await page.reload();await page.locator("#result strong").waitFor();
  assert.equal(await page.locator("#result strong").innerText(),bank.length+" / "+bank.length);
  await page.getByRole("link",{name:"Open learning activities"}).click();
  await page.getByText(labs.activities.length+" activities available").waitFor();
  assert.equal(await page.locator("#graphic svg").count(),1);
  assert.equal(await page.locator("#lab-picker option").count(),labs.activities.length);
  if(key==="atc-remedial"){
   const before=await page.locator("#results").innerText();
   await page.getByLabel("Simulated elapsed time (s)").fill("60");
   assert.notEqual(await page.locator("#results").innerText(),before);
  }
  assert.equal(await page.evaluate(async()=>{try{await fetch("/api/student/progress");return true;}catch{return false;}}),false,"private API must not be available offline");
  await context.setOffline(false);
  console.log("PASS:",key,course.lessons.length+" lessons",bank.length+" questions",labs.activities.length+" activities, isolated offline scoring and recovery");
 }
 assert.deepEqual(errors,[]);assert.deepEqual(foreign,[]);
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
