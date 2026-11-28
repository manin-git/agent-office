import test from 'node:test';
import assert from 'node:assert/strict';
import {APPEARANCES,LIMIT,addBot,validateRoster,resolveRoster} from '../src/roster.js';
import {catalogFrom,botKey} from '../worker/catalog.mjs';
test('office starts empty, cap is seven and duplicates cannot be added',()=>{
 let r=[];assert.deepEqual(resolveRoster(r,[]),[]);
 for(let i=0;i<10;i++)r=addBot(r,'bot'+i,APPEARANCES[i%APPEARANCES.length].id);
 assert.equal(r.length,LIMIT);assert.equal(addBot(r,'bot0').length,LIMIT);
 assert.equal(new Set(r.map(x=>x.slot)).size,LIMIT);
});
test('avatar selection is independent of bot and persists slot after removal',()=>{
 let r=addBot(addBot([],'a','lime'),'b','cream');r=r.filter(x=>x.key!=='a');
 r=addBot(r,'c','cream');assert.equal(r.find(x=>x.key==='b').slot,1);assert.equal(r.find(x=>x.key==='c').slot,0);
 const a=resolveRoster(r,[{key:'b',name:'Custom bot',model:'codex',status:'working'}]);
 assert.equal(a[1].role,'Custom bot');assert.equal(a[1].appearance,'cream');assert.equal(a[1].status,'working');assert.equal(a[0].status,'unknown');
 assert.equal(resolveRoster(r,[],false).length,2);
});
test('invalid and duplicate persisted rows rejected',()=>{
 assert.deepEqual(validateRoster([{key:'x',slot:9,look:'lime'},{key:'x',slot:1,look:'fake'}]),[]);
 assert.equal(validateRoster([{key:'x',slot:0,look:'lime'},{key:'x',slot:1,look:'cream'},{key:'y',slot:0,look:'lime'}]).length,1);
});
test('catalog only exposes identity and verified live status, never prompt or credentials',()=>{
 const roster={bots:[{id:'a',name:'Ops',agent:'codex',token:'secret',specialty:'private'},{id:'b',name:'Sales',agent:'claude',paused:true},{id:'c',name:'Remote',server:{on:'s'}}]};
 const ps={worktrees:[{bot:'Ops',botHome:true,agents:[{state:'working',hasLivePty:true,taskTitle:'Build',prompt:'secret'}]}]};
 const rows=catalogFrom(roster,ps);assert.equal(rows[0].status,'working');assert.equal(rows[0].taskTitle,undefined);assert.equal(rows[0].token,undefined);
 assert.equal(rows[1].status,'waiting');assert.equal(rows[2].status,'unknown');assert.equal(catalogFrom(roster,ps,true)[0].taskTitle,'Build');
 assert.equal(catalogFrom(roster,null)[0].status,'unknown');assert.equal(rows[0].key,botKey('a'));
});
test('duplicate identity and ambiguous names never get a guessed status',()=>{
 const roster={bots:[{id:'a',name:'Same'},{id:'a',name:'Same'},{id:'b',name:'Shared'},{id:'c',name:'Shared'}]};
 const rows=catalogFrom(roster,{worktrees:[{bot:'Shared',agents:[{state:'working',address:'t'}]}]});
 assert.equal(rows.length,2);assert.ok(rows.every(x=>x.status==='unknown'));
});
