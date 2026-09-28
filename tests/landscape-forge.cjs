module.exports=async function({test,assert}) {
 await test('landscape: swiping the potion list never opens or buys a potion',async p=>{
  await p.evaluate(()=>{gold=10000;handleNPC(MAPS.town.npcs.find(n=>n.t==='potion'));});
  const first=await p.locator('.shop-potion').first().boundingBox(),cdp=await p.context().newCDPSession(p);
  const x=first.x+first.width/2,y=first.y+first.height/2;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*12}]});await p.waitForTimeout(20);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(150);
  assert.equal(await p.locator('.shop-potion').count(),13);assert.equal(await p.locator('#pot-buy').count(),0);assert.equal(await p.evaluate(()=>gold),10000);
  assert(await p.evaluate(()=>$('npc-actions').scrollTop)>30,'List really scrolled');
  await p.locator('.shop-potion').last().tap();assert(await p.locator('#pot-buy').isVisible());
  await p.screenshot({path:'test-results/mobile/potion-purchase.png'});
  await p.locator('#pot-buy').tap();assert.equal(await p.evaluate(()=>gold),9950);
 },'warrior',{viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 await test('landscape: failed forge destroys once and persists on manual save',async p=>{
  const r=await p.evaluate(()=>{gold=10000;inv.fill(null);inv[0]=ensureUid({...ITEM_BY_ID[0],upg:5});inv[1]=ensureUid({...ITEM_BY_ID[28],qty:3});const uid=inv[0]._uid;openUpgrade();selectUpgItem(0,inv[0]);pickUpgScroll();Math.random=()=>.999;doUpgrade();const pending=_upgradeBusy;doUpgrade();saveGame(true);const saved=JSON.parse(localStorage.arpg_save);return {pending,uid,gold,scrolls:inv[1].qty,missing:inv[0]===null,savedMissing:saved.inv.every(it=>!it||it._uid!==uid)};});
  assert(r.pending&&r.missing&&r.savedMissing,JSON.stringify(r));assert.equal(r.gold,9800);assert.equal(r.scrolls,2);
  await p.waitForFunction(()=>!_upgradeBusy,null,{polling:50,timeout:6000});assert((await p.locator('#upg-result').textContent()).includes('DESTROYED'));
  await p.screenshot({path:'test-results/mobile/forge-failure.png'});
  await p.reload();assert(await p.evaluate(()=>{loadSavedGame();return inv[0]===null&&gold===9800&&inv[1].qty===2;}));return r;
 },'warrior',{viewport:{width:844,height:390}});
 await test('landscape: forge success, locked items, maximum rank and safe close',async p=>{
  const r=await p.evaluate(()=>{gold=1000;inv.fill(null);inv[0]=ensureUid({...ITEM_BY_ID[0],locked:true});inv[1]=ensureUid({...ITEM_BY_ID[28],qty:5});openUpgrade();selectUpgItem(0,inv[0]);const locked=_upgItem===null;inv[0].locked=false;inv[0].upg=9;selectUpgItem(0,inv[0]);pickUpgScroll();Math.random=()=>0;doUpgrade();closeUpgrade();openUpgrade();selectUpgItem(0,inv[0]);const maxBlocked=_upgItem===null;return {locked,maxBlocked,rank:inv[0].upg,scrolls:inv[1].qty,gold,busy:_upgradeBusy};});assert(r.locked&&r.maxBlocked&&!r.busy);assert.equal(r.rank,10);assert.equal(r.scrolls,4);assert.equal(r.gold,660);return r;
 });
 await test('landscape: inventory quick sell pays half and preserves locked and premium gear',async p=>{
  const r=await p.evaluate(()=>{gold=0;inv.fill(null);inv[0]=ensureUid({...ITEM_BY_ID[0],tier:'c'});inv[1]=ensureUid({...ITEM_BY_ID[0],tier:'r'});inv[2]=ensureUid({...ITEM_BY_ID[0],locked:true});inv[3]=ensureUid({...ITEM_BY_ID[0],tier:'u'});const expected=inv.slice(0,2).reduce((n,it)=>n+Math.floor(Math.floor(auctionFullValue(it)*.4)*.5),0);sellJunk();const paid=gold,protectedItems=!!inv[2]&&!!inv[3];inv[0]=ensureUid({...ITEM_BY_ID[0]});const price=Math.floor(auctionFullValue(inv[0])*.4);openSellMenu();const vendorBefore=gold;Array.from($('npc-actions').querySelectorAll('button')).find(b=>b.textContent.includes('Sell all Common')).click();return {paid,expected,protectedItems,price,vendorPaid:gold-vendorBefore};});assert.equal(r.paid,r.expected);assert.equal(r.vendorPaid,r.price);assert(r.protectedItems);return r;
 });
 await test('landscape: manual movement resets the autobot hunt and targets a closer enemy',async p=>{
  const r=await p.evaluate(()=>{buildMap('forest');mapObs.trees=[];mobs.slice(2).forEach(m=>m.alive=false);const [old,near]=mobs;P.go.position.set(0,.05,0);old.go.position.set(4,.05,0);near.go.position.set(25,.05,0);botMoveRadius=15;botActive=true;tickBot(.01);const first=targetMob===old;moveInput.set(1,0);P.go.position.set(23,.05,0);tickBot(.1);const during=targetMob===null;moveInput.set(0,0);tickBot(.01);return {first,during,nearest:targetMob===near,anchor:_botAnchor.x,oldOut:planarDistance(_botAnchor,old.go.position)>botMoveRadius};});assert(r.first&&r.during&&r.nearest&&r.oldOut);assert.equal(r.anchor,23);return r;
 });
 await test('landscape: every AI class allocates all earned points through level 70 and reload',async p=>{
  const r=await p.evaluate(()=>{const rows=[];for(const c of companions.slice(0,5)){while(c.lv<70)grantXP(c,xpRequired(c.lv)-c.exp);rows.push({cls:c.cls,...companionStatBudget(c),primary:c[c.cd.statScale]});}const s=captureSaveData();restoreCompanions(s.companions,s.party,s.ver);return {rows,restored:companions.slice(0,5).map(c=>companionStatBudget(c))};});assert.equal(r.rows.length,5);for(const c of r.rows){assert.equal(c.spent,345);assert.equal(c.unspent,0);assert(c.primary<=255);}assert(r.restored.every(c=>c.spent===345&&c.unspent===0));return r;
 });
 await test('landscape: old AI saves recover missing points and equip their eligible items',async p=>{
  const r=await p.evaluate(()=>{const s=captureSaveData();for(const c of s.companions){c.lv=30;for(const key of ['str','dex','int','hpStat'])c[key]=CLASSES[c.cls][key];c[CLASSES[c.cls].statScale]+=5;}restoreCompanions(s.companions,s.party,s.ver);const c=companions[0],budget=companionStatBudget(c);const it=ensureUid({...ITEM_BY_ID[39]});c.target=null;c._combatUntil=0;c.stash.push(it);aiEquipStash(c);const before=c[c.cd.statScale]+c.hpStat;reconcileCompanionStats(c);reconcileCompanionStats(c);showAIWindow(0);showCompanionEquipment(0);return {budget,equipped:Object.values(c.equip).includes(it),stable:before===c[c.cd.statScale]+c.hpStat,stats:$('npc-actions').textContent};});assert.equal(r.budget.spent,145);assert.equal(r.budget.unspent,0);assert(r.equipped&&r.stable);assert(r.stats.includes('145 / 145'));return r;
 });
 await test('landscape: AI destructive upgrade equips a real spare and protects its only weapon',async p=>{
  const r=await p.evaluate(()=>{const c=companions[0];c.lv=70;reconcileCompanionStats(c);c.gold=100000;c.scrolls=4;for(const slot in c.equip)c.equip[slot]=null;const it=ensureUid({...ITEM_BY_ID[48],upg:2}),spare=ensureUid({...ITEM_BY_ID[48],upg:2});c.equip.weapon1=it;for(let n=0;n<20;n++)aiBuyEquipment(c,false);for(const [slot,gear] of Object.entries(c.equip))if(gear&&slot!=='weapon1')gear.locked=true;c.stash=[];aiUpgradeEquipment(c);const safe=c.equip.weapon1===it&&c.scrolls===4;c.stash=[spare];Math.random=()=>.999;aiUpgradeEquipment(c);return {safe,spareEquipped:c.equip.weapon1===spare,destroyed:!Object.values(c.equip).includes(it)&&!c.stash.includes(it),scrolls:c.scrolls,history:c.economyHistory};});assert(r.safe&&r.spareEquipped&&r.destroyed,JSON.stringify(r));assert.equal(r.scrolls,3);return r;
 });
};
