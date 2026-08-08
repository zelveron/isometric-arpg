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
    var wUpg = Math.pow(1.1, equip.weapon1.upg || 0);
    weaponAtk = getScaledStat(equip.weapon1, 'atk') * wUpg;
  }
  // Second weapon (dual-wield or shield)
  if (equip.weapon2 && equip.weapon2.t === 'weapon') {
    var w2Upg = Math.pow(1.1, equip.weapon2.upg || 0);
    weaponAtk += getScaledStat(equip.weapon2, 'atk') * w2Upg * 0.6;
  }
  if (equip.weapon2 && equip.weapon2.t === 'shield') {
    var sUpg = Math.pow(1.1, equip.weapon2.upg || 0);
    P.def += getScaledStat(equip.weapon2, 'def') * sUpg;
  }
  // ATK calculated below after stat bonuses applied
  // (placeholder — actual calculation at end of function)

  // ── Defense, HP, Mana, Speed from class + stats + level ──
  P.mhp   = PCLS.mhp   + P.hpStat * 12 + (P.lv - 1) * 18;
  P.mmana = PCLS.mmana + P.int * 4     + (P.lv - 1) * 8;
  P.def   = PCLS.def   + (P.lv - 1) * 1;
  P.spd   = PCLS.spd   + P.dex * 0.1;

  // ── Apply weapon stat bonuses (strB/dexB/intB) to primary stats ──
  var bonusStr = 0, bonusDex = 0, bonusInt = 0;
  if (equip.weapon1) {
    var w1 = equip.weapon1;
    var w1m = Math.pow(1.1, w1.upg || 0);
    bonusStr += (w1.strB || 0) * w1m;
    bonusDex += (w1.dexB || 0) * w1m;
    bonusInt += (w1.intB || 0) * w1m;
  }
  if (equip.weapon2 && equip.weapon2.t === 'weapon') {
    var w2 = equip.weapon2;
    var w2m = Math.pow(1.1, w2.upg || 0);
    bonusStr += (w2.strB || 0) * w2m;
    bonusDex += (w2.dexB || 0) * w2m;
    bonusInt += (w2.intB || 0) * w2m;
  }
  var adjustedStr = P.str + Math.floor(bonusStr);
  var adjustedDex = P.dex + Math.floor(bonusDex);
  var adjustedInt = P.int + Math.floor(bonusInt);
  var adjustedMult = sc === 'str' ? adjustedStr : sc === 'dex' ? adjustedDex : adjustedInt;

  // ── Calculate weapon-based ATK ──
  P.atk = weaponAtk * (1 + adjustedMult * 0.10) * (1 + (P.lv - 1) * 0.06) + PCLS.atk * 0.3;

  // Also apply dexB to speed, intB to mana
  P.spd += bonusDex * 0.08;
  P.mmana += bonusInt * 4;

  // ── Non-weapon equipment bonuses (add ON TOP of weapon ATK) ──
  for (var k in equip) {
    var it = equip[k];
    if (!it || k === 'weapon1' || k === 'weapon2') continue;
    var um = Math.pow(1.1, it.upg || 0);
    P.atk   += getScaledStat(it, 'atk')  * um;
    P.def   += getScaledStat(it, 'def')  * um;
    P.mhp   += getScaledStat(it, 'hpB')  * um;
    P.mmana += (it.mana || 0)            * um;
    P.spd   += getScaledStat(it, 'spdB') * um;
  }

  P.hp   = Math.min(P.hp, P.mhp);
  P.mana = Math.min(P.mana, P.mmana);

  // Apply active buffs
  if (P.buffs) {
    for (var bi = 0; bi < P.buffs.length; bi++) {
      var b = P.buffs[bi];
      if (b.stat === 'atk') P.atk += b.val;
      if (b.stat === 'def') P.def += b.val;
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
    if (b.spdB) P.spd += b.spdB;
    if (b.fireRes) elemStats.fireRes += b.fireRes;
    if (b.iceRes) elemStats.iceRes += b.iceRes;
    if (b.lightningRes) elemStats.lightningRes += b.lightningRes;
  }
}

function lvUp() {
  P.exp -= P.reqExp;
  P.lv++;
  P.reqExp = Math.floor(100 * Math.pow(1.5, P.lv - 1));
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
}

function newGameInit() {
  P.str = PCLS.str; P.dex = PCLS.dex; P.int = PCLS.int; P.hpStat = PCLS.hpStat;
  P.statPts = 0;
  // Start with first 3 skills equipped
  P.skillSlots = [0, 1, 2];
  rebuildSkills();
  P.lv = 1; P.exp = 0; P.reqExp = 100;
  P.dead = false;
  recalc();
  P.hp = P.mhp; P.mana = P.mmana;
  gold = 100; bankGold = 0; hpPotions = 0; mpPotions = 0; _hpPotHeal = 0; _mpPotMana = 0;
  for (var i = 0; i < 24; i++) inv[i] = null;
  for (var k in equip) equip[k] = null;
  doStart();
}

function loadSavedGame() {
  try {
    var raw = localStorage.getItem('arpg_save');
    if (!raw) { addLog('No save found.'); newGameInit(); return; }
    var s = JSON.parse(raw);
    if (!s.cls || !CLASSES[s.cls]) { addLog('Save corrupted.'); newGameInit(); return; }

    window.selectedClass = s.cls;
    PCLS = CLASSES[s.cls];

    P.hp = s.hp || PCLS.hp;     P.mhp = s.mhp || PCLS.mhp;
    P.mana = s.mana || PCLS.mana; P.mmana = s.mmana || PCLS.mmana;
    P.atk = s.atk || PCLS.atk;  P.def = s.def || PCLS.def; P.spd = s.spd || PCLS.spd;
    P.str = s.str || PCLS.str;  P.dex = s.dex || PCLS.dex; P.int = s.int || PCLS.int;
    P.hpStat = s.hpStat || PCLS.hpStat; P.statPts = s.statPts || 0;
    P.lv = s.lv || 1; P.exp = s.exp || 0; P.reqExp = s.reqExp || 100;

    // Restore skill slots
    P.skillSlots = s.skillSlots || [0, 1, 2];
    rebuildSkills();

    gold = s.gold || 100; bankGold = s.bankGold || 0;
    hpPotions = s.hpPot || 0; mpPotions = s.mpPot || 0;
    _hpPotHeal = s.hpPotHeal || 0; _mpPotMana = s.mpPotMana || 0;

    for (var i = 0; i < 24; i++) inv[i] = null;
    if (s.inv) for (var j = 0; j < Math.min(s.inv.length, 24); j++) inv[j] = s.inv[j] || null;
    for (var k in equip) equip[k] = (s.eqp && s.eqp[k]) ? { ...s.eqp[k] } : null;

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
    addLog('Game loaded! 💾');
  } catch (e) {
    console.error(e);
    addLog('Save error. Starting fresh.');
    newGameInit();
  }
}

function saveGame() {
  var s = {
    cls: window.selectedClass,
    hp: P.hp, mhp: P.mhp, mana: P.mana, mmana: P.mmana,
    atk: P.atk, def: P.def, spd: P.spd,
    lv: P.lv, exp: P.exp, reqExp: P.reqExp,
    skillSlots: P.skillSlots,
    str: P.str, dex: P.dex, int: P.int, hpStat: P.hpStat, statPts: P.statPts,
    gold: gold, bankGold: bankGold, hpPot: hpPotions, mpPot: mpPotions,
    hpPotHeal: _hpPotHeal, mpPotMana: _mpPotMana,
    inv: inv.map(function(x) { return x ? { ...x } : null; }),
    stash: stash.map(function(x) { return x ? { ...x } : null; }),
    eqp: {},
    map: P.map,
    qActive: quests.active, qCompleted: quests.completed, qProgress: quests.progress,
    elemStats: elemStats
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
  $('death-exp').textContent = 'Lost ' + lost + ' EXP. Gold: ' + gold + 'g';
  $('death-recap').textContent = '💀 Killed by ' + _lastHitBy + ' (' + _lastHitDmg + ' damage)';
  $('death-popup').style.display = 'block';
  mobs.forEach(function(m) { if (m.alive) m.state = 'patrol'; });
}
