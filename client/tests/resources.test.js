import test from 'node:test';import assert from 'node:assert/strict';import {safeResourceUrl,readResources,searchResources} from '../src/utils/resources.js';
const row={id:'a',title:'SQL joins',subject:'Database',url:'https://example.org/sql',notes:'Practice queries'};
test('resource URL allows HTTP(S) only and rejects embedded credentials',()=>{assert.equal(safeResourceUrl('https://example.org'),'https://example.org/');for(const u of ['javascript:alert(1)','data:text/html,test','file:///tmp/a','https://u:p@example.org','not a URL'])assert.equal(safeResourceUrl(u),null);});
test('resource storage filters unsafe and duplicate items',()=>{assert.deepEqual(readResources({getItem:()=>JSON.stringify([row,row,{...row,id:'b',url:'javascript:alert(1)'}])},'x'),[row]);});
test('resource search matches all words case-insensitively',()=>{assert.deepEqual(searchResources([row],'DATABASE queries'),[row]);assert.deepEqual(searchResources([row],'math'),[]);});
