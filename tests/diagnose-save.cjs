const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.join(root,new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));fs.readFile(file,(e,b)=>{res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.statusCode=e?404:200;res.end(e?'missing':b);});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await browser.newPage();await page.addInitScript(()=>requestAnimationFrame=()=>0);page.on('pageerror',e=>console.log('PAGE ERROR',e.message));await page.goto('http://127.0.0.1:'+server.address().port+'/');
const result=await page.evaluate(()=>{selectedClass='assassin';startGame();$('field-guide').style.display='none';P.lv=70;P.dex=212;P.hpStat=143;recalc();let rows=[];
function snapshot(label){try{const s=captureSaveData(),json=JSON.stringify(s);rows.push({label,valid:validSaveShape(s),bytes:new Blob([json]).size,chars:json.length,companions:s.companions.length,saved:saveGame(true),invalid:!validSaveShape(s)?s:null});}catch(e){rows.push({label,error:e.stack});}}
snapshot('fresh');for(const map of Object.keys(MAPS)){buildMap(map);for(let i=0;i<160;i++)update(.25);snapshot(map);}
const item=ITEMS.find(it=>it.classTraits&&it.tier==='u');while(companions.length<MAX_COMPANIONS)spawnCompanion('assassin',[0,0,0],'town');companions.forEach(c=>c.stash=Array.from({length:100},()=>ensureUid({...item,upg:10})));snapshot('full AI stash');
return rows;});fs.writeFileSync(path.join(root,'test-results/save-diagnosis.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result.map(({invalid,...r})=>({...r,invalidKeys:invalid?Object.keys(invalid):undefined})),null,2));
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
