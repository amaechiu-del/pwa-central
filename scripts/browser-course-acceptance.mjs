import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext();
 const page=await context.newPage();
 const base="http://127.0.0.1:8788";
 await page.goto(base);
 await page.locator("#practice fieldset").last().waitFor();
 assert.equal(await page.locator("main > section[id^=lesson-]").count(),10);
 assert.equal(await page.locator("#practice fieldset").count(),20);
 const questions=await page.evaluate(async()=>await (await fetch("./questions.json")).json());
 async function score(){for(let i=0;i<questions.length;i++)await page.locator('input[name="q'+i+'"][value="'+questions[i].correctIndex+'"]').check();await page.getByRole("button",{name:"Score practice"}).click();assert.equal(await page.locator("#result strong").textContent(),"20 / 20");assert.equal(await page.locator("#result p").count(),20);}
 await score();
 const completion=page.getByRole("checkbox",{name:"Mark lesson complete"}).first();
 await completion.check();
 await page.getByRole("status").filter({hasText:"1 / 10 lessons completed"}).waitFor();
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await page.reload();
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await context.setOffline(true);
 await page.reload();
 await page.locator("#practice fieldset").last().waitFor();
 await score();
 await page.getByRole("status").filter({hasText:"1 / 10 lessons completed"}).waitFor();
 assert.equal(await completion.isChecked(),true);
 await completion.uncheck();
 await page.getByRole("status").filter({hasText:"0 / 10 lessons completed"}).waitFor();
 await page.reload();
 await page.getByRole("status").filter({hasText:"0 / 10 lessons completed"}).waitFor();
 assert.equal(await completion.isChecked(),false);
 console.log("PASS: Chromium lessons, practice scoring, service worker control, offline reload and offline scoring");
}finally{await browser.close();}
