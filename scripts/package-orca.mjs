import {readFile,writeFile,mkdir,rm,copyFile,readdir} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute,join} from 'node:path';
const dist=resolve('dist'),out=resolve('plugin-dist');
const manifest=JSON.parse(await readFile('orca-plugin.json','utf8'));
let html=await readFile(join(dist,'index.html'),'utf8');
const safePath=(url)=>{const p=resolve(dist,url);const rel=relative(dist,p);if(!rel||rel.startsWith('..')||isAbsolute(rel))throw Error('Unsafe build asset path');return p;};
const scripts=[...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/gi)];
const styles=[...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/gi)];
if(scripts.length!==1||styles.length!==1)throw Error('Expected one bundled script and stylesheet');
for(const [tag,url] of scripts){const js=await readFile(safePath(url),'utf8');if(/<\/script/i.test(js))throw Error('Unsafe inline script closing tag');html=html.replace(tag,()=>'<script type="module">'+js+'</script>');}
for(const [tag,url] of styles){const css=await readFile(safePath(url),'utf8');if(/<\/style/i.test(css))throw Error('Unsafe inline style closing tag');html=html.replace(tag,()=>'<style>'+css+'</style>');}
if(/<link\b[^>]*\brel="modulepreload"/i.test(html))throw Error('Unexpected external module preload');
if(Buffer.byteLength(html)>10*1024*1024)throw Error('Orca entry exceeds 10 MiB');
await rm(out,{recursive:true,force:true});await mkdir(join(out,'dist'),{recursive:true});
await writeFile(join(out,'dist/index.html'),html);
await writeFile(join(out,'orca-plugin.json'),JSON.stringify(manifest,null,2)+'\n');
await mkdir(join(out,'licenses'),{recursive:true});await copyFile('node_modules/three/LICENSE',join(out,'licenses/three-LICENSE.txt'));
await copyFile('LICENSE',join(out,'LICENSE'));
await mkdir(join(out,'worker'),{recursive:true});
for(const file of ['main.mjs','catalog.mjs','response.mjs'])await copyFile(join('worker',file),join(out,'worker',file));
console.log('Packaged office plugin: '+out);
