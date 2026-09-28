const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-results/itemization-art');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}fs.readFile(file,(e,data)=>{if(e){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');res.end(data);});});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const report={checks:[],errors:[]};
 try{
  const context=await browser.newContext({viewport:{width:1280,height:720},serviceWorkers:'block'});await context.addInitScript(()=>requestAnimationFrame=()=>0);
  const p=await context.newPage();p.on('pageerror',e=>report.errors.push(e.message));p.on('console',e=>{if(e.type()==='error'&&/shader|webgl/i.test(e.text()))report.errors.push(e.text());});
  await p.goto('http://127.0.0.1:'+server.address().port+'/');
  await p.evaluate(()=>{selectedClass='warrior';startGame();$('field-guide').style.display='none';gameUI.style.display='none';buildMap('town');P.go.visible=false;visualWorld.root.visible=false;scene.fog=null;scene.background=new THREE.Color(0x152330);companions.forEach(c=>{c.go.visible=false;c.go.userData.barTxt.style.display='none';});mapObs.npcs.forEach(n=>{n.visible=false;n.userData.label.style.display='none';});mapObs.portals.forEach(n=>n.visible=false);mobs.forEach(m=>m.go.visible=false);window.enchantStage=[];
   const label=document.createElement('div');label.id='audit-caption';label.style='position:fixed;inset:30px 0 auto;text-align:center;color:#eedcbb;font:24px system-ui';document.body.appendChild(label);
   camera.position.set(3,6,28);camera.lookAt(0,1.2,13);camera.updateMatrixWorld(true);
  });
  for(const [enchant,cls] of [['flame','warrior'],['lightning','mage'],['glacier','archer'],['poison','assassin']]){
   const rows=await p.evaluate(({enchant,cls})=>{
    enchantStage.forEach(disposeObject);enchantStage=[];document.getElementById('audit-caption').textContent=cls.toUpperCase()+' · '+enchant.toUpperCase()+' · +0 / +7 / +8 / +9 / +10';
    for(const [i,rank] of [0,7,8,9,10].entries()){
     const go=makeHeroModel(CLASSES[cls]);go.position.set((i-2)*3.3,.05,13);go.rotation.y=.35;scene.add(go);enchantStage.push(go);
     const it={...ITEMS.find(it=>it.cls===cls&&it.t==='weapon'&&it.tier==='l'),enchant,upg:rank};equipHeroArt(go,{weapon1:it,...(cls==='assassin'?{weapon2:it}:{})});
    }
    P.go.position.set(0,0,13);for(let i=0;i<12;i++){gameTime+=.06;enchantStage.forEach(go=>tickEquipmentArt(go,.06));tickVisualEffects(.06);}renderer.render(scene,camera);
    return enchantStage.map(go=>({nodes:go.userData.upgradeNodes.length,meshes:go.userData.gearRoots.length}));
   },{enchant,cls});assert.equal(rows[0].nodes,0);assert(rows.slice(1).every(r=>r.nodes>0));await p.screenshot({path:path.join(out,enchant+'.png')});report.checks.push(cls+' '+enchant+' rendered at +0/+7/+8/+9/+10');
  }
  assert.deepEqual(report.errors,[]);console.log(report.checks.length+' enchantment galleries passed.');
 }finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
