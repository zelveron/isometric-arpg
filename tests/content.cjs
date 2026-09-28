const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-results','content');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}fs.readFile(file,(e,data)=>{if(e){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(data);});});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const report={checks:[],errors:[]};
 try{
  const context=await browser.newContext({viewport:{width:1440,height:960},serviceWorkers:'block'});await context.addInitScript(()=>requestAnimationFrame=()=>0);
  const p=await context.newPage();p.on('pageerror',e=>report.errors.push(e.message));p.on('console',e=>{if(e.type()==='error'&&/shader|webgl|render error/i.test(e.text()))report.errors.push(e.text());});
  await p.goto(`http://127.0.0.1:${server.address().port}/`);await p.evaluate(()=>{selectedClass='warrior';startGame();$('field-guide').style.display='none';});
  report.species=await p.evaluate(()=>{
   const defs=Object.values(MAPS).flatMap(map=>[...(map.mobs||[]),...(map.boss?[map.boss]:[])]),rows=[];
   for(const d of defs){if(!MONSTER_LOOKS[d.n])throw new Error('Missing authored model: '+d.n);
    let rngCalls=0;const rng=Math.random;Math.random=()=>{rngCalls++;return .5;};let g;try{g=makeMonsterModel(d);}finally{Math.random=rng;}
    const r=g.userData.monsterRig,box=new THREE.Box3().setFromObject(g),row={name:d.n,family:r.family,legs:r.legs.length,wings:r.wings.length,height:g.userData.visualHeight,radius:g.userData.bodyRadius,rngCalls};
    if(!Number.isFinite(box.max.x+box.max.y+box.max.z)||row.height<=0)throw Error('Invalid model '+d.n);
    if(r.family==='spider'&&r.legs.length!==8)throw Error('Spider anatomy');
    if(d.n==='Phoenix'&&(r.family!=='bird'||r.wings.length!==2))throw Error('Phoenix anatomy');
    if(d.n==='Inferno Dragon'&&r.wings.length!==2)throw Error('Dragon wings');
    const golden=monsterAppearance({...d,n:'Golden '+d.n});if(golden.species!==d.n)throw Error('Variant lost species');
    poseMonster(g,.1);playAnim(g,'attack',{dur:.4});const a=_anims[g.uuid];poseMonsterAction(a,.5);_finishAnim(a);if(r.model.position.z!==0||r.core.rotation.x!==0)throw Error('Pose not restored');delete _anims[g.uuid];
    rows.push(row);disposeObject(g);
   }return rows;
  });assert(report.species.every(s=>s.rngCalls===0));report.checks.push('Every monster and boss has finite authored geometry, preserved variants and resettable animation; art consumes no gameplay RNG');
  const region=await p.evaluate(()=>{
   P.lv=14;const before=P.map;teleport('moonfen');const gateClosed=P.map===before;P.lv=24;P.str=80;P.dex=80;P.int=80;P.hpStat=50;recalc();teleport('moonfen');
   const names=new Set(mobs.map(m=>m.def.species));for(const s of MAPS.moonfen.slots)for(const n of s.mobs)if(!MAPS.moonfen.mobs.some(d=>d.n===n))throw Error('Missing spawn '+n);
   const levels=MAPS.moonfen.mobs.map(d=>balancedMonster(d,'moonfen').level);spawnBoss();const boss=mobs.find(m=>m._isBoss);if(!boss)throw Error('Boss missing');
   mobs.filter(m=>m!==boss).forEach(m=>m.alive=false);mapObs.trees=[];delete _anims[boss.go.uuid];boss.go.scale.setScalar(1);boss.go.position.set(0,.05,0);P.go.position.set(0,.05,basicRange(P)+monsterReach(boss)-.1);P._basicCD=0;P._casting=null;
   const hp=boss.hp,attack=actorBasicAttack(P,boss);gameTime+=1;tickScheduledActions();const hit=boss.hp<hp;
   P._basicCD=0;P.go.position.z=basicRange(P)+monsterReach(boss)+.5;const outOfReach=!actorBasicAttack(P,boss);
   targetMob=boss;update(.01);drawMinimap();
   const gear=ITEMS.filter(it=>it.region==='moonfen'),questsHere=QUESTS.filter(q=>q.map==='moonfen');
   let foreignDrop=false,regionalDrops=0;for(let i=0;i<500;i++){const item=rollMonsterLoot({...boss.def,level:20},'warrior',false);if(item?.region==='moonfen')regionalDrops++;const other=rollMonsterLoot({...boss.def,region:'dungeon',level:20},'warrior',false);if(other?.region==='moonfen')foreignDrop=true;}
   return {gateClosed,map:P.map,levels,names:[...names],bossHeight:boss.go.userData.visualHeight,attack,hit,outOfReach,gear:gear.length,quests:questsHere.length,foreignDrop,regionalDrops,labelHeight:boss.go.userData.barHeight,markerY:boss.tgtMarker.position.y};
  });assert(region.gateClosed&&region.map==='moonfen'&&region.attack&&region.hit&&region.outOfReach);assert.equal(region.gear,10);assert.equal(region.quests,3);assert.equal(Math.min(...region.levels),15);assert.equal(Math.max(...region.levels),24);assert(region.regionalDrops>0&&!region.foreignDrop);assert(region.markerY>region.bossHeight);report.region=region;report.checks.push('Moonfen gate, level band, class equipment, regional loot and large-boss melee reach work');
  const transfer=await p.evaluate(()=>{
   buildMap('town');P.lv=24;P.str=80;P.hpStat=45;P.exp=240;gold=12345;recalc();equip.weapon1=ensureUid({...ITEM_BY_ID[130],upg:5});inv[0]=ensureUid({...ITEM_BY_ID[139]});partyMembers=[0,1,2,3,4];rallyParty(true);quests.completed=[0,1,21];teleport('moonfen');saveGame(true);
   const raw=JSON.stringify(captureSaveData());window.transferFixture=raw;gold=4321;saveGame(true);restoreSaveBackup(raw);
   const ok=P.lv===24&&P.exp===240&&gold===12345&&P.map==='moonfen'&&partyMembers.length===5&&equip.weapon1.id===130&&equip.weapon1.upg===5&&quests.completed.includes(21);
   const recover=JSON.parse(localStorage.getItem('arpg_save_before_import')).gold===4321,before=localStorage.getItem('arpg_save');
   const bad=['{}','no JSON','x'.repeat(MAX_SAVE_BYTES+1),JSON.stringify({...JSON.parse(raw),ver:999}),JSON.stringify({...JSON.parse(raw),cls:'constructor'}),JSON.stringify({...JSON.parse(raw),party:[999]}),raw.replace('"str":80','"__proto__":{}')];
   let rejected=0;for(const text of bad){try{restoreSaveBackup(text);}catch(e){rejected++;}if(localStorage.getItem('arpg_save')!==before)throw Error('Bad import changed the save');}
   const original=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('Full','QuotaExceededError');};let quota=false;try{restoreSaveBackup(raw);}catch(e){quota=true;}finally{Storage.prototype.setItem=original;}
   return {ok,recover,rejected,total:bad.length,quota,preserved:localStorage.getItem('arpg_save')===before};
  });assert(transfer.ok&&transfer.recover&&transfer.quota&&transfer.preserved);assert.equal(transfer.rejected,transfer.total);report.transfer=transfer;report.checks.push('Portable backups retain new gear, quests, five companions and map; invalid/future/oversized imports and quota failure preserve the current save');
  // Exercise the actual file picker and restore confirmation at a phone viewport.
  await p.setViewportSize({width:390,height:844});await p.evaluate(()=>showSaveTransfer());const raw=await p.evaluate(()=>transferFixture);
  await p.locator('#save-file').setInputFiles({name:'adventure.json',mimeType:'application/json',buffer:Buffer.from(raw)});await p.getByRole('button',{name:'Restore this adventure'}).waitFor();
  const fit=await p.locator('#save-transfer').evaluate(el=>({x:el.getBoundingClientRect().x,right:el.getBoundingClientRect().right,scroll:el.scrollWidth<=el.clientWidth+1}));assert(fit.x>=0&&fit.right<=391&&fit.scroll);await p.screenshot({path:path.join(out,'iphone-save-transfer.png')});
  await p.getByRole('button',{name:'Restore this adventure'}).click();assert.equal(await p.locator('#save-transfer').count(),0);
  const downloadPromise=p.waitForEvent('download');await p.evaluate(()=>{window.originalStorageSet=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('Storage full');};exportSaveBackup();});const download=await downloadPromise;await download.saveAs(path.join(out,'roundtrip-save.json'));await p.evaluate(()=>Storage.prototype.setItem=originalStorageSet);assert.equal(JSON.parse(fs.readFileSync(path.join(out,'roundtrip-save.json'),'utf8')).gold,12345);
  report.checks.push('Phone-sized file picker, character preview, restore button and export during storage failure work');
  // Independent browser context proves the save file is portable to a fresh device.
  const fresh=await browser.newContext({viewport:{width:844,height:390},serviceWorkers:'block'});await fresh.addInitScript(()=>requestAnimationFrame=()=>0);const phone=await fresh.newPage();await phone.goto(`http://127.0.0.1:${server.address().port}/`);await phone.getByRole('button',{name:'Import save / iPhone help'}).click();await phone.locator('#save-file').setInputFiles({name:'adventure.json',mimeType:'application/json',buffer:Buffer.from(raw)});await phone.getByRole('button',{name:'Restore this adventure'}).click();assert.equal(await phone.evaluate(()=>P.lv),24);assert.equal(await phone.evaluate(()=>partyMembers.length),5);await fresh.close();report.checks.push('Import starts an existing adventure on a fresh browser without creating or overwriting a starter character');
  // Contact sheets display every species, using the production renderer and geometry.
  await p.setViewportSize({width:1440,height:960});const maps=await p.evaluate(()=>Object.keys(MAPS).filter(k=>MAPS[k].mobs));
  await p.evaluate(()=>{gameUI.style.display='none';$('field-guide').style.display='none';document.querySelectorAll('body>div').forEach(el=>el.style.display='none');window.galleryScene=new THREE.Scene();galleryScene.background=new THREE.Color(0x17252f);galleryScene.environment=scene.environment;galleryScene.add(new THREE.HemisphereLight(0xd8eef0,0x6c7470,2));const light=new THREE.DirectionalLight(0xffe9c7,3);light.position.set(4,6,5);galleryScene.add(light);renderer.shadowMap.enabled=false;renderer.setPixelRatio(1);renderer.setSize(1440,960);window.galleryLabels=[];});
  for(const map of maps){
   const count=await p.evaluate(map=>[...MAPS[map].mobs,MAPS[map].boss].length,map);
   for(let offset=0;offset<count;offset+=9){await p.evaluate(({map,offset})=>{
    galleryLabels.forEach(e=>e.remove());galleryLabels=[];renderer.setScissorTest(false);renderer.setViewport(0,0,1440,960);renderer.clear();renderer.setScissorTest(true);
    const defs=[...MAPS[map].mobs,MAPS[map].boss].slice(offset,offset+9);
    defs.forEach((d,i)=>{const g=makeMonsterModel(d);g.userData.barTxt.style.display='none';g.rotation.y=.45;galleryScene.add(g);g.userData.bar.parent.visible=false;
     const box=new THREE.Box3().setFromObject(g.userData.monsterRig.model),sz=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),h=Math.max(sz.y,sz.x*.8,sz.z*.7)*1.2;
     const cam=new THREE.OrthographicCamera(-h*.75,h*.75,h*.5,-h*.5,.1,100);cam.position.copy(center).add(new THREE.Vector3(1,1,5).normalize().multiplyScalar(20));cam.lookAt(center);cam.updateMatrixWorld(true);
     const x=(i%3)*480,y=640-Math.floor(i/3)*320;renderer.setViewport(x,y,480,320);renderer.setScissor(x,y,480,320);renderer.render(galleryScene,cam);
     const label=document.createElement('div');label.textContent=d.n;label.style.cssText='position:fixed;z-index:200;pointer-events:none;color:#d9e8e4;font:16px sans-serif;left:'+(x+18)+'px;top:'+(Math.floor(i/3)*320+14)+'px';document.body.appendChild(label);galleryLabels.push(label);disposeObject(g);
    });renderer.setScissorTest(false);
   },{map,offset});await p.screenshot({path:path.join(out,`${map}-bestiary-${offset/9+1}.png`)});}
  }
  assert.deepEqual(report.errors,[]);report.checks.push('Production contact sheets render every region’s complete bestiary without WebGL errors');console.log(report.checks.length+' content checks passed; '+report.species.length+' authored monster models.');
 }finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
