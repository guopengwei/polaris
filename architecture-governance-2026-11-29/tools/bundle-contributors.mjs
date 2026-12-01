// Read-only source inspection: uses the current budget gate JS inclusion/gzip rules.
// Usage: node bundle-contributors.mjs [repository-root] [output-json]
// repository-root defaults to cwd; requires an existing build/client/assets directory.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
if (process.argv.includes('--help')) {
  console.log('Usage: node bundle-contributors.mjs [repository-root] [output-json]');
  process.exit(0);
}
const root = path.resolve(process.argv[2] ?? process.cwd());
const out = process.argv[3];
const dir = path.join(root, 'build/client/assets');
let manifest;
let manifestName;
for (const name of await readdir(dir)) {
  if (!/^manifest-.*\.js$/.test(name)) continue;
  const text = await readFile(path.join(dir,name),'utf8');
  if (!text.startsWith('window.__reactRouterManifest=')) continue;
  manifest=JSON.parse(text.slice(text.indexOf('=')+1,text.lastIndexOf(';')));
  manifestName=name;
  break;
}
if (!manifest) throw new Error('Router manifest missing');
const defs={public:'routes/index',assistant:'routes/dashboard/assistant',patient:'routes/dashboard/index',caregiver:'routes/dashboard/support',reports:'routes/dashboard/reports',admin:'routes/admin/dashboard'};
const sets={};
const chains={};
const additions=(set,entry)=>{for(const f of [entry.module,...entry.imports??[]]) if(f?.endsWith('.js'))set.add(f);};
for(const [name,id]of Object.entries(defs)){
  let curr=id; const chain=[]; const set=new Set();additions(set,manifest.entry);
  while(curr){const e=manifest.routes[curr];if(!e)throw new Error(curr);chain.unshift(curr);additions(set,e);curr=e.parentId;}
  sets[name]=set;chains[name]=chain;
}
const all=[...new Set(Object.values(sets).flatMap(s=>[...s]))];
const assets=[];
for(const url of all){const bytes=await readFile(path.join(dir,path.basename(url)));assets.push({url,raw:bytes.length,gzip:gzipSync(bytes).length,routes:Object.entries(sets).filter(([,s])=>s.has(url)).map(([n])=>n)});}
assets.sort((a,b)=>b.gzip-a.gzip);
const routes=Object.fromEntries(Object.entries(sets).map(([name,s])=>[name,{chain:chains[name],files:s.size,gzip:assets.filter(a=>s.has(a.url)).reduce((n,a)=>n+a.gzip,0),top:assets.filter(a=>s.has(a.url)).slice(0,15)}]));
const report={manifest:manifestName,entry:manifest.entry,root:manifest.routes.root,common:assets.filter(a=>a.routes.length===Object.keys(defs).length),routes,assets};
if(out)await writeFile(out,JSON.stringify(report,null,2));
console.log(JSON.stringify({manifest:manifestName,common:report.common,routes:Object.fromEntries(Object.entries(routes).map(([n,r])=>[n,{chain:r.chain,files:r.files,gzip:r.gzip}]))},null,2));
