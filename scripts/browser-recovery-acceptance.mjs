import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch();
try{
 const context=await browser.newContext(),page=await context.newPage();
 await page.goto("http://127.0.0.1:8788");
 const radio=page.locator("#practice fieldset").first().locator("input").first();
 await radio.waitFor();await radio.check();
 await page.waitForFunction(async()=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open("domislink-practice-attempts-v1",1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise((resolve,reject)=>{const r=db.transaction("attempts").objectStore("attempts").getAll();r.onsuccess=()=>resolve(r.result.some(a=>a.answers.length===1));r.onerror=()=>reject(r.error);});}finally{db.close();}});
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await context.setOffline(true);await page.reload();await radio.waitFor();assert.equal(await radio.isChecked(),true);
 await page.getByRole("button",{name:"Score practice"}).click();await page.locator("#result strong").waitFor();const score=await page.locator("#result strong").textContent();
 await page.reload();await page.locator("#result strong").waitFor();assert.equal(await page.locator("#result strong").textContent(),score);assert.equal(await radio.isDisabled(),true);
 await page.getByRole("button",{name:"Start new practice attempt"}).click();
 await page.waitForFunction(()=>{const input=document.querySelector("#practice input");return input&&!input.disabled&&!input.checked;});
 assert.equal(await page.locator("#result strong").count(),0);
 await page.waitForFunction(()=>document.querySelector('[aria-label="Practice history"]')?.textContent.includes("Scored attempts: 1"));
 const attempts=await page.evaluate(async()=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open("domislink-practice-attempts-v1",1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise((resolve,reject)=>{const r=db.transaction("attempts").objectStore("attempts").getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}});
 assert.equal(attempts.length,2);assert.equal(attempts.filter(a=>a.status==="submitted").length,1);assert.equal(attempts.filter(a=>a.status==="active").length,1);
 console.log("PASS: retake preserves previous attempt");
 console.log("PASS: persisted answer, offline recovery, persisted submission");
}finally{await browser.close();}
