// Copies only runtime assets; the output manifest can be checked inside a native wrapper.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
require('./check.cjs');
const root=path.resolve(__dirname,'..'),destination=path.join(root,'dist','web');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const scripts=Array.from(html.matchAll(/<script src="([^"]+)"/g),m=>m[1]);
const files=['index.html','update.html','game-ui.css','manifest.json','icon-192.png','icon-512.png','_headers',...scripts];
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const revision=hash(files.concat('sw.js').map(f=>hash(fs.readFileSync(path.join(root,f)))).join('')).slice(0,16);
const manifest={version:require('../package.json').version,revision,files:{}};
fs.mkdirSync(destination,{recursive:true});
for(const name of files.concat('sw.js')){
 const from=path.resolve(root,name),to=path.resolve(destination,name);
 assert(to.startsWith(destination+path.sep),'output remains in dist/web');
 let data=fs.readFileSync(from);
 if(name==='index.html')data=Buffer.from(data.toString().replace('name="arpg-release" content="Development"',`name="arpg-release" content="${manifest.version} · ${revision.slice(0,8)}"`));
 if(name==='sw.js')data=Buffer.from(data.toString().replace(/const CACHE_NAME='[^']+';/,`const CACHE_NAME='arpg-${revision}';`));
 fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,data);
 manifest.files[name]=hash(data);assert.equal(hash(fs.readFileSync(to)),manifest.files[name]);
}
fs.writeFileSync(path.join(destination,'asset-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(`Built ${Object.keys(manifest.files).length} verified files into ${destination}\nRelease ${revision}`);
