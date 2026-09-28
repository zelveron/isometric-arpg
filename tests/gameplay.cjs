const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-results');fs.mkdirSync(out,{recursive:true});
const results=[];let failures=0;
const balanceOnly=process.argv.includes('--balance');
const server=http.createServer((req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname, file=path.resolve(root,'.'+(name==='/'?'/index.html':name));
  if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(data);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
 const executablePath=process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined);
 const browser=await chromium.launch({executablePath,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 async function test(name,fn,cls='warrior',options={}){
  if(balanceOnly&&name!=='balance matrix')return;
  if(process.env.TEST_FILTER&&!name.includes(process.env.TEST_FILTER))return;
  if(process.env.TEST_MATCH&&!new RegExp(process.env.TEST_MATCH).test(name))return;
  const ctx=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block',...options});
  await ctx.addInitScript(()=>{requestAnimationFrame=()=>0;let seed=8721;Math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{await p.goto(url);await p.evaluate(cls=>{selectedClass=cls;startGame();saveGame(true);$('field-guide').style.display='none';},cls);const details=await fn(p);assert.equal(errors.length,0,errors.join('\n'));results.push({name,passed:true,details});console.log('PASS '+name);}
  catch(e){failures++;results.push({name,passed:false,error:e.stack});console.error('FAIL '+name+': '+e.message);}
  finally{await ctx.close();}
 }
 try{
 await test('all classes and regions run',p=>p.evaluate(()=>{
   let frames=0;
   for(const cls of Object.keys(CLASSES)){window.selectedClass=cls;PCLS=CLASSES[cls];newGameInit();P.lv=70;P[PCLS.statScale]+=207;P.hpStat+=138;recalc();P.hp=P.mhp;P.mana=P.mmana;
    for(const map of Object.keys(MAPS)){buildMap(map);for(let i=0;i<8;i++){update(.1);frames++;}renderer.render(scene,camera);}}
   return {frames,classes:Object.keys(CLASSES).length,regions:Object.keys(MAPS).length};
 }));
 await test('player and companion stat parity at every decade',async p=>{const pairs=await p.evaluate(()=>{let rows=[];for(const cls of Object.keys(CLASSES)){window.selectedClass=cls;PCLS=CLASSES[cls];for(const lv of [1,10,20,40,70]){P.lv=lv;for(const stat of ['str','dex','int','hpStat'])P[stat]=PCLS[stat];P[PCLS.statScale]+=(lv-1)*3;P.hpStat+=(lv-1)*2;Object.keys(equip).forEach(k=>equip[k]=null);const c=companions.find(c=>c.cls===cls);c.lv=lv;for(const stat of ['str','dex','int','hpStat'])c[stat]=P[stat];c.equip=JSON.parse(JSON.stringify(equip));deriveActorStats(P);deriveActorStats(c);rows.push({cls,lv,p:[P.atk,P.def,P.mhp,P.mmana],ai:[c.atk,c.def,c.mhp,c.mmana]});}}return rows;});for(const r of pairs)assert.deepEqual(r.p,r.ai);return pairs.length;});
 await test('shield, weapon HP, and accessory stats work',async p=>{const r=await p.evaluate(()=>{equip.weapon1={...ITEM_BY_ID[9]};recalc();const before={def:P.def,hp:P.mhp,atk:P.atk};equip.weapon2={...ITEM_BY_ID[76]};equip.earring1={...ITEM_BY_ID[94]};recalc();return {before,def:P.def,hp:P.mhp,atk:P.atk};});assert(r.def>r.before.def);assert(r.atk>r.before.atk);assert(r.hp>=r.before.hp);},'priest');
 await test('inventory full unequip is atomic',async p=>{const r=await p.evaluate(()=>{for(let i=0;i<24;i++)inv[i]=ensureUid({...ITEM_BY_ID[0]});const uid=equip.weapon1._uid;unequipItem('weapon1');return {uid,after:equip.weapon1?._uid,count:inv.filter(Boolean).length};});assert.equal(r.uid,r.after);assert.equal(r.count,24);});
 await test('manual slot and stat requirements cannot be bypassed',async p=>{const r=await p.evaluate(()=>{inv[0]=ensureUid({...ITEM_BY_ID[43]});_selectedInvIdx=0;equipInventoryItem(0,'helmet');equipInventoryItem(0,'weapon1');return {helmet:equip.helmet,weapon:equip.weapon1.id,item:inv[0].id};});assert.equal(r.helmet,null);assert.notEqual(r.weapon,43);assert.equal(r.item,43);});
 await test('upgrade selection, failure, success and reload preserve ownership',async p=>{
  const before=await p.evaluate(()=>{gold=9999;addInv(ITEM_BY_ID[0]);addInv(ITEM_BY_ID[28]);openUpgrade();selectUpgItem(0,inv[0]);pickUpgScroll();const same=inv[0]===_upgItem;doUpgrade();closeUpgrade();saveGame(true);return {same,uid:inv[0]._uid,rank:inv[0].upg};});
  await p.reload();const after=await p.evaluate(()=>{loadSavedGame();return {uid:inv[0]._uid,rank:inv[0].upg};});assert(before.same);assert.equal(before.rank,1);assert.equal(after.uid,before.uid);assert.equal(after.rank,1);
 });
 await test('all stash slots and unique IDs survive a reload',async p=>{await p.evaluate(()=>{[23,24,27].forEach(i=>stash[i]=ensureUid({...ITEM_BY_ID[0]}));saveGame(true);});await p.reload();const r=await p.evaluate(()=>{loadSavedGame();addInv(ITEM_BY_ID[0]);const all=inv.concat(stash,Object.values(equip)).filter(Boolean);return {last:stash[27].id,ids:all.map(it=>it._uid)};});assert.equal(r.last,0);assert.equal(new Set(r.ids).size,r.ids.length);});
 await test('zero gold, zero mana, potion quality and cooldown persist',async p=>{await p.evaluate(()=>{gold=0;P.mana=0;potionBag={29:1,126:1};syncPotionCounts(P);P._potionCD=5;saveGame(true);});await p.reload();const r=await p.evaluate(()=>{loadSavedGame();return {gold,mana:P.mana,bag:potionBag,cd:P._potionCD};});assert.equal(r.gold,0);assert.equal(r.mana,0);assert.equal(r.bag[126],1);assert.equal(r.cd,5);});
 await test('potion strength is consumed by type',async p=>{const r=await p.evaluate(()=>{potionBag={29:1,126:1};syncPotionCounts(P);P.hp=1;useActorPotion(P,'hp');const first=P.hp;P._potionCD=0;P.hp=1;useActorPotion(P,'hp');return {first,second:P.hp,count:hpPotions,max:P.mhp};});assert.equal(r.first,1+Math.round(r.max*.5));assert.equal(r.second,41);assert.equal(r.count,0);});
 await test('full pack quest rewards wait safely',async p=>{const r=await p.evaluate(()=>{inv.fill(null);for(let i=0;i<24;i++)inv[i]=ensureUid({...ITEM_BY_ID[0]});completeQuest(QUESTS[0]);const held=pendingRewards.length;inv[0]=null;claimRewards();return {held,remaining:pendingRewards.length,reward:inv.some(it=>it?.id===28)};});assert.equal(r.held,1);assert.equal(r.remaining,0);assert(r.reward);});
 await test('loadouts preserve items, honor empty slots, and allow full-pack no-op',async p=>{const r=await p.evaluate(()=>{saveLoadout(0);for(let i=0;i<24;i++)inv[i]=ensureUid({...ITEM_BY_ID[0]});const before=JSON.stringify({equip,inv});loadLoadout(0);const same=JSON.stringify({equip,inv})===before;inv[0]=null;equip.helmet=ensureUid({...ITEM_BY_ID[15]});loadLoadout(0);return {same,helmet:equip.helmet,returned:inv.some(it=>it?.id===15)};});assert(r.same);assert.equal(r.helmet,null);assert(r.returned);});
 await test('save corruption falls back or returns safely to selection',async p=>{await p.reload();const r=await p.evaluate(()=>{localStorage.setItem('arpg_save','invalid');Object.keys(SAVE_RECOVERY_KEYS).filter(k=>k!=='arpg_save').forEach(k=>localStorage.removeItem(k));return {loaded:loadSavedGame(),raw:localStorage.getItem('arpg_save')};});assert.equal(r.loaded,false);assert.equal(r.raw,'invalid');});
 await test('legacy XP migration and max level cannot overflow',async p=>{const r=await p.evaluate(()=>{const s=JSON.parse(localStorage.arpg_save);s.ver=2;s.lv=50;s.exp=2500000;s.reqExp=5000000;localStorage.arpg_save=JSON.stringify(s);loadSavedGame();const fraction=P.exp/P.reqExp;grantXP(P,1e9);saveGame(true);return {fraction,lv:P.lv,exp:P.exp,required:P.reqExp};});assert(Math.abs(r.fraction-.5)<.01);assert.equal(r.lv,70);assert.equal(r.exp,0);assert(Number.isFinite(r.required));});
 await test('skill swapping retains ability cooldowns',async p=>{const r=await p.evaluate(()=>{P.cooldowns={0:1.5,1:5,2:3};P.cds=[1.5,5,3];_pendingSkillId=0;equipSkill(1);return P.skills.map((s,i)=>[s.id,P.cds[i]]);});assert.deepEqual(r,[[1,5],[0,1.5],[2,3],[3,0],[4,0]]);});
 await test('expired freeze does not inherit burn duration',async p=>{const r=await p.evaluate(()=>{P.debuffs=[{type:'freeze',timer:.01},{type:'burn',timer:5,ticker:1,interval:1,dmg:2}];tickActorState(P,.1);return {frozen:P._frozen,burn:P.debuffs.length};});assert.equal(r.frozen,false);assert.equal(r.burn,1);});
 await test('ultimates reject dead, frozen and stunned actors',async p=>{const r=await p.evaluate(()=>{P.lv=50;rebuildSkills();P.mana=1000;const mana=P.mana;P.dead=true;castUltimate();P.dead=false;P._frozen=true;castUltimate();P._frozen=false;P._stunned=true;castUltimate();return {mana,before:P.mana,cd:P.ultimateCd};});assert.equal(r.before,r.mana);assert.equal(r.cd,0);});
 await test('map change cancels hazards and casts',async p=>{const r=await p.evaluate(()=>{buildMap('forest');const m=mobs[0];m.go.position.copy(P.go.position);mobAoE(m);const started=hazards.length;teleport('town');const hp=P.hp;for(let i=0;i<30;i++)update(.1);return {started,hp,after:P.hp,hazards:hazards.length};});assert(r.started>0);assert(r.after>=r.hp);assert.equal(r.hazards,0);});
 await test('resistance reduces elemental damage with a cap',async p=>{const r=await p.evaluate(()=>{P.resistances={fireRes:0};const zero=incomingDamage(P,100,'fire');P.resistances.fireRes=100;return {zero,cap:incomingDamage(P,100,'fire'),physical:incomingDamage(P,100,'none')};});assert(r.cap<r.zero*.4);assert.equal(r.physical,r.zero);});
 await test('death resolution is idempotent, including lethal procs',async p=>{const r=await p.evaluate(()=>{buildMap('forest');const m=mobs[0];P.go.position.copy(m.go.position);m.hp=50;m.def={...m.def,def:0,exp:10};equip.weapon1={...ITEM_BY_ID[86],proc:'holyfire'};const old=PROCS.holyfire.chance;PROCS.holyfire.chance=1;const before=P.exp,kills=_sessionKills;dmgMob(m,40,'none',{source:P,proc:true});killMob(m,P);PROCS.holyfire.chance=old;return {xp:P.exp-before,kills:_sessionKills-kills,timers:_slotRespawns[m._slotIdx].length};});assert.equal(r.xp,10);assert.equal(r.kills,1);assert.equal(r.timers,1);});
 await test('party final hit awards boss credit and class loot',async p=>{const r=await p.evaluate(()=>{P.lv=40;buildMap('volcano');spawnBoss();const m=mobs.find(m=>m._isBoss),c=companions[0];partyMembers=[0];c.map=P.map;c.go.position.copy(m.go.position);P.go.position.copy(m.go.position);quests.active=6;quests.progress={count:0,needed:1};aiKillMob(c,m);return {bossAlive,completed:quests.completed.includes(6),chests:worldLoot.filter(l=>l.chest).length};});assert.equal(r.bossAlive,false);assert(r.completed);assert.equal(r.chests,1);});
 await test('bosses accept DOTs but resist stun locks',async p=>{const r=await p.evaluate(()=>{buildMap('forest');spawnBoss();const m=mobs.find(m=>m._isBoss);applyStatus(m,'burn',3,P);applyStatus(m,'stun',3,P);return m._status.map(s=>s.type);});assert(r.includes('burn'));assert(!r.includes('stun'));});
 await test('elite variants count toward species quests',async p=>{const r=await p.evaluate(()=>{P.map='forest';questProgress('Golden Goblin');questProgress('Albino Goblin');return quests.progress.count;});assert.equal(r,2);});
 await test('all Eslant spawn clusters are represented',async p=>{const r=await p.evaluate(()=>{buildMap('eslant');return {slots:mapData.slots.length,populated:new Set(mobs.map(m=>m._slotIdx)).size};});assert.equal(r.slots,r.populated);});
 await test('AI level-up unlocks advanced skills and ultimate',async p=>{const r=await p.evaluate(()=>{const c=companions.find(c=>c.cls==='mage');c.lv=49;c.exp=xpRequired(49)-1;grantXP(c,1);return {lv:c.lv,skills:c.skills.map(s=>s.lvlReq),ult:c.ultimateSkill?.ultimate,cds:c.cds};});assert.equal(r.lv,50);assert(r.skills.some(l=>l>=20));assert(r.ult);assert(r.cds.every(Number.isFinite));});
 await test('party follows travel and does not auto-rejoin',async p=>{const r=await p.evaluate(()=>{toggleParty(0);teleport('forest');const c=companions[0],travel=c.map===P.map&&actorDistance(c,P)<6;toggleParty(0);for(let i=0;i<100;i++)tickAIParties(.1);return {travel,party:partyMembers};});assert(r.travel);assert.equal(r.party.length,0);});
 await test('ranged AI holds firing distance',async p=>{const r=await p.evaluate(()=>{buildMap('forest');mapObs.trees.forEach(t=>t.userData.solidRadius=0);const c=companions.find(c=>c.cls==='archer'),m=mobs[0];c.map=P.map;c.go.position.set(0,0,0);m.go.position.set(0,0,8);P.go.position.set(0,0,-2);partyMembers=[companions.indexOf(c)];targetMob=m;const before=actorDistance(c,m);decideCompanion(c);return {before,after:actorDistance(c,m),destination:c.destination?.toArray(),intent:c.intent,casting:!!c._casting};});assert(r.after>=7);assert(r.casting||!r.destination);return r;});
 await test('priest triages party and prevents duplicate heal casts',async p=>{const r=await p.evaluate(()=>{buildMap('forest');mobs.forEach(m=>m.alive=false);const c=companions.find(c=>c.cls==='priest');c.map=P.map;c.go.position.copy(P.go.position);partyMembers=[companions.indexOf(c)];P.hp=30;c.mana=c.mmana;c._actionLock=0;c.cooldowns={};const ready=c.skills.map(s=>skillReady(c,s,P));decideCompanion(c);const intent=c.intent;gameTime+=1.2;tickScheduledActions();return {intent,hp:P.hp,reserved:_healingReservations.has(P),ready,skills:c.skills.map(s=>s.name),mana:c.mana,map:c.map};});assert(r.intent.startsWith('Healing'),JSON.stringify(r));assert(r.hp>30);assert(r.reserved);});
 await test('warrior peels enemies from the healer',async p=>{const r=await p.evaluate(()=>{buildMap('forest');mapObs.trees.forEach(t=>t.userData.solidRadius=0);const c=companions[0],m=mobs[0];c.map=P.map;c.go.position.set(0,0,0);P.go.position.set(0,0,-2);m.go.position.set(0,0,3.2);m.targetActor=P;partyMembers=[0];targetMob=m;c.cooldowns={};decideCompanion(c);gameTime+=.5;tickScheduledActions();return {taunt:m.tauntedBy===c,skill:c.cooldowns[1]};});assert(r.taunt);assert(r.skill>0);});
 await test('AI avoids telegraphs after a bounded reaction',async p=>{const r=await p.evaluate(()=>{buildMap('forest');mapObs.trees.forEach(t=>t.userData.solidRadius=0);mobs.slice(1).forEach(m=>m.alive=false);const c=companions[0],m=mobs[0];c.map=P.map;c.go.position.set(0,0,0);P.go.position.set(0,0,-8);m.go.position.set(0,0,6);partyMembers=[0];startMonsterHazard(m,c);const h=hazards[0],start=hazardContains(h,c.go.position);for(let i=0;i<12;i++){gameTime+=.1;tickCompanions(.1);}return {start,end:hazardContains(h,c.go.position),intent:c.intent};});assert(r.start);assert.equal(r.end,false);return r;});
 await test('death memory changes caution and keeps party membership',async p=>{const r=await p.evaluate(()=>{const c=companions[0];partyMembers=[0];c._memory.lastMobHit='Goblin';const before=aiSafeHP(c,'Goblin');aiDied(c);return {before,after:aiSafeHP(c,'Goblin'),party:partyMembers.length,deaths:c._memory.mobDeaths.Goblin};});assert(r.after>r.before);assert.equal(r.party,1);assert.equal(r.deaths,1);});
 await test('off-map cooldowns, recovery and supplies continue',async p=>{const r=await p.evaluate(()=>{const c=companions[0];c.map='town';P.map='forest';c.goal='recruit';c.potionBag={};syncPotionCounts(c);c.gold=500;c.cooldowns={0:10};c.hp=10;for(let i=0;i<160;i++){gameTime+=.1;tickCompanions(.1);}return {cd:c.cooldowns[0],hp:c.hp,potions:c.hpPotions,gold:c.gold};});assert.equal(r.cd,0);assert(r.hp>10);assert(r.potions>0);assert(r.gold<500);});
 await test('stale auction purchase and locked listing are rejected',async p=>{const r=await p.evaluate(()=>{const c=companions[0],it=ensureUid({...ITEM_BY_ID[0]});c.stash=[it];refreshAuctionListings();c.stash=[];gold=99999;const before=gold;auctionBuy(0);inv[0]=ensureUid({...ITEM_BY_ID[0],locked:true});auctionListSell(0);return {before,gold,listings:_playerListings.length,owned:inv[0]?.locked};});assert.equal(r.gold,r.before);assert.equal(r.listings,0);assert(r.owned);});
 await test('shop and vendor prices cannot generate gold',async p=>{const r=await p.evaluate(()=>ITEMS.filter(isAuctionGear).map(it=>({id:it.id,buy:it.cost,sell:Math.floor(auctionFullValue(it)*.45)})));assert(r.every(it=>it.sell<it.buy));});
 await test('gameplay map cycles release GPU resources',async p=>{const r=await p.evaluate(()=>{const counts=[];for(let i=0;i<6;i++){buildMap(i%2?'town':'forest');renderer.render(scene,camera);counts.push({geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures});}return counts;});assert(r[5].geometry<r[1].geometry+60,JSON.stringify(r));assert(r[5].textures<r[1].textures+4,JSON.stringify(r));return r;});
 await test('mobile controls are reachable and modal fits',async p=>{const r=await p.evaluate(()=>{showRoster();const modal=$('field-guide').getBoundingClientRect();$('field-guide').style.display='none';const target=$('target-btn').getBoundingClientRect(),hit=document.elementFromPoint(target.x+target.width/2,target.y+target.height/2);return {modal:{x:modal.x,right:modal.right,bottom:modal.bottom},hit:hit.id||hit.parentElement.id,width:innerWidth,height:innerHeight};});assert.equal(r.hit,'target-btn');assert(r.modal.x>=0&&r.modal.right<=r.width&&r.modal.bottom<=r.height);},'warrior',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await test('balance matrix',async p=>{const rows=await p.evaluate(()=>{const rows=[];for(const cls of Object.keys(CLASSES)){PCLS=CLASSES[cls];window.selectedClass=cls;for(const lv of [1,10,20,30,40,50,60,70]){P.lv=lv;for(const stat of ['str','dex','int','hpStat'])P[stat]=PCLS[stat];P[PCLS.statScale]+=3*(lv-1);P.hpStat+=2*(lv-1);Object.keys(equip).forEach(k=>equip[k]=null);const choices=ITEMS.filter(it=>it.t==='weapon'&&it.cls===cls&&canEquip(P,it,'weapon1')).sort((a,b)=>gearValue(P,b,'weapon1')-gearValue(P,a,'weapon1'));if(choices[0])equip.weapon1={...choices[0],upg:3};if(cls==='assassin')equip.weapon2={...equip.weapon1};recalc();const map=getLevelMap(lv),def=MAPS[map].mobs.reduce((a,b)=>Math.abs(monsterLevel(a,map)-lv)<Math.abs(monsterLevel(b,map)-lv)?a:b),m=balancedMonster(def,map,false);rows.push({cls,lv,atk:Math.round(P.atk),hp:P.mhp,monster:m.species,mobLv:m.level,mobHP:m.hp,weapon:equip.weapon1?.n,ttkBasic:Number((m.hp/(P.atk*armorMultiplier(m.def)*(isRangedActor(P)?.85:1)/.85)).toFixed(1)),killsPerLevel:Math.ceil(xpRequired(lv)/m.exp)});}}return rows;});fs.writeFileSync(path.join(out,'balance.json'),JSON.stringify(rows,null,2));assert(rows.every(r=>r.ttkBasic>0&&r.ttkBasic<45));return rows;});
 await test('party clears an early encounter using shared actions',async p=>{
  const r=await p.evaluate(()=>{
   toggleParty(0);toggleParty(3);toggleParty(4);teleport('forest');
   mapObs.trees.forEach(t=>t.userData.solidRadius=0);
   const enemies=mobs.slice(0,4);mobs.slice(4).forEach(m=>{m.alive=false;disposeObject(m.go);});mobs=enemies;
   enemies.forEach((m,i)=>{m.def=balancedMonster(MAPS.forest.mobs.find(d=>d.n==='Goblin'),'forest',false);m.hp=m.mhp=m.def.hp;m.go.position.set((i-1.5)*2,0.05,3);m.spawn.copy(m.go.position);m.at=1;});
   P.go.position.set(0,0.05,-5);rallyParty(true);companions.forEach((c,i)=>{if(!partyMembers.includes(i))c.map='town';});
   let elapsed=0;
   while(enemies.some(m=>m.alive)&&elapsed<90&&!P.dead){targetMob=enemies.find(m=>m.alive);if(!castSkill(0))basicAtk();update(.1);elapsed+=.1;}
   return {elapsed:Math.round(elapsed),dead:P.dead,kills:enemies.filter(m=>!m.alive).length,party:partyMembers.map(i=>({name:companions[i].name,alive:companions[i].alive,hp:Math.round(companions[i].hp),skills:companions[i]._memory.skillUses}))};
  });assert.equal(r.kills,4,JSON.stringify(r));assert.equal(r.dead,false);return r;
 },'archer');
 await test('midgame boss party uses healing and survives phases',async p=>{
  const r=await p.evaluate(()=>{
   companions.forEach(c=>disposeObject(c.go));companions=[];partyMembers=[];
   // Strong bosses require actual level-appropriate armor, supplies and movement.
   // The previous fixture was a naked mage standing in every telegraph.
   P.lv=20;P.int=PCLS.int+57;P.hpStat=PCLS.hpStat+38;Object.assign(equip,buildWarLoadout('mage',20).equip);recalc();P.hp=P.mhp;P.mana=P.mmana;addPotion(P,ITEM_BY_ID[124],5);addPotion(P,ITEM_BY_ID[127],5);
   ['warrior','archer','priest'].forEach(cls=>{spawnCompanion(cls,[0,0,0],'town');const c=companions[companions.length-1];c.equip=buildWarLoadout(cls,20).equip;deriveActorStats(c);c.hp=c.mhp;c.mana=c.mmana;addPotion(c,ITEM_BY_ID[124],5);addPotion(c,ITEM_BY_ID[127],5);});partyMembers=[0,1,2];teleport('dungeon');
   mapObs.trees.forEach(t=>t.userData.solidRadius=0);mobs.forEach(m=>{m.alive=false;disposeObject(m.go);});mobs=[];spawnBoss();
   const boss=mobs.find(m=>m._isBoss);boss.go.position.set(0,0.05,0);boss.spawn.copy(boss.go.position);P.go.position.set(0,0.05,-8);rallyParty(true);companions.forEach((c,i)=>{if(i>2)c.map='town';});
   let elapsed=0,dodges=0;while(boss.alive&&!P.dead&&elapsed<150){targetMob=boss;const escape=hazards.some(h=>h.at-gameTime<1.35)?evadePoint(P):null;if(escape){P._casting=null;moveActor(P,escape,.1,P.spd);dodges++;}else if(!castSkill(0))basicAtk();if(P.hp<P.mhp*.4)useBestHPPotion();if(P.mana<P.mmana*.2)useBestMPPotion();update(.1);elapsed+=.1;}
   return {elapsed:Math.round(elapsed),dodges,bossDead:!boss.alive,playerDead:P.dead,casts:boss._castCount||0,party:partyMembers.map(i=>({cls:companions[i].cls,alive:companions[i].alive,hp:Math.round(companions[i].hp),skills:companions[i]._memory.skillUses}))};
  });assert.equal(r.bossDead,true,JSON.stringify(r));assert.equal(r.playerDead,false);assert(r.casts>=2,JSON.stringify(r));assert(r.party.find(c=>c.cls==='priest').skills[8]>0,JSON.stringify(r));return r;
 },'mage');
 await test('hold stays at the anchor when leader leaves',async p=>{const r=await p.evaluate(()=>{toggleParty(0);teleport('forest');mobs.forEach(m=>m.alive=false);mapObs.trees.forEach(t=>t.userData.solidRadius=0);setPartyCommand('hold');const anchor=new THREE.Vector3().fromArray(partyHold);P.go.position.x+=25;for(let i=0;i<60;i++){gameTime+=.1;tickCompanions(.1);}return {distance:planarDistance(companions[0].go.position,anchor),intent:companions[0].intent};});assert(r.distance<3,JSON.stringify(r));return r;});
 await test('new reward choices and guild contracts persist',async p=>{await p.evaluate(()=>{offerQuestReward(QUESTS.find(q=>q.id===1),ITEM_BY_ID[72]);startGuildContract('hunt');saveGame(true);});await p.reload();const r=await p.evaluate(()=>{loadSavedGame();const count=rewardChoices.length;const id=rewardChoices[0].ids[0];claimRewardChoice(0,id);return {count,remaining:rewardChoices.length,item:inv.some(it=>it?.id===id),guild:guildProgress.activeContract.kind};});assert.equal(r.count,1);assert.equal(r.remaining,0);assert(r.item);assert.equal(r.guild,'hunt');});
 await test('malformed save shape is rejected without throwing',async p=>{await p.reload();const r=await p.evaluate(()=>{localStorage.removeItem('arpg_save_backup');localStorage.arpg_save=JSON.stringify({cls:'warrior',lv:5,inv:{bad:1},skillSlots:'bad'});return loadSavedGame();});assert.equal(r,false);});
 await test('boss cone drawing matches its damage area',async p=>{const r=await p.evaluate(()=>{buildMap('forest');spawnBoss();const m=mobs.find(m=>m._isBoss);m._castCount=1;m.go.position.set(0,0,0);P.go.position.set(5,0,2);startMonsterHazard(m,P);const h=hazards[0];h.go.updateMatrixWorld();const pos=h.go.geometry.attributes.position;let inside=0,total=0;for(let i=1;i<pos.count;i++){const point=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(h.go.matrixWorld);if(planarDistance(point,h.pos)<.1)continue;total++;if(hazardContains(h,point,.02))inside++;}return {inside,total};});assert.equal(r.inside,r.total);});
 await test('touch taps select monsters on both screen halves',async p=>{
  const setup=side=>p.evaluate(side=>{
   buildMap('forest');companions.forEach(c=>disposeObject(c.go));companions=[];P.go.position.set(0,.05,0);
   camera.position.set(12,18,12);camera.lookAt(P.go.position);camera.updateMatrixWorld(true);
   const m=mobs[0];m.go.position.set(side==='left'?-3:3,.05,side==='left'?3:-3);m.alive=true;targetMob=null;mobs=[m];renderer.render(scene,camera);
   const v=m.go.position.clone();v.y+=1;v.project(camera);return {x:(v.x*.5+.5)*innerWidth,y:(-v.y*.5+.5)*innerHeight};
  },side);
  for(const side of ['left','right']){const point=await setup(side);await p.touchscreen.tap(point.x,point.y);assert(await p.evaluate(()=>!!targetMob),side+' tap selects the enemy');}
 },'warrior',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await test('cooldown overlays clear and blur releases held input',async p=>{
  const r=await p.evaluate(()=>{
   P.cooldowns[P.skills[0].id]=.2;update(.1);const during=skEls[0].querySelector('.cd-overlay').style.display;update(.2);
   _attackHeld=true;keys.w=true;moveInput.set(1,1);window.dispatchEvent(new Event('blur'));
   return {during,after:skEls[0].querySelector('.cd-overlay').style.display,held:_attackHeld,keys:Object.keys(keys).length,movement:moveInput.length()};
  });assert.equal(r.during,'flex');assert.equal(r.after,'none');assert.equal(r.held,false);assert.equal(r.keys,0);assert.equal(r.movement,0);
 });
 await test('malformed nested saves use the previous valid snapshot',async p=>{
  await p.reload();const r=await p.evaluate(()=>{
   loadSavedGame();const good=JSON.parse(localStorage.arpg_save);const variants=[
    s=>s.companions[0].memory.safeHP=null,s=>s.companions[0].pos=[0,'bad',0],
    s=>s.guildProgress.activeContract={kind:'scout',map:'forest',spots:null},s=>s.auctionSell=[null]
   ];return variants.map(change=>{const broken=JSON.parse(JSON.stringify(good));change(broken);localStorage.arpg_save_backup=JSON.stringify(good);localStorage.arpg_save=JSON.stringify(broken);return loadSavedGame();});
  });assert(r.every(Boolean));
 });
 await test('death clears temporary stats for player and companion',async p=>{
  const r=await p.evaluate(()=>{const c=companions[0],before=[P.def,c.def];[P,c].forEach(a=>applyActorBuff(a,{name:'Test shield'},[{stat:'def',pct:1,dur:30}]));const buffed=[P.def,c.def];aiDied(c);playerDied();return {before,buffed,after:[P.def,c.def]};});assert(r.buffed.every((n,i)=>n>r.before[i]));assert.deepEqual(r.before,r.after);
 });
 await test('stun cancels an enemy attack already winding up',async p=>{
  const r=await p.evaluate(()=>{buildMap('forest');mapObs.trees.forEach(t=>t.userData.solidRadius=0);mobs.slice(1).forEach(m=>m.alive=false);const m=mobs[0];m.go.position.copy(P.go.position);m.spawn.copy(m.go.position);m.at=0;tickMonsters(.1);const pending=_scheduledActions.length;applyStatus(m,'stun',2,P);const before=P.hp;gameTime+=.5;tickScheduledActions();return {pending,before,after:P.hp};});assert(r.pending>0);assert.equal(r.after,r.before);
 });
 await test('feedback: potion attempts log only successful consumption',async p=>{
  const r=await p.evaluate(()=>{
   combatLog=[];P.hp=P.mhp;P.mmana=10000;P.mana=1;P._potionCD=0;potionBag={29:5,30:5};syncPotionCounts(P);
   for(let i=0;i<300;i++)tickBot(.016);
   const bot={count:combatLog.filter(l=>l.msg.includes(' used: ')).length,potions:mpPotions};
   P._potionCD=0;useBestMPPotion();useBestMPPotion();
   const manual={count:combatLog.filter(l=>l.msg.includes(' used: ')).length,potions:mpPotions};
   P.hp=1;const blocked=useBestHPPotion();P._potionCD=0;P.hp=P.mhp;P.mana=P.mmana;useBestHPPotion();useBestMPPotion();
   return {bot,manual,blocked,final:combatLog.filter(l=>l.msg.includes(' used: ')).length,hpPotions};
  });assert.deepEqual(r.bot,{count:1,potions:4});assert.deepEqual(r.manual,{count:2,potions:3});assert.equal(r.blocked,false);assert.equal(r.final,2);assert.equal(r.hpPotions,5);
 });
 await test('feedback: click comparison includes upgraded gear and actual stat deltas',async p=>{
  const r=await p.evaluate(()=>{
   equip.weapon1=ensureUid({...ITEM_BY_ID[0],upg:7});recalc();inv[0]=ensureUid({...ITEM_BY_ID[0],upg:0});const old=equip.weapon1,chosen=inv[0],atk=P.atk;
   selectInvItem(0);const panel=$('inv-selection'),text=panel.textContent,delta=Number(panel.querySelector('[data-stat="ATK"]').dataset.delta);
   showTooltip(inv[0],30,30);const hover=$('item-tooltip').querySelector('.equipment-comparison').textContent;
   const preserved=old===equip.weapon1&&chosen===inv[0]&&P.atk===atk;autoEquip(0);
   return {text,hover,delta,preserved,actual:Math.round((P.atk-atk)*10)/10};
  });assert(r.text.includes('+7'));assert(r.hover.includes('+7'));assert(r.delta<0);assert(r.preserved);assert.equal(r.delta,r.actual);
 });
 await test('feedback: paired accessory slots compare the actual equip destination',async p=>{
  const r=await p.evaluate(()=>{
   P.lv=70;P.str=P.dex=P.int=500;const ring=ITEMS.find(it=>it.t==='ring'&&it.cls==='all');equip.ring1=ensureUid({...ring,upg:5});equip.ring2=null;inv[0]=ensureUid({...ring,upg:1});
   selectInvItem(0);const slots=[...$('inv-selection').querySelectorAll('.comparison-slot')].map(el=>({slot:el.dataset.slot,text:el.textContent}));
   const shield=ITEMS.find(it=>it.t==='shield');return {slots,shield:[...equipmentComparison(shield).children].map(el=>el.dataset.slot)};
  });assert.equal(r.slots.length,2);assert(r.slots[0].text.includes('+5'));assert(r.slots[1].text.includes('Empty'));assert(r.slots[1].text.includes('Equip button uses this slot'));assert.deepEqual(r.shield,['weapon2']);
 });
 await test('feedback: six member party persists and uses yellow names',async p=>{
  const before=await p.evaluate(()=>{
   for(let i=0;i<5;i++)toggleParty(i);spawnCompanion('warrior',[0,0,4],'town');toggleParty(5);
   const positions=partyMembers.map(i=>formationPoint(companions[i]).toArray().join(','));
   companions.slice(0,5).forEach(c=>updateActorLabel(c,false));saveGame(true);
   return {count:partyMembers.length,title:$('party-panel').textContent,positions,colors:companions.slice(0,5).map(c=>c.go.userData.barTxt.style.color),rows:[...document.querySelectorAll('.party-member')].map(el=>getComputedStyle(el).color)};
  });assert.equal(before.count,5);assert(before.title.includes('6/6'));assert.equal(new Set(before.positions).size,5);assert(before.colors.concat(before.rows).every(c=>c==='rgb(255, 225, 106)'));
  await p.reload();const after=await p.evaluate(()=>{loadSavedGame();const count=partyMembers.length;teleport('forest');const travel=partyMembers.every(i=>companions[i].map==='forest'&&actorDistance(P,companions[i])<6);toggleParty(0);return {count,travel,color:companions[0].go.userData.barTxt.style.color};});assert.equal(after.count,5);assert(after.travel);assert.equal(after.color,'rgb(199, 231, 229)');
 });
 await test('feedback: town adventurers move, depart, gain levels and return',async p=>{
  const r=await p.evaluate(()=>{
   const start=companions.map(c=>c.go.position.clone()),hunted=new Set(),returned=new Set();let moved;
   for(let i=0;i<2400;i++) { gameTime+=.25;tickCompanions(.25);if(i===11)moved=companions.map((c,n)=>planarDistance(c.go.position,start[n]));companions.forEach((c,n)=>{if(c.map!=='town')hunted.add(n);else if(hunted.has(n))returned.add(n);}); }
   return {moved,hunted:[...hunted],returned:[...returned],levels:companions.map(c=>c.lv),kills:companions.map(c=>Object.values(c._memory.mobKills).reduce((a,b)=>a+b,0)),party:partyMembers.length};
  });assert(r.moved.filter(d=>d>1).length>=4,JSON.stringify(r));assert.equal(r.hunted.length,5);assert(r.returned.length>=4,JSON.stringify(r));assert(r.levels.every(lv=>lv>1),JSON.stringify(r));assert.equal(r.party,0);return r;
 });
 await test('feedback: saved stationary recruits migrate and town visits persist',async p=>{
  await p.evaluate(()=>{companions.forEach(c=>c.goal='recruit');companions[0].townRoutine={step:2,wait:1.5,visit:3};saveGame(true);});await p.reload();
  const r=await p.evaluate(()=>{loadSavedGame();const routine={...companions[0].townRoutine},goals=companions.map(c=>c.goal);P.map='forest';const initial=companions[1].go.position.clone();for(let i=0;i<140;i++){gameTime+=.1;tickCompanions(.1);}return {routine,goals,moved:planarDistance(initial,companions[1].go.position)};});assert.deepEqual(r.routine,{step:2,wait:1.5,visit:3});assert(r.goals.every(g=>g!=='recruit'));assert(r.moved>1);
 });
 await test('feedback: recruits obey party commands instead of town routines',async p=>{
  const r=await p.evaluate(()=>{for(let i=0;i<5;i++)toggleParty(i);setPartyCommand('hold');const anchor=partyHold.slice();P.go.position.set(12,0,12);for(let i=0;i<160;i++){gameTime+=.25;tickCompanions(.25);}return {count:partyMembers.length,maps:companions.map(c=>c.map),distances:companions.map(c=>planarDistance(c.go.position,new THREE.Vector3().fromArray(anchor))),positions:companions.map(c=>c.go.position.toArray().join(','))};});assert.equal(r.count,5);assert(r.maps.every(m=>m==='town'));assert(r.distances.every(d=>d<6),JSON.stringify(r));assert.equal(new Set(r.positions).size,5);
 });
 await test('feedback: player and companion kills log XP and coins exactly once',async p=>{
  const r=await p.evaluate(()=>{
   buildMap('forest');quests.active=null;guildProgress.activeContract=null;combatLog=[];P.exp=0;const beforeGold=gold,c=companions[0];partyMembers=[0];c.map=P.map;
   [P,c].forEach((source,i)=>{const m=mobs[i];P.go.position.copy(m.go.position);c.go.position.copy(m.go.position);m.def={...m.def,exp:20,level:1,n:'Goblin'};killMob(m,source);killMob(m,source);});
   partyMembers=[];const m=mobs[2];P.go.position.copy(m.go.position);killMob(m,c);
   return {xp:P.exp,coins:gold-beforeGold,logs:combatLog.filter(l=>l.msg.includes(' defeated: ')).map(l=>l.msg)};
  });assert.equal(r.xp,40);assert.equal(r.coins,20);assert.equal(r.logs.length,2);assert(r.logs.every(s=>s.includes('+20 XP · +10 coins')));
 });
 await test('feedback: level cap reports only XP actually awarded',async p=>{
  const r=await p.evaluate(()=>{P.lv=69;P.exp=xpRequired(69)-3;const last=grantXP(P,50),capped=grantXP(P,50);buildMap('forest');quests.active=null;combatLog=[];P.go.position.copy(mobs[0].go.position);killMob(mobs[0],P);return {last,capped,level:P.lv,exp:P.exp,log:combatLog.find(l=>l.msg.includes(' defeated: ')).msg};});assert.equal(r.last,3);assert.equal(r.capped,0);assert.equal(r.level,70);assert.equal(r.exp,0);assert(r.log.includes('+0 XP'));assert(r.log.includes('level cap'));
 });
 await test('feedback: six member mobile party commands stay reachable',async p=>{
  await p.evaluate(()=>{for(let i=0;i<5;i++)toggleParty(i);});
  const retreat=p.locator('.party-controls button').filter({hasText:'retreat'});await retreat.click();
  const r=await p.evaluate(()=>{const panel=$('party-panel');panel.scrollTop=100;updatePartyUI();const b=panel.querySelector('.party-controls button'),rect=b.getBoundingClientRect(),hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);return {command:partyCommand,hit:hit===b,scroll:panel.scrollTop,rows:panel.querySelectorAll('.party-member').length};});assert.equal(r.command,'retreat');assert(r.hit);assert.equal(r.rows,5);await p.screenshot({path:path.join(out,'mobile-party-six.png')});
 },'warrior',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await test('feedback: stationary autobot skips blocked targets and uses full weapon range',async p=>{
  const r=await p.evaluate(()=>{
   buildMap('forest');mapObs.trees=[];mobs.slice(2).forEach(m=>m.alive=false);const near=mobs[0],far=mobs[1];P.go.position.set(0,.05,0);near.go.position.set(0,.05,3);far.go.position.set(9,.05,0);
   const wall=new THREE.Object3D();wall.position.set(0,0,1.5);wall.userData.solidRadius=.7;mapObs.trees.push(wall);botCanMove=false;botMoveRadius=20;P.mana=0;P._actionLock=0;P._basicCD=0;
   tickBot(.1);const selected=targetMob===far;for(let i=0;i<20;i++){gameTime+=.1;tickActorState(P,.1);tickProjectiles(.1);tickScheduledActions();}
   return {selected,damaged:far.hp<far.mhp,pos:P.go.position.toArray(),nearHP:near.hp,nearMax:near.mhp};
  });assert(r.selected);assert(r.damaged);assert.deepEqual(r.pos,[0,.05,0]);assert.equal(r.nearHP,r.nearMax);
 },'archer');
 await test('feedback: moving autobot routes around blocked melee targets',async p=>{
  const r=await p.evaluate(()=>{
   buildMap('forest');mapObs.trees=[];mobs.slice(1).forEach(m=>m.alive=false);const m=mobs[0];P.go.position.set(0,.05,0);m.go.position.set(0,.05,5);m.hp=m.mhp=5000;P.mana=0;
   const obstacle=new THREE.Object3D();obstacle.position.set(0,0,2.5);obstacle.userData.solidRadius=1.25;mapObs.trees.push(obstacle);botCanMove=true;botMoveRadius=20;let sidestep=0;
   for(let i=0;i<120;i++){gameTime+=.1;tickActorState(P,.1);tickBot(.1);tickScheduledActions();sidestep=Math.max(sidestep,Math.abs(P.go.position.x));}
   return {hp:m.hp,sidestep,pos:P.go.position.toArray(),distance:actorDistance(P,m)};
  });assert(r.hp<5000,JSON.stringify(r));assert(r.sidestep>1);assert(r.distance<=2.8);return r;
 });
 await test('feedback: autobot abandons unreachable monsters and resets its travel anchor',async p=>{
  const r=await p.evaluate(()=>{
   buildMap('forest');mapObs.trees=[];mobs.slice(2).forEach(m=>m.alive=false);const trapped=mobs[0],open=mobs[1];P.go.position.set(0,.05,0);trapped.go.position.set(0,.05,3);open.go.position.set(14,.05,0);
   const rock=new THREE.Object3D();rock.position.copy(trapped.go.position);rock.userData.solidRadius=1.4;mapObs.trees.push(rock);botCanMove=true;botMoveRadius=20;P.mana=0;tickBot(.1);tickBot(.1);
   const selected=targetMob===open,skipped=_botNavigation.blocked.has(trapped);P.lv=20;teleport('dungeon');tickBot(.1);
   return {selected,skipped,anchor:_botAnchor.toArray(),spawn:MAPS.dungeon.spawn||[0,.05,-15],epoch:_botNavigation.epoch===mapEpoch};
  });assert(r.selected);assert(r.skipped);assert.deepEqual(r.anchor,r.spawn);assert(r.epoch);
 });
 await test('feedback: town service roots and minimap markers match their buildings',async p=>{
  const r=await p.evaluate(()=>{
   quests.active=null;drawMinimap();const canvas=$('minimap'),ctx=canvas.getContext('2d'),scale=(mapData.size||90)/2/80;
   const services=mapObs.npcs.map(n=>{const d=n.userData.nd,box=new THREE.Box3().setFromObject(n),center=box.getCenter(new THREE.Vector3());return {type:d.t,root:n.position.toArray(),data:d.p,center:center.toArray(),height:box.max.y-box.min.y,rig:!!n.userData.rig,pixel:[...ctx.getImageData(Math.round(canvas.width/2+n.position.x/scale),Math.round(canvas.height/2+n.position.z/scale),1,1).data]};});
   const routes=companions.map(c=>townStops(c).map(s=>validWalkPoint(new THREE.Vector3().fromArray(s.pos))));
   return {services,routes};
  });for(const n of r.services){assert.deepEqual(n.root,n.data);assert(Math.abs(n.center[0]-n.root[0])<1.5&&Math.abs(n.center[2]-n.root[2])<1.5,JSON.stringify(n));assert(n.height>3);assert.deepEqual(n.pixel.slice(0,3),[68,221,221]);if(n.type==='auction')assert.equal(n.rig,false);}assert(r.routes.flat().every(Boolean));return r;
 });
 if(!balanceOnly)await require('./economy-skills.cjs')({test,assert});
 if(!balanceOnly)await require('./warfront.cjs')({test,assert});
 if(!balanceOnly)await require('./landscape-forge.cjs')({test,assert});
 if(!balanceOnly)await require('./android-web.cjs')({test,assert});
 if(!balanceOnly)await require('./boss-loot-pvp.cjs')({test,assert});
 if(!balanceOnly)await require('./combat-feel.cjs')({test,assert});
 if(!balanceOnly)await require('./assassin-frontier-guild.cjs')({test,assert});
 if(!balanceOnly)await require('./frontier-fixes.cjs')({test,assert});
 if(!balanceOnly)await require('./five-skill-ui.cjs')({test,assert});
 if(!balanceOnly)await require('./itemization.cjs')({test,assert});
 if(!balanceOnly)await require('./save-recovery.cjs')({test,assert});
 if(!balanceOnly)await require('./manual-save.cjs')({test,assert});
 if(!balanceOnly)await require('./pvp-experiment.cjs')({test,assert});
 if(!balanceOnly)await require('./pvp-fairness.cjs')({test,assert});
 if(!balanceOnly)await require('./hunting-builds.cjs')({test,assert});
 if(!balanceOnly)await require('./pvp-duels.cjs')({test,assert});
 if(!balanceOnly){
 // A live render smoke test complements controlled, manually advanced simulations.
 const live=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await live.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);await p.evaluate(()=>{selectedClass='mage';startGame();$('field-guide').style.display='none';toggleParty(0);toggleParty(4);teleport('forest');});await p.waitForTimeout(1000);await p.screenshot({path:path.join(out,'mobile-gameplay.png')});await p.evaluate(()=>showRoster());await p.screenshot({path:path.join(out,'mobile-roster.png')});assert.equal(errors.length,0,errors.join('\n'));assert.equal(await p.evaluate(()=>!!window._renderErrLogged),false,'live render loop has no caught exceptions');await live.close();
 const offline=await browser.newContext({serviceWorkers:'allow'}),op=await offline.newPage();
 await offline.addInitScript(()=>requestAnimationFrame=()=>0);await op.goto(url);await op.evaluate(()=>navigator.serviceWorker.ready);await op.reload();await offline.setOffline(true);await op.reload();
 const offlineResult=await op.evaluate(()=>({actions:typeof actorCastSkill,auction:typeof openAuction,progression:typeof startGuildContract,styles:document.styleSheets.length}));
 assert.equal(offlineResult.actions,'function');assert.equal(offlineResult.auction,'function');assert.equal(offlineResult.progression,'function');assert(offlineResult.styles>=2);results.push({name:'complete offline release loads',passed:true,details:offlineResult});console.log('PASS complete offline release loads');await offline.close();
 }
 }finally{fs.writeFileSync(path.join(out,'gameplay.json'),JSON.stringify(results,null,2));await browser.close();await new Promise(r=>server.close(r));}
 console.log(`${results.length-failures}/${results.length} gameplay checks passed.`);if(failures)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
