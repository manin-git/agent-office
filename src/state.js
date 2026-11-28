export const TEAM = Object.freeze([
{id:'director',role:'Директор',color:0x181b22,cap:0xffa133,seat:[-6.5,-9.5],demo:'working'},
{id:'marketing',role:'Маркетолог',color:0x9e343d,cap:0x242930,seat:[-5.7,-1.8],demo:'working'},
{id:'content',role:'Контент-мейкер',color:0x7755b9,cap:0x7755b9,seat:[-5.7,3.1],demo:'idle'},
{id:'automation',role:'Инженер автоматизации',color:0x28795a,cap:0x19382c,seat:[0,-1.8],demo:'working'},
{id:'design',role:'Дизайнер-разработчик',color:0xe4d9c7,cap:0xe4d9c7,seat:[0,3.1],demo:'working'},
{id:'audit',role:'Аудитор',color:0x394759,cap:0xeee5d9,seat:[5.7,3.1],demo:'waiting'},
{id:'monitor',role:'Мониторинг сервера',color:0x24566f,cap:0x252b32,seat:[5.7,-1.8],demo:'idle'}
]);
export const STATUS={working:'Работает',idle:'Свободен',waiting:'Ожидает',error:'Ошибка',unknown:'Нет данных'};
export const STATUS_COLOR={working:'#65d6a1',idle:'#8c99a8',waiting:'#ffb85c',error:'#ff6c78',unknown:'#69717e'};
export function normalizeStatus(value){
 if(typeof value!=='string')return 'unknown';
 const s=value.trim().toLowerCase();
 if(['working','running','busy','active','thinking','executing'].includes(s))return 'working';
 if(['idle','ready','completed','done'].includes(s))return 'idle';
 if(['waiting','blocked','needs_input','needs_approval','approval'].includes(s))return 'waiting';
 if(['error','failed'].includes(s))return 'error';
 return 'unknown';
}
export function mapAgents(rows, bindings={}){
 return TEAM.map(a=>{
 const key=bindings[a.id];
 const matches=typeof key==='string'&&key.length?rows.filter(r=>r&&r.id===key):[];
 return {...a,status:matches.length===1?normalizeStatus(matches[0].status):'unknown'};
 });
}
export function demoAgents(){return TEAM.map(a=>({...a,status:a.demo}));}

// Shared floor plan: glass panels [x,z,width,rotation], with a 1.55-unit doorway.
export const DIRECTOR_GLASS=Object.freeze([[-6.525,-12.0,5.75,0],[-9.4,-8.25,7.5,Math.PI/2],[-3.65,-8.25,7.5,Math.PI/2],[-8.25,-4.5,2.3,0],[-4.6,-4.5,1.9,0]]);
export const FRIDGE_POSITION=Object.freeze([3.45,10.1]);
export const FRIDGE_ACCESS=Object.freeze([3.8,11.25]);
export const COFFEE_TABLE_Z=12.4;
