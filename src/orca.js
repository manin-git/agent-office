import {TEAM} from './state.js';

const STATES=Object.freeze({working:'working',blocked:'waiting',waiting:'waiting',done:'idle'});
const emptyAgents=()=>TEAM.map(a=>({...a,status:'unknown'}));
export const unavailable=()=>({mode:'unavailable',rows:[],agents:emptyAgents(),note:'Orca: данные недоступны. Демонстрационные статусы отключены.'});
export function sanitizeRows(result){
 if(!Array.isArray(result?.agents))throw new Error('Invalid agents.list result');
 const seen=new Set(),duplicates=new Set(),rows=[];
 for(const r of result.agents.slice(0,500)){
  if(typeof r?.terminalId!=='string'||!r.terminalId||r.terminalId.length>512)continue;
  const id=r.terminalId;
  if(seen.has(id)){duplicates.add(id);continue;}seen.add(id);
  const state=Object.hasOwn(STATES,r.state)?STATES[r.state]:'unknown';
  // Titles and task contents may contain sensitive prompt text; never retain or display them.
  rows.push({id,sessionId:typeof r.sessionId==='string'&&r.sessionId.length<=512?r.sessionId:null,model:typeof r.agent==='string'?r.agent.replace(/[^a-zA-Z0-9_. -]/g,'').slice(0,48):'',status:state});
 }
 return rows.filter(r=>!duplicates.has(r.id));
}
export function resolveBindings(rows,bindings){
 const used=new Map();
 for(const a of TEAM){const b=bindings[a.id];if(b?.id)used.set(b.id,(used.get(b.id)??0)+1);}
 return TEAM.map(a=>{
  const b=bindings[a.id];
  const r=b&&used.get(b.id)===1?rows.find(r=>r.id===b.id&&r.sessionId===b.sessionId):null;
  return {...a,status:r?.status??'unknown',model:r?.model??''};
 });
}
export async function readHost(host=globalThis.orca?.host,signal){
 if(!host||typeof host.call!=='function'||typeof host.has!=='function')return unavailable();
 try{
  if(!host.has('agents.list')||!host.has('workspace.readContext'))return unavailable();
  const options=signal?{signal}:undefined;
  const before=await host.call('workspace.readContext',{},options);
  if(typeof before?.workspaceId!=='string'||!before.workspaceId)return unavailable();
  const result=await host.call('agents.list',{},options);
  const after=await host.call('workspace.readContext',{},options);
  if(after?.workspaceId!==before.workspaceId)return {...unavailable(),resetBindings:true};
  const rows=sanitizeRows(result);
  return {mode:'host',rows,workspaceId:before.workspaceId,note:'Orca: активная рабочая область. Сопоставь роли с терминалами вручную; неизвестные статусы не считаются свободными.'};
 }catch{return unavailable();}
}
// Polling is the fallback, events trigger a fresh authoritative snapshot rather than guessing identity.
export function watchHost(orca,onSnapshot,{interval=8000,timeout=5000}={}){
 let stopped=false,pending=false,queued=false,epoch=0,controller=null,debounce=null;
 const subs=[];
 const refresh=async()=>{
  if(stopped)return;if(pending){queued=true;return;}
  pending=true;const generation=epoch;controller=new AbortController();
  const timer=setTimeout(()=>controller?.abort(),timeout);
  try{
   const snapshot=await Promise.race([readHost(orca?.host,controller.signal),new Promise(resolve=>{controller.signal.addEventListener('abort',()=>resolve(unavailable()),{once:true});})]);
   if(!stopped&&generation===epoch)onSnapshot(snapshot);
  }finally{clearTimeout(timer);pending=false;controller=null;if(queued&&!stopped){queued=false;void refresh();}}
 };
 function schedule(){if(stopped)return;clearTimeout(debounce);debounce=setTimeout(()=>void refresh(),250);}
 function workspaceChanged(){if(stopped)return;epoch++;controller?.abort();onSnapshot({...unavailable(),resetBindings:true});schedule();}
 if(typeof orca?.on==='function'){
  for(const [event,handler] of [['agent.status.changed',schedule],['workspace.changed',workspaceChanged]]){
   try{const sub=orca.on(event,handler);if(sub)subs.push(sub);}catch{/* polling fallback */}
  }
 }
 const poll=setInterval(()=>void refresh(),interval);
 void refresh();
 return {refresh,dispose(){stopped=true;epoch++;clearInterval(poll);clearTimeout(debounce);controller?.abort();for(const s of subs){try{s.dispose?.();}catch{}}}};
}
