const SAFE=/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/;
export function diagnostic(e){return typeof e?.code==='string'&&SAFE.test(e.code)?e.code:'unknown_error';}
export function decodeResponse(stdout,error,kind){
 let v;try{v=JSON.parse(stdout);}catch{throw Object.assign(Error('CLI response unavailable'),{code:error?.killed?'timeout':typeof error?.code==='string'&&SAFE.test(error.code)?error.code:error?'cli_exit':'invalid_json'});}
 if(v?.ok===false)throw Object.assign(Error('Orca rejected request'),{code:typeof v.error?.code==='string'&&SAFE.test(v.error.code)?v.error.code:'rpc_error'});
 const key=kind==='catalog'?'bots':'worktrees';
 const result=v?.ok===true?v.result:v;
 if(error)throw Object.assign(Error('CLI exited'),{code:'cli_exit'});
 if(!Array.isArray(result?.[key]))throw Object.assign(Error('Unexpected response shape'),{code:'invalid_shape'});
 return result;
}
