import {TEAM} from './state.js';

const STATES=Object.freeze({working:'working',blocked:'waiting',waiting:'waiting',done:'idle'});
const aliases={director:['директор','director','оркестратор','orchestrator'],marketing:['маркетолог','marketing','marketer'],content:['контент-мейкер','контент мейкер','content creator','контент'],automation:['инженер автоматизации','automation engineer','automation','автоматизация'],design:['дизайнер-разработчик','дизайнер разработчик','designer developer','designer','дизайнер'],audit:['аудитор','auditor','audit'],monitor:['мониторинг сервера','server monitoring','monitoring','мониторинг']};
const cleanText=(v,max=160)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,max):'';
const words=v=>cleanText(v,256).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function roleHint(title){const t=' '+words(title)+' ';const matches=Object.entries(aliases).filter(([,names])=>names.some(n=>t.includes(' '+words(n)+' ')));return matches.length===1?matches[0][0]:null;}
const emptyAgents=()=>TEAM.map(a=>({...a,status:'unknown'}));
export const unavailable=(reason='Данные недоступны')=>({mode:'unavailable',rows:[],agents:emptyAgents(),note:'Orca: '+reason+'. Демонстрационные статусы отключены.'});
export function sanitizeRows(result,terminals=[],showTitles=false){
 if(!Array.isArray(result?.agents))throw new Error('Invalid agents.list result');
 const seen=new Set(),duplicates=new Set(),rows=[];
 for(const r of result.agents.slice(0,500)){
  if(typeof r?.terminalId!=='string'||!r.terminalId||r.terminalId.length>512)continue;
  const id=r.terminalId;
  if(seen.has(id)){duplicates.add(id);continue;}seen.add(id);
  const state=Object.hasOwn(STATES,r.state)?STATES[r.state]:'unknown';
  // Match role names locally; optionally display bounded text, never persist it.
  const title=cleanText(r.title||terminals.find(t=>t?.id===id)?.title);const hint=roleHint(title);const taskTitle=showTitles?cleanText(r.task?.title,180):'';
  rows.push({...(hint?{hint}:{}),...(showTitles&&title?{title}:{}),...(taskTitle?{taskTitle}:{}),id,sessionId:typeof r.sessionId==='string'&&r.sessionId.length<=512?r.sessionId:null,model:typeof r.agent==='string'?r.agent.replace(/[^a-zA-Z0-9_. -]/g,'').slice(0,48):'',status:state});
 }
 return rows.filter(r=>!duplicates.has(r.id));
}
export function resolveBindings(rows,bindings){
 const used=new Map();
 for(const a of TEAM){const b=bindings[a.id];if(b?.id)used.set(b.id,(used.get(b.id)??0)+1);}
 return TEAM.map(a=>{
  const b=bindings[a.id];
  const r=b&&used.get(b.id)===1?rows.find(r=>r.id===b.id&&r.sessionId===b.sessionId):null;
  return {...a,status:r?.status??'unknown',model:r?.model??'',...(r&&b?.kind==='slot'?{role:'Агент '+(TEAM.indexOf(a)+1)+' · '+(r.model||'Orca'),slotOnly:true}:{}),...(r?.title?{title:r.title}:{}),...(r?.taskTitle?{taskTitle:r.taskTitle}:{}),bound:!!r};
 });
}
// Manual bindings win; named roles are matched only when unambiguous; remaining terminals
// occupy generic visual slots, never presented as verified staff identities.
export function autoBindings(rows,previous={},manual={}){
 const result=Object.create(null),used=new Set();
 const claim=(id,r,kind)=>{if(!r||used.has(r.id)||result[id])return false;result[id]={id:r.id,sessionId:r.sessionId,kind};used.add(r.id);return true;};
 for(const a of TEAM){const b=manual[a.id];if(b)claim(a.id,rows.find(r=>r.id===b.id&&r.sessionId===b.sessionId),'manual');}
 for(const a of TEAM){const candidates=rows.filter(r=>r.hint===a.id&&!used.has(r.id));if(candidates.length===1)claim(a.id,candidates[0],'named');}
 for(const a of TEAM){const b=previous[a.id];if(b)claim(a.id,rows.find(r=>r.id===b.id&&r.sessionId===b.sessionId&&!r.hint),'slot');}
 for(const a of TEAM){if(result[a.id]||manual[a.id])continue;claim(a.id,rows.find(r=>!used.has(r.id)),'slot');}
 return result;
}
export async function readHost(host=globalThis.orca?.host,signal,showTitles=false){
 if(!host||typeof host.call!=='function'||typeof host.has!=='function')return unavailable('Нет соединения с Plugin Host API');
 try{
  if(!host.has('agents.list')||!host.has('workspace.readContext'))return unavailable('Host API не предоставляет agents.list или workspace.readContext');
  const options=signal?{signal}:undefined;
  const before=await host.call('workspace.readContext',{},options);
  if(typeof before?.workspaceId!=='string'||!before.workspaceId)return unavailable('Нет активной рабочей области или её ID не передан');
  const result=await host.call('agents.list',{},options);
  const after=await host.call('workspace.readContext',{},options);
  if(after?.workspaceId!==before.workspaceId)return {...unavailable(),resetBindings:true};
  const rows=sanitizeRows(result,after.terminals??[],showTitles);
  return {mode:'host',rows,workspaceId:before.workspaceId,note:'Orca: активная рабочая область. Автопривязка активных терминалов; неподтверждённые роли обозначены как агенты.'};
 }catch(e){const code=typeof e?.code==='string'&&/^[a-z_]{1,40}$/.test(e.code)?' ('+e.code+')':'';return unavailable('Не удалось прочитать статусы'+code);}
}
// Polling is the fallback, events trigger a fresh authoritative snapshot rather than guessing identity.
export function watchHost(orca,onSnapshot,{interval=1500,timeout=5000,showTitles=()=>false}={}){
 let stopped=false,pending=false,queued=false,epoch=0,controller=null,debounce=null;
 const subs=[];
 const refresh=async()=>{
  if(stopped)return;if(pending){queued=true;return;}
  pending=true;const generation=epoch;controller=new AbortController();
  const timer=setTimeout(()=>controller?.abort(),timeout);
  try{
   const snapshot=await Promise.race([readHost(orca?.host,controller.signal,showTitles()),new Promise(resolve=>{controller.signal.addEventListener('abort',()=>resolve(unavailable()),{once:true});})]);
   if(!stopped&&generation===epoch)onSnapshot(snapshot);
  }finally{clearTimeout(timer);pending=false;controller=null;if(queued&&!stopped){queued=false;void refresh();}}
 };
 function schedule(){if(stopped)return;clearTimeout(debounce);debounce=setTimeout(()=>void refresh(),250);}
 function workspaceChanged(){if(stopped)return;epoch++;controller?.abort();schedule();}
 if(typeof orca?.on==='function'){
  for(const [event,handler] of [['agent.status.changed',schedule],['workspace.changed',workspaceChanged]]){
   try{const sub=orca.on(event,handler);if(sub)subs.push(sub);}catch{/* polling fallback */}
  }
 }
 const poll=setInterval(()=>void refresh(),interval);
 void refresh();
 return {refresh,dispose(){stopped=true;epoch++;clearInterval(poll);clearTimeout(debounce);controller?.abort();for(const s of subs){try{s.dispose?.();}catch{}}}};
}
