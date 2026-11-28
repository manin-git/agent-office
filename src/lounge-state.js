// Deterministic, read-only visualization state. No tasks or meetings are triggered.
export const LOUNGE_SEATS=Object.freeze([
 {id:'game-1',kind:'game',x:-6.4,z:14.6},
 {id:'coffee-1',kind:'coffee',x:2.25,z:14.6},
 {id:'game-2',kind:'game',x:-4.9,z:14.6},
 {id:'coffee-2',kind:'coffee',x:3.55,z:14.6},
 {id:'coffee-3',kind:'coffee',x:6.1,z:14.6},
 {id:'coffee-4',kind:'coffee',x:7.4,z:14.6}
].map(Object.freeze));
export function routeFor(agent,seat){
 const [x,z]=agent.seat;const home=[x,z+1.08];
 const aisle=x<0?-3.1:x>0?8:3;
 const edge=x<0?-8:8;
 // Exit the chair sideways, use the cross-aisle and outer walkway.
 const entry=seat.kind==='game'?-2.55:.55;
 return [home,[aisle,home[1]],[aisle,5.25],[edge,5.25],[edge,9.25],[entry,9.25],[entry,13.4],[seat.x,13.4],[seat.x,seat.z]];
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
 constructor(){this.moves=new Map();}
 update(agents,dt){
  const safeDt=Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0));
  const byId=new Map(agents.map(a=>[a.id,a]));
  for(const [id,m] of this.moves){
   if(!byId.has(id)){this.moves.delete(id);continue;}
   const idle=byId.get(id).status==='idle';
   m.distance=Math.max(0,Math.min(m.total,m.distance+(idle?1:-1)*safeDt*2.5));
   if(!idle&&m.distance===0)this.moves.delete(id);
  }
  for(const a of agents){
   if(a.status!=='idle'||this.moves.has(a.id))continue;
   const taken=new Set([...this.moves.values()].map(m=>m.seat.id));
   const seat=LOUNGE_SEATS.find(s=>!taken.has(s.id));
   if(!seat)continue;
   const path=routeFor(a,seat);this.moves.set(a.id,{seat,path,total:lengthOf(path),distance:0});
  }
  const states=new Map();
  for(const a of agents){
   const m=this.moves.get(a.id);
   if(!m){states.set(a.id,{x:a.seat[0],z:a.seat[1]+1.08,angle:0,activity:'desk',walking:false});continue;}
   const p=pointAt(m.path,m.distance);
   const seated=a.status==='idle'&&m.distance>=m.total-1e-5;
   const walking=!seated&&m.distance>0;
   states.set(a.id,{...p,angle:seated?0:p.angle+(a.status==='idle'?0:Math.PI),activity:seated?m.seat.kind:walking?'walking':'desk',walking});
  }
  return states;
 }
}
export function gamingActive(states){return [...states.values()].some(p=>p.activity==='game');}
