import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAM} from '../src/state.js';
import {OBSTACLES,segmentClear,findPath} from '../src/navigation.js';
import {LOUNGE_SEATS,routeFor,LoungeState,socialPairs,activityText} from '../src/lounge-state.js';
test('all 42 lounge paths avoid expanded static obstacles outside seat access',()=>{for(const a of TEAM)for(const b of LOUNGE_SEATS){const path=routeFor(a,b);assert.ok(path&&path.length>=4,a.id+' '+b.id);assert.deepEqual(path[0],[a.seat[0],a.seat[1]+1.08]);assert.deepEqual(path.at(-1),[b.x,b.z]);for(let i=2;i<path.length-1;i++)assert.ok(segmentClear(path[i-1],path[i],OBSTACLES),a.id+' '+b.id+' segment '+i);}});
test('unreachable goal returns null',()=>assert.equal(findPath([0,0],[0,0],[{id:'wall',minX:-10,maxX:10,minZ:-9,maxZ:17}]),null));
test('social links represent only adjacent occupied seats',()=>{const s=new LoungeState(),agents=TEAM.map(a=>({...a,status:'idle'}));let states;for(let i=0;i<500;i++)states=s.update(agents,.1);const pairs=socialPairs(states);assert.equal(pairs.length,3);assert.equal(pairs.filter(p=>p.kind==='game').length,1);assert.equal(pairs.filter(p=>p.kind==='coffee').length,2);});
test('returning label does not indicate actual execution',()=>assert.equal(activityText({activity:'walking',walking:true,returning:true}),'Возвращается к работе'));
