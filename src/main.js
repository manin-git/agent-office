import './style.css';
import {Office} from './office.js';
import {StatusCache,retryDelay,STATUS_TTL} from './connection-state.js';
import {STATUS,STATUS_COLOR} from './state.js';
import {LIMIT,APPEARANCES,validateRoster,addBot,resolveRoster} from './roster.js';
const el=id=>document.getElementById(id),embedded=!!globalThis.orca||window.parent!==window;
const host=()=>globalThis.orca?.host;
const STORE='office.roster.v1';
const stateCache=new StatusCache();
let canAdd=false,diagTimer,failures=0,okCount=0,failCount=0,reconnects=0,lastOk=null,lastData=null,lastLatency=null,lastError='',lastInfo='';
let targetEnvironment='',roster=[],catalog=[],agents=[],selected=null,office,ready=false,live=false,pending=false,showTitles=false,disposed=false,bootTimer,pollTimer,saveQueue=Promise.resolve(),storageAvailable=false,lastKey='';
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const demoCatalog=Array.from({length:9},(_,i)=>({key:'demo-'+i,name:'Демо-бот '+(i+1),model:'Demo',status:i%3===0?'working':'idle'}));
const controls=node('section',undefined,'office-roster-controls');
const picker=node('select');picker.id='bot-picker';picker.setAttribute('aria-label','Выбрать бота из каталога Orca');
const addLook=node('select');addLook.setAttribute('aria-label','Выбрать внешность персонажа');
for(const a of APPEARANCES)addLook.append(new Option(a.name,a.id));
const add=node('button','+ Добавить бота','roster-add');const saveStatus=node('p','', 'roster-save');saveStatus.setAttribute('role','status');
controls.append(node('h3','Каталог ботов'),picker,node('label','Персонаж'),addLook,add,saveStatus,node('p','Свободные занятия — визуальная симуляция. Реальные задачи поступают из Orca.','roster-save'));
const connectionSettings=node('details');connectionSettings.append(node('summary','Подключение к Orca'));
const environmentInput=node('input');environmentInput.placeholder='Автоматически (или имя среды)';environmentInput.maxLength=120;environmentInput.setAttribute('aria-label','Имя подключенной среды Orca');
const connect=node('button','Применить и проверить');connectionSettings.append(environmentInput,connect);controls.append(connectionSettings);
connectionSettings.hidden=!embedded;
connect.onclick=()=>{if(pending)return;const next=environmentInput.value.trim();if(next!==targetEnvironment){targetEnvironment=next;stateCache.clear();catalog=[];canAdd=false;live=false;failures=0;lastOk=null;lastData=null;lastError='';lastInfo='';render(true);}void refresh(true);};
const diagnostics=node('p','Ожидание синхронизации…','connection-diagnostics');diagnostics.setAttribute('role','status');connectionSettings.append(diagnostics);
el('roster').before(controls);
const privacy=node('label',undefined,'roster-privacy'),toggle=node('input');toggle.type='checkbox';privacy.append(toggle,document.createTextNode(' Показывать названия задач (только в этой сессии)'));el('host-note').after(privacy);privacy.hidden=!embedded;
el('demo-toggle').hidden=embedded;
function persist(){
 if(!embedded)return;
 if(!storageAvailable){saveStatus.textContent='Состав сохранён только до закрытия панели: хранилище недоступно.';return;}
 const value=roster.map(x=>({...x}));saveStatus.textContent='Сохранение…';
 saveQueue=saveQueue.catch(()=>{}).then(async()=>{try{const result=await host().call('storage.set',{key:STORE,value});if(result?.ok!==true)throw Error();saveStatus.textContent='Состав сохранён в Orca.';}catch{saveStatus.textContent='Не удалось сохранить состав; изменения действуют в этой сессии.';}});
}
function updatePicker(){
 const previous=picker.value;picker.replaceChildren(new Option('Выбрать бота…',''));
 for(const b of catalog.filter(b=>!roster.some(x=>x.key===b.key))){picker.append(new Option(b.name+' · '+(b.model||'Orca')+(b.server?' · '+b.server:''),b.key));}
 if([...picker.options].some(o=>o.value===previous))picker.value=previous;
 picker.disabled=!ready||!canAdd||roster.length>=LIMIT;addLook.disabled=picker.disabled;add.disabled=picker.disabled||!picker.value;
}
picker.onchange=()=>{add.disabled=picker.disabled||!picker.value;};
function agentLine(a){return (a.stale?'Последний: ':'')+STATUS[a.status]+(a.taskTitle?' · '+a.taskTitle:a.status==='idle'&&office?' · '+office.activity(a.id):'');}
function select(id){selected=id;render(true);}
function render(force=false){
 agents=resolveRoster(roster,catalog,live);
 if(!agents.some(a=>a.id===selected))selected=agents[0]?.id??null;
 const key=JSON.stringify([agents,roster,selected,catalog.map(b=>[b.key,b.name,b.model,b.server]),ready,live,canAdd]);
 if(!force&&key===lastKey)return;lastKey=key;
 el('count').textContent=roster.length+' / '+LIMIT;updatePicker();
 el('roster').replaceChildren();
 if(!roster.length)el('roster').append(node('p','Офис пуст. Выбери бота и персонажа в каталоге.','empty-roster'));
 for(const a of agents){
  const b=node('button',undefined,'agent'+(a.id===selected?' selected':''));b.style.setProperty('--status',STATUS_COLOR[a.status]);b.style.setProperty('--avatar','#'+a.color.toString(16).padStart(6,'0'));
  const avatar=node('span',a.role.slice(0,1),'avatar'),name=node('span');const status=node('small',agentLine(a));status.dataset.agent=a.id;name.append(node('b',a.role),status);
  b.append(avatar,name,node('i',undefined,'swatch'));b.onclick=()=>select(a.id);el('roster').append(b);
 }
 const a=agents.find(x=>x.id===selected);el('detail').replaceChildren();
 if(a){
  const act=node('p','В офисе: '+(office?.activity(a.id)??'За рабочим столом'),'agent-activity');act.id='agent-activity';
  el('detail').append(node('h3',a.role),node('p',(a.stale?'Последний подтверждённый статус: ':'')+STATUS[a.status]+' · '+(a.model||'Orca')),act);
  if(a.stale)el('detail').append(node('p','Связь нестабильна. Статус временно сохранён; новое задание может ещё не отображаться.'));
  if(a.taskTitle)el('detail').append(node('p','Задача: '+a.taskTitle));else if(a.status==='working')el('detail').append(node('p','Выполняет задачу · название недоступно или скрыто'));
  if(!a.bound)el('detail').append(node('p','Бот не найден или хост недоступен. Место сохранено.'));else if(a.status==='unknown'){const b=catalog.find(b=>b.key===a.identity);el('detail').append(node('p',b?.source==='home_not_found'?'Orca не вернула домашнюю рабочую область бота.':b?.source==='ambiguous_home'?'Несколько домашних областей; статус не определён.':'Нет подтверждённого статуса. Совпавших областей: '+(b?.matchedWorkspaces??0)));}
  const look=node('select');look.setAttribute('aria-label','Внешность выбранного персонажа');for(const p of APPEARANCES)look.append(new Option(p.name,p.id));look.value=a.appearance;
  look.onchange=()=>{roster=validateRoster(roster.map(x=>x.slot===a.slot?{...x,look:look.value}:x));render(true);persist();};
  const remove=node('button','Убрать из офиса','roster-remove');remove.onclick=()=>{roster=roster.filter(x=>x.slot!==a.slot);selected=null;render(true);persist();};
  el('detail').append(node('label','Внешность персонажа'),look,remove);
 }
 el('demo-toggle').disabled=embedded||!a;el('demo-toggle').textContent=a?.status==='idle'?'Демо: вернуть к работе':'Демо: отправить отдыхать';
 office?.setAgents(agents,selected);
}
add.onclick=()=>{const key=picker.value;if(!ready||!canAdd||!catalog.some(b=>b.key===key))return;const next=addBot(roster,key,addLook.value);if(next.length===roster.length)return;roster=next;selected=resolveRoster(roster,catalog,live).find(a=>a.identity===key)?.id??null;render(true);persist();};
toggle.onchange=()=>{showTitles=toggle.checked;if(!showTitles){stateCache.hideTitles();catalog=catalog.map(({taskTitle,...b})=>b);render(true);}void refresh();};
try{office=new Office(el('viewport'),el('labels'),select,()=>{const target=el('agent-activity');if(target&&office)target.textContent='В офисе: '+office.activity(selected);for(const status of el('roster').querySelectorAll('[data-agent]')){const a=agents.find(a=>a.id===status.dataset.agent);if(a){status.textContent=agentLine(a);status.title=status.textContent;}}});}catch{el('host-note').textContent='WebGL недоступен.';}
function refreshView(){
 if(!embedded||disposed)return;
 const now=Date.now(),age=lastData===null?null:Math.max(0,now-lastData);
 catalog=stateCache.view(now);
 live=catalog.length>0||canAdd;
 const stale=catalog.filter(b=>b.stale).length,known=catalog.filter(b=>b.status!=='unknown'&&!b.stale).length;
 const phase=lastData===null?(failures?'offline':'connecting'):age>=STATUS_TTL?'offline':age>=20000?'stale':failures||age>=10000?'reconnecting':'online';
 const pill=el('connection');pill.dataset.phase=phase;
 pill.textContent=phase==='online'?'ORCA · '+catalog.length+' ботов · '+known+' статусов':phase==='connecting'?'ORCA · подключение':({reconnecting:'RECONNECTING',stale:'STALE',offline:'OFFLINE'}[phase])+' · '+stale+' сохранено';
 el('host-note').textContent=phase==='online'?lastInfo:(lastError||'Ожидание подтверждённых данных')+(stale?' · последние статусы сохранены временно.':'');
 diagnostics.textContent='Последняя полная синхронизация: '+(lastOk===null?'—':new Date(lastOk).toLocaleTimeString())+' · возраст последних полученных статусов: '+(age===null?'—':Math.floor(age/1000)+' с')+' · ответ: '+(lastLatency===null?'—':lastLatency+' мс')+' · успешно: '+okCount+' · ошибки: '+failCount+' · восстановлений: '+reconnects+(lastError?' · последняя ошибка: '+lastError:'');
 render();
}
function schedulePoll(){clearTimeout(pollTimer);if(!disposed)pollTimer=setTimeout(()=>void refresh(),retryDelay(failures));}
async function refresh(forceCatalog=false){
 if(!embedded||pending||disposed||!ready)return;pending=true;clearTimeout(pollTimer);const started=performance.now();
 try{
  if(!host()?.has('plugin.request'))throw Object.assign(Error(),{code:'host_unavailable'});
  const res=await host().call('plugin.request',{name:'office.catalog',input:{showTasks:showTitles,environment:targetEnvironment,forceCatalog:forceCatalog===true},timeoutMs:60000});
  if(disposed)return;const out=res?.output;
  if(!out?.ok||!Array.isArray(out.bots))throw Object.assign(Error(),{code:out?.code||'catalog_unavailable'});
  const now=Date.now();stateCache.accept(out.bots,now,showTitles);canAdd=true;
  const relevant=roster.length?out.bots.filter(b=>roster.some(x=>x.key===b.key)):out.bots;
  const complete=out.statusAvailable&&(!roster.length||relevant.length===roster.length)&&relevant.every(b=>b.status!=='unknown');
  if(complete||relevant.some(b=>b.status!=='unknown'))lastData=now;
  lastInfo='Orca: рабочих областей '+out.workspaceCount+'; сопоставлено ботов '+out.matchedCount+'/'+out.bots.length+'; известных статусов '+out.knownCount+'.';
  if(complete){if(failures)reconnects++;lastOk=now;failures=0;okCount++;}
  else{failures++;failCount++;lastError=out.statusError||'partial_status';}
 }catch(e){if(disposed)return;failures++;failCount++;canAdd=false;stateCache.fail();lastError=typeof e?.code==='string'&&/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(e.code)?e.code:'host_request_failed';}
 finally{pending=false;if(!disposed){lastLatency=Math.round(performance.now()-started);refreshView();schedulePoll();}}
}
async function boot(){
 if(ready||disposed||!host())return;clearInterval(bootTimer);
 try{if(host().has('storage.get')&&host().has('storage.set')){const res=await host().call('storage.get',{key:STORE});roster=validateRoster(res?.value);storageAvailable=true;}}catch{storageAvailable=false;}
 if(disposed)return;ready=true;saveStatus.textContent=storageAvailable?'Состав хранится в приватном хранилище Orca.':'Хранилище недоступно: только текущая сессия.';render(true);
 diagTimer=setInterval(refreshView,1000);void refresh();
}
el('demo-toggle').onclick=()=>{if(embedded)return;const a=agents.find(x=>x.id===selected);if(!a)return;catalog=catalog.map(b=>b.key===a.identity?{...b,status:b.status==='idle'?'working':'idle'}:b);render(true);};
el('lounge').onclick=()=>office?.focusLounge();el('refresh').onclick=()=>void refresh(true);el('reset').onclick=()=>office?.reset();el('top').onclick=()=>office?.top();el('night').onclick=()=>office?.toggleLight();el('pause').onclick=()=>{const p=office?.togglePause();el('pause').textContent=p?'Продолжить':'Пауза';};
if(embedded){el('connection').textContent='ORCA · подключение';el('host-note').textContent='Ожидание Plugin Host API…';render(true);bootTimer=setInterval(()=>void boot(),500);void boot();}
else{catalog=demoCatalog;ready=true;live=true;canAdd=true;el('connection').textContent='DEMO · локальные данные';el('host-note').textContent='Демонстрация: выбери персонажей вручную.';render(true);}
window.addEventListener('pagehide',()=>{disposed=true;clearInterval(bootTimer);clearTimeout(pollTimer);clearInterval(diagTimer);},{once:true});
