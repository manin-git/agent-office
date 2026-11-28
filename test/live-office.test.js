import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAM} from '../src/state.js';
import {autoBindings,resolveBindings,sanitizeRows,roleHint} from '../src/orca.js';
import {LoungeState,ROAM_SPOTS,routeFor} from '../src/lounge-state.js';
test('unique named roles match automatically and unnamed terminals are clearly generic',()=>{
 const rows=sanitizeRows({agents:[{terminalId:'m',title:'Маркетолог',state:'working',agent:'codex'},{terminalId:'u',title:'random',state:'done',agent:'opencode'}]});
 const bindings=autoBindings(rows);const agents=resolveBindings(rows,bindings);
 assert.equal(agents.find(a=>a.id==='marketing').status,'working');
 const slot=agents.find(a=>a.slotOnly);assert.equal(slot.status,'idle');assert.match(slot.role,/^Агент /);
 assert.equal(agents.filter(a=>a.bound).length,2);
 assert.equal(roleHint('Director and marketing'),null);
});
test('manual bindings override auto and generic slots stay stable across reorder',()=>{
 const rows=sanitizeRows({agents:[{terminalId:'a',state:'working'},{terminalId:'b',state:'done'}]});
 const first=autoBindings(rows);assert.equal(autoBindings([...rows].reverse(),first).director.id,first.director.id);
 const next=autoBindings(rows,first,{marketing:{id:'a',sessionId:null}});assert.equal(next.marketing.id,'a');assert.equal(new Set(Object.values(next).map(b=>b.id)).size,2);
});
test('titles are session opt-in, bounded and rendered as text by UI',()=>{
 const input={agents:[{terminalId:'t',state:'working',title:'Директор',task:{title:'A'.repeat(300)}}]};
 assert.equal(sanitizeRows(input)[0].taskTitle,undefined);assert.equal(sanitizeRows(input)[0].hint,'director');
 assert.equal(sanitizeRows(input,[],true)[0].taskTitle.length,180);
});
test('autonomous idle behavior has reachable roaming destinations and returns immediately on work',()=>{
 const a={...TEAM[0],status:'idle'};assert.ok(ROAM_SPOTS.some(s=>routeFor(a,s)));
 const s=new LoungeState({autonomous:true,random:()=>.5});let state;const visited=new Set();
 for(let i=0;i<1800;i++){state=s.update([a],.1);const p=state.get(a.id);if(p.seatId)visited.add(p.seatId);}
 assert.ok(visited.size>=2);
 a.status='working';state=s.update([a],.1);assert.ok(!['game','coffee','chat','walk'].includes(state.get(a.id).activity));
 for(let i=0;i<500;i++)state=s.update([a],.1);
 assert.equal(state.get(a.id).activity,'desk');assert.equal(s.moves.size,0);
});
test('unknown agents never start simulated roaming',()=>{
 const s=new LoungeState({autonomous:true});const a={...TEAM[0],status:'unknown'};
 assert.equal(s.update([a],.1).get(a.id).activity,'desk');assert.equal(s.moves.size,0);
});
