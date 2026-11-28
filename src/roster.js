import {TEAM} from './state.js';
import {isDirector} from './activity-profiles.js';
export const LIMIT=7;
export const APPEARANCES=Object.freeze([
 {id:'graphite',name:'Graphite · чёрный стритвир',color:0x181b22,cap:0xffa133,skin:0xe7bb94,glasses:true,longHair:false,headwear:'cap'},
 {id:'crimson',name:'Crimson · красный худи',color:0x9e343d,cap:0x242930,skin:0xb9805b,glasses:false,longHair:false,headwear:'cap'},
 {id:'violet',name:'Violet · фиолетовый худи',color:0x7755b9,cap:0x7755b9,skin:0xd8a17e,glasses:false,longHair:true,headwear:'none'},
 {id:'forest',name:'Forest · зелёный худи',color:0x28795a,cap:0x19382c,skin:0x9e684a,glasses:true,longHair:false,headwear:'cap'},
 {id:'cream',name:'Cream · светлый стритвир',color:0xe4d9c7,cap:0xe4d9c7,skin:0xe2b48e,glasses:false,longHair:true,headwear:'cap'},
 {id:'slate',name:'Slate · серый худи',color:0x394759,cap:0xeee5d9,skin:0xc98f69,glasses:true,longHair:false,headwear:'none'},
 {id:'ocean',name:'Ocean · синий худи',color:0x24566f,cap:0x252b32,skin:0xe1b18e,glasses:false,longHair:false,headwear:'cap'},
 {id:'lime',name:'Signal Lime · неоновый',color:0xb4dd41,cap:0x15191f,skin:0xb9805b,glasses:true,longHair:true,headwear:'none'}
]);
const looks=new Map(APPEARANCES.map(x=>[x.id,x]));
export function validateRoster(raw){
 const out=[],slots=new Set(),keys=new Set();
 if(!Array.isArray(raw))return out;
 for(const x of raw.slice(0,100)){
  if(!x||typeof x.key!=='string'||!x.key||x.key.length>1024||keys.has(x.key)||!Number.isInteger(x.slot)||x.slot<0||x.slot>=LIMIT||slots.has(x.slot)||!looks.has(x.look))continue;
  slots.add(x.slot);keys.add(x.key);out.push({key:x.key,slot:x.slot,look:x.look});
  if(out.length===LIMIT)break;
 }
 return out.sort((a,b)=>a.slot-b.slot);
}
export function addBot(roster,key,look='graphite'){
 const r=validateRoster(roster);if(r.length>=LIMIT||r.some(x=>x.key===key)||!looks.has(look)||typeof key!=='string'||!key||key.length>1024)return r;
 const slot=Array.from({length:LIMIT},(_,i)=>i).find(i=>!r.some(x=>x.slot===i));return validateRoster([...r,{key,slot,look}]);
}
export function resolveRoster(roster,catalog,available=true){
 const byKey=new Map(catalog.map(b=>[b.key,b]));
 const saved=validateRoster(roster);const directors=saved.filter(x=>isDirector(byKey.get(x.key)?.name));const directorSlot=directors.length===1?directors[0].slot:0;
 return saved.map(x=>{const b=byKey.get(x.key),physical=x.slot===directorSlot?0:x.slot===0?directorSlot:x.slot,d=TEAM[physical],look=looks.get(x.look);return {...d,...look,id:d.id,appearance:look.id,identity:x.key,role:b?.name??'Бот недоступен · место '+(x.slot+1),status:available&&b?b.status:'unknown',model:b?.model||'',taskTitle:available?b?.taskTitle:undefined,bound:available&&!!b,stale:available&&!!b?.stale,server:b?.server||'',slot:x.slot};});
}
