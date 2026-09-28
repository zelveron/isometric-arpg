const fs=require('node:fs');
module.exports=async function({test,assert}){
 await test('hunting: every camp fills its capacity with reachable separated monsters',async p=>{
  const rows=await p.evaluate(()=>{P.lv=70;recalc();const rows=[];for(const key of Object.keys(MAPS).filter(k=>MAPS[k].slots)){
   teleport(key);const ordinary=mobs.filter(m=>m._slotIdx>=0),slots=mapData.slots.map((s,i)=>({wanted:s.count,actual:ordinary.filter(m=>m._slotIdx===i).length}));
   const blocked=ordinary.filter(m=>!validWalkPoint(m.go.position,(m.go.userData.bodyRadius||1)*m.go.scale.x,null)).length;
   const overlap=ordinary.filter((m,i)=>ordinary.slice(i+1).some(n=>actorDistance(m,n)<(m.go.userData.bodyRadius||1)*m.go.scale.x+(n.go.userData.bodyRadius||1)*n.go.scale.x+.3)).length;
   drawMinimap();rows.push({key,camps:slots.length,wanted:mapMobLimit(),actual:ordinary.length,slots,blocked,overlap,boss:bossAlive});
  }return rows;});
  fs.writeFileSync('test-results/hunting-density-after.json',JSON.stringify(rows,null,2));
  for(const r of rows){assert.equal(r.actual,r.wanted,JSON.stringify(r));assert(r.slots.every(s=>s.actual===s.wanted));assert.equal(r.blocked,0,JSON.stringify(r));assert.equal(r.overlap,0,JSON.stringify(r));assert(!r.boss);}return rows.map(({slots,...r})=>r);
 });
 await test('hunting: pack respawns are staggered, retried and never overfill camps',async p=>{
  const r=await p.evaluate(()=>{teleport('forest');P.go.position.set(0,.05,-15);const dead=mobs.filter(m=>m._slotIdx===0);dead.forEach(m=>killMob(m,P));const timers=_slotRespawns[0].map(t=>t.timer),find=campSpawnPoint;campSpawnPoint=()=>null;tickMonsterRespawns(30);const retained=_slotRespawns[0].length;campSpawnPoint=find;
   let previous=mobs.filter(m=>m.alive).length,maxCreated=0;for(let i=0;i<80;i++){tickMonsterRespawns(.1);const now=mobs.filter(m=>m.alive).length;maxCreated=Math.max(maxCreated,now-previous);previous=now;}
   const filled=mobs.filter(m=>m.alive&&m._slotIdx===0).length;_slotRespawns[0]=[{timer:0}];tickMonsterRespawns(.1);return {timers,retained,maxCreated,filled,wanted:mapData.slots[0].count,total:mobs.filter(m=>m.alive).length,limit:mapMobLimit(),empty:!_slotRespawns[0],boss:bossAlive};
  });assert(r.timers.every(t=>t>=16&&t<=18));assert.equal(r.retained,r.wanted);assert.equal(r.filled,r.wanted);assert(r.maxCreated<=2);assert.equal(r.total,r.limit);assert(r.empty&&!r.boss);return r;
 });
 await test('build choices: every class and rarity has meaningful weapon and armor alternatives',async p=>{
  const r=await p.evaluate(()=>{const rows=[];for(const tier of ['c','r','e','l','u'])for(const cls of Object.keys(CLASSES)){
   const options=ITEMS.filter(it=>it.t==='weapon'&&it.tier===tier&&it.cls===cls&&it.buildStyle),a=options.find(i=>i.buildStyle==='power'),b=options.find(i=>i.buildStyle==='tempo'),f=options.find(i=>i.buildStyle==='focus');
   rows.push({cls,tier,options:options.length,level:new Set(options.map(i=>i.reqLv)).size,burst:itemStat(a,'atk')>itemStat(b,'atk'),speed:b.atkSpdB>a.atkSpdB,primary:itemStat(b,CLASSES[cls].statScale+'B')>itemStat(a,CLASSES[cls].statScale+'B'),focus:!!f.buildLabel});
  }
  const armor=['c','r','e','l','u'].flatMap(tier=>['armor','helmet','pauldron','gloves','boots'].map(t=>{const items=ITEMS.filter(i=>i.t===t&&i.tier===tier&&i.buildStyle),tank=items.find(i=>i.buildStyle==='bastion'),damage=items.find(i=>i.buildStyle==='skirmisher');return {tier,t,count:items.length,hp:itemStat(tank,'hpB')>itemStat(damage,'hpB'),def:itemStat(tank,'def')>itemStat(damage,'def'),stats:itemStat(damage,'dexB')>itemStat(tank,'dexB'),speed:itemTraits(damage,'assassin').atkSpdB>0};}));
  return {rows,armor,newItems:ITEMS.filter(i=>i.buildStyle).length};});for(const row of r.rows){assert.equal(row.options,3);assert.equal(row.level,1);assert(row.burst&&row.speed&&row.primary&&row.focus);}for(const row of r.armor){assert.equal(row.count,3);assert(row.hp&&row.def&&row.stats&&row.speed);}assert.equal(r.newItems,150);return r;
 });
 await test('build choices: AI preferences select different weapons and armor from equal rarity peers',async p=>{
  const rows=await p.evaluate(()=>{const rows=[];P.map='town';for(const cls of Object.keys(CLASSES)){
   const c=companions.find(c=>c.cls===cls);c.lv=50;reconcileCompanionStats(c);c.map='town';c.target=null;c._casting=null;c._combatUntil=0;
   const styles={warrior:['burst','tempo','guard'],assassin:['burst','tempo','precision'],archer:['burst','tempo','precision'],mage:['burst','tempo','caster'],priest:['burst','tempo','support']}[cls];
   const selected=[];for(const style of styles){c.personality.gearStyle=style;c.equip={};companionRecalc(c);const weapons=ITEMS.filter(i=>i.t==='weapon'&&i.cls===cls&&i.tier==='l'&&i.buildStyle);c.stash=weapons.map(i=>ensureUid({...i,upg:7}));aiEquipStash(c);const weapon=c.equip.weapon1;const armors=ITEMS.filter(i=>i.t==='armor'&&i.tier==='l'&&i.buildStyle);c.stash=armors.map(i=>ensureUid({...i,upg:7}));aiEquipStash(c);selected.push({style,weapon:weapon.buildStyle,armor:c.equip.gauntlet.buildStyle,score:aiEquipmentScore(c,c.equip)});}
   rows.push({cls,selected});
  }return rows;});fs.writeFileSync('test-results/equipment-build-choices.json',JSON.stringify(rows,null,2));for(const r of rows){assert(new Set(r.selected.map(s=>s.weapon)).size>=2,JSON.stringify(r));assert(new Set(r.selected.map(s=>s.armor)).size>=2,JSON.stringify(r));}return rows;
 });
 await test('build choices: new gear has legal loot sources, clear comparisons and survives manual saving',async p=>{
  const r=await p.evaluate(()=>{const fresh=ITEMS.filter(i=>i.buildStyle),missing=fresh.filter(it=>!Object.entries(MAPS).some(([key,map])=>[...(map.mobs||[]).map(d=>[d,false]),...(map.boss?[[map.boss,true]]:[])].some(([d,boss])=>monsterLootPool(balancedMonster(d,key,boss),it.tier,boss).some(i=>i.id===it.id)))).map(i=>i.id);
   const power=ITEMS.find(i=>i.cls===selectedClass&&i.tier==='l'&&i.buildStyle==='power'),tempo=ITEMS.find(i=>i.cls===selectedClass&&i.tier==='l'&&i.buildStyle==='tempo');P.lv=50;recalc();equip.weapon1={...power,upg:7};inv[0]=ensureUid({...tempo,upg:7});recalc();const text=equipmentComparison(inv[0]).textContent,details=itemDetailsHTML(inv[0]);companions[0].personality.gearStyle='tempo';const pref=aiGearPreference(companions[0]);saveGame(true);loadSavedGame();return {missing,text,details,saved:inv[0].id===tempo.id&&inv[0].upg===7&&equip.weapon1.id===power.id,pref,restored:aiGearPreference(companions[0])};});
  assert.deepEqual(r.missing,[]);assert(r.text.includes('Heavy strikes')&&r.text.includes('Fast attacks')&&r.text.includes('Attack speed')&&r.text.includes('DEX'));assert(r.details.includes('skill cooldowns'));assert(r.saved&&r.pref===r.restored);return r;
 },'assassin',{viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 await test('hunting: distant camps stay simulated and visible on the minimap without rendering all meshes',async p=>{
  const r=await p.evaluate(()=>{P.lv=40;recalc();teleport('warfront');tickMonsters(.016);const hidden=mobs.filter(m=>m._slotIdx>=0&&!m.go.visible);const m=hidden[0],hp=m.hp;drawMinimap();P.go.position.copy(m.go.position).add(new THREE.Vector3(0,0,8));tickMonsters(.016);return {total:mobs.filter(m=>m._slotIdx>=0).length,hidden:hidden.length,restored:m.go.visible,alive:m.alive&&m.hp===hp,pending:_slotRespawns.filter(Boolean).length};});assert.equal(r.total,168);assert(r.hidden>100&&r.restored&&r.alive);assert.equal(r.pending,0);return r;
 });
 await test('build choices: landscape comparison and denser camp render cleanly',async p=>{
  await p.evaluate(()=>{P.lv=50;P.dex=155;P.hpStat=105;equip.weapon1={...ITEMS.find(i=>i.cls==='assassin'&&i.tier==='l'&&i.buildStyle==='power'),upg:7};inv[0]=ensureUid({...ITEMS.find(i=>i.cls==='assassin'&&i.tier==='l'&&i.buildStyle==='tempo'),upg:7});recalc();invPopup.style.display='block';updInv();selectInvItem(0);});
  assert(await p.locator('.comparison-pair').first().isVisible());await p.screenshot({path:'test-results/build-comparison-landscape.png'});
  const r=await p.evaluate(()=>{closeInventory();teleport('forest');P.go.position.set(-23,.05,-19);camera.position.copy(P.go.position).add(new THREE.Vector3(12,18,12));camera.lookAt(P.go.position);camera.updateMatrixWorld();tickAnims(1);tickMonsters(.016);drawMinimap();renderer.render(scene,camera);const start=performance.now();for(let i=0;i<60;i++){gameTime+=1/60;tickMonsters(1/60);}return {monsters:mobs.filter(m=>m.alive&&m._slotIdx>=0).length,simulationMsPerTick:(performance.now()-start)/60,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};});
  await p.screenshot({path:'test-results/hunting-camp-landscape.png'});assert.equal(r.monsters,60);assert(Number.isFinite(r.simulationMsPerTick));return r;
 },'assassin',{viewport:{width:844,height:390},isMobile:true,hasTouch:true});
};
