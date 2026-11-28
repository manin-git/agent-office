import {execFile} from 'node:child_process';
import {realpath,stat} from 'node:fs/promises';
import {join,isAbsolute,delimiter,dirname,basename} from 'node:path';
import {catalogFrom} from './catalog.mjs';
import {decodeResponse,diagnostic} from './response.mjs';
const pending=new Map();
const platform=process.platform;
async function trustedCandidates(){
 if(process.getuid?.()===0)throw Object.assign(Error('root'),{code:'root_refused'});
 const home=process.env.HOME||'', appDir=dirname(process.execPath);
 const dirs=platform==='win32'?[join(appDir,'resources','bin'),join(appDir,'bin'),join(process.env.LOCALAPPDATA||'','Programs','Orca','resources','bin'),join(process.env.ProgramFiles||'C:\\Program Files','Orca','resources','bin'),...(process.env.PATH||'').split(delimiter).filter(isAbsolute)]:[join(appDir,'resources','bin'),join(appDir,'../resources/bin'),'/usr/local/bin','/usr/bin','/opt/Orca/resources/bin','/opt/orca/resources/bin','/Applications/Orca.app/Contents/Resources/bin','/opt/homebrew/bin',join(home,'.local/bin'),...(process.env.PATH||'').split(delimiter).filter(isAbsolute)];
 const names=platform==='win32'?['orca.exe','orca-ide.exe']:platform==='linux'?['orca-ide']:['orca'];
 const paths=dirs.filter(isAbsolute).flatMap(d=>names.map(n=>join(d,n)));
 const session=process.env.ORCA_CLI_COMMAND;
 if(session&&isAbsolute(session)&&names.includes(basename(session)))paths.unshift(session);
 const seen=new Set(),out=[];
 for(const candidate of paths){
  try{const path=await realpath(candidate);if(seen.has(path))continue;const f=await stat(path);if(!f.isFile())continue;
   if(platform!=='win32'){if(!(f.mode&0o111)||(f.mode&0o022)||![0,process.getuid?.()].includes(f.uid))continue;let d=dirname(path),ok=true;for(;;){const st=await stat(d);if(!st.isDirectory()||(st.mode&0o022)||![0,process.getuid?.()].includes(st.uid)){ok=false;break;}const up=dirname(d);if(up===d)break;d=up;}if(!ok)continue;}
   seen.add(path);out.push({path:candidate,real:path});if(out.length>=3)break;
  }catch{}
 }
 if(!out.length)throw Object.assign(Error('no cli'),{code:'binary_not_found'});
 return out;
}
function run(cli,kind,environment=''){
 const args=kind==='catalog'?['bot','list','--json']:kind==='status'?['worktree','ps','--limit','2000','--json']:null;
 if(!args)throw Error('Unapproved operation');
 const env={};for(const key of ['HOME','USER','LOGNAME','USERNAME','LANG','LC_ALL','TMPDIR','TEMP','TMP','APPDATA','LOCALAPPDATA','SystemRoot','ORCA_USER_DATA_PATH','ORCA_ENVIRONMENT','XDG_CONFIG_HOME','XDG_RUNTIME_DIR','DBUS_SESSION_BUS_ADDRESS'])if(process.env[key])env[key]=process.env[key];
 if(environment)env.ORCA_ENVIRONMENT=environment;
 env.PATH=platform==='win32'?[dirname(cli.real),join(process.env.SystemRoot||'C:\\Windows','System32')].join(delimiter):[dirname(cli.real),'/usr/bin','/bin','/usr/local/bin'].join(delimiter);
 env.GIT_TERMINAL_PROMPT='0';
 return new Promise((resolve,reject)=>execFile(cli.path,args,{shell:false,windowsHide:true,timeout:15000,maxBuffer:4*1024*1024,env},(error,stdout)=>{try{resolve(decodeResponse(stdout,error,kind));}catch(e){reject(e);}}));
}
let lastGood=null;
const rosterCache=new Map();
const CATALOG_TTL=60000;
async function readRoster(cli,environment,force=false){
 const key=JSON.stringify([cli.real,environment]);const old=rosterCache.get(key);
 if(!force&&old&&Date.now()-old.at<CATALOG_TTL)return old.value;
 const raw=await run(cli,'catalog',environment);
 const value={bots:raw.bots.slice(0,1000).map(b=>({id:b?.id,name:b?.name,agent:b?.agent,paused:b?.paused===true,...(b?.server?.on?{server:{on:b.server.on}}:{})}))};
 rosterCache.delete(key);rosterCache.set(key,{at:Date.now(),value});while(rosterCache.size>8)rosterCache.delete(rosterCache.keys().next().value);
 return value;
}
async function read(environment,force=false){
 const candidates=await trustedCandidates();if(lastGood)candidates.sort((a,b)=>Number(b.real===lastGood)-Number(a.real===lastGood));
 let failure;for(const cli of candidates.slice(0,2)){try{
  const [roster,status]=await Promise.allSettled([readRoster(cli,environment,force),run(cli,'status',environment)]);
  if(roster.status!=='fulfilled')throw roster.reason;
  lastGood=cli.real;
  const remoteSnapshots=Object.create(null);
  // Explicitly resolve each paired server through its own authenticated CLI scope.
  const servers=[...new Set(roster.value.bots.map(b=>b?.server?.on).filter(v=>typeof v==='string'&&v.length>0&&v.length<=120&&!v.startsWith('-')&&!/[\p{Cc}]/u.test(v)))].slice(0,3);
  await Promise.all(servers.map(async server=>{try{
   const [rr,rp]=await Promise.all([readRoster(cli,server,force),run(cli,'status',server)]);
   remoteSnapshots[server]={roster:rr,ps:rp};
  }catch{}}));
  return {roster:roster.value,ps:status.status==='fulfilled'?status.value:null,statusError:status.status==='rejected'?diagnostic(status.reason):null,remoteSnapshots};
 }catch(e){failure=e;if(!['invalid_json','invalid_shape','cli_exit','ENOENT','EACCES'].includes(e.code))break;}}
 throw failure;
}
export default function activate(orca){
 orca.panels.handle('office.catalog',async(input)=>{
  const environment=typeof input?.environment==='string'?input.environment.trim():'';
  if(environment.length>120||/[\p{Cc}]/u.test(environment)||environment.startsWith('-'))return {ok:false,bots:[],note:'Недопустимое имя среды'};
  try{if(!pending.has(environment))pending.set(environment,read(environment,input?.forceCatalog===true).finally(()=>pending.delete(environment)));const {roster,ps,statusError,remoteSnapshots}=await pending.get(environment);const bots=catalogFrom(roster,ps,input?.showTasks===true,remoteSnapshots);return {ok:true,bots,statusAvailable:!!ps||Object.values(remoteSnapshots).some(s=>!!s.ps),statusError,platform,workspaceCount:(ps?.worktrees?.length??0)+Object.values(remoteSnapshots).reduce((n,s)=>n+(s.ps?.worktrees?.length??0),0),matchedCount:bots.filter(b=>b.source==='workspace_status').length,knownCount:bots.filter(b=>b.status!=='unknown').length};}
  catch(e){return {ok:false,bots:[],note:'Каталог Orca недоступен · '+diagnostic(e)+' · '+platform,code:diagnostic(e),platform};}
 });
}
