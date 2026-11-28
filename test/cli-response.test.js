import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeResponse,diagnostic} from '../worker/response.mjs';
test('normal and bare catalog responses are parsed',()=>{
 const result={bots:[{id:'b'}]};
 assert.deepEqual(decodeResponse(JSON.stringify({ok:true,result}),null,'catalog'),result);
 assert.deepEqual(decodeResponse(JSON.stringify(result),null,'catalog'),result);
});
test('RPC error on nonzero exit remains diagnosable without exposing raw message',()=>{
 assert.throws(()=>decodeResponse(JSON.stringify({ok:false,error:{code:'runtime_unavailable',message:'token or path'}}),{code:1},'catalog'),e=>e.code==='runtime_unavailable'&&!e.message.includes('token'));
});
test('missing JSON and timeout use bounded error codes',()=>{
 assert.throws(()=>decodeResponse('',{killed:true},'catalog'),e=>e.code==='timeout');
 assert.throws(()=>decodeResponse('no JSON',{code:1},'catalog'),e=>e.code==='cli_exit');
 assert.equal(diagnostic({code:'secret with spaces'}),'unknown_error');
});
test('malformed roster or wrong status shape rejected',()=>{
 assert.throws(()=>decodeResponse('{"ok":true,"result":{}}',null,'catalog'),e=>e.code==='invalid_shape');
 assert.throws(()=>decodeResponse('{"bots":[]}',null,'status'),e=>e.code==='invalid_shape');
});
