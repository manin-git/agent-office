import './style.css';
import {Office} from './office.js';
import {STATUS,STATUS_COLOR} from './state.js';
import {LIMIT,APPEARANCES,validateRoster,addBot,resolveRoster} from './roster.js';
const el=id=>document.getElementById(id),embedded=!!globalThis.orca||window.parent!==window;
const host=()=>globalThis.orca?.host;
const STORE='office.roster.v1';
let targetEnvironment='',roster=[],catalog=[],agents=[],selected=null,office,ready=false,live=false,pending=false,showTitles=false,disposed=false,bootTimer,pollTimer,saveQueue=Promise.resolve(),storageAvailable=false,lastKey='';
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const demoCatalog=Array.from({length:9},(_,i)=>({key:'demo-'+i,name:'Демо-бот '+(i+1),model:'Demo',status:i%3===0?'working':'idle'}));
const controls=node('section',undefined,'office-roster-controls');
const picker=node('select');picker.id='bot-picker';picker.setAttribute('aria-label','Выбрать бота из каталога Orca');
const addLook=node('select');addLook.setAttribute('aria-label','Выбрать внешность персонажа');
for(const a of APPEARANCES)addLook.append(new Option(a.name,a.id));
const add=node('button','+ Добавить бота','roster-add');const saveStatus=node('p','', 'roster-save');saveStatus.setAttribute('role','status');
controls.append(node('h3','Каталог ботов'),picker,node('label','Персонаж'),addLook,add,saveStatus);
const connectionSettings=node('details');connectionSettings.append(node('summary','Подключение к Orca'));
const environmentInput=node('input');environmentInput.placeholder='Автоматически (или имя среды)';environmentInput.maxLength=120;environmentInput.setAttribute('aria-label','Имя подключенной среды Orca');
const connect=node('button','Применить и проверить');connectionSettings.append(environmentInput,connect);controls.append(connectionSettings);
connectionSettings.hidden=!embedded;
connect.onclick=()=>{if(pending)return;targetEnvironment=environmentInput.value.trim();void refresh();};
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
 picker.disabled=!ready||!live||roster.length>=LIMIT;addLook.disabled=picker.disabled;add.disabled=picker.disabled||!picker.value;
}
picker.onchange=()=>{add.disabled=picker.disabled||!picker.value;};
function select(id){selected=id;render(true);}
function render(force=false){
 agents=resolveRoster(roster,catalog,live);
 if(!agents.some(a=>a.id===selected))selected=agents[0]?.id??null;
 const key=JSON.stringify([agents,roster,selected,catalog.map(b=>[b.key,b.name,b.model,b.server]),ready,live]);
 if(!force&&key===lastKey)return;lastKey=key;
 el('count').textContent=roster.length+' / '+LIMIT;updatePicker();
 el('roster').replaceChildren();
 if(!roster.length)el('roster').append(node('p','Офис пуст. Выбери бота и персонажа в каталоге.','empty-roster'));
 for(const a of agents){
  const b=node('button',undefined,'agent'+(a.id===selected?' selected':''));b.style.setProperty('--status',STATUS_COLOR[a.status]);b.style.setProperty('--avatar','#'+a.color.toString(16).padStart(6,'0'));
  const avatar=node('span',a.role.slice(0,1),'avatar'),name=node('span');name.append(node('b',a.role),node('small',STATUS[a.status]+(a.taskTitle?' · '+a.taskTitle:'')));
  b.append(avatar,name,node('i',undefined,'swatch'));b.onclick=()=>select(a.id);el('roster').append(b);
 }
 const a=agents.find(x=>x.id===selected);el('detail').replaceChildren();
 if(a){
  const act=node('p','В офисе: '+(office?.activity(a.id)??'За рабочим столом'),'agent-activity');act.id='agent-activity';
  el('detail').append(node('h3',a.role),node('p',STATUS[a.status]+' · '+(a.model||'Orca')),act);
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
add.onclick=()=>{const key=picker.value;if(!ready||!live||!catalog.some(b=>b.key===key))return;const next=addBot(roster,key,addLook.value);if(next.length===roster.length)return;roster=next;selected=resolveRoster(roster,catalog,live).find(a=>a.identity===key)?.id??null;render(true);persist();};
toggle.onchange=()=>{showTitles=toggle.checked;if(!showTitles){catalog=catalog.map(({taskTitle,...b})=>b);render(true);}void refresh();};
try{office=new Office(el('viewport'),el('labels'),select,()=>{const target=el('agent-activity');if(target&&office)target.textContent='В офисе: '+office.activity(selected);});}catch{el('host-note').textContent='WebGL недоступен.';}
async function refresh(){
 if(!embedded||pending||disposed||!ready)return;pending=true;
 try{
  if(!host()?.has('plugin.request'))throw Error('Host API не поддерживает запрос каталога');
  const res=await host().call('plugin.request',{name:'office.catalog',input:{showTasks:showTitles,environment:targetEnvironment},timeoutMs:22000});
  if(disposed)return;const out=res?.output;
  if(!out?.ok||!Array.isArray(out.bots))throw Error(out?.note||'Каталог не прочитан');
  catalog=out.bots.map(b=>{if(showTitles)return b;const {taskTitle,...safe}=b;return safe;});live=true;
  el('connection').textContent='ORCA · '+catalog.length+' ботов · '+catalog.filter(b=>b.status!=='unknown').length+' статусов';
  el('host-note').textContent=out.statusAvailable?'Orca: рабочих областей '+out.workspaceCount+'; сопоставлено ботов '+out.matchedCount+'/'+catalog.length+'; известных статусов '+out.knownCount+'.':'Каталог доступен; статусы рабочих областей недоступны'+(out.statusError?' · '+out.statusError:'')+'.';
 }catch(e){if(disposed)return;live=false;el('connection').textContent='OFFLINE · каталог';el('host-note').textContent=String(e?.message||'Нет связи с Orca').slice(0,220);connectionSettings.open=true;catalog=catalog.map(({taskTitle,...b})=>({...b,status:'unknown'}));}
 finally{pending=false;if(!disposed)render();}
}
async function boot(){
 if(ready||disposed||!host())return;clearInterval(bootTimer);
 try{if(host().has('storage.get')&&host().has('storage.set')){const res=await host().call('storage.get',{key:STORE});roster=validateRoster(res?.value);storageAvailable=true;}}catch{storageAvailable=false;}
 if(disposed)return;ready=true;saveStatus.textContent=storageAvailable?'Состав хранится в приватном хранилище Orca.':'Хранилище недоступно: только текущая сессия.';render(true);
 void refresh();pollTimer=setInterval(()=>void refresh(),5000);
}
el('demo-toggle').onclick=()=>{if(embedded)return;const a=agents.find(x=>x.id===selected);if(!a)return;catalog=catalog.map(b=>b.key===a.identity?{...b,status:b.status==='idle'?'working':'idle'}:b);render(true);};
el('lounge').onclick=()=>office?.focusLounge();el('refresh').onclick=refresh;el('reset').onclick=()=>office?.reset();el('top').onclick=()=>office?.top();el('night').onclick=()=>office?.toggleLight();el('pause').onclick=()=>{const p=office?.togglePause();el('pause').textContent=p?'Продолжить':'Пауза';};
if(embedded){el('connection').textContent='ORCA · подключение';el('host-note').textContent='Ожидание Plugin Host API…';render(true);bootTimer=setInterval(()=>void boot(),500);void boot();}
else{catalog=demoCatalog;ready=true;live=true;el('connection').textContent='DEMO · локальные данные';el('host-note').textContent='Демонстрация: выбери персонажей вручную.';render(true);}
window.addEventListener('pagehide',()=>{disposed=true;clearInterval(bootTimer);clearInterval(pollTimer);},{once:true});
