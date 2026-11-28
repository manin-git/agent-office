import test from 'node:test';
import assert from 'node:assert/strict';
import {StatusCache,retryDelay} from '../src/connection-state.js';
import {LoungeState} from '../src/lounge-state.js';
import {resolveRoster,addBot} from '../src/roster.js';
const bot=(key,status='idle',title)=>({key,name:key,model:'codex',status,...(title?{taskTitle:title}:{})});
test('single failed poll keeps idle and working states without extending their validity',()=>{
 const cache=new StatusCache();cache.accept([bot('a'),bot('b','working')],0);
 cache.fail();assert.deepEqual(cache.view(5000).map(b=>[b.status,b.stale]),[['idle',true],['working',true]]);
 cache.fail();assert.equal(cache.view(59999)[0].status,'idle');assert.equal(cache.view(60000)[0].status,'unknown');
});
test('partial read preserves only affected bot; real task updates bypass cache immediately',()=>{
 const c=new StatusCache();c.accept([bot('a'),bot('b','working')],0);
 c.accept([bot('a','working'),bot('b','unknown')],5000);
 assert.deepEqual(c.view(5000).map(b=>[b.status,b.stale]),[['working',false],['working',true]]);
 c.accept([bot('a','idle'),bot('b','unknown')],59000);
 assert.equal(c.view(60000)[1].status,'unknown');assert.equal(c.view(60000)[0].status,'idle');
});
test('slow response marks old status cached and expires without a failure callback',()=>{
 const c=new StatusCache();c.accept([bot('a')],0);
 assert.equal(c.view(9999)[0].stale,false);assert.equal(c.view(10000)[0].stale,true);assert.equal(c.view(60000)[0].status,'unknown');
});
test('privacy toggle drops titles and scope change clears cache',()=>{
 const c=new StatusCache();c.accept([bot('a','working','private')],0,true);
 assert.equal(c.view(0)[0].taskTitle,'private');c.hideTitles();c.fail();
 assert.equal(c.view(1)[0].taskTitle,undefined);c.clear();assert.deepEqual(c.view(1),[]);
});
test('confirmed deletion is not hidden by cached bot identity',()=>{
 const c=new StatusCache();c.accept([bot('a'),bot('b')],0);c.accept([bot('b')],1);assert.deepEqual(c.view(1).map(b=>b.key),['b']);
});
test('adaptive polling retries quickly then caps at 30 seconds',()=>{
 assert.deepEqual([0,1,2,3,4,5,99].map(retryDelay),[5000,2000,4000,8000,16000,30000,30000]);
});
test('temporary disconnect does not trigger return to desk; actual working status does',()=>{
 const c=new StatusCache();c.accept([bot('a')],0);const roster=addBot([],'a');
 const sim=new LoungeState({autonomous:true,random:()=>.2});
 const tick=(now,n)=>{const a=resolveRoster(roster,c.view(now));let p;for(let i=0;i<n;i++)p=sim.update(a,.1).get(a[0].id);return p;};
 const before=tick(0,100);assert.notEqual(before.activity,'desk');assert.equal(!!before.workReturn,false);
 c.fail();const lost=tick(5000,1);assert.equal(!!lost.workReturn,false);
 c.accept([bot('a','working')],6000);const working=tick(6000,1);assert.ok(working.returning||working.activity==='desk');
 assert.equal(tick(6000,500).activity,'desk');
});
