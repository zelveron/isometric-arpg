// ========================================
// PLAYER SYSTEM
// recalc:     recompute derived stats from base + level + equipment
// lvUp:       handle level-up (EXP overflow, stat points, visual effect)
// startGame:  entry point (new game or load saved)
// newGameInit / loadSavedGame / saveGame / markSaveDirty / doStart
// playerDied: death popup with EXP loss
// ========================================

function recalc() { deriveActorStats(P); }

function lvUp() {
  if (P.lv >= GAME_RULES.levelCap) { P.exp = 0; return; }
  P.exp -= xpRequired(P.lv); P.lv++; P.reqExp = xpRequired(P.lv); P.statPts += 5;
  recalc(); P.hp = Math.min(P.mhp, P.hp + P.mhp * 0.3); P.mana = Math.min(P.mmana, P.mana + P.mmana * 0.3);
  rebuildSkills();
  if($('skill-tree-popup').style.display==='block')renderSkillTree();
  addLog('Level ' + P.lv + '! Spend your 5 stat points in Character.');

  // Level-up visual effect
  var r = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 2, 24),
    new THREE.MeshBasicMaterial({ color: 0xffff44, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
  );
  r.position.copy(P.go.position);
  r.position.y = 0.1;
  r.rotation.x = -Math.PI / 2;
  scene.add(r);
  transientEffects.push({go:r,life:0.8});
  updateHUD();
  markSaveDirty();
}

// ── Game start / save / load ──

function startGame() {
  if (window._loadGame) { window._loadGame = false; loadSavedGame(); return; }
  if (!window.selectedClass) return;
  if(hasStoredAdventure()) { showNewAdventureChoice(); return; }
  PCLS = CLASSES[window.selectedClass];
  newGameInit();
}
window.startGame = startGame;

// ── Helper: rebuild P.skills from skillSlots ──
function rebuildSkills() {
  P.cooldowns = P.cooldowns || {};
  (P.skills || []).forEach(function(s,i) { if(s)P.cooldowns[s.id] = Math.max(P.cooldowns[s.id]||0, (P.cds||[])[i]||0); });
  // Preserve each saved position. Fill new/invalid slots with distinct class
  // skills, preferring unlocked abilities; locked placeholders unlock by level.
  var available=PCLS.skills.filter(s=>!s.ultimate).slice().sort((a,b)=>a.lvlReq-b.lvlReq||a.id-b.id);
  var saved=Array.isArray(P.skillSlots)?P.skillSlots:[],used=new Set();
  P.skillSlots=Array.from({length:GAME_RULES.skillSlots},(_,i)=>{
    var s=available.find(s=>s.id===saved[i]);
    if(!s||used.has(s.id))return null;used.add(s.id);return s.id;
  });
  P.skillSlots=P.skillSlots.map(id=>{if(id!==null)return id;var s=available.find(s=>!used.has(s.id));used.add(s.id);return s.id;});
  P.skills=P.skillSlots.map(function(id) { return PCLS.skills.find(function(s) { return s.id===id; }); });
  P.cds=P.skills.map(function(s) { return P.cooldowns[s.id]||0; });
  P.ultimateSkill=PCLS.skills.find(function(s) { return s.ultimate; })||null;
  P.ultimateCd=P.cooldowns[6]||P.ultimateCd||0;
  updateSkillButtons();
}

function newGameInit() {
  _saveReady=false;
  PCLS=PCLS || CLASSES[window.selectedClass] || CLASSES.warrior;
  window.selectedClass=Object.keys(CLASSES).find(function(k) { return CLASSES[k]===PCLS; });
  companions.forEach(function(c) { disposeObject(c.go); }); companions=[]; partyMembers=[]; _companionSerial=0;
  inv.fill(null); stash.fill(null); Object.keys(equip).forEach(function(k) { equip[k]=null; });
  quests={active:null,completed:[],progress:{}}; pendingRewards=[]; rewardChoices=[]; potionBag={};
  guildProgress={contracts:0,reputation:0,bossKills:0}; playerGuild={name:'Dawnwatch',members:[]}; partyCommand='assist'; partyHold=null;
  bossSchedule={};
  _dailyAbyss=0; _playerListings=[]; _uidCounter=0; loadouts=[null,null,null];
  P.str=PCLS.str; P.dex=PCLS.dex; P.int=PCLS.int; P.hpStat=PCLS.hpStat; P.statPts=0;
  P.nationalPoints=0;P.nationalClaims={};_expeditionClock=0;_populationClock=0;
  P.lv=1; P.exp=0; P.reqExp=xpRequired(1); P.dead=false;
  P.buffs=[]; P.debuffs=[]; P._stunned=false; P._frozen=false; P._potionCD=0;
  P.cooldowns={}; P.skills=[]; P.cds=[]; P.skillSlots=window.selectedClass==='assassin'?[0,2,4]:[0,1,2]; P.ultimateCd=0; rebuildSkills();
  gold=200; bankGold=0; hpPotions=0; mpPotions=0;
  var starter=ITEMS.filter(function(it) { return it.t==='weapon' && it.cls===window.selectedClass && it.tier==='c' && (it.reqLv||1)<=1 && (!it.reqStat || P[it.reqStat]>=it.reqVal); }).sort((a,b)=>gearValue(P,b,'weapon1')-gearValue(P,a,'weapon1'))[0];
  if(starter) equip.weapon1=ensureUid({...starter,upg:0});
  if(window.selectedClass==='assassin' && starter) equip.weapon2=ensureUid({...starter,upg:0});
  recalc(); P.hp=P.mhp; P.mana=P.mmana;
  addPotion(P,ITEM_BY_ID[29],5); addPotion(P,ITEM_BY_ID[30],5);
  doStart(); ensureTownRecruits(); acceptQuest(QUESTS.find(function(q) { return q.id===0; }));
  _saveReady=true;
  markSaveDirty();
  showSaveStatus('Autosave off · tap 💾 to save',false);
  if(typeof showFieldGuide==='function') showFieldGuide();
}

function loadSavedGame() {
  _saveReady=false;
  var candidates=savedAdventures();
  for(var entry of candidates) {
    try {
      // Keep a separate pre-fix snapshot. Manual saves never rotate this copy.
      if(!entry.data.saveRevision&&!localStorage.getItem('arpg_save_before_update')) {
        try { localStorage.setItem('arpg_save_before_update',JSON.stringify(compactSaveData(entry.data))); } catch(e) {}
      }
      restoreSaveData(entry.data); _saveReady=true;
      showSaveStatus('Loaded · '+saveSummary(entry.data),false);
      if(entry.key!=='arpg_save')addLog('Recovered '+saveSummary(entry.data)+' from a saved backup.');
      return true;
    } catch(e) { window._restoringWorld=false; console.error('Save restore failed',e); }
  }
  showSaveStatus('Save could not be loaded. Open Recover saved adventure.',true);
  addLog('Save could not be loaded. Existing saves have been left intact.');
  charCreate.style.display='flex';gameUI.style.display='none';return false;
}
function restoreSaveData(s) {
  window.selectedClass=s.cls; PCLS=CLASSES[s.cls];
  companions.forEach(function(c) { disposeObject(c.go); }); companions=[]; partyMembers=[];
  P.nationalPoints=Math.floor(clampNumber(s.nationalPoints,0,1e9,0));P.nationalClaims=restoreNationalClaims(s.nationalClaims);
  bossSchedule=restoreBossSchedule(s.bossSchedule);
  P.lv=Math.floor(clampNumber(s.lv,1,GAME_RULES.levelCap,1));
  P.reqExp=xpRequired(P.lv);
  P.exp=s.ver>=3?clampNumber(s.exp,0,P.reqExp-1,0):Math.floor(clampNumber(s.exp/Math.max(1,s.reqExp||Math.min(5000000,100*Math.pow(1.5,P.lv-1))),0,0.999,0)*P.reqExp);
  for(var stat of ['str','dex','int','hpStat']) P[stat]=clampNumber(s[stat],0,500,PCLS[stat]);
  P.statPts=clampNumber(s.statPts,0,345,0); P.hp=clampNumber(s.hp,1,100000,100); P.mana=clampNumber(s.mana,0,100000,0);
  P.buffs=[]; P.debuffs=[]; P.dead=false; P._casting=null;P._channel=null; P._basicCD=0; P._stealthUntil=0; stealthed=false; stealthBonus=false; P._actionLock=0; P._stunned=false; P._frozen=false;
  P._potionCD=clampNumber(s.potionCD,0,Math.max(GAME_RULES.potionCooldown,WAR_POTION_COOLDOWN),0); P.cooldowns=restoreCooldowns(s.cooldowns);
  P.skills=[]; P.cds=[]; P.skillSlots=window.selectedClass==='assassin'&&(s.combatRevision||0)<2?[0,2,4]:s.skillSlots||[0,1,2]; P.ultimateCd=s.ultimateCd||0; rebuildSkills();
  gold=clampNumber(s.gold,0,1e12,0); bankGold=clampNumber(s.bankGold,0,1e12,0);
  inv.fill(null); stash.fill(null); _uidCounter=0;
  var seen=new Set();
  function restoreItem(it) {
    if(!it || !Object.hasOwn(ITEM_BY_ID,it.id))return null;
    var restored={...ITEM_BY_ID[it.id],upg:itemRank({...ITEM_BY_ID[it.id],upg:it.upg}),qty:clampNumber(it.qty,1,9999,1),locked:!!it.locked,failures:clampNumber(it.failures,0,10,0),_uid:it._uid};
    if(seen.has(restored._uid))delete restored._uid;
    ensureUid(restored); seen.add(restored._uid); return restored;
  }
  // Advance the counter before allocating repaired IDs.
  [...(s.inv||[]),...(s.stash||[]),...Object.values(s.eqp||{}),...(s.pendingRewards||[])].filter(Boolean).forEach(function(it) { if(Number.isSafeInteger(it._uid))_uidCounter=Math.max(_uidCounter,it._uid); });
  (s.inv||[]).slice(0,inv.length).forEach(function(it,i) { inv[i]=restoreItem(it); });
  (s.stash||[]).slice(0,stash.length).forEach(function(it,i) { stash[i]=restoreItem(it); });
  pendingRewards=(s.pendingRewards||[]).map(restoreItem).filter(Boolean);
  Object.keys(equip).forEach(function(slot) {
    var it=restoreItem((s.eqp||{})[slot]); equip[slot]=null;
    if(it && canEquip(P,it,slot)) equip[slot]=it;
    else if(it) { var empty=inv.indexOf(null); if(empty>=0)inv[empty]=it; else pendingRewards.push(it); }
  });
  loadouts=Array.isArray(s.loadouts)&&s.loadouts.length===3?s.loadouts:[null,null,null];
  potionBag=restorePotionBag(s.potionBag);
  if(s.ver<3) { potionBag[29]=clampNumber(s.hpPot,0,9999,0); potionBag[30]=clampNumber(s.mpPot,0,9999,0); }
  syncPotionCounts(P);
  quests={active:s.qActive===undefined?null:s.qActive,completed:s.qCompleted||[],progress:s.qProgress||{}};
  guildProgress=Object.assign({contracts:0,reputation:0,bossKills:0},s.guildProgress||{});
  rewardChoices=(s.rewardChoices||[]).filter(c=>c&&Array.isArray(c.ids)).map(c=>({questId:c.questId,name:String(c.name||'Reward'),ids:c.ids.filter(id=>ITEM_BY_ID[id])}));
  gameSettings=Object.assign(gameSettings,s.settings||{});
  partyCommand=['assist','follow','hold','retreat'].includes(s.partyCommand)?s.partyCommand:'assist'; partyHold=s.partyHold||null;
  _dailyAbyss=s.dailyAbyss||0; botHPThreshold=s.botHPThreshold??0.5; botMPThreshold=s.botMPThreshold??0.5;
  botCanMove=s.botCanMove!==false; botMoveRadius=s.botMoveRadius??12; autoPickup=s.autoPickup!==false;
  _playerListings=(s.auctionSell||[]).map(function(L) { return {item:restoreItem(L.item),price:L.price,soldAt:L.soldAt}; }).filter(function(L) { return L.item; });
  P.buffs=restorePartyBlessings(s.partyBlessings,s.savedAt);
  recalc();
  window._restoringWorld=true; doStart();
  if(s.hp<=0) { P.hp=P.mhp; P.mana=P.mmana; }
  else if(s.map && MAPS[s.map] && P.lv>=mapLevelReq(s.map)) buildMap(s.map);
  var arrival=MAPS[P.map].spawn||[0,0.05,P.map==='town'?15:-15];
  P.go.position.copy(safeWorldPoint(new THREE.Vector3().fromArray(arrival),P,.6));
  restoreCompanions(s.companions,s.party,s.ver,s.savedAt);playerGuild=restorePlayerGuild(s.playerGuild); window._restoringWorld=false;
  ensureTownRecruits();ensureHuntingPopulation(P.map); updateHUD(); updatePartyUI();
  if(typeof applyGameSettings==='function')applyGameSettings();
  addLog('Game loaded.'); return true;
}

function captureSaveData() {
  if(!PCLS || !P.go || !_saveReady)return null;
  var s = {
    ver: SAVE_VERSION, savedAt:Date.now(),combatRevision:2,playerGuild:playerGuild,partyBlessings:savedPartyBlessings(P),
    potionBag:potionBag, potionCD:P._potionCD||0, cooldowns:P.cooldowns||{},
    pendingRewards:pendingRewards, rewardChoices:rewardChoices, guildProgress:guildProgress, settings:gameSettings,
    partyCommand:partyCommand, partyHold:partyHold,
    nationalPoints:P.nationalPoints||0,nationalClaims:P.nationalClaims||{},
    bossSchedule:{...bossSchedule},
    cls: window.selectedClass,
    hp: P.hp, mhp: P.mhp, mana: P.mana, mmana: P.mmana,
    atk: P.atk, def: P.def, spd: P.spd,
    lv: P.lv, exp: P.exp, reqExp: P.reqExp,
    skillSlots: P.skillSlots,
    ultimateCd: P.ultimateCd || 0,
    str: P.str, dex: P.dex, int: P.int, hpStat: P.hpStat, statPts: P.statPts,
    gold: gold, bankGold: bankGold, hpPot: hpPotions, mpPot: mpPotions,
    hpPotHeal: _hpPotHeal, mpPotMana: _mpPotMana,
    hpPotHealPct: _hpPotHealPct, mpPotManaPct: _mpPotManaPct,
    botHPThreshold: botHPThreshold, botMPThreshold: botMPThreshold,
    botCanMove: botCanMove, botMoveRadius: botMoveRadius, autoPickup: autoPickup,
    inv: inv.map(function(x) { return x ? { ...x } : null; }),
    stash: stash.map(function(x) { return x ? { ...x } : null; }),
    loadouts: loadouts.map(function(l) {
      if (!l) return null;
      var o = {};
      for (var lk in l) o[lk] = l[lk] ? l[lk] : null;
      return o;
    }),
    eqp: {},
    map: P.map,
    qActive: quests.active, qCompleted: quests.completed, qProgress: quests.progress,
    dailyAbyss: _dailyAbyss,
    elemStats: elemStats,
    companions: companions.map(function(c) {
      return {
        expedition:c.expedition,nationalPoints:c.nationalPoints||0,nationalClaims:c.nationalClaims||{},
        id:c.id, personality:c.personality, relationship:c.relationship, potionBag:c.potionBag,
        townRoutine:c.townRoutine, huntTime:c.huntTime, economyHistory:c.economyHistory,
        cooldowns:c.cooldowns, respawnAt:c.respawnAt, goal:c.goal, contract:c.contract,
        cls: c.cls, name: c.name, map: c.map, alive: c.alive,
        hp: c.hp, mhp: c.mhp, mana: c.mana, mmana: c.mmana,
        lv: c.lv, exp: c.exp,
        atk: c.atk, def: c.def, spd: c.spd,
        str: c.str, dex: c.dex, int: c.int, hpStat: c.hpStat,
        skillIds: (c.skills || []).map(function(s) { return s.id; }),
        equip: c.equip,
        stash: c.stash,
        partyBlessings:savedPartyBlessings(c),
        gold: c.gold, hpPotions: c.hpPotions, mpPotions: c.mpPotions, scrolls: c.scrolls || 0,
        pos: c.go ? [c.go.position.x, c.go.position.y, c.go.position.z] : (c.spawn ? [c.spawn[0], 0.05, c.spawn[2]] : [0, 0.05, 0]),
        memory: c._memory
      };
    }),
    party: partyMembers.slice(),
    auctionSell: (typeof _playerListings !== 'undefined' ? _playerListings : []).map(function(L) {
      return { item: L.item, price: L.price, soldAt: L.soldAt };
    })
  };
  for (var k in equip) s.eqp[k] = equip[k] ? { ...equip[k] } : null;
  return compactSaveData(s);
}
function saveGame(silent) {
  try {
    var s=captureSaveData();if(!s)return false;
    var serialized=JSON.stringify(s);
    readSaveBackup(serialized,true);
    var previous=localStorage.getItem('arpg_save');
    if(previous) { try { var old=JSON.parse(previous);if(validSaveShape(old))localStorage.setItem('arpg_save_backup',JSON.stringify(compactSaveData(old))); } catch(e) {} }
    // setItem is atomic: failure leaves the previous active save in place.
    localStorage.setItem('arpg_save',serialized); _saveDirty=false;_saveErrorShown=false;
    showSaveStatus('Saved '+new Date(s.savedAt).toLocaleTimeString(),false);
    try {
      var checkpoint=JSON.parse(localStorage.getItem('arpg_save_checkpoint')||'null');
      if(!checkpoint||s.savedAt-checkpoint.savedAt>=15*60*1000)localStorage.setItem('arpg_save_checkpoint',serialized);
    } catch(e) {}
    if(!silent)addLog('Game saved.'); return true;
  } catch(e) {
    _saveDirty=true;showSaveStatus('NOT SAVED · tap to export a backup',true);
    if(!_saveErrorShown) { addLog('Save failed. Export your current adventure using the red save notice. '+e.message); _saveErrorShown=true; }
    return false;
  }
}

var _saveErrorShown=false, _saveReady=false;
function markSaveDirty() { _saveDirty=true; }

function doStart() {
  if(P.go)disposeObject(P.go);
  charCreate.style.display = 'none';
  gameUI.style.display = 'block';
  updateSkillButtons();
  P.go = mkPlayer(PCLS);
  P.go.position.set(0, 0.05, 15);
  applyGearVisuals(P.go, equip, PCLS.color);
  scene.add(P.go);
  buildMap('town');
  updateHUD();
}

function playerDied(source) {
  if (P.dead) return; // already dead
  addWarKill(source,P);
  P.dead = true;
  P.hp = 0; P.mana = 0; P._casting=null;P._channel=null;endActorStealth(P);
  P.buffs=[]; P.debuffs=[]; P._frozen=false; P._stunned=false; breakStealth(); recalc();
  var lost = P.map==='warfront'?0:Math.min(P.exp, Math.floor(P.reqExp * 0.03));
  $('death-respawn').textContent=P.map==='warfront'?'Respawn at Human Citadel':'Respawn at Town';
  P.exp = Math.max(0, P.exp - lost);
  var survived = Math.floor((Date.now() - _sessionStart) / 1000);
  var mins = Math.floor(survived / 60), secs = survived % 60;
  $('death-exp').textContent = 'Lost ' + lost + ' EXP. Gold: ' + gold + 'g';
  $('death-recap').innerHTML = '💀 Killed by <b>' + _lastHitBy + '</b> (' + _lastHitDmg + ' dmg)<br>' +
    '⚔️ Kills this run: ' + _sessionKills + '<br>' +
    '⏱️ Survived: ' + mins + 'm ' + secs + 's';
  $('death-popup').style.display = 'block';
  _sessionKills = 0;
  _sessionStart = Date.now();
  markSaveDirty();
}
