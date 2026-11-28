import {OBSTACLES,routeBetween,findPath,segmentClear} from './navigation.js';
import {FRIDGE_ACCESS} from './state.js';
import {studyTopic} from './activity-profiles.js';
// Deterministic, read-only visualization state. No tasks or meetings are triggered.
export const LOUNGE_SEATS=Object.freeze([
 {id:'game-1',kind:'game',x:-6.4,z:14.6},
 {id:'coffee-1',kind:'coffee',x:2.25,z:14.6},
 {id:'game-2',kind:'game',x:-4.9,z:14.6},
 {id:'coffee-2',kind:'coffee',x:3.55,z:14.6},
 {id:'coffee-3',kind:'coffee',x:6.1,z:14.6},
 {id:'coffee-4',kind:'coffee',x:7.4,z:14.6}
].map(Object.freeze));
// Standing social / roaming points in clear corridors. Reserve each point exclusively.
export const ROAM_SPOTS=Object.freeze([
 {id:'chat-1',kind:'chat',x:-2.8,z:10.8},
 {id:'chat-2',kind:'chat',x:-1.65,z:10.8},
 {id:'walk-1',kind:'walk',x:2.1,z:8.85},
 {id:'walk-2',kind:'walk',x:-2.8,z:8.9},
 {id:'walk-3',kind:'walk',x:8.9,z:12.1}
].map(Object.freeze));
export const FOOD_SEATS=Object.freeze([2.1,3.9].flatMap(x=>[18.4,21.0].map(z=>Object.freeze({id:'food:'+x+':'+z,kind:'food',x,z,angle:z>19.7?0:Math.PI}))));
export const FRIDGE_SPOT=Object.freeze({id:'fridge',kind:'fridge',x:FRIDGE_ACCESS[0],z:FRIDGE_ACCESS[1]});
const routeCache=new Map();
function foodRoute(agent,seat){
 const first=standingRoute(agent,FRIDGE_SPOT);if(!first)return null;
 const approach=[seat.x,seat.z+(seat.z>19.7?1:-1)*.82],target=[seat.x,seat.z];
 if(!segmentClear(approach,target,OBSTACLES,.29,['dining-chair:'+seat.x+':'+seat.z]))return null;
 const second=findPath([FRIDGE_SPOT.x,FRIDGE_SPOT.z],approach,OBSTACLES);
 const direct=findPath(first[1],approach,OBSTACLES);return second&&direct?{path:[...first,...second.slice(1),target],pickup:lengthOf(first),returnPath:[first[0],...direct,target]}:null;
}
export function mealRoute(agent,seat){const key=JSON.stringify([agent.id,seat.id,'meal']);if(!routeCache.has(key))routeCache.set(key,foodRoute(agent,seat));return routeCache.get(key);}

function standingRoute(agent,spot){const [x,z]=agent.seat,home=[x,z+1.08];for(const direction of [1,-1]){const portal=[x+direction*1.05,z+1.10];if(!segmentClear(home,portal,OBSTACLES,.29,['chair:'+agent.id]))continue;const path=findPath(portal,[spot.x,spot.z],OBSTACLES);if(path)return [home,...path];}return null;}

export function routeFor(agent,seat){
 const key=JSON.stringify([agent.id,agent.seat,seat.id,seat.x,seat.z,seat.kind]);
 if(!routeCache.has(key))routeCache.set(key,['chat','walk'].includes(seat.kind)?standingRoute(agent,seat):routeBetween(agent,seat,OBSTACLES));
 const path=routeCache.get(key);return path?path.map(p=>[...p]):null;
}
export function lengthOf(path){return path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-path[i][0],p[1]-path[i][1]),0);}
export function pointAt(path,d){
 let remaining=Math.max(0,d),angle=0;
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z,len=Math.hypot(dx,dz);
  if(!len)continue;
  angle=Math.atan2(-dx,-dz);
  if(remaining<=len)return {x:x+dx*remaining/len,z:z+dz*remaining/len,angle};
  remaining-=len;
 }
 const [x,z]=path.at(-1);return {x,z,angle};
}
export class LoungeState{
 constructor({random=Math.random,autonomous=false,deskFocus=false}={}){this.moves=new Map();this.history=new Map();this.random=random;this.autonomous=autonomous;this.deskFocus=deskFocus;this.time=0;}
 study(a,previous=''){return {kind:'study',topic:studyTopic(a.role,this.random,previous),pose:['typing','reading','mouse'][Math.min(2,Math.floor(this.random()*3))],until:this.time+16+this.random()*12};}
 update(agents,dt){
  const safeDt=Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0));this.time+=safeDt;
  const byId=new Map(agents.map(a=>[a.id,a]));
  for(const id of this.history.keys())if(!byId.has(id))this.history.delete(id);
  for(const [id,m] of this.moves){
   if(!byId.has(id)){this.moves.delete(id);this.history.delete(id);continue;}
   const idle=byId.get(id).status==='idle';if(!idle)m.returning=true;
   if(m.pickup!==undefined&&!m.returning&&!m.picked&&m.distance>=m.pickup-1e-5){m.pickupLeft-=safeDt;if(m.pickupLeft<=0)m.picked=true;}
   if(idle&&this.autonomous&&!m.returning&&m.distance>=m.total){m.dwell-=safeDt;if(m.dwell<=0)m.returning=true;}
   const returning=!!m.returning;
   if(returning&&m.returnPath&&m.distance>=m.total-1e-5){m.path=m.returnPath;m.total=lengthOf(m.path);m.distance=m.total;m.returnPath=null;}
   const pause=!returning&&m.pickup!==undefined&&!m.picked&&m.distance>=m.pickup-1e-5;
   if(!pause){m.distance=Math.max(0,Math.min(m.total,m.distance+(returning?-1:1)*safeDt*(returning&&!idle?4.1:2.5)));if(!returning&&m.pickup!==undefined&&!m.picked)m.distance=Math.min(m.distance,m.pickup);}
   if(returning&&m.distance===0){this.moves.delete(id);const a=byId.get(id);this.history.set(id,this.deskFocus&&idle?{...this.study(a,m.topic),last:m.seat.id}:{last:m.seat.id,ready:this.time+(idle?1+this.random()*2:0)});}
  }
  for(const a of agents){
   if(a.status!=='idle'){this.history.delete(a.id);continue;}
   if(this.moves.has(a.id))continue;
   let previous=this.history.get(a.id);
   if(this.deskFocus){
    if(!previous?.kind){previous=this.study(a,previous?.topic);previous.until=this.time+5+this.random()*25;this.history.set(a.id,previous);}
    if(previous.until>this.time)continue;
    // Short study sessions alternate with longer social, dining and leisure breaks.
    if(previous.kind==='phone'){this.history.set(a.id,this.study(a,previous.topic));continue;}
    const roll=this.random();
    if(roll<.06){this.history.set(a.id,this.study(a,previous.topic));continue;}
    if(roll<.30){this.history.set(a.id,{...previous,kind:'phone',until:this.time+20+this.random()*16});continue;}
   }else if(previous&&previous.ready>this.time)continue;
   const taken=new Set([...this.moves.values()].map(m=>m.seat.id));
   let options=LOUNGE_SEATS.filter(s=>!taken.has(s.id));
   if(this.autonomous){
    options=[...options,...ROAM_SPOTS.filter(s=>!taken.has(s.id))];
    if(this.deskFocus&&![...this.moves.values()].some(m=>m.pickup!==undefined&&!m.picked&&!m.returning))options.push(...FOOD_SEATS.filter(s=>!taken.has(s.id)));
    const mates={'game-1':'game-2','game-2':'game-1','coffee-1':'coffee-2','coffee-2':'coffee-1','coffee-3':'coffee-4','coffee-4':'coffee-3','chat-1':'chat-2','chat-2':'chat-1'};
    const preference=this.random();const preferred=preference<.30?'coffee':preference<.53?'food':preference<.77?'chat':preference<.94?'game':'walk';
    options=options.map(s=>({s,score:this.random()+(taken.has(mates[s.id])?(this.deskFocus?.25:.9):0)-(previous?.last===s.id?2:0)+(this.deskFocus&&s.kind===preferred?3:0)})).sort((a,b)=>b.score-a.score).map(x=>x.s);
   }
   for(const seat of options){const meal=seat.kind==='food'?mealRoute(a,seat):null;const path=seat.kind==='food'?meal?.path:routeFor(a,seat);if(!path)continue;this.moves.set(a.id,{seat,path,total:lengthOf(path),distance:0,dwell:seat.kind==='food'?30+this.random()*20:seat.kind==='walk'?6+this.random()*9:seat.kind==='game'?35+this.random()*20:25+this.random()*20,returning:false,topic:previous?.topic,...(meal?{pickup:meal.pickup,pickupLeft:3.5,picked:false,returnPath:meal.returnPath}:{})});break;}
   if(this.deskFocus&&!this.moves.has(a.id))this.history.set(a.id,this.study(a,previous?.topic));
  }
  const states=new Map();
  for(const a of agents){
   const m=this.moves.get(a.id);
   if(!m){const h=this.history.get(a.id),sim=a.status==='idle'&&this.deskFocus;states.set(a.id,{x:a.seat[0],z:a.seat[1]+1.08,angle:0,activity:sim?(h?.kind==='phone'?'phone':'study'):'desk',topic:sim?h?.topic:undefined,pose:sim?h?.pose:undefined,atDesk:true,walking:false,standing:false});continue;}
   const p=pointAt(m.path,m.distance);
   const arrived=!m.returning&&a.status==='idle'&&m.distance>=m.total-1e-5;
   const pickup=!m.returning&&m.pickup!==undefined&&!m.picked&&m.distance>=m.pickup-1e-5;
   const walking=!arrived&&!pickup&&m.distance>0;
   const standing=pickup||arrived&&['chat','walk'].includes(m.seat.kind);
   states.set(a.id,{...p,angle:pickup?0:arrived?(m.seat.angle??(m.seat.id==='chat-1'?-Math.PI/2:m.seat.id==='chat-2'?Math.PI/2:0)):p.angle+(m.returning?Math.PI:0),activity:pickup?'fridge':arrived?m.seat.kind:walking?'walking':'desk',walking,standing,atDesk:!arrived&&!pickup&&!walking,carrying:!m.returning&&m.picked===true,returning:walking&&m.returning,workReturn:walking&&m.returning&&a.status!=='idle',seatId:arrived?m.seat.id:null});
  }
  return states;
 }
}
export function gamingActive(states){return [...states.values()].some(p=>p.activity==='game');}

export function socialPairs(states){
 const entries=[...states.entries()];const groups=[['game-1','game-2'],['coffee-1','coffee-2'],['coffee-3','coffee-4'],['chat-1','chat-2']];
 return groups.flatMap(([a,b])=>{
  const first=entries.find(([,s])=>s.seatId===a),second=entries.find(([,s])=>s.seatId===b);
  return first&&second?[{a:first[0],b:second[0],kind:first[1].activity}]:[];
 });
}
export function activityText(state){
 if(state?.activity==='study')return state.topic||'Изучает материалы';
 if(state?.activity==='phone')return 'Смотрит социальные сети';
 if(state?.activity==='fridge')return 'Берёт еду из холодильника';
 if(state?.activity==='food')return 'Обедает';
 if(state?.activity==='chat')return 'Общается (анимация)';
 if(state?.activity==='walk')return 'Осматривает офис';
 if(state?.activity==='game')return 'Играет в GTA VI';
 if(state?.activity==='coffee')return 'Пьёт кофе';
 if(state?.walking)return state.returning?(state.workReturn===false?'Возвращается к столу':'Возвращается к работе'):'Прогуливается по офису';
 return 'За рабочим столом';
}
