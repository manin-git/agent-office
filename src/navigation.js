import {TEAM,DIRECTOR_GLASS,FRIDGE_POSITION,COFFEE_TABLE_Z} from './state.js';
// Navigation footprints are in world X/Z coordinates. Seats have explicit access portals.
export function buildObstacles(team){
 const r=(id,x,z,w,d)=>({id,minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
 const a=[];
 for(const t of team){const [x,z]=t.seat;a.push(r('desk:'+t.id,x,z,t.id==='director'?3.5:3.2,1.45),r('chair:'+t.id,x,z+1.15,1.0,.85));}
 a.push(r('server-glass-front',7.45,-5.55,3.3,.07),r('server-glass-side',5.75,-7.1,.07,3));

 for(const [x,z,w,angle] of DIRECTOR_GLASS)a.push(r('director-glass',x,z,angle===0?w:.07,angle===0?.07:w));
 for(let i=0;i<3;i++)a.push(r('server',6.4+i*1.05,-6.85,.92,1.1));
 a.push(r('old-sofa',-5.8,7,4,1.1),r('old-table',-5.8,5.8,1.32,1.32),r('old-bar',4.8,7.3,4.95,1.1),r('core',0,7.05,1.85,1.85));
 for(const x of [3.5,5,6.5])a.push(r('bar-stool',x,6.23,.52,.52));
 for(const [x,z] of [[-8.8,-3.4],[-8.8,6.8],[8.6,7.5],[8.6,-4.4],[-2.9,-7.6],[3.2,6.9],[-8.8,4.9],[8.75,4.9],[-3.1,-7.5],[3.2,-7.5]])a.push(r('plant',x,z,.68,.68));
 a.push(r('divider',-.85,13.9,.12,4.5),r('tv',-5.65,10.05,4.8,.82),r('coffee-bar',6.75,10.1,4.4,1.04),r('game-sofa',-5.65,14.8,3.65,1.2),r('coffee-sofa-1',2.9,14.8,3.3,1.2),r('coffee-sofa-2',6.75,14.8,3.3,1.2));
 for(const x of [2.9,6.75])a.push(r('coffee-table',x,COFFEE_TABLE_Z,1.6,.8));
 a.push(r('fridge',...FRIDGE_POSITION,1.75,1.05),r('dining-table',3,19.7,3.7,1.6));
 for(const x of [2.1,3.9])for(const z of [18.4,21.0])a.push(r('dining-chair:'+x+':'+z,x,z,.78,.75));
 return a;
}

export function segmentClear(a,b,obstacles,padding=.29,ignore=[]){
 if(![...a,...b].every(Number.isFinite))return false;
 if([a,b].some(([x,z])=>x< -9.42||x>9.42||z< -12.28||z>22.08))return false;
 for(const o of obstacles){
  if(ignore.includes(o.id))continue;
  let lo=0,hi=1,hit=true;
  for(const [v,d,min,max] of [[a[0],b[0]-a[0],o.minX-padding,o.maxX+padding],[a[1],b[1]-a[1],o.minZ-padding,o.maxZ+padding]]){
   if(Math.abs(d)<1e-9){if(v<min||v>max){hit=false;break;}}else{const t1=(min-v)/d,t2=(max-v)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi){hit=false;break;}}
  }
  if(hit)return false;
 }
 return true;
}

export function findPath(start,goal,obstacles){
 const step=.25,originX=-9.25,originZ=-12.25,W=75,H=138;
 const xy=(i)=>[originX+(i%W)*step,originZ+Math.floor(i/W)*step];
 const free=new Uint8Array(W*H);for(let i=0;i<free.length;i++){const p=xy(i);free[i]=segmentClear(p,p,obstacles)?1:0;}
 function attach(p){const ix=Math.round((p[0]-originX)/step),iz=Math.round((p[1]-originZ)/step);let best=-1,dist=Infinity;for(let z=iz-4;z<=iz+4;z++)for(let x=ix-4;x<=ix+4;x++){if(x<0||x>=W||z<0||z>=H)continue;const i=z*W+x,q=xy(i),d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(free[i]&&d<dist&&segmentClear(p,q,obstacles)){best=i;dist=d;}}return best;}
 const begin=attach(start),end=attach(goal);if(begin<0||end<0)return null;
 const scores=new Float64Array(free.length).fill(Infinity),parents=new Int32Array(free.length).fill(-1),closed=new Uint8Array(free.length);
 const target=xy(end),heuristic=i=>{const p=xy(i);return Math.hypot(p[0]-target[0],p[1]-target[1]);};
 const open=[begin];scores[begin]=0;
 while(open.length){let k=0;for(let j=1;j<open.length;j++)if(scores[open[j]]+heuristic(open[j])<scores[open[k]]+heuristic(open[k]))k=j;const cur=open.splice(k,1)[0];if(closed[cur])continue;if(cur===end){const out=[goal];for(let i=cur;i>=0;i=parents[i])out.push(xy(i));out.push(start);out.reverse();const smooth=[out[0]];for(let i=0;i<out.length-1;){let j=out.length-1;while(j>i+1&&!segmentClear(out[i],out[j],obstacles))j--;smooth.push(out[j]);i=j;}return smooth;}
  closed[cur]=1;const cx=cur%W,cz=Math.floor(cur/W);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const x=cx+dx,z=cz+dz;if(x<0||x>=W||z<0||z>=H)continue;const n=z*W+x;if(!free[n]||closed[n]||!segmentClear(xy(cur),xy(n),obstacles))continue;const cost=scores[cur]+step*Math.hypot(dx,dz);if(cost<scores[n]){scores[n]=cost;parents[n]=cur;open.push(n);}}
 }
 return null;
}

export function routeBetween(agent,seat,obstacles){
 const [x,z]=agent.seat,home=[x,z+1.08],target=[seat.x,seat.z],approach=[seat.x,13.65];
 const sofaId=seat.kind==='game'?'game-sofa':seat.x<5?'coffee-sofa-1':'coffee-sofa-2';
 for(const direction of [1,-1]){
  const portal=[x+direction*1.05,z+1.10];
  if(!segmentClear(home,portal,obstacles,.29,['chair:'+agent.id]))continue;
  if(!segmentClear(approach,target,obstacles,.29,[sofaId]))continue;
  const path=findPath(portal,approach,obstacles);
  if(path)return [home,...path,target];
 }
 return null;
}
export const OBSTACLES=buildObstacles(TEAM);
