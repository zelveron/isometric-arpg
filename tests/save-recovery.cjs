module.exports=async function({test,assert}) {
 await test('save repair: full endgame inventories fit and survive a cold reload',async p=>{
  const before=await p.evaluate(()=>{
   P.lv=70;P.str=P.dex=P.int=250;P.hpStat=143;gold=987654;bankGold=45678;P.nationalPoints=9123;rebuildSkills();
   const gear=ITEMS.find(it=>it.classTraits&&it.tier==='u');
   while(companions.length<MAX_COMPANIONS)spawnCompanion('warrior',[0,0,0],'town');
   companions.forEach(c=>{c.lv=70;c.str=250;c.hpStat=143;c.stash=Array.from({length:100},()=>ensureUid({...gear,upg:9,locked:true,_listed:true,_price:123456}));});
   inv[0]=ensureUid({...ITEM_BY_ID[28],qty:137});stash[27]=ensureUid({...gear,upg:10,locked:true});pendingRewards=[ensureUid({...gear,upg:8})];partyMembers=[0,1,2,3,4];
   saveLoadout(0);const uid=equip.weapon1._uid;recalc();const ok=saveGame(true);const s=JSON.parse(localStorage.arpg_save);
   return {ok,uid,chars:localStorage.arpg_save.length,hasItemDefinitions:'n' in s.companions[0].stash[0],count:s.companions.reduce((n,c)=>n+c.stash.length,0)};
  });
  assert(before.ok);assert(before.chars<1200000);assert.equal(before.count,8400);assert.equal(before.hasItemDefinitions,false);
  const legacy=await p.evaluate(()=>{const data=captureSaveData();delete data.saveRevision;data.companions.forEach(c=>c.stash=c.stash.map(it=>({...ITEM_BY_ID[it.id],...it})));const raw=JSON.stringify(data);const bytes=new Blob([raw]).size;const accepted=readSaveBackup(raw).companions.length;const restored=restoreSaveBackup(raw);return {bytes,accepted,restored};});assert(legacy.bytes>2*1024*1024);assert.equal(legacy.accepted,84);assert(legacy.restored);
  await p.reload();await p.locator('#continue-btn').click();
  const after=await p.evaluate(()=>({lv:P.lv,gold,bankGold,np:P.nationalPoints,companions:companions.length,party:partyMembers.length,qty:inv[0].qty,uid:equip.weapon1._uid,loadout:loadouts[0].weapon1,rank:stash[27].upg,locked:stash[27].locked,rewards:pendingRewards.length,count:companions.reduce((n,c)=>n+c.stash.length,0),price:companions[0].stash[0]._price,listed:companions[0].stash[0]._listed,loaded:_saveReady}));
  assert(after.loaded);assert.equal(after.lv,70);assert.equal(after.gold,987654);assert.equal(after.bankGold,45678);assert.equal(after.np,9123);assert.equal(after.companions,84);assert.equal(after.party,5);assert.equal(after.qty,137);assert.equal(after.uid,before.uid);assert.equal(after.loadout,before.uid);assert.equal(after.rank,10);assert(after.locked);assert.equal(after.rewards,1);assert.equal(after.count,8400);assert.equal(after.price,123456);assert(after.listed);return {before,after};
 });
 await test('save repair: failed writes are visible and preserve the previous adventure',async p=>{
  const r=await p.evaluate(()=>{gold=98765;saveGame(true);const before=localStorage.arpg_save,set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='arpg_save')throw new DOMException('Disk full','QuotaExceededError');return set.call(this,key,value);};gold=123456;const failed=saveGame(true),unchanged=localStorage.arpg_save===before,notice=$('save-status').textContent,red=$('save-status').dataset.failed,exported=JSON.stringify(captureSaveData());Storage.prototype.setItem=set;const success=saveGame(true);return {failed,unchanged,notice,red,exportedGold:readSaveBackup(exported).gold,success,after:JSON.parse(localStorage.arpg_save).gold,reset:$('save-status').dataset.failed};});
  assert.equal(r.failed,false);assert(r.unchanged);assert(r.notice.includes('NOT SAVED'));assert.equal(r.red,'true');assert.equal(r.exportedGold,123456);assert(r.success);assert.equal(r.after,123456);assert.equal(r.reset,'false');return r;
 });
 await test('save repair: legacy item data migrates and retains a protected recovery copy',async p=>{
  const r=await p.evaluate(()=>{P.lv=38;gold=91234;const old=captureSaveData();delete old.saveRevision;old.inv[0]={...ITEM_BY_ID[0],upg:8,_uid:8888};old.companions[0].buffs=[{legacy:'ignored transient state'}];const raw=JSON.stringify(old);localStorage.arpg_save=raw;const loaded=loadSavedGame();saveGame(true);gold=99;saveGame(true);const original=JSON.parse(localStorage.arpg_save_before_update);showSaveTransfer();return {loaded,rank:inv[0].upg,uid:inv[0]._uid,originalGold:original.gold,originalLevel:original.lv,text:$('save-transfer').textContent};});
  assert(r.loaded);assert.equal(r.rank,8);assert.equal(r.uid,8888);assert.equal(r.originalGold,91234);assert.equal(r.originalLevel,38);assert(r.text.includes('Before save repair'));assert(r.text.includes('level 38'));return r;
 });
 await test('save repair: unreadable saves cannot be overwritten by background events',async p=>{
  await p.reload();const r=await p.evaluate(()=>{Object.keys(SAVE_RECOVERY_KEYS).forEach(k=>localStorage.removeItem(k));localStorage.arpg_save='broken original';const loaded=loadSavedGame();markSaveDirty();window.dispatchEvent(new Event('pagehide'));showSaveTransfer();return {loaded,raw:localStorage.arpg_save,ready:_saveReady,text:$('save-transfer').textContent};});assert.equal(r.loaded,false);assert.equal(r.raw,'broken original');assert.equal(r.ready,false);assert(r.text.includes('No readable saves'));return r;
 });
 await test('save repair: new character creation preserves the existing character',async p=>{
  await p.evaluate(()=>{P.lv=37;gold=43210;saveGame(true);});await p.reload();
  await p.evaluate(()=>{selectedClass='mage';startGame();});
  assert(await p.locator('#save-transfer').isVisible());assert.equal(await p.evaluate(()=>JSON.parse(localStorage.arpg_save).lv),37);
  await p.getByRole('button',{name:'Keep backup and start new character',exact:true}).click();
  const r=await p.evaluate(()=>{for(let i=0;i<5;i++)saveGame(true);const old=JSON.parse(localStorage.arpg_save_before_new_game);return {lv:P.lv,cls:selectedClass,oldLevel:old.lv,oldGold:old.gold,ready:_saveReady};});assert.equal(r.lv,1);assert.equal(r.cls,'mage');assert.equal(r.oldLevel,37);assert.equal(r.oldGold,43210);assert(r.ready);return r;
 });
 await test('save repair: backup-only character is visible and recoverable at startup',async p=>{
  await p.evaluate(()=>{P.lv=31;gold=14321;saveGame(true);localStorage.arpg_save_backup=localStorage.arpg_save;localStorage.removeItem('arpg_save');});await p.reload();assert(await p.locator('#continue-btn').isVisible());await p.locator('#continue-btn').click();const r=await p.evaluate(()=>({lv:P.lv,gold,ready:_saveReady}));assert.equal(r.lv,31);assert.equal(r.gold,14321);assert(r.ready);return r;
 });
 await test('save repair: recovery can be reviewed and restored using landscape touch controls',async p=>{
  await p.evaluate(()=>{P.lv=35;gold=80000;saveGame(true);P.lv=41;gold=120000;saveGame(true);showSaveTransfer();});
  await p.getByRole('button',{name:/Previous save .*level 35/}).tap();
  assert((await p.locator('#save-transfer').textContent()).includes('Backup checked. Review the character'));
  await p.screenshot({path:'test-results/save-recovery-landscape.png'});
  await p.getByRole('button',{name:'Restore this adventure',exact:true}).tap();
  const r=await p.evaluate(()=>({lv:P.lv,gold,previous:JSON.parse(localStorage.arpg_save_before_import).lv,ready:_saveReady}));assert.equal(r.lv,35);assert.equal(r.gold,80000);assert.equal(r.previous,41);assert(r.ready);
  await p.reload();await p.locator('#continue-btn').tap();assert.equal(await p.evaluate(()=>P.lv),35);return r;
 },'warrior',{viewport:{width:844,height:390},isMobile:true,hasTouch:true});
};
