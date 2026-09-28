const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-results/mobile');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}fs.readFile(file,(e,data)=>{if(e){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(data);});});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const report={checks:[],errors:[]};
 try{
 for(const [width,height] of [[667,375],[844,390],[932,430]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});await ctx.addInitScript(()=>requestAnimationFrame=()=>0);
  const p=await ctx.newPage();p.on('pageerror',e=>report.errors.push(e.message));await p.goto(url);
  await p.evaluate(()=>{selectedClass='warrior';startGame();$('field-guide').style.display='none';P.lv=70;P.str=P.int=P.dex=200;recalc();
   const examples=[0,53,58,69,85,44,45,64,51,92,115,114,96,95,117,99,100,102,28,104,118,119,122,123];inv.fill(null);examples.forEach((id,i)=>{if(ITEM_BY_ID[id])inv[i]=ensureUid({...ITEM_BY_ID[id],upg:i<2?7:0});});
   equip.weapon1=ensureUid({...ITEM_BY_ID[0],upg:0});for(let i=0;i<5;i++)toggleParty(i);recalc();updateHUD();drawMinimap();camera.position.copy(P.go.position).add(new THREE.Vector3(12,18,12));camera.lookAt(P.go.position);renderer.render(scene,camera);
  });
  const map=await p.locator('#minimap').boundingBox();assert(await p.locator('#minimap').isVisible());assert(map.width>=100&&map.x>=0&&map.y+map.height<=height);
  await p.evaluate(()=>{teleport('warfront');spawnBoss();targetMob=mobs.find(m=>m._isBoss);targetMob.def.n='The Oathbreaker — Ancient Marshal of the Sundered March';updateTargetUI();_combo=4;updateComboUI();lootLog.textContent='';addLog('Monster defeated: +200 XP · +40 coins.');drawMinimap();camera.position.copy(P.go.position).add(new THREE.Vector3(12,18,12));camera.lookAt(P.go.position);renderer.render(scene,camera);});
  assert.equal(await p.locator('#loot-log').textContent(),'');assert(!(await p.locator('#combo-display').isVisible()));
  const target=await p.locator('#target-ui').boundingBox(),tools=await p.locator('#adventure-tools').boundingBox();
  const overlaps=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
  for(const id of ['save-btn','bot-btn','combat-log-btn']){const control=await p.locator('#'+id).boundingBox();assert(control.width>=44&&control.height>=44,'Accessible touch target: '+id);assert(!overlaps(target,control),'Boss target clears '+id);assert(!overlaps(tools,control),'Adventure tools clear '+id);}
  assert(tools.x+tools.width>width-20&&tools.width<220,'Compact toolbar stays at the right edge');
  await p.screenshot({path:path.join(out,`${width}-hud.png`)});
  await p.evaluate(()=>{lootLog.textContent='';combatLog=[];addDmgDone('test hit');addDmgTaken('test wound');});
  assert.equal(await p.locator('#loot-log').textContent(),'');await p.getByRole('button',{name:'Combat log',exact:true}).tap();assert.equal(await p.locator('.cl-entry').count(),2);await p.evaluate(()=>addLog('test reward'));assert.equal(await p.locator('.cl-entry').count(),3);assert.equal(await p.locator('#loot-log').textContent(),'');await p.getByRole('button',{name:'Close combat log'}).tap();
  if(width===844)await p.addStyleTag({content:':root{--ui-left:44px;--ui-right:44px;--ui-bottom:34px}'});
  await p.locator('#menu-inv').tap();const before=await p.evaluate(()=>({bag:inv[0]._uid,weapon:equip.weapon1._uid}));
  await p.locator('#inv-grid .inv-slot').nth(0).tap();assert.deepEqual(await p.evaluate(()=>({bag:inv[0]._uid,weapon:equip.weapon1._uid})),before);
  assert(await p.locator('#inv-selection .equipment-comparison').isVisible());assert.equal(await p.locator('#inv-grid .item-art').count(),24);
  const action=p.locator('#inv-selection').getByRole('button',{name:'Equip',exact:true}),box=await action.boundingBox();assert(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<height-40,'Equip action clears browser/home area');assert(box.y<height*.5,'Equipment actions stay in upper half');assert.equal(await p.locator('.comparison-rarity').count(),2);
  await p.screenshot({path:path.join(out,`${width}-inventory.png`)});
  await action.tap();assert.equal(await p.evaluate(()=>equip.weapon1._uid),before.bag);assert.equal(await p.evaluate(()=>inv[0]._uid),before.weapon);
  await p.getByRole('tab',{name:'Equipped',exact:true}).tap();const hand=p.locator('.pd-slot[data-slot="weapon1"]');await hand.tap();await p.screenshot({path:path.join(out,`${width}-equipment.png`)});assert.equal(await p.evaluate(()=>equip.weapon1._uid),before.bag,'Inspect never unequips');
  assert(await p.locator('#inv-selection').getByRole('button',{name:'Bag full',exact:true}).isDisabled());
  await p.evaluate(()=>{inv[23]=null;updInv();});await p.locator('#inv-selection').getByRole('button',{name:'Unequip',exact:true}).tap();assert.equal(await p.evaluate(()=>equip.weapon1),null);assert.equal(await p.evaluate(()=>inv[23]._uid),before.bag);
  await p.getByRole('button',{name:'Close inventory',exact:true}).tap();assert(!(await p.locator('#inv-popup').isVisible()));
  report.checks.push(`${width}x${height}: visible minimap, single combat feed, illustrated inventory, inspect/equip/unequip and full-bag protection`);await ctx.close();
 }
 const ctx=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,serviceWorkers:'block'});await ctx.addInitScript(()=>requestAnimationFrame=()=>0);const p=await ctx.newPage();p.on('pageerror',e=>report.errors.push(e.message));await p.goto(url);
 await p.evaluate(()=>{selectedClass='assassin';startGame();$('field-guide').style.display='none';P.lv=70;P.dex=200;recalc();inv[0]=ensureUid({...ITEM_BY_ID[53],upg:7});});await p.locator('#menu-inv').tap();await p.locator('#inv-grid .inv-slot').nth(0).tap();
 const chosen=await p.evaluate(()=>inv[0]._uid),main=await p.evaluate(()=>equip.weapon1._uid);await p.getByRole('button',{name:'Equip · Off hand',exact:true}).tap();assert.equal(await p.evaluate(()=>equip.weapon2._uid),chosen);assert.equal(await p.evaluate(()=>equip.weapon1._uid),main);report.checks.push('Dual wield: explicit off-hand replacement preserves main hand');await ctx.close();
 assert.deepEqual(report.errors,[]);console.log(report);
 }finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
