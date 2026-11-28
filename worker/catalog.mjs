// Strip all data except identity, provider, paused flag and observed status.
const clean=(v,n=120)=>typeof v==='string'?v.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu,' ').trim().slice(0,n):'';
export const botKey=(id,server='')=>JSON.stringify([server,id]);
export function catalogFrom(roster,ps,showTasks=false){
 if(!Array.isArray(roster?.bots))throw Error('Invalid bot roster');
 const entries=[],seen=new Set(),duplicates=new Set();
 for(const b of roster.bots.slice(0,1000)){
  if(typeof b?.id!=='string'||!b.id||b.id.length>256||!clean(b.name))continue;
  const server=clean(b.server?.on,256);const key=botKey(b.id,server);
  if(seen.has(key)){duplicates.add(key);continue;}seen.add(key);
  entries.push({key,id:b.id,name:clean(b.name),server,model:clean(b.agent,48),paused:b.paused===true,status:b.paused===true?'waiting':'unknown'});
 }
 const bots=entries.filter(b=>!duplicates.has(b.key));
 // A worktree names its bot, not its stable ID. Use only unambiguous names and
 // locally reported rows; never attach a remote bot to a similarly named local bot.
 const work=Array.isArray(ps?.worktrees)?ps.worktrees:[];
 for(const b of bots){
  if(b.paused||b.server||bots.filter(x=>x.name===b.name).length!==1)continue;
  const own=work.filter(w=>w?.bot===b.name&&(!w.hostId||w.hostId==='local')&&!w.isArchived);
  const active=own.flatMap(w=>Array.isArray(w.agents)?w.agents:[]).filter(a=>a&&!a.restoredUnconfirmed&&(a.hasLivePty||a.structuredHostOwned||a.address));
  const busy=active.find(a=>a.state==='working'),waiting=active.find(a=>a.state==='waiting'||a.state==='blocked');
  const home=own.filter(w=>w.botHome===true);
  b.status=busy?'working':waiting?'waiting':home.length>0&&active.length>0&&active.every(a=>a.state==='done')?'idle':'unknown';
  const task=showTasks&&clean((busy||waiting)?.taskTitle,180);if(task)b.taskTitle=task;
 }
 return bots;
}
