module.exports=async function({test,assert}) {
 await test('manual saving: gameplay and lifecycle events never serialize or write a save',async p=>{
  const r=await p.evaluate(()=>{
   const before=localStorage.arpg_save,originalCapture=captureSaveData,originalSet=Storage.prototype.setItem;
   let captures=0,writes=[];captureSaveData=function(){captures++;return originalCapture();};Storage.prototype.setItem=function(k,v){writes.push(k);return originalSet.call(this,k,v);};
   try {
    newGameInit();$('field-guide').style.display='none';teleport('forest');
    for(let i=0;i<240;i++)update(.25);
    completeQuest(QUESTS[0]);rewardChoices=[{questId:1,name:'Manual save test',ids:[0]}];claimRewardChoice(0,0);
    guildProgress.activeContract={kind:'hunt',map:'forest',level:1,count:12,needed:12,spots:[]};checkGuildContractCompletion();
    inv.fill(null);gold=10000;inv[0]=ensureUid({...ITEM_BY_ID[0]});inv[1]=ensureUid({...ITEM_BY_ID[28],qty:3});openUpgrade();selectUpgItem(0,inv[0]);pickUpgScroll();doUpgrade();closeUpgrade();const rank=inv[0].upg;
    P.dead=false;playerDied();markSaveDirty();window.dispatchEvent(new Event('pagehide'));Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;
    return {captures,writes,unchanged:before===localStorage.arpg_save,ready:_saveReady,rank,dead:P.dead,dirty:_saveDirty,quest:quests.completed.includes(0),contracts:guildProgress.contracts};
   }finally{captureSaveData=originalCapture;Storage.prototype.setItem=originalSet;}
  });assert.equal(r.captures,0);assert.deepEqual(r.writes,[]);assert(r.unchanged&&r.ready&&r.dead&&r.dirty&&r.quest);assert.equal(r.rank,1);assert.equal(r.contracts,2);return r;
 });
 await test('manual saving: Save button persists progress and closing leaves unsaved changes out',async p=>{
  await p.evaluate(()=>{P.lv=39;gold=654321;inv[0]=ensureUid({...ITEM_BY_ID[28],qty:76});markSaveDirty();});
  await p.locator('#save-btn').click();
  assert((await p.locator('#save-status').textContent()).startsWith('Saved '));
  await p.evaluate(()=>{gold=123;inv[0].qty=1;markSaveDirty();});await p.reload();await p.locator('#continue-btn').click();
  const r=await p.evaluate(()=>({gold,level:P.lv,quantity:inv[0].qty,ready:_saveReady}));assert.equal(r.gold,654321);assert.equal(r.level,39);assert.equal(r.quantity,76);assert(r.ready);return r;
 });
};
