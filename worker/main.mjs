import {execFile} from 'node:child_process';
import {realpath,stat} from 'node:fs/promises';
import {join,isAbsolute,delimiter,dirname} from 'node:path';
import {catalogFrom} from './catalog.mjs';
let pending=null;
async function trustedCli(){
 if(process.getuid?.()===0)throw Error('Refusing to run as root');
 const home=process.env.HOME||'';
 const dirs=process.platform==='win32'?[join(process.env.LOCALAPPDATA||'','Programs','Orca','resources','bin'),join(process.env.ProgramFiles||'C:\\Program Files','Orca','resources','bin')]:['/usr/bin','/usr/local/bin','/opt/Orca','/opt/orca','/Applications/Orca.app/Contents/Resources/bin','/opt/homebrew/bin',...(process.env.PATH||'').split(delimiter).filter(isAbsolute)];
 for(const dir of [...new Set(dirs)])for(const name of process.platform==='win32'?['orca.exe','orca-ide.exe']:['orca-ide','orca']){
  try{if(!isAbsolute(dir))continue;const path=await realpath(join(dir,name));const f=await stat(path);if(!f.isFile())continue;
   if(process.platform!=='win32'){if(!(f.mode&0o111)||(f.mode&0o022)||![0,process.getuid?.()].includes(f.uid))continue;let d=dirname(path),ok=true;for(;;){const st=await stat(d);if((st.mode&0o022)||![0,process.getuid?.()].includes(st.uid)){ok=false;break;}const up=dirname(d);if(up===d)break;d=up;}if(!ok)continue;}
   return path;
  }catch{}
 }
 throw Error('Orca CLI not found in trusted paths');
}
function run(path,kind){
 const args=kind==='catalog'?['bot','list','--json']:kind==='status'?['worktree','ps','--since','24h','--json']:null;
 if(!args)throw Error('Unapproved operation');
 const env={};for(const key of ['HOME','USER','LOGNAME','USERNAME','LANG','LC_ALL','TMPDIR','TEMP','TMP','APPDATA','LOCALAPPDATA','SystemRoot','ORCA_USER_DATA_PATH','XDG_RUNTIME_DIR','DBUS_SESSION_BUS_ADDRESS'])if(process.env[key])env[key]=process.env[key];
 env.PATH=process.platform==='win32'?[dirname(path),join(process.env.SystemRoot||'C:\\Windows','System32')].join(delimiter):[dirname(path),'/usr/bin','/bin','/usr/local/bin'].join(delimiter);
 env.GIT_TERMINAL_PROMPT='0';
 return new Promise((resolve,reject)=>execFile(path,args,{shell:false,windowsHide:true,timeout:6000,maxBuffer:4*1024*1024,env},(error,stdout)=>{if(error)return reject(Error('Orca '+kind+' read failed'));try{const v=JSON.parse(stdout);if(v.ok!==true||!v.result)throw Error();resolve(v.result);}catch{reject(Error('Invalid Orca '+kind+' response'));}}));
}
async function read(){const path=await trustedCli();const [roster,status]=await Promise.allSettled([run(path,'catalog'),run(path,'status')]);if(roster.status!=='fulfilled')throw roster.reason;return {roster:roster.value,ps:status.status==='fulfilled'?status.value:null};}
export default function activate(orca){
 orca.panels.handle('office.catalog',async(input)=>{
  try{if(!pending)pending=read().finally(()=>{pending=null;});const {roster,ps}=await pending;return {ok:true,bots:catalogFrom(roster,ps,input?.showTasks===true),statusAvailable:!!ps};}
  catch(e){return {ok:false,bots:[],note:e.message==='Orca CLI not found in trusted paths'?'Orca CLI недоступен на хосте плагина':'Каталог Orca недоступен на хосте плагина'};}
 });
}
