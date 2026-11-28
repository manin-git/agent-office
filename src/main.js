import './style.css';
import {Office} from './office.js';
import {demoAgents,STATUS,STATUS_COLOR} from './state.js';
import {readHost} from './orca.js';
const el=id=>document.getElementById(id);
let agents=demoAgents(),selected='director',office,mode='demo';
function render(){
 el('roster').replaceChildren();
 for(const a of agents){
  const b=document.createElement('button');b.className='agent'+(a.id===selected?' selected':'');b.style.setProperty('--status',STATUS_COLOR[a.status]);b.style.setProperty('--avatar','#'+a.color.toString(16).padStart(6,'0'));
  const avatar=document.createElement('span');avatar.className='avatar';avatar.textContent=a.role.slice(0,1);
  const name=document.createElement('span');const title=document.createElement('b');title.textContent=a.role;const sub=document.createElement('small');sub.textContent=STATUS[a.status];name.append(title,sub);
  const dot=document.createElement('i');dot.className='swatch';b.append(avatar,name,dot);b.onclick=()=>select(a.id);el('roster').append(b);
 }
 const a=agents.find(x=>x.id===selected);el('detail').replaceChildren();
 if(a){const h=document.createElement('h3');h.textContent=a.role;const p=document.createElement('p');p.textContent=STATUS[a.status]+' · '+(el('connection').textContent.startsWith('DEMO')?'демонстрация':'режим чтения');const act=document.createElement('p');act.id='agent-activity';act.className='agent-activity';act.textContent='В офисе: '+(office?.activity(a.id)??'За рабочим столом');el('detail').append(h,p,act);}
 el('demo-toggle').disabled=mode!=='demo';el('demo-toggle').textContent=a?.status==='idle'?'Демо: вернуть к работе':'Демо: отправить отдыхать';
 office?.setAgents(agents,selected);
}
function select(id){selected=id;render();}
try{office=new Office(el('viewport'),el('labels'),select,()=>{const target=el('agent-activity');if(target&&office)target.textContent='В офисе: '+office.activity(selected);});}catch(e){el('host-note').textContent='WebGL недоступен: '+(e instanceof Error?e.message:'ошибка');}
render();
let pending=false;
async function refresh(){
 if(pending)return;pending=true;
 try{const r=await readHost();mode=r.mode;agents=r.agents;el('connection').textContent=r.mode==='host'?'ORCA · workspace':'OFFLINE · нет данных';el('host-note').textContent=r.note;render();}
 finally{pending=false;}
}
el('demo-toggle').onclick=()=>{if(mode!=='demo')return;agents=agents.map(a=>a.id===selected?{...a,status:a.status==='idle'?'working':'idle'}:a);render();};el('lounge').onclick=()=>office?.focusLounge();el('refresh').onclick=refresh;el('reset').onclick=()=>office?.reset();el('top').onclick=()=>office?.top();el('night').onclick=()=>office?.toggleLight();el('pause').onclick=()=>{const p=office?.togglePause();el('pause').textContent=p?'Продолжить':'Пауза';};
if(globalThis.orca?.host)refresh();
