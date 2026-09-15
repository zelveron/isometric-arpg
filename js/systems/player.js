// ========================================
// PLAYER SYSTEM
// recalc:     recompute derived stats from base + level + equipment
// lvUp:       handle level-up (EXP overflow, stat points, visual effect)
// startGame:  entry point (new game or load saved)
// newGameInit / loadSavedGame / saveGame / autoSave / doStart
// playerDied: death popup with EXP loss
// ========================================

function recalc() {
  // ── Primary stat multiplier ──
  var sc = PCLS.statScale;
  var statMult = sc === 'str' ? P.str : sc === 'dex' ? P.dex : P.int;

  // ── Weapons ──
  var weaponAtk = 0;
  if (equip.weapon1) {
    var wUpg = 1 + (equip.weapon1.upg || 0);
    weaponAtk = getScaledStat(equip.weapon1, 'atk') * wUpg;
  }
  // Second weapon (dual-wield or shield)
  if (equip.weapon2 && equip.weapon2.t === 'weapon') {
    var w2Upg = 1 + (equip.weapon2.upg || 0);
    weaponAtk += getScaledStat(equip.weapon2, 'atk') * w2Upg * 0.6;
  }
  if (equip.weapon2 && equip.weapon2.t === 'shield') {
    var sUpg = 1 + (equip.weapon2.upg || 0);
    P.def += getScaledStat(equip.weapon2, 'def') * sUpg;
  }
  // ATK calculated below after stat bonuses applied
  // (placeholder — actual calculation at end of function)

  // ── Defense, HP, Mana, Speed from class + stats + level ──
  P.mhp   = PCLS.mhp   + P.hpStat * 15 + (P.lv - 1) * 20;
  P.mmana = PCLS.mmana + P.int * 5     + (P.lv - 1) * 9;
  P.def   = PCLS.def   + (P.lv - 1) * 1.5;
  P.spd   = PCLS.spd;

  // ── Apply weapon stat bonuses (strB/dexB/intB) to primary stats ──
  var bonusStr = 0, bonusDex = 0, bonusInt = 0;
  if (equip.weapon1) {
    var w1 = equip.weapon1;
    var w1m = 1 + (w1.upg || 0);
    bonusStr += (w1.strB || 0) * w1m;
    bonusDex += (w1.dexB || 0) * w1m;
    bonusInt += (w1.intB || 0) * w1m;
  }
  if (equip.weapon2 && equip.weapon2.t === 'weapon') {
    var w2 = equip.weapon2;
    var w2m = 1 + (w2.upg || 0);
    bonusStr += (w2.strB || 0) * w2m;
    bonusDex += (w2.dexB || 0) * w2m;
    bonusInt += (w2.intB || 0) * w2m;
  }
  var adjustedStr = P.str + Math.floor(bonusStr);
  var adjustedDex = P.dex + Math.floor(bonusDex);
  var adjustedInt = P.int + Math.floor(bonusInt);
  var adjustedMult = sc === 'str' ? adjustedStr : sc === 'dex' ? adjustedDex : adjustedInt;

  // ── Calculate weapon-based ATK (balanced: stats & level scale linearly, no explosion) ──
  P.atk = weaponAtk * (1 + adjustedMult * 0.01) + adjustedMult * 2 + (P.lv - 1) * 8 + PCLS.atk * 0.3;

  // Apply intB to mana (dex no longer grants speed)
  P.mmana += bonusInt * 4;

  // ── Non-weapon equipment bonuses (add ON TOP of weapon ATK) ──
  for (var k in equip) {
    var it = equip[k];
    if (!it || k === 'weapon1' || k === 'weapon2') continue;
    var um = 1 + (it.upg || 0);
    P.atk   += getScaledStat(it, 'atk')  * um;
    P.def   += getScaledStat(it, 'def')  * um;
    P.mhp   += getScaledStat(it, 'hpB')  * um;
    P.mmana += (it.mana || 0)            * um;
  }

  // ── Combat modifiers (attack speed, range, damage taken, proc rate) ──
  P.atkSpeed = 1.0; P.atkRange = 0; P.dmgTaken = 0; P.procRate = 1.0;
  for (var mk in equip) {
    var mit = equip[mk];
    if (!mit) continue;
    P.atkSpeed += (mit.atkSpdB || 0);
    P.atkRange += (mit.rangeB || 0);
    P.dmgTaken += (mit.dmgTakenB || 0);
    P.procRate += (mit.procRateB || 0);
  }
  P.atkSpeed = Math.max(0.4, Math.min(2.5, P.atkSpeed));
  P.dmgTaken = Math.max(0, P.dmgTaken);
  P.procRate = Math.max(0, P.procRate);

  P.hp   = Math.min(P.hp, P.mhp);
  P.mana = Math.min(P.mana, P.mmana);

  // Apply active buffs
  if (P.buffs) {
    for (var bi = 0; bi < P.buffs.length; bi++) {
      var b = P.buffs[bi];
      if (b.stat === 'atk') P.atk += b.val;
      if (b.stat === 'def') P.def += b.val;
      if (b.stat === 'spd') P.spd += b.val;
    }
  }

  // ── Class-based critical hit profile ──
  var clsName = PCLS.name || '';
  P.critChance = 0.05 + (clsName === 'Assassin' ? 0.15 : clsName === 'Archer' ? 0.10 : 0);
  P.critMult = 2.0;
  if (P.buffs) {
    for (var bj = 0; bj < P.buffs.length; bj++) {
      if (P.buffs[bj].stat === 'crit') P.critChance += P.buffs[bj].val;
    }
  }

  // Calculate elemental resistances from equipment
  elemStats = { fireRes: 0, iceRes: 0, lightningRes: 0 };
  for (var ek in equip) {
    var eit = equip[ek];
    if (!eit) continue;
    if (eit.fireRes) elemStats.fireRes += eit.fireRes;
    if (eit.iceRes) elemStats.iceRes += eit.iceRes;
    if (eit.lightningRes) elemStats.lightningRes += eit.lightningRes;
  }

  // Apply set bonus
  var setBonus = getActiveSetBonus();
  if (setBonus) {
    var b = setBonus.set.bonus;
    if (b.atk) P.atk += b.atk;
    if (b.def) P.def += b.def;
    if (b.hpB) P.mhp += b.hpB;
    if (b.fireRes) elemStats.fireRes += b.fireRes;
    if (b.iceRes) elemStats.iceRes += b.iceRes;
    if (b.lightningRes) elemStats.lightningRes += b.lightningRes;
  }
}

function lvUp() {
  P.exp -= P.reqExp;
  P.lv++;
  // Recompute required EXP from level; clamp so it never explodes to Infinity.
  var nextReq = Math.floor(100 * Math.pow(1.5, P.lv - 1));
  P.reqExp = isFinite(nextReq) ? Math.min(5000000, nextReq) : 5000000;
  P.statPts += 5;
  recalc();
  P.hp = P.mhp;
  P.mana = P.mmana;

  // Level-up visual effect
  var r = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 2, 24),
    new THREE.MeshBasicMaterial({ color: 0xffff44, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
  );
  r.position.copy(P.go.position);
  r.position.y = 0.1;
  r.rotation.x = -Math.PI / 2;
  scene.add(r);
  setTimeout(function() { scene.remove(r); }, 800);
  updateHUD();
  autoSave();
}

// ── Game start / save / load ──

function startGame() {
  if (window._loadGame) { window._loadGame = false; loadSavedGame(); return; }
  if (!window.selectedClass) return;
  PCLS = CLASSES[window.selectedClass];
  newGameInit();
}
window.startGame = startGame;

// ── Helper: rebuild P.skills from skillSlots ──
function rebuildSkills() {
  P.skills = P.skillSlots.map(function(id) {
    var treeSkill = PCLS.skills.find(function(s) { return s.id === id; });
    return treeSkill ? { ...treeSkill } : { ...PCLS.skills[0] };
  });
  P.cds = P.skills.map(function() { return 0; });
  // Ultimate: auto-unlocked at its level, lives on its own button
  P.ultimateSkill = PCLS.skills.find(function(s) { return s.ultimate; }) || null;
  if (P.ultimateCd === undefined) P.ultimateCd = 0;
}

function newGameInit() {
  P.str = PCLS.str; P.dex = PCLS.dex; P.int = PCLS.int; P.hpStat = PCLS.hpStat;
  P.statPts = 0;
  // Start with first 3 skills equipped
  P.skillSlots = [0, 1, 2];
  rebuildSkills();
  P.lv = 1; P.exp = 0; P.reqExp = 100;
  P.dead = false;
  P.ultimateCd = 0;
  recalc();
  P.hp = P.mhp; P.mana = P.mmana;
  gold = 100; bankGold = 0; hpPotions = 0; mpPotions = 0; _hpPotHeal = 0; _mpPotMana = 0; _hpPotHealPct = 0; _mpPotManaPct = 0;
  loadouts = [null, null, null];
  for (var i = 0; i < 24; i++) inv[i] = null;
  for (var k in equip) equip[k] = null;
  doStart();
}

function loadSavedGame() {
  try {
    var raw = localStorage.getItem('arpg_save');
    if (!raw) { addLog('No save found.'); newGameInit(); return; }
    var s = JSON.parse(raw);
    var saveVer = s.ver || 1; // older saves (v1) still load; migrate below as needed
    if (!s.cls || !CLASSES[s.cls]) { addLog('Save corrupted.'); newGameInit(); return; }

    window.selectedClass = s.cls;
    PCLS = CLASSES[s.cls];

    P.hp = s.hp || PCLS.hp;     P.mhp = s.mhp || PCLS.mhp;
    P.mana = s.mana || PCLS.mana; P.mmana = s.mmana || PCLS.mmana;
    P.atk = s.atk || PCLS.atk;  P.def = s.def || PCLS.def; P.spd = s.spd || PCLS.spd;
    P.str = s.str || PCLS.str;  P.dex = s.dex || PCLS.dex; P.int = s.int || PCLS.int;
    P.hpStat = s.hpStat || PCLS.hpStat; P.statPts = s.statPts || 0;
    P.lv = s.lv || 1; P.exp = s.exp || 0;
    // Recompute required EXP from the loaded level (ignores any corrupted reqExp in old saves)
    P.reqExp = Math.floor(100 * Math.pow(1.5, P.lv - 1));
    if (!isFinite(P.reqExp)) P.reqExp = 5000000;

    // Restore skill slots
    P.skillSlots = s.skillSlots || [0, 1, 2];
    rebuildSkills();
    P.ultimateCd = s.ultimateCd || 0;

    gold = s.gold || 100; bankGold = s.bankGold || 0;
    hpPotions = s.hpPot || 0; mpPotions = s.mpPot || 0;
    _hpPotHeal = s.hpPotHeal || 0; _mpPotMana = s.mpPotMana || 0;
    _hpPotHealPct = s.hpPotHealPct || 0; _mpPotManaPct = s.mpPotManaPct || 0;
    botHPThreshold = s.botHPThreshold || 0.5;
    botMPThreshold = s.botMPThreshold || 0.5;
    botCanMove = s.botCanMove !== false;
    botMoveRadius = s.botMoveRadius || 12;
    autoPickup = s.autoPickup !== false;
    _dailyAbyss = s.dailyAbyss || 0;

    for (var i = 0; i < 24; i++) inv[i] = null;
    if (s.inv) for (var j = 0; j < Math.min(s.inv.length, 24); j++) inv[j] = s.inv[j] || null;
    for (var k in equip) equip[k] = (s.eqp && s.eqp[k]) ? { ...s.eqp[k] } : null;
    for (var j2 = 0; j2 < 24; j2++) if (inv[j2]) ensureUid(inv[j2]);
    for (var k2 in equip) if (equip[k2]) ensureUid(equip[k2]);
    loadouts = (s.loadouts && s.loadouts.length === 3) ? s.loadouts.map(function(l) {
      if (!l) return null;
      var o = {}, valid = true;
      for (var lk in l) {
        if (l[lk] === null || typeof l[lk] === 'number') o[lk] = l[lk];
        else { valid = false; break; }
      }
      return valid ? o : null;
    }) : [null, null, null];

    // Restore stash
    for (var si = 0; si < 24; si++) stash[si] = null;
    if (s.stash) for (var sj = 0; sj < Math.min(s.stash.length, 24); sj++) stash[sj] = s.stash[sj] || null;

    // Restore quests
    quests.active = s.qActive !== undefined ? s.qActive : null;
    quests.completed = s.qCompleted || [];
    quests.progress = s.qProgress || {};

    // Restore elemental stats
    elemStats = s.elemStats || { fireRes: 0, iceRes: 0, lightningRes: 0 };

    recalc();
    doStart();
    if (s.map && MAPS[s.map]) { buildMap(s.map); P.go.position.set(0, 0.05, s.map === 'town' ? 15 : -15); }
    if (typeof restoreCompanions === 'function') restoreCompanions(s.companions, s.party);
    if (typeof _playerListings !== 'undefined') _playerListings = s.auctionSell || [];
    addLog('Game loaded! 💾');
  } catch (e) {
    console.error(e);
    addLog('Save error. Starting fresh.');
    newGameInit();
  }
}

function saveGame() {
  var s = {
    ver: SAVE_VERSION,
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
        cls: c.cls, name: c.name, map: c.map, alive: c.alive,
        hp: c.hp, mhp: c.mhp, mana: c.mana, mmana: c.mmana,
        lv: c.lv, exp: c.exp,
        atk: c.atk, def: c.def, spd: c.spd,
        str: c.str, dex: c.dex, int: c.int, hpStat: c.hpStat,
        skillIds: (c.skills || []).map(function(s) { return s.id; }),
        equip: c.equip,
        stash: c.stash,
        buffs: c.buffs,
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
  localStorage.setItem('arpg_save', JSON.stringify(s));
  addLog('💾 Game saved!');
}

function autoSave() {
  try { saveGame(); } catch (e) {}
}

function doStart() {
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

function playerDied() {
  if (P.dead) return; // already dead
  P.dead = true;
  P.hp = 1; P.mana = 0;
  var lost = Math.floor(P.reqExp * 0.1);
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
  mobs.forEach(function(m) { if (m.alive) m.state = 'patrol'; });
}
