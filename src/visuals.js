import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {DIRECTOR_GLASS} from './state.js';

const material=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.65,...opts});
const graphite=material(0x252830),steel=material(0x454c55,{metalness:.55,roughness:.4}),wood=material(0x9c724d),leather=material(0x9d633e,{roughness:.83}),linen=material(0xc2b8a8),black=material(0x15191f),green=material(0x477b52),amber=material(0xffa133,{emissive:0xff8c22,emissiveIntensity:1.4}),cyan=material(0x53d9e2,{emissive:0x1fa6bd,emissiveIntensity:.9});
const glass=new T.MeshStandardMaterial({color:0x8bc7d1,transparent:true,opacity:.16,roughness:.16,metalness:.05,depthWrite:false,side:T.DoubleSide});
const geometry=new Map();
function rounded(w,h,d,r){const k=[w,h,d,r].join('/');if(!geometry.has(k))geometry.set(k,new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2,h/2,d/2)));return geometry.get(k);}
export function soft(p,x,y,z,w,h,d,m,r=.06){const o=new T.Mesh(rounded(w,h,d,r),m);o.position.set(x,y,z);o.castShadow=m!==glass;o.receiveShadow=m!==glass;p.add(o);return o;}
function rod(p,a,b,r,m){const v=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(v);const o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),8),m);o.position.copy(v.add(q).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());o.castShadow=true;p.add(o);return o;}
function ball(p,x,y,z,r,m,s=[1,1,1]){const o=new T.Mesh(new T.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.scale.set(...s);o.castShadow=true;p.add(o);return o;}
function sign(p,x,y,z,w,h,lines,angle=0){const c=document.createElement('canvas');c.width=768;c.height=256;const g=c.getContext('2d');g.fillStyle='#1b1f26';g.fillRect(0,0,768,256);g.fillStyle='#ffa133';g.fillRect(0,0,12,256);g.fillStyle='#eee7df';g.font='bold 55px sans-serif';g.fillText(lines[0],34,104);g.fillStyle='#c6cbd1';g.font='25px monospace';g.fillText(lines[1],36,166);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}));o.position.set(x,y,z);o.rotation.y=angle;p.add(o);}
function partition(p,x,z,w,angle=0){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;p.add(g);soft(g,0,1.08,0,w,2.12,.035,glass,.005);for(const xx of [-w/2,0,w/2])soft(g,xx,1.1,0,.055,2.2,.065,steel,.01);for(const yy of [.08,2.18])soft(g,0,yy,0,w,.055,.065,steel,.01);return g;}
function rug(p,x,z,w,d,accent=0xffa133){soft(p,x,.068,z,w,.025,d,material(0x30343b),.012);const m=material(accent);for(const side of [-1,1])soft(p,x+side*(w/2-.12),.085,z,.035,.012,d-.24,m,.005);}
function planter(p,x,z){soft(p,x,.22,z,.68,.42,.68,graphite,.08);for(let i=0;i<8;i++){const a=i*2.399;const dx=Math.cos(a)*.28,dz=Math.sin(a)*.28;rod(p,[x,.4,z],[x+dx,.9+i%3*.13,z+dz],.016,green);const leaf=ball(p,x+dx,.91+i%3*.13,z+dz,.23,green,[.55,1.45,.38]);leaf.rotation.z=Math.sin(a)*.75;leaf.rotation.y=a;}}
function books(p,x,y,z){for(let i=0;i<4;i++)soft(p,x+(i-1.5)*.12,y+.14,z,.095,.28,.23,[linen,amber,graphite,cyan][i],.009);}
export function furnish(p){
 // Low cutaway partitions preserve visibility in an overhead camera.
 for(const [x,z,w,angle] of DIRECTOR_GLASS)partition(p,x,z,w,angle);
 rug(p,-6.525,-8.25,5.45,7.12);
 soft(p,-6.325,2.18,-4.5,1.55,.055,.065,steel,.01);
 partition(p,7.45,-5.55,3.3);partition(p,5.75,-7.1,3.0,Math.PI/2);
 sign(p,-6.4,3.1,-12.63,4.9,.42,['DIRECTOR OFFICE','01 / MANAGEMENT']);
 sign(p,7.5,3.15,-12.63,3.4,.55,['SERVER LAB','07 / INFRASTRUCTURE']);
 // A central illuminated aisle with two subtly raised architectural islands.
 for(const x of [-3,3]){soft(p,x,.065,.65,.075,.025,8.0,amber,.008);}
 for(const x of [-8.8,8.8]){soft(p,x,.075,.65,.07,.04,8.2,cyan,.01);}
 // Timber slats, acoustic panels and wall washer strips.
 for(let i=0;i<18;i++)soft(p,-3+i*.31,1.7,-12.63,.09,3.32,.07,wood,.012);
 soft(p,0,3.46,-12.55,19.5,.06,.08,amber,.01);
 for(let i=0;i<9;i++)soft(p,-9.73,2.05,-11.8+i*.36,.07,2.5,.14,wood,.012);
 // Lounge upgrades; existing seating is dressed, not replaced.
 rug(p,-5.8,6.15,4.9,2.9);
 for(const x of [-7.0,-5.7,-4.4]){soft(p,x,.79,7.22,.98,.18,.68,leather,.08);soft(p,x,1.04,7.34,.57,.45,.22,x===-5.7?linen:graphite,.1);}
 soft(p,-5.9,.53,5.8,.48,.075,.32,linen,.03);ball(p,-5.45,.62,5.7,.13,amber);
 // Coffee bar and shelves.
 soft(p,4.8,1.29,7.3,4.95,.12,1.1,graphite,.04);
 soft(p,4.8,1.65,7.43,.9,.55,.55,steel,.08);
 soft(p,4.8,1.73,7.1,.7,.24,.07,black,.02);
 for(const x of [3.7,4.05,5.7,6.02]){soft(p,x,1.43,7.14,.16,.22,.16,linen,.035);}
 for(const x of [3.5,5,6.5]){rod(p,[x,.05,6.23],[x,.55,6.23],.055,steel);soft(p,x,.61,6.23,.52,.12,.52,leather,.07);}
 sign(p,4.7,1.04,6.77,2.2,.36,['COFFEE / LAB','MANIN STUDIO']);
 for(const [x,z] of [[-8.8,4.9],[8.75,4.9],[-3.1,-7.5],[3.2,-7.5]])planter(p,x,z);
 // A real 3D illuminated decorative core (not telemetry).
 const core=new T.Group();core.position.set(0,.15,7.05);p.add(core);
 soft(core,0,.08,0,1.85,.16,1.85,graphite,.12);soft(core,0,.2,0,1.68,.08,1.68,amber,.03);
 const orb=new T.Group();orb.position.y=.83;core.add(orb);for(const a of [-1,0,1])for(const b of [-1,0,1]){if((a+b)%2===0)soft(orb,a*.29,b*.29,0,.24,.24,.24,cyan,.02);}
 return {orb};
}
export function streetCharacter(parent,a){
 const g=new T.Group();parent.add(g);
 const cloth=material(a.color),cap=material(a.cap),skin=material([0xe7bb94,0xb9805b,0xd8a17e,0x9e684a,0xe2b48e,0xc98f69,0xe1b18e][['director','marketing','content','automation','design','audit','monitor'].indexOf(a.id)]??0xe2b48e);
 const hair=material(0x30282a),pants=material(0x272e37),shoe=material(0xe6e0d8);
 // Seated streetwear proportions, rounded surfaces, articulated shoulders.
 const body=soft(g,0,1.04,.025,.59,.54,.4,cloth,.14);soft(g,0,.83,-.195,.34,.14,.06,cloth,.025);
 ball(g,0,1.28,.19,.24,cloth,[1.1,.78,.83]);
 const head=new T.Group();head.position.set(0,1.49,0);g.add(head);
 ball(head,0,0,0,.30,skin,[1,.94,.92]);ball(head,0,.08,.11,.29,hair,[1,.8,.83]);
 const headwear=new T.Group();head.add(headwear);ball(headwear,0,.17,0,.315,cap,[1,.51,.98]);soft(headwear,0,.125,-.255,.53,.055,.35,cap,.024);
 for(const s of [-1,1]){ball(head,s*.29,-.015,0,.073,skin,[.7,1,.85]);ball(head,s*.105,-.015,-.266,.037,black,[.8,1.1,.5]);}
 ball(head,0,-.065,-.27,.045,skin,[.75,1,.75]);soft(head,0,-.135,-.265,.105,.019,.018,hair,.008);
 const eyewear=new T.Group();head.add(eyewear);{for(const s of [-1,1]){const frame=soft(eyewear,s*.115,-.018,-.285,.16,.105,.022,steel,.013);frame.material=steel;ball(eyewear,s*.115,-.018,-.30,.035,black,[1,1,.4]);}soft(eyewear,0,-.018,-.294,.075,.023,.02,steel,.008);}
 const longHair=new T.Group();head.add(longHair);for(const s of [-1,1])soft(longHair,s*.235,-.12,.105,.13,.43,.19,hair,.06);eyewear.visible=['director','audit','automation'].includes(a.id);longHair.visible=['content','design'].includes(a.id);
 const headphones=new T.Mesh(new T.TorusGeometry(.215,.035,8,24,Math.PI),steel);headphones.rotation.x=Math.PI/2;headphones.rotation.z=Math.PI;headphones.position.set(0,1.29,.02);g.add(headphones);for(const s of [-1,1])soft(g,s*.23,1.22,.015,.10,.18,.15,black,.04);
 const seatedLegs=new T.Group();g.add(seatedLegs);const standingLegs=[];for(const s of [-1,1]){soft(seatedLegs,s*.17,.71,-.22,.24,.22,.48,pants,.06);soft(seatedLegs,s*.17,.42,-.40,.23,.42,.24,pants,.05);soft(seatedLegs,s*.17,.17,-.48,.28,.17,.43,shoe,.06);soft(seatedLegs,s*.17,.09,-.48,.28,.045,.43,black,.02);const leg=new T.Group();leg.position.set(s*.17,.82,0);g.add(leg);soft(leg,0,-.23,0,.23,.46,.25,pants,.06);soft(leg,0,-.62,0,.21,.36,.23,pants,.05);soft(leg,0,-.82,-.09,.28,.17,.43,shoe,.06);soft(leg,0,-.90,-.09,.28,.045,.43,black,.02);leg.visible=false;standingLegs.push(leg);}
 const arms=[];for(const s of [-1,1]){const arm=new T.Group();arm.position.set(s*.335,1.21,0);g.add(arm);soft(arm,0,-.17,0,.21,.36,.23,cloth,.065);soft(arm,0,-.32,-.15,.19,.19,.30,cloth,.05);ball(arm,0,-.32,-.33,.105,skin,[.86,.72,1]);arms.push(arm);}
 const indicator=new T.Mesh(new T.RingGeometry(.49,.55,40),new T.MeshBasicMaterial({color:0x65d6a1,transparent:true,opacity:.8,side:T.DoubleSide}));indicator.rotation.x=-Math.PI/2;indicator.position.y=.075;g.add(indicator);
 const coffee=new T.Group();coffee.position.set(0,-.28,-.39);arms[1].add(coffee);const mug=new T.Mesh(new T.CylinderGeometry(.083,.072,.15,16),linen);coffee.add(mug);const handle=new T.Mesh(new T.TorusGeometry(.05,.012,6,16),linen);handle.position.x=.08;coffee.add(handle);coffee.visible=false;const gamepad=new T.Group();gamepad.position.set(0,.89,-.47);g.add(gamepad);soft(gamepad,0,0,0,.34,.075,.17,linen,.035);soft(gamepad,0,.04,0,.13,.025,.10,black,.01);for(const s of [-1,1])soft(gamepad,s*.12,-.02,.06,.11,.075,.15,linen,.035);gamepad.visible=false;
 const phone=new T.Group();phone.position.set(0,-.32,-.39);arms[1].add(phone);soft(phone,0,0,0,.14,.25,.035,black,.015);soft(phone,0,0,.021,.115,.218,.008,cyan,.006);for(let i=0;i<4;i++)soft(phone,0,.065-i*.04, .027,.085,.017,.005,i%2?linen:graphite,.002);phone.visible=false;
 const food=new T.Group();food.position.set(0,-.32,-.38);arms[1].add(food);soft(food,0,0,0,.24,.09,.18,linen,.03);soft(food,0,.06,0,.19,.065,.14,wood,.025);soft(food,0,.105,0,.18,.035,.13,green,.015);soft(food,0,.135,0,.19,.04,.14,linen,.02);food.visible=false;
 g.traverse(o=>o.userData.agent=a.id);const applyAppearance=look=>{cloth.color.setHex(look.color);cap.color.setHex(look.cap);if(Number.isInteger(look.skin))skin.color.setHex(look.skin);eyewear.visible=!!look.glasses;longHair.visible=!!look.longHair;headwear.visible=look.headwear!=='none';};return {g,arms,body,head,indicator,seatedLegs,standingLegs,coffee,gamepad,phone,food,applyAppearance};
}
