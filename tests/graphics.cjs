const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-results','graphics');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}fs.readFile(file,(e,data)=>{if(e){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(data);});});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const report={maps:[],checks:[],errors:[]};
 try{
  const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});
  await context.addInitScript(()=>requestAnimationFrame=()=>0);
  const p=await context.newPage();p.on('pageerror',e=>report.errors.push(e.message));p.on('console',e=>{if(e.type()==='error'&&/shader|webgl|render error/i.test(e.text()))report.errors.push(e.text());});
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await p.evaluate(()=>{selectedClass='warrior';startGame();P.lv=70;P.str=230;P.hpStat=145;recalc();$('field-guide').style.display='none';});
  for(const map of ['town','forest','dungeon','ice_cavern','volcano','abyss','eslant','chaos','moonfen','warfront']) {
   const stats=await p.evaluate(map=>{
    buildMap(map);P.go.position.fromArray(MAPS[map].spawn||[0,.05,map==='town'?15:-15]);
    camera.position.copy(P.go.position).add(new THREE.Vector3(12,18,12));camera.lookAt(P.go.position);camera.updateMatrixWorld(true);
    tickAnims(.1);tickEnvironment(.1);tickVisualEffects(.1);gameUI.style.display='none';renderer.render(scene,camera);
    return {map,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures,batches:visualWorld.drawBatches};
   },map);report.maps.push(stats);assert(stats.batches<30);await p.screenshot({path:path.join(out,map+'.png')});console.log('MAP '+JSON.stringify(stats));
  }
  report.checks.push('All ten maps render with bounded static batches');
  const rigs=await p.evaluate(()=>{
   buildMap('town');companions.forEach(c=>{if(c.go.parent)scene.remove(c.go);});mapObs.npcs.forEach(n=>n.visible=false);mapObs.portals.forEach(n=>n.visible=false);mobs.forEach(m=>m.go.visible=false);P.go.visible=false;visualWorld.root.visible=false;scene.fog=null;
   const stage=[];
   Object.keys(CLASSES).forEach((cls,i)=>{
    const g=buildHero(CLASSES[cls],{});g.position.set((i-2)*2,0.05,13);g.rotation.y=.35;scene.add(g);
    const actor={cls,cd:CLASSES[cls],lv:70,str:250,dex:250,int:250,equip:Object.fromEntries(Object.keys(equip).map(k=>[k,null]))};
    for(const it of ITEMS.filter(it=>it.cls===cls&&['weapon','armor','helmet','gloves','boots'].includes(it.t)).sort((a,b)=>a.reqLv-b.reqLv)){const slot=bestSlotFor(actor,it);if(canEquip(actor,it,slot))actor.equip[slot]={...it,upg:9};}
    applyGearVisuals(g,actor.equip,CLASSES[cls].color);stage.push(g);
   });
   window.graphicsStage=stage;camera.position.set(5,6,23);camera.lookAt(0,1.2,13);camera.updateMatrixWorld(true);renderer.render(scene,camera);
   return stage.map(g=>({cls:g.userData.cls,legs:g.userData.rig.legs.length,weapons:g.userData.gearRoots.filter(o=>o.userData._gear==='weapon').length,glows:g.userData.upgradeNodes.length}));
  });assert(rigs.every(r=>r.legs===2&&r.weapons>=1&&r.glows>=1));await p.screenshot({path:path.join(out,'equipment-gallery.png')});report.checks.push('Five jointed classes render with attached upgraded equipment');
  const materials=await p.evaluate(()=>{
   const g=graphicsStage[0];const before=g.userData.materialStates.map(s=>[s.material.color.getHex(),s.material.emissive?.getHex(),s.material.emissiveIntensity]);
   playAnim(g,'hit');playAnim(g,'cast',{dur:.4});for(let i=0;i<7;i++){poseHero(g,.1);const a=_anims[g.uuid];if(a){a.t+=.1;poseAction(a,Math.min(1,a.t/a.dur));if(a.t>=a.dur){_finishAnim(a);delete _anims[g.uuid];}}}
   restoreActorMaterials(g);return {before,after:g.userData.materialStates.map(s=>[s.material.color.getHex(),s.material.emissive?.getHex(),s.material.emissiveIntensity])};
  });assert.deepEqual(materials.before,materials.after);report.checks.push('Attacks and hit flashes preserve base colors and enchantment emission');
  const motion=await p.evaluate(()=>{const g=graphicsStage[0];poseHero(g,.1);g.position.x+=.5;poseHero(g,.1);const rig=g.userData.rig;const old=rig.hands[1].children.find(c=>c.userData._gear==='weapon');return {stride:Math.abs(rig.legs[0].rotation.x-rig.legs[1].rotation.x),attached:!!old,y:g.position.y};});assert(motion.stride>.1&&motion.attached);assert.equal(motion.y,.05);report.checks.push('Run cycle moves limbs while weapon stays attached and collision height stays fixed');
  const tiers=await p.evaluate(()=>{
   const g=graphicsStage[0];return [0,3,5,7,9].map(rank=>{applyGearVisuals(g,{weapon1:{...ITEM_BY_ID[43],upg:rank}},CLASSES.warrior.color);let meshes=0;g.userData.gearRoots[0].traverse(o=>{if(o.isMesh)meshes++;});return {rank,meshes,glows:g.userData.upgradeNodes.length,orbits:g.userData.upgradeNodes.filter(n=>n.orbit).length};});
  });assert(tiers[1].meshes>tiers[0].meshes&&tiers[2].meshes>tiers[1].meshes);assert.equal(tiers[2].glows,0);assert.equal(tiers[3].glows,1);assert.equal(tiers[4].orbits,1);report.upgrades=tiers;report.checks.push('Upgrade stages add gems, runes, auras and orbiting energy at the documented ranks');
  const scaled=await p.evaluate(()=>{const g=graphicsStage[0];g.scale.setScalar(1.5);playAnim(g,'spawn',{dur:.5});const a=_anims[g.uuid];poseAction(a,1);_finishAnim(a);delete _anims[g.uuid];return g.scale.toArray();});assert.deepEqual(scaled,[1.5,1.5,1.5]);report.checks.push('Spawn animation preserves boss and variant scale');
  await p.evaluate(()=>{graphicsStage.forEach(disposeObject);P.go.visible=true;buildMap('forest');mobs.forEach(m=>m.go.visible=false);companions.forEach(c=>{if(c.go.parent)scene.remove(c.go);});P.go.position.set(0,.05,-15);camera.position.set(12,18,-3);camera.lookAt(P.go.position);camera.updateMatrixWorld(true);});
  for(const kind of ['fire','ice','lightning','healing']){
   await p.evaluate(kind=>{clearVisualEffects();const skill={type:'aoe',dmgMult:kind==='healing'?-2:2,range:5,elem:kind,clr:({fire:0xff8844,ice:0x77ddff,lightning:0xffdd88,healing:0xffe8aa})[kind]};skillVisual(P,skill,P.go.position);if(kind==='healing')healVisual(P,50);tickVisualEffects(.13);renderer.render(scene,camera);},kind);
   await p.screenshot({path:path.join(out,'spell-'+kind+'.png')});
  }report.checks.push('Elemental and healing VFX render without shader errors');
  await p.setViewportSize({width:932,height:430});
  const contact=await p.evaluate(()=>{
   selectedClass='assassin';PCLS=CLASSES.assassin;newGameInit();$('field-guide').style.display='none';gameUI.style.display='none';buildMap('forest');mapObs.trees=[];
   companions.forEach(c=>{if(c.go.parent)scene.remove(c.go);c.go.userData.barTxt.style.display='none';});mobs.slice(1).forEach(m=>{m.go.visible=false;m.go.userData.barTxt.style.display='none';});
   const m=mobs[0];m.hp=m.mhp=10000;m.go.position.set(0,.05,1.6);P.go.position.set(0,.05,0);camera.position.set(6,9,7);camera.lookAt(0,.7,0);camera.updateMatrixWorld(true);
   clearVisualEffects();actorBasicAttack(P,m);gameTime+=.12;tickScheduledActions();tickAnims(.12);tickVisualEffects(.025);updateActorLabel(m,true);renderer.render(scene,camera);
   return {lunge:P.go.userData.rig.body.position.z,recoil:!!m.go.userData.hitReaction,hp:m.hp};
  });assert(contact.lunge>.3&&contact.recoil&&contact.hp<10000);await p.screenshot({path:path.join(out,'rogue-contact-landscape.png')});
  await p.evaluate(()=>{gameSettings.quality='low';clearVisualEffects();healVisual(P,50);gameTime+=.4;tickAnims(.4);tickVisualEffects(.4);renderer.render(scene,camera);});
  await p.screenshot({path:path.join(out,'blue-heal-landscape.png')});report.checks.push('Rogue contact and blue recovery circle render in phone landscape');
  await p.setViewportSize({width:1280,height:800});
  const bounded=await p.evaluate(()=>{gameSettings.quality='low';for(let n=0;n<500;n++)emitVisualParticles(P.go.position,0xffaa66,20);for(let n=0;n<100;n++)spellRing(P.go.position,2,0x99ddff);tickVisualEffects(.01);return {active:visualEffects.alpha.filter(v=>v>0).length,shapes:visualEffects.shapes.length,limit:particleLimit()};});assert(bounded.active<=180&&bounded.shapes<=28);report.checks.push('Particle and shape allocation remains capped under repeated casts');
  const cleanup=await p.evaluate(()=>{const counts=[];gameSettings.quality='medium';for(let i=0;i<6;i++){buildMap(i%2?'town':'forest');renderer.render(scene,camera);counts.push({...renderer.info.memory});}return counts;});assert(cleanup[5].geometries<=cleanup[1].geometries+20,JSON.stringify(cleanup));assert(cleanup[5].textures<=cleanup[1].textures+2,JSON.stringify(cleanup));report.cleanup=cleanup;report.checks.push('Map changes reclaim generated geometry, textures and VFX');
  await p.setViewportSize({width:390,height:844});
  const portrait=await p.evaluate(()=>{gameUI.style.display='block';buildMap('forest');P.go.position.set(0,.05,-15);camera.position.copy(P.go.position).add(new THREE.Vector3(12,18,12));camera.lookAt(P.go.position);update(.1);renderer.render(scene,camera);return camera.aspect;});assert(Math.abs(portrait-390/844)<.001);await p.screenshot({path:path.join(out,'mobile-forest.png')});report.checks.push('Portrait camera keeps the correct aspect ratio');
  await p.setViewportSize({width:1280,height:800});
  const services=await p.evaluate(()=>{
   buildMap('town');gameUI.style.display='none';P.go.position.fromArray(MAPS.town.spawn);
   camera.position.set(24,36,40);camera.lookAt(0,0,2);camera.updateMatrixWorld(true);
   mapObs.npcs.forEach(n=>{const p=n.position.clone();p.y+=n.userData.labelHeight;p.project(camera);n.userData.label.style.left=(p.x*.5+.5)*innerWidth+'px';n.userData.label.style.top=(-p.y*.5+.5)*innerHeight+'px';});
   renderer.render(scene,camera);return mapObs.npcs.map(n=>({type:n.userData.nd.t,scale:n.scale.x,rig:!!n.userData.rig}));
  });assert(services.filter(n=>n.type!=='auction').every(n=>n.scale===1.35));assert.equal(services.find(n=>n.type==='auction').rig,false);await p.screenshot({path:path.join(out,'town-services.png')});report.checks.push('Larger service NPCs and one auction building render at the updated town locations');
  const blades=await p.evaluate(()=>{
   mapObs.npcs.forEach(n=>{n.visible=false;n.userData.label.style.display='none';});mapObs.portals.forEach(n=>n.visible=false);mobs.forEach(m=>{m.go.visible=false;if(m.go.userData.barTxt)m.go.userData.barTxt.style.display='none';});companions.forEach(c=>{if(c.go.parent)scene.remove(c.go);c.go.userData.barTxt.style.display='none';});P.go.visible=false;visualWorld.root.visible=false;scene.fog=null;
   const dagger=ITEMS.find(it=>it.t==='weapon'&&it.cls==='assassin'&&it.tier==='c');window.daggerStage=[0,Math.PI/2,Math.PI].map((rotation,i)=>{const g=buildHero(CLASSES.assassin,{});g.position.set((i-1)*2.6,.05,14);g.rotation.y=rotation;applyGearVisuals(g,{weapon1:{...dagger},weapon2:{...dagger}},CLASSES.assassin.color);scene.add(g);poseHero(g,.1);return g;});
   camera.position.set(3,5,24);camera.lookAt(0,1,14);camera.updateMatrixWorld(true);renderer.render(scene,camera);
   return daggerStage.map(g=>g.userData.gearRoots.filter(w=>w.userData._gear==='weapon').map(w=>{const size=new THREE.Box3().setFromObject(w).getSize(new THREE.Vector3());return size.toArray();}));
  });assert(blades.every(pair=>pair.length===2&&pair.every(size=>Math.max(...size)>.5&&Math.max(...size)<1.05)));await p.screenshot({path:path.join(out,'assassin-daggers.png')});report.checks.push('Both unupgraded assassin daggers have a visible forward silhouette from three angles');
  await p.evaluate(()=>daggerStage.forEach(disposeObject));
  assert.deepEqual(report.errors,[]);console.log(report.checks.length+' graphics checks passed.');
 }finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
