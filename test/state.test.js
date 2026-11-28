import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAM,mapAgents,normalizeStatus,demoAgents} from '../src/state.js';
import {readHost,sanitizeRows,resolveBindings} from '../src/orca.js';
test('seven unique roles',()=>assert.equal(new Set(TEAM.map(x=>x.id)).size,7));
test('unknown and unbound never become working',()=>{assert.equal(normalizeStatus('invented'),'unknown');assert.ok(mapAgents([{id:'director',status:'running'}]).every(x=>x.status==='unknown'));});
test('explicit matching only',()=>{assert.equal(mapAgents([{id:'abc',status:'running'}],{director:'abc'})[0].status,'working');assert.equal(mapAgents([{id:'abc',status:'running'},{id:'abc',status:'idle'}],{director:'abc'})[0].status,'unknown');});
test('demo separate',()=>assert.equal(demoAgents()[0].status,'working'));
test('host absent',async()=>assert.equal((await readHost(null)).mode,'unavailable'));
test('host reads only approved methods and never retains prompt titles',async()=>{
 const calls=[];const r=await readHost({has:()=>true,call:async(name,params)=>{calls.push([name,params]);return name==='workspace.readContext'?{workspaceId:'ws'}:{agents:[{terminalId:'term',sessionId:'s',state:'working',agent:'codex',title:'sensitive',task:{title:'sensitive'}}]};}});
 assert.deepEqual(calls.map(c=>c[0]),['workspace.readContext','agents.list','workspace.readContext']);
 assert.equal(r.mode,'host');assert.equal(r.workspaceId,'ws');
 assert.deepEqual(r.rows,[{id:'term',sessionId:'s',model:'codex',status:'working'}]);
 assert.equal(resolveBindings(r.rows,{director:{id:'term',sessionId:'s'}})[0].status,'working');
});
test('unrecognized state, duplicate terminal and changed session fail closed',()=>{
 const rows=sanitizeRows({agents:[{terminalId:'a',state:'unrecognized'},{terminalId:'b',state:'working'},{terminalId:'b',state:'done'}]});
 assert.equal(rows.length,1);assert.equal(rows[0].status,'unknown');
 assert.equal(resolveBindings([{id:'a',sessionId:'new',status:'working'}],{director:{id:'a',sessionId:'old'}})[0].status,'unknown');
 const same={id:'a',sessionId:'s'};assert.ok(resolveBindings([{...same,status:'working'}],{director:same,marketing:same}).every(a=>a.status==='unknown'));
});
test('focused workspace change invalidates in-flight snapshot',async()=>{
 let n=0;const r=await readHost({has:()=>true,call:async(name)=>name==='workspace.readContext'?{workspaceId:String(++n)}:{agents:[]}});
 assert.equal(r.mode,'unavailable');assert.equal(r.resetBindings,true);
});
test('denied or malformed response never produces live status',async()=>{
 const denied=await readHost({has:()=>false,call:()=>{throw Error('must not call')}});
 assert.equal(denied.mode,'unavailable');assert.ok(denied.agents.every(a=>a.status==='unknown'));
 const malformed=await readHost({has:()=>true,call:async(name)=>name==='workspace.readContext'?{workspaceId:'ws'}:{}});
 assert.equal(malformed.mode,'unavailable');
});
