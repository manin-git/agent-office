// Read-only projection of Orca's authoritative workspace and agent states.
const clean=(v,n=120)=>typeof v==='string'?v.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu,' ').trim().slice(0,n):'';
export const botKey=(id,server='')=>JSON.stringify([server,id]);
const local=w=>!w.hostId||w.hostId==='local';
const statuses=new Set(['active','working','monitoring','permission','failed','interrupted','unconfirmed','done','inactive']);
function rowStatus(w){
 const s=statuses.has(w.sidebarStatus)?w.sidebarStatus:statuses.has(w.status)?w.status:null;
 if(s==='permission')return 'waiting';
 if(s==='working'||s==='monitoring')return 'working';
 if(s==='failed')return 'error';
 if(s==='unconfirmed'||w.terminalVerdict==='unverifiable'||Number(w.unverifiableTerminalCount)>0)return 'unknown';
 // A reported idle/done home is positive evidence, even without a terminal.
 if(s==='inactive'||s==='done'||s==='interrupted')return 'idle';
 // A generic active workspace can mean an open shell, not a running AI task.
 // Use only authoritative live agent rows to distinguish an open idle terminal.
 const rows=Array.isArray(w.agents)?w.agents:[];
 const live=rows.filter(a=>a&&!a.restoredUnconfirmed&&(a.hasLivePty||a.structuredHostOwned||a.address));
 if(!statuses.has(w.sidebarStatus)){
  if(live.some(a=>a.state==='working'))return 'working';
  if(live.some(a=>a.state==='blocked'||a.state==='waiting'))return 'waiting';
 }
 if(s==='active'&&w.status!=='working'&&w.status!=='permission'&&(!rows.length||rows.every(a=>a.state==='done'))&&!w.unverifiableTerminalCount)return 'idle';
 if(live.length&&live.every(a=>a.state==='done')&&!w.unverifiableTerminalCount)return 'idle';
 return 'unknown';
}
function applyActivity(b,ps,showTasks,scopeRoster){
 if(b.paused)return;
 if(!Array.isArray(ps?.worktrees)||!Array.isArray(scopeRoster))return;
 // A paired server is resolved by its own roster before matching by name.
 if(scopeRoster.filter(x=>x?.name===b.name&&!x.server).length!==1)return;
 const owned=ps.worktrees.filter(w=>w?.bot===b.name&&local(w)&&!w.isArchived);
 const homes=owned.filter(w=>w.botHome===true);
 b.matchedWorkspaces=owned.length;
 if(homes.length!==1){b.source=homes.length?'ambiguous_home':'home_not_found';return;}
 const states=owned.map(rowStatus);
 const priority=['waiting','working','error'];
 b.status=priority.find(x=>states.includes(x))??(ps.truncated===true||states.includes('unknown')?'unknown':states.every(x=>x==='idle')?'idle':'unknown');
 b.source='workspace_status';
 if(showTasks&&(b.status==='working'||b.status==='waiting')){
  const active=owned.flatMap(w=>Array.isArray(w.agents)?w.agents:[]).filter(a=>a&&!a.restoredUnconfirmed);
  const busy=active.find(a=>b.status==='working'?a.state==='working':a.state==='blocked'||a.state==='waiting');
  const task=clean(busy?.taskTitle||busy?.conversationName||busy?.displayName,180);
  if(task)b.taskTitle=task;
 }
}
export function catalogFrom(roster,ps,showTasks=false,remoteSnapshots={}){
 if(!Array.isArray(roster?.bots))throw Error('Invalid bot roster');
 const entries=[],seen=new Set(),duplicates=new Set();
 for(const b of roster.bots.slice(0,1000)){
  if(typeof b?.id!=='string'||!b.id||b.id.length>256||!clean(b.name))continue;
  const server=clean(b.server?.on,256);const key=botKey(b.id,server);
  if(seen.has(key)){duplicates.add(key);continue;}seen.add(key);
  entries.push({key,id:b.id,name:clean(b.name),server,model:clean(b.agent,48),paused:b.paused===true,status:b.paused===true?'waiting':'unknown',source:b.paused===true?'paused':'unavailable',matchedWorkspaces:0});
 }
 const bots=entries.filter(b=>!duplicates.has(b.key));
 for(const b of bots){
  if(!b.server){applyActivity(b,ps,showTasks,roster.bots);continue;}
  const snap=Object.hasOwn(remoteSnapshots,b.server)?remoteSnapshots[b.server]:null;
  const match=snap?.roster?.bots?.filter(x=>x.id===b.id&&!x.server&&x.name===b.name);
  if(match?.length===1)applyActivity(b,snap.ps,showTasks,snap.roster.bots);
 }
 return bots;
}
