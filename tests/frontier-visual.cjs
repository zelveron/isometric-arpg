const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-results','frontier');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}fs.readFile(file,(e,data)=>{if(e){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(data);});});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const report={checks:[],errors:[]};
 try{
  const ctx=await browser.newContext({viewport:{width:844,height:390},serviceWorkers:'block',isMobile:true,hasTouch:true});await ctx.addInitScript(()=>requestAnimationFrame=()=>0);const p=await ctx.newPage();p.on('pageerror',e=>report.errors.push(e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/`);await p.evaluate(()=>{selectedClass='assassin';startGame();P.lv=40;P.dex=150;P.hpStat=85;recalc();teleport('warfront');$('field-guide').style.display='none';P.go.position.set(0,.05,14);camera.position.copy(P.go.position).add(new THREE.Vector3(12,18,12));camera.lookAt(P.go.position);camera.updateMatrixWorld(true);tickAnims(.1);tickEnvironment(.1);drawMinimap();updateHUD();renderer.render(scene,camera);});
  await p.screenshot({path:path.join(out,'bowl-landscape.png')});
  report.render=await p.evaluate(()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,hidden:mobs.filter(m=>m.go.userData.distanceHidden).length,visible:mobs.filter(m=>m.go.visible).length,batches:visualWorld.drawBatches}));assert(report.render.hidden>40);assert(report.render.batches<30);report.checks.push('Distant battlefield actors remain simulated while their render trees are hidden');
  await p.evaluate(()=>{P.go.position.set(-177,.05,0);tickAnims(.1);camera.position.copy(P.go.position).add(new THREE.Vector3(12,18,12));camera.lookAt(P.go.position);camera.updateMatrixWorld(true);drawMinimap();renderer.render(scene,camera);});await p.screenshot({path:path.join(out,'rear-farming.png')});
  const visible=await p.evaluate(()=>mobs.filter(m=>m.go.visible&&m.go.position.x<-140).length);assert(visible>0);report.checks.push('Rear farming camps render after travelling across the enlarged map');
  await p.evaluate(()=>{P.go.position.fromArray(MAPS.warfront.spawn);tickAnims(.1);companions.slice(0,4).forEach(c=>joinPlayerGuild(c.id));showGuild();});await p.screenshot({path:path.join(out,'guild-landscape.png')});
  const bounds=await p.evaluate(()=>{const r=$('field-guide').getBoundingClientRect();return {left:r.left,right:r.right,bottom:r.bottom,width:innerWidth,height:innerHeight};});assert(bounds.left>=0&&bounds.right<=bounds.width&&bounds.bottom<=bounds.height);report.checks.push('Guild roster fits landscape mobile viewport');
  await p.evaluate(()=>{$('field-guide').style.display='none';P.go.position.set(0,.05,14);const c=companions.find(c=>c.cls==='priest');c.map=P.map;c.go.position.copy(P.go.position).add(new THREE.Vector3(3,0,0));scene.add(c.go);c.lv=40;c.mana=999;c._actionLock=0;c.cooldowns={};partyMembers=[companions.indexOf(c)];c.hp=10;const skill=c.cd.skills.find(s=>s.dmgMult<0);actorCastSkill(c,skill,c);gameTime+=.55;tickScheduledActions();tickAnims(.55);tickVisualEffects(.55);camera.position.copy(P.go.position).add(new THREE.Vector3(12,18,12));camera.lookAt(P.go.position);camera.updateMatrixWorld(true);drawMinimap();renderer.render(scene,camera);});await p.screenshot({path:path.join(out,'priest-cast-landscape.png')});
  const cast=await p.evaluate(()=>visualEffects.shapes.some(s=>s.go.name==='Priest casting'&&s.go.visible));assert(cast);report.checks.push('Priest windup effect is visible before the heal resolves');
  await p.evaluate(()=>{
   for(const c of companions){c.go.visible=false;if(c.go.userData.barTxt)c.go.userData.barTxt.style.display='none';}
   mobs.forEach(m=>{m.go.visible=false;if(m.go.userData.barTxt)m.go.userData.barTxt.style.display='none';});
   P.go.visible=false;P.go.position.set(0,.05,0);
   const actors=mobs.filter(m=>m._warOrc).slice(0,4);
   actors.forEach((m,i)=>{m.go.visible=true;m.go.position.set((i-1.5)*2.6,.05,0);m.go.rotation.y=.3;poseHero(m.go,.1);});
   camera.position.set(7,8,13);camera.lookAt(0,1.5,0);camera.updateMatrixWorld(true);
   actors.forEach(m=>updateActorLabel(m,true));targetMob=actors[0];updateTargetUI();addWarKill(P,actors[1]);addWarKill(actors[0],companions[0]);renderer.render(scene,camera);
  });await p.screenshot({path:path.join(out,'orc-adventurers-killfeed.png')});
  assert.equal(await p.locator('.killfeed-row').count(),2);report.checks.push('Armored orc classes, selected HP and edge killfeed render together');
  await p.evaluate(()=>{gold=10000;inv.fill(null);inv[0]=ensureUid({...ITEM_BY_ID[53],upg:9});inv[1]=ensureUid({...ITEM_BY_ID[28],qty:3});inv[2]=ensureUid({...ITEM_BY_ID[158],qty:2});openUpgrade();selectUpgItem(0,inv[0]);pickUpgScroll();toggleUpgradeTrina();});
  await p.screenshot({path:path.join(out,'trina-forge-landscape.png')});assert((await p.locator('#upg-odds').textContent()).includes('55%'));report.checks.push('Trina forge shows the combined chance before commitment');
  assert.deepEqual(report.errors,[]);console.log(JSON.stringify(report,null,2));
 }finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
