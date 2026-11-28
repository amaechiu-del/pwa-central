import test from 'node:test';
import assert from 'node:assert/strict';
import {openOfflineDatabase} from '../src/offline-storage.js';
function fixture(names=['outbox','metadata']){
 const request={};let closed=0,aborted=0;
 const db={objectStoreNames:{contains:n=>names.includes(n)},close:()=>closed++,createObjectStore:n=>names.push(n)};
 request.result=db;request.transaction={abort:()=>aborted++};
 return {request,db,factory:{open:()=>request},closed:()=>closed,aborted:()=>aborted};
}
test('blocked upgrade rejects and aborts late upgrade',async()=>{
 const f=fixture();const pending=openOfflineDatabase('test',{factory:f.factory});
 f.request.onblocked();await assert.rejects(pending,/blocked/);
 f.request.onupgradeneeded();assert.equal(f.aborted(),1);
 f.request.onsuccess();assert.equal(f.closed(),1);
});
test('version change closes existing connection',async()=>{
 const f=fixture();const pending=openOfflineDatabase('test',{factory:f.factory});
 f.request.onsuccess();assert.equal(await pending,f.db);f.db.onversionchange();assert.equal(f.closed(),1);
});
test('incomplete schema fails closed without deletion',async()=>{
 const f=fixture(['outbox']);const pending=openOfflineDatabase('test',{factory:f.factory});
 f.request.onsuccess();await assert.rejects(pending,/schema incomplete/);assert.equal(f.closed(),1);
});
test('initial upgrade creates required stores',async()=>{
 const f=fixture([]);const pending=openOfflineDatabase('test',{factory:f.factory});
 f.request.onupgradeneeded();f.request.onsuccess();assert.equal(await pending,f.db);
});
