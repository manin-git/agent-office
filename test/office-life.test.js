import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAM,DIRECTOR_GLASS,FRIDGE_POSITION,FRIDGE_ACCESS} from '../src/state.js';
import {studyTopics} from '../src/activity-profiles.js';
import {FOOD_SEATS,FRIDGE_SPOT,ROAM_SPOTS,LOUNGE_SEATS,routeFor,mealRoute,LoungeState} from '../src/lounge-state.js';
import {OBSTACLES,segmentClear} from '../src/navigation.js';
import {addBot,resolveRoster} from '../src/roster.js';
test('all 28 meal routes visit the fridge and avoid furniture outside seat access',()=>{
 for(const a of TEAM)for(const seat of FOOD_SEATS){
  const m=mealRoute(a,seat);assert.ok(m,a.id+' '+seat.id);assert.ok(m.path.some(p=>p[0]===FRIDGE_SPOT.x&&p[1]===FRIDGE_SPOT.z));assert.deepEqual(m.path.at(-1),[seat.x,seat.z]);
  for(const p of [m.path,m.returnPath])for(let i=2;i<p.length-1;i++)assert.ok(segmentClear(p[i-1],p[i],OBSTACLES));
 }
});
test('roles use their real catalog name rather than physical desk ID',()=>{
 assert.ok(studyTopics('Дизайнер-разработчик').includes('Изучает референсы'));
 assert.ok(studyTopics('Разработчик').includes('Анализирует код'));
 const roster=addBot(addBot([],'x','lime'),'d','cream');const agents=resolveRoster(roster,[{key:'x',name:'Разработчик',status:'idle'},{key:'d',name:'Директор',status:'idle'}]);
 assert.equal(agents[1].id,'director');assert.equal(agents[1].appearance,'cream');assert.equal(agents[1].slot,1);
 assert.notEqual(agents[0].id,'director');
});
test('idle study remains visual, real work preempts it, unknown never simulates',()=>{
 const a={...TEAM[0],status:'idle'};const s=new LoungeState({autonomous:true,deskFocus:true,random:()=>.5});
 let p=s.update([a],.1).get(a.id);assert.equal(p.activity,'study');assert.equal(a.status,'idle');
 a.status='working';p=s.update([a],.1).get(a.id);assert.equal(p.activity,'desk');
 a.status='unknown';assert.equal(s.update([a],.1).get(a.id).activity,'desk');
});
test('seeded office visits dining, phone, game and study without double booking seats',()=>{
 let seed=42;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const s=new LoungeState({autonomous:true,deskFocus:true,random}),agents=TEAM.map(a=>({...a,status:'idle'}));const count={};
 for(let i=0;i<18000;i++){const states=s.update(agents,.1);const seats=[...states.values()].map(m=>m.seatId).filter(Boolean);assert.equal(new Set(seats).size,seats.length);
  for(const p of states.values())count[p.activity]=(count[p.activity]||0)+1;
 }
 for(const kind of ['study','phone','food','fridge','game','coffee','chat'])assert.ok(count[kind]>0,kind);
 const share=count.study/(18000*agents.length);assert.ok(share>=.28&&share<=.42,'study share '+share);
});

test('director desk is enclosed on four sides with a usable doorway and all routes remain accessible',()=>{
 const [x,z]=TEAM[0].seat;assert.ok(x-1.75>-9.4&&x+1.75<-3.65&&z-.725>-12&&z+1.6<-4.5);
 assert.equal(DIRECTOR_GLASS.length,5);assert.equal(FRIDGE_POSITION[1],10.1);assert.deepEqual([FRIDGE_SPOT.x,FRIDGE_SPOT.z],FRIDGE_ACCESS);
 for(const a of TEAM)for(const seat of [...LOUNGE_SEATS,...ROAM_SPOTS]){
  const path=routeFor(a,seat);assert.ok(path,a.id+' '+seat.id);
  for(let i=2;i<path.length-(LOUNGE_SEATS.includes(seat)?1:0);i++)assert.ok(segmentClear(path[i-1],path[i],OBSTACLES));
 }
});
