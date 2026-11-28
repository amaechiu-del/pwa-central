import test from 'node:test';
import assert from 'node:assert/strict';
import {localDatabaseName,openLocalEngine} from '../src/local-engine.js';
test('application and partition namespaces do not collide',()=>{
 assert.notEqual(localDatabaseName('church','public'),localDatabaseName('business','public'));
 assert.notEqual(localDatabaseName('a-b','c'),localDatabaseName('a','b-c'));
 for(const value of ['','../x','a:b','UPPER',null])assert.throws(()=>localDatabaseName(value,'public'));
});
test('private data policy fails before database access',async()=>{await assert.rejects(openLocalEngine({application:'church',partition:'public',privateRecords:true}),/not authorized/)});
test('unsupported browser fails explicitly',async()=>{if(typeof indexedDB==='undefined')await assert.rejects(openLocalEngine({application:'church',partition:'public'}),/IndexedDB unavailable/)});
