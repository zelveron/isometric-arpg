const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const scripts=Array.from(html.matchAll(/<script src="([^"]+)"/g),m=>m[1]);
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
for(const file of scripts){assert(fs.existsSync(path.join(root,file)),file+' exists');new vm.Script(fs.readFileSync(path.join(root,file),'utf8'),{filename:file});assert(sw.includes('./'+file),file+' precached');}
assert(sw.includes('./game-ui.css'),'stylesheet precached');
console.log(`${scripts.length} scripts parse; every runtime script and stylesheet is precached.`);
