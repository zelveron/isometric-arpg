const fs=require('node:fs'),path=require('node:path');
module.exports=async function({test,assert}) {
 await test('encounters: Runesmith item selection works by touch with empty inventory slots',async p=>{
  await p.evaluate(()=>{inv.fill(null);inv[8]=ensureUid({...ITEM_BY_ID[35],upg:1});inv[19]=ensureUid({...ITEM_BY_ID[28],qty:2});gold=1000;handleNPC(MAPS.town.npcs.find(n=>n.t==='upgrade'));});
  await p.locator('#upg-item-slot').tap();assert.equal(await p.locator('.forge-picker button').count(),1);
  await p.locator('.forge-picker button').tap();await p.locator('#upg-scroll-slot').tap();
  assert.equal(await p.locator('#upgrade-btn').isEnabled(),true);
  await p.locator('#upgrade-btn').tap();assert.equal(await p.evaluate(()=>inv[8].upg),2);
  await p.locator('#upgrade-close').tap();
  await p.evaluate(()=>{inv.fill(null);openUpgrade();});await p.locator('#upg-item-slot').tap();assert((await p.locator('#upg-result').textContent()).includes('No eligible items'));
 },'warrior',{viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 await test('encounters: PvP disables autobot, automatic attacks and settings on travel and reload',async p=>{
  const r=await p.evaluate(()=>{P.lv=30;buildMap('forest');botActive=true;gameSettings.autoAttack=true;teleport('warfront');const arrived=!botActive&&$('bot-btn').disabled&&$('bot-settings-btn').disabled;mapObs.trees=[];P.go.position.set(0,0,0);const m=mobs.find(m=>m._warOrc);m.go.position.set(0,0,1);targetMob=m;const hp=m.hp,mana=P.mana;botActive=true;tickBot(1);tickPlayerControls();const blocked=!botActive&&P.mana===mana&&m.hp===hp&&!P._casting;saveGame(true);loadSavedGame();const restored=!botActive&&$('bot-btn').disabled;teleport('forest');const returned=!$('bot-btn').disabled&&!botActive;$('bot-btn').click();return {arrived,blocked,restored,returned,enabledAgain:botActive};});
  assert(Object.values(r).every(Boolean),JSON.stringify(r));return r;
 });
 await test('encounters: orcs are named, leveled and equipped with the shared AI combat profile',async p=>{
  const r=await p.evaluate(()=>{const rows=[];for(const lv of [20,40,70]){P.lv=lv;P.str=PCLS.str;P.dex=PCLS.dex;P.int=PCLS.int;P.hpStat=PCLS.hpStat+(lv-1)*2;P[PCLS.statScale]+=(lv-1)*3;recalc();teleport('warfront');for(const m of mobs.filter(m=>m._warOrc)){const a=m.warStats,profile=warCombatProfile(m.cls);updateActorLabel(m,true);rows.push({lv,cls:m.warClass,name:m.def.n,label:m.go.userData.barTxt.textContent,gear:Object.values(a.equip).filter(Boolean).length,legal:Object.entries(a.equip).every(([slot,it])=>!it||canEquip(a,it,slot)&&it.tier!=='u'),power:warCombatMetrics(P).power/warCombatMetrics(a).power,shared:a.atk===profile.atk&&a.def===profile.def&&a.mhp===profile.mhp,parity:m.def.atk===a.atk&&m.def.def===a.def&&m.mhp===a.mhp});}}return rows;});
  assert.equal(new Set(r.filter(x=>x.lv===20).map(x=>x.name)).size,24);
  for(const row of r){assert(!/orc/i.test(row.name));assert(row.label.includes('Lv.'+row.lv));assert(row.gear>=12&&row.legal&&row.parity&&row.shared,JSON.stringify(row));assert(row.power>=1.5&&row.power<=2,JSON.stringify(row));}return r;
 });
 await test('encounters: set descriptions disclose exact bonuses, distinct pieces and active selection',async p=>{
  const r=await p.evaluate(()=>{Object.keys(equip).forEach(k=>equip[k]=null);equip.ring1={...ITEM_BY_ID[27]};equip.ring2={...ITEM_BY_ID[27]};const duplicate=equippedSetCount(ITEM_SETS.volcanic,equip);equip.gauntlet={...ITEM_BY_ID[14]};equip.pendant={...ITEM_BY_ID[97]};recalc();updateCharTab();const text=itemSetDescription(ITEM_BY_ID[27]),html=itemDetailsHTML(ITEM_BY_ID[27]);return {duplicate,text,html,sheet:$('cs-sets').textContent,set:getActiveSetBonus().set.name,bonus:setBonusDescription(ITEM_SETS.volcanic)};});
  assert.equal(r.duplicate,1);assert.equal(r.set,'Volcanic Fury');for(const text of [r.text,r.html,r.sheet]){assert(text.includes('+10 ATK'));assert(text.includes('+20% Fire resistance'));}assert(r.text.includes('Shadow Veil'));return r;
 });
 await test('encounters: boss cooldown survives map hopping and save restore',async p=>{
  const r=await p.evaluate(()=>{const realNow=Date.now;let now=realNow();Date.now=()=>now;try{P.lv=70;buildMap('forest');const first=bossSchedule.forest;tickBossSchedule();const firstWait=!bossAlive;now+=120000;tickBossSchedule();const noTwoMinuteBoss=!bossAlive;now=first;tickBossSchedule();const spawned=bossAlive;const m=mobs.find(m=>m._isBoss);P.go.position.copy(m.go.position);killMob(m,P);saveGame(true);const deadline=bossSchedule.forest,saved=JSON.parse(localStorage.arpg_save).bossSchedule.forest;teleport('town');teleport('forest');tickBossSchedule();const noTravelFarm=!bossAlive;loadSavedGame();now=deadline-1;tickBossSchedule();const noReloadFarm=!bossAlive&&bossSchedule.forest===deadline;now=deadline;tickBossSchedule();return {firstWait,noTwoMinuteBoss,spawned,saved,deadline,noTravelFarm,noReloadFarm,respawned:bossAlive,cooldown:MAPS.forest.boss.interval};}finally{Date.now=realNow;}});
  for(const key of ['firstWait','noTwoMinuteBoss','spawned','noTravelFarm','noReloadFarm','respawned'])assert(r[key],JSON.stringify(r));assert.equal(r.saved,r.deadline);assert.equal(r.cooldown,720);return r;
 });
 await test('encounters: every monster has eligible loot and Unique origins are restricted',async p=>{
  const rows=await p.evaluate(()=>{const rows=[];for(const [map,data] of Object.entries(MAPS)){for(const raw of [...(data.mobs||[]),...(data.boss?[data.boss]:[])]){const boss=raw===data.boss,def=balancedMonster(raw,map,boss),profile=monsterLootProfile(def,boss),table=monsterLootTable(def,boss);rows.push({map,name:def.n,level:def.level,boss,unique:!!def.uniqueLoot,cooldown:boss?data.boss.interval:0,profile,table:table.map(r=>({tier:r.tier,chance:r.chance,items:r.items.map(it=>({id:it.id,name:it.n,level:it.reqLv,region:it.region,power:lootItemPower(it)}))}))});}}return rows;});
  for(const r of rows){assert(r.table.length>0,r.name);assert(Math.abs(r.table.reduce((n,x)=>n+x.chance,0)-1)<.0001);for(const entry of r.table){if(entry.tier==='u')assert(r.boss&&r.unique&&r.level>=60,r.name);for(const it of entry.items){assert(it.level<=r.level+2,r.name+' '+it.name);assert(!it.region||it.region===r.map);}}if(r.boss)assert(r.cooldown>=720);}
  for(const map of new Set(rows.map(r=>r.map))){let previous=0;for(const row of rows.filter(r=>r.map===map&&!r.boss).sort((a,b)=>a.level-b.level)){const expected=row.table.reduce((n,t)=>n+t.chance*t.items.reduce((sum,it)=>sum+it.power,0)/t.items.length,0);assert(expected>=previous-.0001,row.name+' must improve on the weaker regional loot table');previous=expected;}}
  const extra=await p.evaluate(()=>{const early=balancedMonster(MAPS.forest.boss,'forest',true),late=balancedMonster(MAPS.chaos.boss,'chaos',true);let unique=0;for(let i=0;i<1200;i++){if(rollMonsterLoot(early,'warrior',true).tier==='u')throw Error('Early boss generated Unique');if(rollMonsterLoot(late,'warrior',true).tier==='u')unique++;}const mobsNoUnique=Object.values(MAPS).filter(d=>d.boss).every(d=>monsterLootPool({...balancedMonster(d.boss,'chaos',true),level:70},'u',false).length===0);return {unique,mobsNoUnique,vendor:nationalOffers(P).every(o=>o.item.tier!=='u'),legacy:monsterLootPool({...early,level:70},'u',true).length};});
  assert(extra.unique>90&&extra.unique<210,JSON.stringify(extra));assert(extra.mobsNoUnique&&extra.vendor);assert.equal(extra.legacy,0);
  fs.writeFileSync(path.join(__dirname,'../test-results/loot-audit.json'),JSON.stringify(rows,null,2));return {monsters:rows.length,extra};
 });
 await test('encounters: stronger enemies improve expected gear power and elite drops retain restrictions',async p=>{
  const rows=await p.evaluate(()=>{const rows=[];for(const lv of [1,5,10,20,30,40,50,60,70]){const def={n:'Audit',level:lv,region:'forest'},profile=monsterLootProfile(def,false),table=monsterLootTable(def,false);const power=table.reduce((n,r)=>n+r.chance*r.items.reduce((sum,it)=>sum+lootItemPower(it),0)/r.items.length,0);const elite=monsterLootProfile({...def,n:'Golden Audit'},false);rows.push({lv,power,chance:profile.gearChance,eliteChance:elite.gearChance,eliteRank:elite.rank,tiers:table.map(r=>r.tier)});}return rows;});
  let previous=0;for(const r of rows){assert(r.power>=previous,JSON.stringify(rows));previous=r.power;assert(r.eliteChance>r.chance&&r.eliteRank===1);if(r.lv>=25)assert(!r.tiers.includes('c'));assert(!r.tiers.includes('u'));}return rows;
 });
 await test('encounters: boss attacks threaten geared classes while telegraphs remain survivable',async p=>{
  const rows=await p.evaluate(()=>{const rows=[];for(const [map,data] of Object.entries(MAPS)){if(!data.boss)continue;const def=balancedMonster(data.boss,map,true);for(const cls of Object.keys(CLASSES)){const a=buildWarLoadout(cls,def.level),hit=incomingDamage(a,def.atk,def.element),old=incomingDamage(a,(10+def.level*3.2)*1.6,def.element),hazard=incomingDamage(a,def.atk*2.5,def.element);rows.push({boss:def.n,map,cls,lv:def.level,hp:a.mhp,raw:def.atk,hit,old,hazard,basicPct:hit/a.mhp,hazardPct:hazard/a.mhp});}}return rows;});
  for(const r of rows){assert(r.hit>r.old*3,JSON.stringify(r));assert(r.basicPct>=.035&&r.basicPct<.30,JSON.stringify(r));assert(r.hazardPct<.70,JSON.stringify(r));}
  fs.writeFileSync(path.join(__dirname,'../test-results/boss-damage-audit.json'),JSON.stringify(rows,null,2));return rows;
 });
 await test('encounters: Guide exposes real drops, rates and boss cooldowns',async p=>{
  await p.evaluate(()=>showLootGuide('chaos'));await p.locator('.loot-guide-entry').last().locator('summary').click();
  const text=await p.locator('.loot-guide-entry').last().textContent();assert(text.includes('Chaos Titan'));assert(text.includes('12.00%'));assert(text.includes('Blade of the Fallen King'));assert(text.includes('30 minutes'));return text;
 });
};
