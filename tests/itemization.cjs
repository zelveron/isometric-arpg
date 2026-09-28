const fs=require('node:fs');
module.exports=async function({test,assert}){
 await test('itemization: every item has valid stats and strict rarity progression for every class and slot',async p=>{
  const r=await p.evaluate(()=>{
   const gear=ITEMS.filter(isAuctionGear),rows=[],missing=[];
   for(const cls of Object.keys(CLASSES))for(const slot of Object.keys(equip)){
    const actor=buildWarLoadout(cls,70);actor.str=actor.dex=actor.int=255;
    let previous=0;
    for(const tier of ['c','r','e','l','u']){
     const options=gear.filter(it=>it.tier===tier&&canEquip(actor,it,slot));
     if(!options.length){if(slot!=='weapon2'||['warrior','priest','assassin'].includes(cls))missing.push({cls,slot,tier});continue;}
     const powers=options.map(it=>gearValue(actor,it,slot)),min=Math.min(...powers),max=Math.max(...powers);
     rows.push({cls,slot,tier,min,max,previous});previous=max;
    }
   }
   return {count:ITEMS.length,gear:gear.length,uniqueIDs:new Set(ITEMS.map(it=>it.id)).size,missing,rows,catalogue:ITEMS.map(it=>({id:it.id,name:it.n,type:it.t,cls:it.cls,tier:it.tier,level:it.reqLv||1,region:it.region||'',trait:it.traitName||'',stats:isAuctionGear(it)?Array.from({length:itemMaxUpgrade(it)+1},(_,rank)=>({rank,scale:upgradeScale({...it,upg:rank}),stats:getItemStats({...it,upg:rank})})):getItemStats(it)}))};
  });
  assert.equal(r.count,r.uniqueIDs);assert.deepEqual(r.missing,[]);
  for(const row of r.rows)assert(row.min>row.previous,JSON.stringify(row));
  assert(!JSON.stringify(r.catalogue).includes('NaN'));fs.writeFileSync('test-results/item-catalogue.json',JSON.stringify(r,null,2));return {items:r.count,gear:r.gear,comparisons:r.rows.length};
 });
 await test('itemization: high ranks boost every core stat and armor never stops improving',async p=>{
  const r=await p.evaluate(()=>{
   const rows=ITEMS.filter(isAuctionGear).map(it=>{const max=itemMaxUpgrade(it),key=it.atk?'atk':'def';return {id:it.id,max,ratio:itemStat({...it,upg:max},key)/itemStat({...it,upg:0},key)};});
   return {rows,weapon:EQUIPMENT_RANK_SCALE.slice(7),accessory:ACCESSORY_RANK_SCALE,armor:[300,600,1200,3000,6000].map(def=>armorMultiplier(def))};
  });assert.deepEqual(r.weapon,[2.4,3.2,4.4,6]);for(const row of r.rows)assert(Math.abs(row.ratio-(row.max===5?6.4:6))<.0001,JSON.stringify(row));
  for(let i=1;i<r.armor.length;i++)assert(r.armor[i]<r.armor[i-1]);return r;
 });
 await test('itemization: weapon rarity improves actual character performance, including dual wield speed stacking',async p=>{
  const rows=await p.evaluate(()=>{const rows=[];for(const cls of Object.keys(CLASSES))for(const rank of [0,7,10]){
   const a=buildWarLoadout(cls,70);a.str=a.dex=a.int=255;a.equip={};deriveActorStats(a);let previous=0;
   for(const tier of ['c','r','e','l','u']){
    const scores=ITEMS.filter(it=>it.cls===cls&&it.t==='weapon'&&it.tier===tier).map(it=>{const w={...it,upg:rank};return aiEquipmentScore(a,{weapon1:w,...(cls==='assassin'?{weapon2:{...w}}:{})});});
    const min=Math.min(...scores),max=Math.max(...scores);rows.push({cls,rank,tier,min,max,previous});previous=max;
   }
  }return rows;});for(const row of rows)assert(row.min>row.previous,JSON.stringify(row));return rows;
 });
 await test('itemization: class relic armor has working passives and priest healing power',async p=>{
  const r=await p.evaluate(()=>{
   const rows=[];for(const cls of Object.keys(CLASSES)){
    const a=buildWarLoadout(cls,70);a.equip={};deriveActorStats(a);const before={hp:a.mhp,crit:a.critMult,speed:a.atkSpeed,mana:a.mmana,heal:a.healPower,spell:a.skillPower};
    a.equip.gauntlet={...ITEMS.find(it=>it.cls===cls&&it.t==='armor'&&it.tier==='u'),upg:7};deriveActorStats(a);
    rows.push({cls,before,after:{hp:a.mhp,crit:a.critMult,speed:a.atkSpeed,mana:a.mmana,heal:a.healPower,spell:a.skillPower},text:itemTraitDescription(a.equip.gauntlet,cls)});
   }
   P.map='town';P.hp=1;P.mhp=10000;P.healPower=1;const normal=healActor(P,P,100);P.hp=1;P.healPower=1.5;const boosted=healActor(P,P,100);return {rows,normal,boosted};
  });for(const row of r.rows){assert(row.text.length>0);const k={warrior:'hp',assassin:'crit',archer:'speed',mage:'spell',priest:'heal'}[row.cls];assert(row.after[k]>row.before[k],JSON.stringify(row));}assert.equal(r.boosted,150);assert.equal(r.normal,100);return r;
 });
 await test('itemization: three identical accessories combine at all ranks without scrolls or double consumption',async p=>{
  const rows=await p.evaluate(()=>{
   const out=[];for(let rank=0;rank<5;rank++){
    inv.fill(null);gold=100000;for(let i=0;i<3;i++)inv[i]=ensureUid({...ITEM_BY_ID[24],upg:rank});inv[3]=ensureUid({...ITEM_BY_ID[28],qty:7});inv[4]=ensureUid({...ITEM_BY_ID[158],qty:2});
    const uid=inv[0]._uid;openUpgrade();selectUpgItem(0,inv[0]);pickUpgScroll();toggleUpgradeTrina();Math.random=()=>0;const odds=forgeUpgradeChance(rank),cost=accessoryCombineCost(inv[0]),preview=$('upg-preview').textContent;doUpgrade();const concealed=$('upg-preview').textContent===preview;doUpgrade();saveGame(true);const saved=JSON.parse(localStorage.arpg_save);closeUpgrade();
    out.push({rank,concealed,after:inv[0]?.upg,uid:inv[0]?._uid===uid,copies:inv.filter(it=>it?.id===24).length,gold,cost,odds,scrolls:inv[3].qty,trina:inv[4].qty,saved:saved.inv[0].upg,extras:saved.inv[1]===null&&saved.inv[2]===null});
   }openUpgrade();selectUpgItem(0,inv[0]);out.push({maxBlocked:_upgItem===null,rank:inv[0].upg});return out;
  });for(const r of rows.slice(0,5)){assert.equal(r.after,r.rank+1);assert.equal(r.copies,1);assert(r.uid&&r.extras&&r.concealed);assert.equal(r.gold,100000-r.cost);assert.equal(r.scrolls,7);assert.equal(r.trina,2);assert.equal(r.saved,r.after);assert(r.odds>=.9);}assert(rows[5].maxBlocked);return rows;
 });
 await test('itemization: locked, equipped, wrong-rank and stale accessory copies cannot be consumed',async p=>{
  const r=await p.evaluate(()=>{
   inv.fill(null);gold=10000;inv[0]=ensureUid({...ITEM_BY_ID[24]});inv[1]=ensureUid({...ITEM_BY_ID[24],locked:true});inv[2]=ensureUid({...ITEM_BY_ID[24],upg:1});inv[3]=ensureUid({...ITEM_BY_ID[25]});equip.ring1=ensureUid({...ITEM_BY_ID[24]});
   openUpgrade();selectUpgItem(0,inv[0]);doUpgrade();const rejected=gold===10000&&inv[0].upg===undefined;
   inv[1].locked=false;inv[2].upg=0;checkUpgReady();const ready=!$('upgrade-btn').disabled;inv[2]=null;doUpgrade();const stale=gold===10000&&inv[0].upg===undefined;
   inv[2]=ensureUid({...ITEM_BY_ID[24]});gold=0;doUpgrade();const poor=inv.filter(it=>it?.id===24).length===3;
   return {rejected,ready,stale,poor,equipped:equip.ring1.upg===undefined};
  });assert(Object.values(r).every(Boolean),JSON.stringify(r));return r;
 });
 await test('itemization: accessory failure destroys all three and persists on manual save',async p=>{
  const r=await p.evaluate(()=>{inv.fill(null);gold=10000;for(let i=0;i<3;i++)inv[i]=ensureUid({...ITEM_BY_ID[24],upg:4});inv[3]=ensureUid({...ITEM_BY_ID[24],upg:4,locked:true});openUpgrade();selectUpgItem(0,inv[0]);Math.random=()=>.999;doUpgrade();saveGame(true);const saved=JSON.parse(localStorage.arpg_save);closeUpgrade();return {gone:inv.slice(0,3).every(it=>it===null),locked:!!inv[3],gold,savedGone:saved.inv.slice(0,3).every(it=>it===null),text:$('upg-result').textContent};});assert(r.gone&&r.locked&&r.savedGone);assert.equal(r.gold,9200);assert(r.text.includes('all three'));await p.reload();assert(await p.evaluate(()=>{loadSavedGame();return inv.slice(0,3).every(it=>it===null)&&inv[3].locked&&gold===9200;}));return r;
 });
 await test('itemization: old player, stash, reward, listing and companion gear migrates to current catalogue',async p=>{
  const r=await p.evaluate(()=>{
   const legacy=()=>ensureUid({...ITEM_BY_ID[24],atk:999999,upg:9,locked:true});inv[0]=legacy();stash[0]=legacy();equip.ring1=legacy();pendingRewards=[legacy()];_playerListings=[{item:legacy(),price:100,soldAt:0}];companions[0].equip.ring1=legacy();companions[0].stash=[legacy()];
   saveGame(true);loadSavedGame();return [inv[0],stash[0],equip.ring1,pendingRewards[0],_playerListings[0].item,companions[0].equip.ring1,companions[0].stash[0]].map(it=>({rank:it.upg,canonical:it.atk===ITEM_BY_ID[24].atk,locked:it.locked}));
  });for(const it of r){assert.equal(it.rank,5);assert(it.canonical&&it.locked);}return r;
 });
 await test('itemization: AI retains matching accessories and combines owned materials with a potion reserve',async p=>{
  const r=await p.evaluate(()=>{const c=companions[0];c.lv=70;reconcileCompanionStats(c);c.target=null;c._casting=null;c._combatUntil=0;c.gold=10000;c.scrolls=2;c.equip={ring1:ensureUid({...ITEM_BY_ID[24],upg:0})};c.stash=[ensureUid({...ITEM_BY_ID[24],upg:0}),ensureUid({...ITEM_BY_ID[24],upg:0})];companionRecalc(c);const keep=c.stash.every(it=>aiKeepItem(c,it));const combined=aiCombineAccessories(c);return {keep,combined,rank:c.equip.ring1.upg,stash:c.stash.length,gold:c.gold,scrolls:c.scrolls};});assert(r.keep&&r.combined);assert.equal(r.rank,1);assert.equal(r.stash,0);assert.equal(r.gold,9950);assert.equal(r.scrolls,2);return r;
 });
 await test('itemization: AI buys matching combination materials and never buys a fourth unnecessary copy',async p=>{
  const r=await p.evaluate(()=>{const c=companions[0];c.lv=70;reconcileCompanionStats(c);c.target=null;c._combatUntil=0;c.gold=100000;c.equip={ring1:ensureUid({...ITEM_BY_ID[27],upg:0}),ring2:ensureUid({...ITEM_BY_ID[27],upg:0})};c.stash=[];companionRecalc(c);const it=ensureUid({...ITEM_BY_ID[27]}),price=1000;const wanted=aiWantsPurchase(c,it,price);c.stash=[ensureUid({...it}),ensureUid({...it})];const enough=!aiWantsPurchase(c,it,price);c.stash=[];c.gold=price;const reserve=!aiWantsPurchase(c,it,price);return {wanted,enough,reserve};});assert(r.wanted&&r.enough&&r.reserve,JSON.stringify(r));return r;
 });
 await test('itemization: every new Unique is restricted to apex boss tables and accessory drops start at zero',async p=>{
  const r=await p.evaluate(()=>{const uniques=ITEMS.filter(it=>it.tier==='u'),boss=balancedMonster(MAPS.chaos.boss,'chaos',true),pool=monsterLootPool(boss,'u',true);const regular=Object.entries(MAPS).flatMap(([key,map])=>(map.mobs||[]).flatMap(def=>monsterLootPool(balancedMonster(def,key,false),'u',false)));const drops=[];for(let i=0;i<500;i++){const it=rollMonsterLoot(boss,'warrior',true);if(isAccessory(it))drops.push(it.upg);}return {unique:uniques.map(it=>it.id),eligible:pool.map(it=>it.id),regular:regular.length,drops};});assert.equal(r.regular,0);for(const id of r.unique)assert(r.eligible.includes(id),'Unique has no apex source: '+id);assert(r.drops.length>0&&r.drops.every(rank=>rank===0));return r;
 });
 await test('itemization: +7 to +10 enchantments cover weapons and remain bounded after equipment swaps',async p=>{
  const r=await p.evaluate(()=>{
   buildMap('town');const rows=[];for(const enchant of ['flame','lightning','glacier','poison'])for(const rank of [0,7,8,9,10]){
    applyGearVisuals(P.go,{weapon1:{...ITEM_BY_ID[43],enchant,upg:rank}},PCLS.color);gameTime+=.1;tickEquipmentArt(P.go,.1);renderer.render(scene,camera);
    const node=P.go.userData.upgradeNodes[0];rows.push({enchant,rank,nodes:P.go.userData.upgradeNodes.length,flames:node?.flames.length||0,bolts:node?.bolts.length||0,crown:!!node?.crown,scale:node?.aura.scale.x||0});
   }
   const counts=[];for(let i=0;i<6;i++){applyGearVisuals(P.go,{weapon1:{...ITEM_BY_ID[43],upg:10}},PCLS.color);renderer.render(scene,camera);counts.push({geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures});}return {rows,counts};
  });for(const row of r.rows){assert.equal(row.nodes,row.rank?1:0);if(row.rank){assert(row.flames>=5);assert.equal(row.crown,row.rank===10);if(row.enchant==='lightning')assert(row.bolts>=2);}}assert(r.counts[5].geometry<=r.counts[1].geometry+2);assert(r.counts[5].textures<=r.counts[1].textures+2);return r;
 });
 await test('itemization: accessory forge works on landscape touch and displays material odds and next stats',async p=>{
  await p.evaluate(()=>{inv.fill(null);gold=10000;for(let i=0;i<3;i++)inv[i]=ensureUid({...ITEM_BY_ID[24],upg:3});openUpgrade();});
  await p.locator('#upg-item-slot').tap();await p.locator('.forge-picker button').first().tap();
  assert((await p.locator('#upg-odds').textContent()).includes('95%'));assert((await p.locator('#upg-materials').textContent()).includes('3 ×'));assert((await p.locator('#upg-preview').textContent()).includes('4.40×'));
  await p.screenshot({path:'test-results/accessory-forge.png'});await p.evaluate(()=>Math.random=()=>0);await p.locator('#upgrade-btn').tap();await p.locator('#upgrade-close').tap();assert.equal(await p.evaluate(()=>inv[0].upg),4);
 },'warrior',{viewport:{width:844,height:390},isMobile:true,hasTouch:true});
};
