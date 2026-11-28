import {mapAgents} from './state.js';
// All access goes through the sandbox's documented host bridge. No shell or network.
// Exact agent-list method and schema must be verified against the installed Orca version.
// Explicit binding of each studio role to a unique Orca agent ID is required.
export const unavailable=()=>({mode:'unavailable',agents:mapAgents([]),note:'Orca: данные агентов недоступны. Статусы не подменяются демонстрационными.'});
export async function readHost(host=globalThis.orca?.host){
 if(!host||typeof host.call!=='function')return unavailable();
 try{
  if(typeof host.has==='function'&&!host.has('workspace.readContext'))return unavailable();
  const context=await host.call('workspace.readContext',{});
  return {mode:'host',agents:mapAgents([]),note:context===null?'Orca подключена; рабочая область не выбрана.':'Orca подключена. Сопоставление ID и API статусов требует проверки на установленном хосте.'};
 }catch{return unavailable();}
}
