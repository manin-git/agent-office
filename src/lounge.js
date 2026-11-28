import * as T from 'three';
import {soft} from './visuals.js';
import {FRIDGE_POSITION,COFFEE_TABLE_Z} from './state.js';
const m=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.65,...opts});
const dark=m(0x242932),black=m(0x12151b),wood=m(0x997451),tan=m(0xa36f46),fabric=m(0x4c5261),cream=m(0xe9e3d7),steel=m(0x656d75,{metalness:.6}),accent=m(0xffa133,{emissive:0xff8b21,emissiveIntensity:.8}),blue=m(0x4bdaff,{emissive:0x3ac9ff,emissiveIntensity:1.4});
function couch(p,x,z,w,material){
 soft(p,x,.25,z,w,.42,1.2,material,.14);
 soft(p,x,.88,z+.5,w,.69,.32,material,.13);
 for(const s of [-1,1])soft(p,x+s*(w/2-.13),.63,z,.26,.46,1.15,material,.12);
 for(const s of [-1,1]){soft(p,x+s*w*.21,.55,z-.05,w*.41,.22,.86,material,.10);soft(p,x+s*w*.21,.89,z+.34,w*.40,.49,.22,s===1?cream:material,.08);}
}
function textTexture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function panel(p,x,y,z,w,h,texture){const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false}));mesh.position.set(x,y,z);p.add(mesh);return mesh;}
function cup(p,x,y,z){const o=new T.Mesh(new T.CylinderGeometry(.09,.07,.16,16),cream);o.position.set(x,y,z);p.add(o);const coffee=new T.Mesh(new T.CircleGeometry(.072,16),m(0x56321f));coffee.rotation.x=-Math.PI/2;coffee.position.set(x,y+.081,z);p.add(coffee);const handle=new T.Mesh(new T.TorusGeometry(.055,.012,6,16),cream);handle.position.set(x+.09,y,z);p.add(handle);}
function controller(p,x,y,z){soft(p,x,y,z,.32,.075,.16,cream,.035);soft(p,x,y+.045,z,.13,.02,.10,black,.008);for(const s of [-1,1])soft(p,x+s*.11,y-.01,z+.065,.105,.08,.15,cream,.04);}
export function buildLounge(scene){
 const p=new T.Group();p.name='Agent lounge';scene.add(p);
 soft(p,0,-.25,12.8,20,.50,7.6,dark,.03);soft(p,0,.015,12.8,19.7,.05,7.6,m(0x45484f),.015);
 // Front cutaway; the north entrance remains fully open.
 for(const x of [-9.83,9.83])soft(p,x,.65,12.8,.20,1.3,7.6,dark,.03);
 
 for(const x of [-9.72,9.72])soft(p,x,1.30,12.8,.06,.04,7.5,accent,.008);
 
 // Open room divider between gaming and coffee seating.
 soft(p,-.85,.46,13.9,.12,.92,4.5,steel,.025);
 soft(p,-.85,.98,13.9,.08,.04,4.5,accent,.008);
 soft(p,-5.65,.07,13.2,6.3,.035,5.2,m(0x313747),.02);
 soft(p,4.8,.07,13.2,7.8,.035,5.2,m(0x37332f),.02);
 couch(p,-5.65,14.8,3.65,fabric);
 couch(p,2.9,14.8,3.3,tan);
 couch(p,6.75,14.8,3.3,tan);
 // Television and vertical white/black console with an illuminated center seam.
 soft(p,-5.65,.43,10.05,4.8,.78,.82,wood,.07);
 soft(p,-5.65,1.91,10.04,4.55,2.45,.20,black,.055);
 soft(p,-5.65,.89,10.15,.72,.25,.34,black,.02);
 const off=textTexture(1024,576,(g,w,h)=>{g.fillStyle='#080d15';g.fillRect(0,0,w,h);g.fillStyle='#283746';g.font='26px sans-serif';g.textAlign='center';g.fillText('STANDBY',w/2,h/2);});
 // Original typographic homage, no Rockstar image assets or remote calls.
 const on=textTexture(1024,576,(g,w,h)=>{
  const bg=g.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#11152e');bg.addColorStop(.52,'#612956');bg.addColorStop(1,'#f19b62');g.fillStyle=bg;g.fillRect(0,0,w,h);
  const sun=g.createLinearGradient(0,80,0,480);sun.addColorStop(0,'#ffe099');sun.addColorStop(1,'#ec5bb0');g.fillStyle=sun;g.beginPath();g.arc(w/2,280,220,0,Math.PI*2);g.fill();
  g.textAlign='center';g.font='900 330px sans-serif';g.fillStyle='#da6d9e';g.strokeStyle='#43264c';g.lineWidth=8;g.strokeText('VI',w/2,410);g.fillText('VI',w/2,410);
  g.font='900 150px sans-serif';g.strokeStyle='#12131d';g.lineWidth=15;g.strokeText('GTA',w/2,285);g.fillStyle='#fff6e9';g.fillText('GTA',w/2,285);
  g.font='bold 24px monospace';g.fillText('MANIN / GAME LOUNGE',w/2,535);
 });
 const screen=panel(p,-5.65,1.91,10.151,4.38,2.29,off);
 soft(p,-3.55,.99,10.24,.33,.70,.43,black,.06);
 for(const s of [-1,1]){const shell=soft(p,-3.55+s*.18,1.01,10.24,.10,.76,.49,cream,.04);shell.rotation.z=s*.09;}
 const consoleLed=soft(p,-3.55,1.02,10.47,.075,.48,.035,blue,.01);
 controller(p,-4.1,.87,10.32);controller(p,-4.55,.87,10.32);
 const light=new T.PointLight(0xe269cf,0,5.5,2);light.position.set(-5.65,1.7,10.7);p.add(light);
 // Coffee bar, espresso machine, cups and seating-side tables.
 soft(p,6.75,.58,10.1,4.35,1.10,.95,dark,.06);
 soft(p,6.75,1.18,10.1,4.4,.12,1.04,wood,.03);
 soft(p,6.75,1.56,10.0,1.30,.65,.65,steel,.08);
 soft(p,6.75,1.51,10.37,.96,.36,.10,black,.035);
 soft(p,6.75,1.43,10.48,.26,.09,.22,steel,.02);
 for(const x of [5.4,5.7,7.8,8.1])cup(p,x,1.34,10.15);
 for(const x of [2.9,6.75]){soft(p,x,.24,COFFEE_TABLE_Z,.20,.47,.20,steel,.035);soft(p,x,.51,COFFEE_TABLE_Z,1.6,.13,.80,wood,.06);cup(p,x-.32,.66,COFFEE_TABLE_Z);cup(p,x+.32,.66,COFFEE_TABLE_Z);}

 // Dining annex, continuous floor and open access from the lounge.
 soft(p,0,-.25,19.6,20,.50,6.0,dark,.03);soft(p,0,.015,19.6,19.7,.05,6.0,m(0x45484f),.015);
 for(const x of [-9.83,9.83]){soft(p,x,.65,19.6,.20,1.3,6.0,dark,.03);soft(p,x,1.30,19.6,.06,.04,5.9,accent,.008);}
 soft(p,0,.36,22.48,19.8,.72,.2,dark,.03);soft(p,0,.72,22.36,19.5,.05,.06,accent,.008);
 soft(p,3,.069,19.7,5.5,.035,4.8,m(0x37332f),.02);
 // Tall two-door refrigerator, with interior shelves and hinged upper door.
 const fridge=new T.Group();fridge.position.set(FRIDGE_POSITION[0],0,FRIDGE_POSITION[1]);p.add(fridge);
 soft(fridge,0,1.2,-.16,1.65,2.4,.75,steel,.10);
 soft(fridge,0,1.57,.20,1.42,1.46,.10,black,.03);
 for(const y of [1.13,1.55,1.98]){soft(fridge,0,y,.30,1.35,.045,.42,cream,.01);for(const x of [-.42,.05,.42])soft(fridge,x,y+.13,.28,.18,.22,.18,x===.05?tan:cream,.025);}
 const door=new T.Group();door.position.set(-.81,0,.43);fridge.add(door);
 soft(door,.81,1.66,0,1.62,1.46,.15,cream,.07);soft(door,1.45,1.63,.10,.075,.50,.07,steel,.018);
 soft(fridge,0,.46,.43,1.62,.86,.15,cream,.06);soft(fridge,.62,.51,.54,.075,.38,.07,steel,.018);
 // Dining table with four chairs, plates, bowls and bottles.
 soft(p,3,.88,19.7,3.7,.16,1.6,wood,.08);for(const x of [1.55,4.45])soft(p,x,.43,19.7,.22,.82,1.25,steel,.03);
 for(const x of [2.1,3.9])for(const z of [18.40,21.0]){const side=z>19.7?1:-1;soft(p,x,.48,z,.78,.16,.72,dark,.08);soft(p,x,.89,z+side*.32,.77,.70,.13,tan,.06);for(const dx of [-.27,.27])for(const dz of [-.23,.23])soft(p,x+dx,.22,z+dz,.08,.44,.08,steel,.01);const plate=new T.Mesh(new T.CylinderGeometry(.22,.20,.04,24),cream);plate.position.set(x,1.0,19.7+side*.44);p.add(plate);}
 for(const x of [2.45,3.55]){cup(p,x,1.05,19.7);soft(p,x+.2,1.05,19.7,.12,.20,.12,blue,.025);}
 let active=false;consoleLed.visible=false;
 return {setFridge(value,dt){door.rotation.y+=((value?-1.15:0)-door.rotation.y)*(1-Math.exp(-dt*7));},setGaming(value){if(active===value)return;active=value;screen.material.map=active?on:off;screen.material.needsUpdate=true;consoleLed.visible=active;light.intensity=active?4:0;}};
}
