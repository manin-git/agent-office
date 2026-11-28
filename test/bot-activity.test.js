import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogFrom} from '../worker/catalog.mjs';
import {resolveRoster,addBot} from '../src/roster.js';
import {LoungeState} from '../src/lounge-state.js';
const roster={bots:[{id:'d',name:'Директор',agent:'codex'}]};
const home=(status,agents=[])=>({bot:'Директор',botHome:true,hostId:'local',status,sidebarStatus:status,unverifiableTerminalCount:0,terminalVerdict:'none',agents});
const catalog=(rows,options={})=>catalogFrom(roster,{worktrees:rows,...options},true);
test('empty inactive home is idle; missing home or incomplete snapshot remains unknown',()=>{
 assert.equal(catalog([home('inactive')])[0].status,'idle');
 assert.equal(catalog([])[0].status,'unknown');
 assert.equal(catalog([home('inactive')],{truncated:true})[0].status,'unknown');
 assert.equal(catalog([{...home('inactive'),terminalVerdict:'unverifiable'}])[0].status,'unknown');
});
test('native home chat and delegated workspace status are observed without a terminal handle',()=>{
 assert.equal(catalog([home('working')])[0].status,'working');
 assert.equal(catalog([home('inactive'),{...home('working'),botHome:false}])[0].status,'working');
 assert.equal(catalog([home('working'),{...home('permission'),botHome:false}])[0].status,'waiting');
 assert.equal(catalog([home('done')])[0].status,'idle');
 assert.equal(catalog([home('unconfirmed')])[0].status,'unknown');
});
test('host freshness beats a stale agent row',()=>{
 assert.equal(catalog([home('active',[{state:'working',address:'old'}])])[0].status,'unknown');
});
test('remote status needs exact bot ID on separately queried host',()=>{
 const remote={bots:[{id:'d',name:'Директор',server:{on:'server'}}]};
 const ps={worktrees:[home('working')]};
 assert.equal(catalogFrom(remote,ps)[0].status,'unknown');
 assert.equal(catalogFrom(remote,ps,false,{server:{roster,ps}})[0].status,'working');
 assert.equal(catalogFrom(remote,ps,false,{server:{roster:{bots:[{id:'other',name:'Директор'}]},ps}})[0].status,'unknown');
});
test('live catalog transitions drive leisure, return to desk and resume leisure',()=>{
 const first=catalog([home('inactive')]);const seats=addBot([],first[0].key,'graphite');
 const sim=new LoungeState({autonomous:true,random:()=>.2});
 let state;const step=(status,n)=>{const a=resolveRoster(seats,catalog([home(status)]));for(let i=0;i<n;i++)state=sim.update(a,.1);return state.get(a[0].id);};
 assert.ok(['coffee','game','chat','walk','walking'].includes(step('inactive',120).activity));
 const returning=step('working',1);assert.ok(returning.returning||returning.activity==='desk');
 assert.equal(step('working',500).activity,'desk');
 assert.ok(['coffee','game','chat','walk','walking'].includes(step('done',120).activity));
});
