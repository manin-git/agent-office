import {createHash} from 'node:crypto';
import {readdir,readFile,lstat,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const [root,commit,out]=process.argv.slice(2);
if(!root||!out||!(/^[a-f0-9]{40}$/.test(commit)))throw Error('Expected release tree, commit and catalog path');
const manifest=JSON.parse(await readFile(join(root,'orca-plugin.json'),'utf8'));
if(manifest.id!=='agent-office'||manifest.manifestVersion!==2)throw Error('Unexpected plugin');
const hash=createHash('sha256');hash.update('orca-plugin-tree-v1\0');
const frame=bytes=>{const size=Buffer.alloc(8);size.writeBigUInt64BE(BigInt(bytes.length));hash.update(size);hash.update(bytes);};
async function walk(dir,prefix=''){
 const entries=(await readdir(dir)).sort();
 for(const name of entries){if(!prefix&&name==='.git')continue;
  const full=join(dir,name),rel=prefix+name,info=await lstat(full);
  if(info.isDirectory())await walk(full,rel+'/');
  else if(info.isFile()){frame(Buffer.from(rel,'utf8'));frame(await readFile(full));}
  else throw Error('Unexpected file kind');
 }
}
await walk(root);
const release={version:manifest.version,commit,contentHash:hash.digest('hex'),execution:manifest.execution,minimumOrca:manifest.engines.orca.replace(/^>=/,''),name:manifest.name,license:'MIT',repository:'https://github.com/manin-git/agent-office',capabilities:manifest.capabilities.map(c=>c.kind)};
const id='manin-git.agent-office';
let previous=[];try{previous=JSON.parse(await readFile(out,'utf8')).plugins.find(p=>p.id===id)?.releases??[];}catch(e){if(e.code!=='ENOENT')throw e;}
const same=previous.find(r=>r.version===release.version);
if(same&&(same.commit!==release.commit||same.contentHash!==release.contentHash))throw Error('Published catalog version cannot be replaced');
const releases=same?previous:[{...release,updatedAt:new Date().toISOString()},...previous].slice(0,32);
const catalog={catalogVersion:2,name:'Manin Studio Plugins',owner:'manin-git',plugins:[{id,source:{kind:'git',url:'https://github.com/manin-git/agent-office.git',ref:'release'},description:'Interactive 3D office for Orca bots',categories:['productivity'],releases}]};
await writeFile(out,JSON.stringify(catalog,null,2)+'\n');
console.log('Catalog release:',release.version,release.commit,release.contentHash);
