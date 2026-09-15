// ========================================
// AI PLAYERS — independent hunters, level up, equip gear, party system
// ========================================

const MAX_COMPANIONS = 25;
let companions = [];
let partyMembers = [];

function getLevelMap(lv) {
  if (lv <= 10) return 'forest';
  if (lv <= 20) return 'dungeon';
  if (lv <= 30) return 'ice_cavern';
  if (lv <= 40) return 'volcano';
  if (lv <= 49) return 'eslant';
  return 'chaos';
}

// Return a random position AWAY from mob slots
function aiSpawnPos(mapKey) {
  var mp = MAPS[mapKey];
  if (!mp || !mp.slots) return [0, 0, 0];
  for (var attempt = 0; attempt < 20; attempt++) {
    var rx = (Math.random() - 0.5) * 70;
    var rz = (Math.random() - 0.5) * 70;
    var far = true;
    for (var s = 0; s < mp.slots.length; s++) {
      var sp = mp.slots[s].p;
      if (Math.abs(rx - sp[0]) < 12 && Math.abs(rz - sp[2]) < 12) { far = false; break; }
    }
    if (far) return [rx, 0, rz];
  }
  return [mp.slots[0].p[0] + 15, 0, mp.slots[0].p[2] + 15];
}

// ── Spawn AI player ──
function spawnCompanion(cls, pos, map) {
  if (companions.length >= MAX_COMPANIONS) return;
  var cd = CLASSES[cls];
  if (!cd) return;

  var go = mkCompanion(cd);
  go.position.set(pos[0], 0.05, pos[2]);
  go.userData._baseY = go.position.y;
  scene.add(go);
  playAnim(go, 'spawn', { dur: 0.6 });

  var names = ['Aric','Lyra','Thorn','Kael','Sera','Durn','Mira','Vex','Nyla','Gorn','Zara','Fenris','Rook','Ivy','Bram','Cassia','Draven','Elara','Flint','Gwen'];
  var name = names[Math.floor(Math.random() * names.length)];

  var lv = Math.max(1, P.lv - 3 + Math.floor(Math.random() * 7));
  var useMap = getLevelMap(lv);

  // Assassin companions unlock Sprint (lv 3) as an extra skill
  var compSkills = cd.skills.slice(0, 3);
  // Unlock buff skills as the AI levels up (so they can self-buff)
  for (var si = 0; si < cd.skills.length; si++) {
    var sk = cd.skills[si];
    if (sk.ultimate || sk.id === 7) continue;
    if (sk.buffs && lv >= sk.lvlReq && compSkills.indexOf(sk) < 0) compSkills.push(sk);
  }
  if (cls === 'assassin' && lv >= 3) {
    var sprintSkill = cd.skills.find(function(s) { return s.id === 7; });
    if (sprintSkill) compSkills.push(sprintSkill);
  }

  var c = {
    go: go, cls: cls, cd: cd, name: name, map: map || useMap, alive: true,
    hp: cd.mhp, mhp: cd.mhp, mana: cd.mmana, mmana: cd.mmana,
    lv: lv,
    exp: 0,
    atk: cd.atk, def: cd.def, spd: cd.spd,
    str: cd.str, dex: cd.dex, int: cd.int, hpStat: cd.hpStat,
    skills: compSkills, cds: compSkills.map(function() { return 0; }),
    equip: { helmet:null,gauntlet:null,pauldron:null,boots:null,gloves:null,weapon1:null,weapon2:null,ring1:null,ring2:null,earring1:null,earring2:null,pendant:null,belt:null },
    state: 'patrol', target: null,
    spawn: pos,
    _atTimer: 0,
    wanderPt: pos.slice(),
    wanderTimer: 1 + Math.random() * 3,
    mapChangeTimer: 20 + Math.random() * 40,
    gold: Math.floor(Math.random() * 80) + 20,
    hpPotions: Math.floor(Math.random() * 3),
    mpPotions: Math.floor(Math.random() * 2),
    _potionCD: 0,
    _sprintTimer: 0,
    buffs: [],
    _shopTimer: 60 + Math.random() * 120,
    _nextMap: null, _nextMapTimer: 0,
    stash: [],
    scrolls: 0,
    _upgTimer: 20 + Math.random() * 30,
    _memory: { mobKills:{}, mobDeaths:{}, skillUses:{}, mapXP:{}, safeHP:{}, lastMobHit:null, lastMobDmg:0 }
  };

  for (var i = 2; i <= c.lv; i++) {
    c.str++; c.dex++; c.int++; c.hpStat++;
  }
  // Starter gear
  var starterWeapons = ITEMS.filter(function(it) { return it.t === 'weapon' && (it.cls === cls || it.cls === 'all') && it.tier === 'c' && (it.reqLv || 1) <= c.lv; });
  var starterArmor = ITEMS.filter(function(it) { return ['armor','helmet','gloves','boots'].includes(it.t) && it.tier === 'c' && (it.reqLv || 1) <= c.lv; });
  if (starterWeapons.length > 0) { c.equip.weapon1 = { ...starterWeapons[Math.floor(Math.random() * starterWeapons.length)], upg: 0 }; }
  if (starterArmor.length > 0 && Math.random() < 0.7) { var arm = starterArmor[Math.floor(Math.random() * starterArmor.length)]; var sm = { armor:'gauntlet', helmet:'helmet', gloves:'gloves', boots:'boots' }; c.equip[sm[arm.t] || arm.t] = { ...arm, upg: 0 }; }
  // Seed a couple of unwanted items for the auction house
  var seedPool = ITEMS.filter(function(i) { return ['weapon','armor','helmet','gloves','boots','shield','ring','earring','pendant','belt','gauntlet','pauldron'].indexOf(i.t) >= 0 && i.tier !== 'u'; });
  var seedCount = 1 + Math.floor(Math.random() * 2);
  for (var ssi = 0; ssi < seedCount && seedPool.length; ssi++) {
    c.stash.push({ ...seedPool[Math.floor(Math.random() * seedPool.length)], upg: 0 });
  }
  companionRecalc(c);
  c.hp = c.mhp; c.mana = c.mmana;
  applyGearVisuals(c.go, c.equip, cd.color);

  companions.push(c);
  return c;
}

// Store an item in the AI's stash (becomes an auction house listing later)
function aiStashItem(c, it) {
  if (!it) return;
  c.stash = c.stash || [];
  for (var i = 0; i < c.stash.length; i++) {
    if (c.stash[i] && c.stash[i].id === it.id && (c.stash[i].upg || 0) === (it.upg || 0)) return; // duplicate
  }
  if (c.stash.length >= 200) c.stash.shift(); // drop oldest (25 companions × 200 = up to 5000 listings)
  c.stash.push({ ...it, upg: it.upg || 0 });
}

// ── AI equipment upgrading ──
// Companions slowly buy Blessed Scrolls with spare gold and upgrade their gear
// (worn pieces first, but also spare/stashed items that later reach the auction house).
function pickAIUpgradeTarget(c) {
  var equipped = [];
  var slots = ['weapon1','weapon2','helmet','gauntlet','pauldron','boots','gloves','ring1','ring2','earring1','earring2','pendant','belt'];
  for (var i = 0; i < slots.length; i++) {
    var it = c.equip[slots[i]];
    if (it && (it.upg || 0) < 8) equipped.push({ item: it, slot: slots[i] });
  }
  var stashed = [];
  for (var s = 0; s < c.stash.length; s++) {
    var st = c.stash[s];
    if (st && (st.upg || 0) < 8 && (typeof isAuctionGear !== 'function' || isAuctionGear(st))) stashed.push({ item: st, stashIdx: s });
  }
  // ~55% improve worn gear, ~45% upgrade a spare (spares are what reach the auction house)
  var useEquipped = equipped.length > 0 && (stashed.length === 0 || Math.random() < 0.55);
  if (useEquipped && equipped.length > 0) {
    var w = null;
    for (var wi = 0; wi < equipped.length; wi++) {
      if (equipped[wi].slot === 'weapon1' || equipped[wi].slot === 'weapon2') { w = equipped[wi]; break; }
    }
    return w || equipped[Math.floor(Math.random() * equipped.length)];
  }
  if (stashed.length > 0) return stashed[Math.floor(Math.random() * stashed.length)];
  if (equipped.length > 0) return equipped[Math.floor(Math.random() * equipped.length)];
  return null;
}

function aiTryUpgrade(c) {
  if (!c || c.alive === false) return;
  if (c.scrolls === undefined) c.scrolls = 0;
  // Save up spare gold and buy a Blessed Scroll when affordable
  if (c.scrolls < 5 && c.gold >= 200) { c.gold -= 200; c.scrolls++; }
  if (c.scrolls <= 0) return;

  var tgt = pickAIUpgradeTarget(c);
  if (!tgt) return;

  c.scrolls--;
  var rates = [1, 0.95, 0.85, 0.7, 0.55, 0.35, 0.2, 0.08];
  var lv = tgt.item.upg || 0;
  var rate = rates[Math.min(lv, rates.length - 1)];

  if (Math.random() < rate) {
    tgt.item.upg = lv + 1;
    if (c.map === P.map && (tgt.item.upg === 1 || tgt.item.upg === 4 || tgt.item.upg === 7)) {
      addLog(c.name + ' upgraded ' + tgt.item.n + ' → +' + tgt.item.upg + '!');
    }
  } else if (lv >= 4 && Math.random() < 0.5) {
    // Destruction — remove from equipment or stash
    if (tgt.slot) c.equip[tgt.slot] = null;
    else if (tgt.stashIdx !== undefined) c.stash.splice(tgt.stashIdx, 1);
  } else {
    tgt.item.upg = Math.max(0, lv - 1);
  }

  companionRecalc(c);
  c.hp = Math.min(c.hp, c.mhp);
  c.mana = Math.min(c.mana, c.mmana);
  if (tgt.slot && c.go && typeof applyGearVisuals === 'function') applyGearVisuals(c.go, c.equip, c.cd.color);
}

function companionRecalc(c) {
  var cd = c.cd;
  var sc = cd.statScale;
  var statMult = sc === 'str' ? c.str : sc === 'dex' ? c.dex : c.int;
  var weaponAtk = 0;
  if (c.equip.weapon1) {
    weaponAtk = getScaledStat(c.equip.weapon1, 'atk') * (1 + (c.equip.weapon1.upg || 0));
  }
  if (c.equip.weapon2 && c.equip.weapon2.t === 'weapon') {
    weaponAtk += getScaledStat(c.equip.weapon2, 'atk') * (1 + (c.equip.weapon2.upg || 0)) * 0.6;
  }
  c.atk = weaponAtk * (1 + statMult * 0.08) * (1 + (c.lv - 1) * 0.05) + cd.atk * 0.3;
  c.mhp = cd.mhp + c.hpStat * 10 + (c.lv - 1) * 15;
  c.mmana = cd.mmana + c.int * 3 + (c.lv - 1) * 6;
  c.def = cd.def + (c.lv - 1) * 1;
  c.spd = cd.spd + ((c._sprintTimer && c._sprintTimer > 0) ? 5 : 0);
  for (var k in c.equip) {
    var it = c.equip[k];
    if (!it || k === 'weapon1' || k === 'weapon2') continue;
    var um = 1 + (it.upg || 0);
    c.atk += getScaledStat(it, 'atk') * um;
    c.def += getScaledStat(it, 'def') * um;
    c.mhp += getScaledStat(it, 'hpB') * um;
    c.mmana += (it.mana || 0) * um;
  }
  // Combat modifiers (attack speed, damage taken)
  c.atkSpeed = 1.0; c.dmgTaken = 0;
  for (var mk in c.equip) {
    var mit = c.equip[mk];
    if (!mit) continue;
    c.atkSpeed += (mit.atkSpdB || 0);
    c.dmgTaken += (mit.dmgTakenB || 0);
  }
  c.atkSpeed = Math.max(0.4, Math.min(2.5, c.atkSpeed));
  c.dmgTaken = Math.max(0, c.dmgTaken);
  // Apply active self-buffs
  if (c.buffs) {
    for (var bi = 0; bi < c.buffs.length; bi++) {
      var b = c.buffs[bi];
      if (b.stat === 'atk') c.atk += b.val;
      if (b.stat === 'def') c.def += b.val;
      if (b.stat === 'spd') c.spd += b.val;
    }
  }
}

// ── Rebuild companions from a saved game ──
function restoreCompanions(savedList, savedParty) {
  companions = [];
  partyMembers = [];
  if (!savedList || !savedList.length) { updatePartyUI(); return; }
  for (var i = 0; i < savedList.length; i++) {
    var sc = savedList[i];
    var cd = CLASSES[sc.cls];
    if (!cd) continue;
    var pos = sc.pos && sc.pos.length >= 3 ? [sc.pos[0], sc.pos[1], sc.pos[2]] : aiSpawnPos(sc.map || 'forest');
    var go = mkCompanion(cd);
    go.position.set(pos[0], pos[1] || 0.05, pos[2]);
    go.userData._baseY = go.position.y;
    go.userData.barTxt.style.display = 'none';

    var c = {
      go: go, cls: sc.cls, cd: cd, name: sc.name || cd.name, map: sc.map || 'forest',
      alive: sc.alive !== false,
      hp: sc.hp || cd.mhp, mhp: sc.mhp || cd.mhp, mana: sc.mana || cd.mmana, mmana: sc.mmana || cd.mmana,
      lv: sc.lv || 1, exp: sc.exp || 0,
      atk: sc.atk || cd.atk, def: sc.def || cd.def, spd: sc.spd || cd.spd,
      str: sc.str || cd.str, dex: sc.dex || cd.dex, int: sc.int || cd.int, hpStat: sc.hpStat || cd.hpStat,
      skills: [], cds: [0, 0, 0],
      equip: sc.equip || { helmet:null,gauntlet:null,pauldron:null,boots:null,gloves:null,weapon1:null,weapon2:null,ring1:null,ring2:null,earring1:null,earring2:null,pendant:null,belt:null },
      state: 'patrol', target: null,
      spawn: [pos[0], 0, pos[2]],
      _atTimer: 0,
      wanderPt: [pos[0], 0, pos[2]],
      wanderTimer: 1 + Math.random() * 3,
      mapChangeTimer: 20 + Math.random() * 40,
      gold: sc.gold || 0,
      hpPotions: sc.hpPotions || 0,
      mpPotions: sc.mpPotions || 0,
      _potionCD: 0,
      _sprintTimer: 0,
      buffs: sc.buffs || [],
      _shopTimer: 60 + Math.random() * 120,
      _nextMap: null, _nextMapTimer: 0,
      stash: sc.stash || [],
      scrolls: sc.scrolls || 0,
      _upgTimer: 20 + Math.random() * 30,
      _memory: sc.memory || { mobKills:{}, mobDeaths:{}, skillUses:{}, mapXP:{}, safeHP:{}, lastMobHit:null, lastMobDmg:0 }
    };

    // Rebuild equipped skills from saved ids
    for (var si = 0; si < (sc.skillIds || []).length; si++) {
      var found = cd.skills.find(function(x) { return x.id === sc.skillIds[si]; });
      if (found) c.skills.push({ ...found });
    }
    if (c.skills.length === 0) c.skills = cd.skills.slice(0, 3);

    companionRecalc(c);
    c.hp = Math.min(c.hp, c.mhp);
    c.mana = Math.min(c.mana, c.mmana);
    if (c.alive === false || c.map === '_dead') { c.alive = true; c.map = getLevelMap(c.lv); }
    applyGearVisuals(c.go, c.equip, cd.color);
    companions.push(c);
  }
  // Restore party membership (indices match the saved order)
  if (savedParty && savedParty.length) {
    for (var pi = 0; pi < savedParty.length; pi++) {
      var pIdx = savedParty[pi];
      if (pIdx >= 0 && pIdx < companions.length && partyMembers.indexOf(pIdx) < 0) partyMembers.push(pIdx);
    }
  }
  updatePartyUI();
}

// ── Smart AI tick ──

// --- Adaptive AI Learning ---
function aiLearn(c, event, data) {
  var mem = c._memory;
  if (event === 'kill') {
    var mn = data.mobName || 'unknown';
    mem.mobKills[mn] = (mem.mobKills[mn] || 0) + 1;
    mem.mapXP[c.map] = mem.mapXP[c.map] || { xp: 0, time: 0 };
    mem.mapXP[c.map].xp += data.xp || 0;
    mem.mapXP[c.map].time += 1;
  } else if (event === 'death') {
    var dn = data.mobName || 'unknown';
    mem.mobDeaths[dn] = (mem.mobDeaths[dn] || 0) + 1;
    var diff = data.mobDiff || 1;
    mem.safeHP[diff] = Math.min(0.8, (mem.safeHP[diff] || 0.25) + 0.05);
  } else if (event === 'skill') {
    var sn = data.skillName || 'unknown';
    mem.skillUses[sn] = mem.skillUses[sn] || { uses: 0, totalDmg: 0, totalMana: 0 };
    mem.skillUses[sn].uses++;
    mem.skillUses[sn].totalDmg += data.dmg || 0;
    mem.skillUses[sn].totalMana += data.mana || 0;
  } else if (event === 'hit') {
    mem.lastMobHit = data.mobName;
    mem.lastMobDmg = data.dmg || 0;
  }
}
function aiBestSkill(c) {
  var mem = c._memory;
  var best = null, bestScore = -1;
  for (var si = 0; si < c.skills.length; si++) {
    var sk = c.skills[si];
    var mult = sk.dmgMult || 0;
    if (mult <= 0 || c.cds[si] > 0 || c.mana < sk.mana) continue;
    var history = mem.skillUses[sk.name];
    var score = history && history.uses > 2 ? (history.totalDmg / Math.max(1, history.totalMana)) : mult;
    if (sk.status) score *= 1.3;
    if (score > bestScore) { bestScore = score; best = { skill: sk, idx: si }; }
  }
  return best;
}
function aiSafeHP(c, mobDiff) { return c._memory.safeHP[mobDiff] || 0.25; }

// ── Background hunting for AI on other maps (so they keep leveling while off-screen) ──
function simulateAIHunt(c, dt) {
  if (c.alive === false || c.map === '_dead') return;
  var mp = MAPS[c.map];
  if (!mp || !mp.mobs || mp.mobs.length === 0) return; // town: nothing to hunt

  c._huntTimer = (c._huntTimer || 0) + dt;

  // Pick a representative mob for the map
  var mob = mp.mobs[Math.floor(Math.random() * mp.mobs.length)];
  var mobDiff = mob.diff || 1;
  var powerRatio = Math.max(0.4, c.lv / mobDiff);

  // Seconds between kills: faster when the AI outlevels the mobs
  var killInterval = Math.max(1.2, 7 / powerRatio);
  if (c._huntTimer >= killInterval) {
    c._huntTimer = 0;

    // Score a kill
    var xp = mob.exp || 15;
    c.exp += xp;
    c.gold += Math.floor(mobDiff * 3 + Math.random() * 6);
    aiLearn(c, 'kill', { mobName: mob.n, xp: xp, mobDiff: mobDiff });

    // Level up
    while (c.exp >= compReqExp(c)) {
      c.exp -= compReqExp(c);
      c.lv++;
      c.str++; c.dex++; c.int++; c.hpStat++;
      companionRecalc(c);
      c.hp = c.mhp; c.mana = c.mmana;
    }

    // Small chance to die (higher when fighting much stronger mobs)
    if (Math.random() < 0.004 * (1 / Math.max(0.5, powerRatio))) {
      aiDied(c);
      return;
    }

    // Move to a level-appropriate map now and then
    c._bgMapTimer = (c._bgMapTimer || 0) + killInterval;
    if (c._bgMapTimer > 90 + Math.random() * 90) {
      c._bgMapTimer = 0;
      var targetMap = getLevelMap(c.lv);
      if (targetMap !== c.map && MAPS[targetMap]) {
        c.map = targetMap;
        c.state = 'patrol';
        c.target = null;
        var sp = aiSpawnPos(targetMap);
        c.spawn = [sp[0], 0, sp[2]];
        c.go.position.set(sp[0], 0.05, sp[2]);
      }
    }
  }
}

// --- AI Auto-Party ---
var _aiPartyTimer = 0;
function tickAIParties(dt) {
  _aiPartyTimer -= dt;
  if (_aiPartyTimer > 0) return;
  _aiPartyTimer = 5;
  for (var i = 0; i < companions.length; i++) {
    var a = companions[i];
    if (!a.go || !a.alive || a.map !== P.map) continue;
    if (P.go && partyMembers.length < 8 && P.go.position.distanceTo(a.go.position) < 5) {
      var ci = companions.indexOf(a);
      if (partyMembers.indexOf(ci) < 0) {
        partyMembers.push(ci);
        addLog(a.name + ' joined your party!');
        updatePartyUI();
      }
    }
  }
}


function tickCompanions(dt) {
  if (!P.go) return;
  for (var i = 0; i < companions.length; i++) {
    var c = companions[i];
    if (!c.go) continue;

    // Sprint buff timer (assassins) — ticks even off-map so it always expires
    if (c._sprintTimer && c._sprintTimer > 0) {
      c._sprintTimer -= dt;
      if (c._sprintTimer <= 0) { c._sprintTimer = 0; companionRecalc(c); }
    }

    // Self-buff timers
    if (c.buffs && c.buffs.length > 0) {
      var buffChanged = false;
      for (var bbi = c.buffs.length - 1; bbi >= 0; bbi--) {
        c.buffs[bbi].timer -= dt;
        if (c.buffs[bbi].timer <= 0) { c.buffs.splice(bbi, 1); buffChanged = true; }
      }
      if (buffChanged) companionRecalc(c);
    }

    // ── Safety: dead AI or wrong-map AI must NEVER be in scene ──
    var shouldBeInScene = (c.alive && c.map === P.map);
    if (!shouldBeInScene) {
      if (c.go.parent) scene.remove(c.go);
      if (c.go.userData && c.go.userData.barTxt) c.go.userData.barTxt.style.display = 'none';
      // Off-map AI keep hunting in the background so they actually level up
      if (c.alive !== false) simulateAIHunt(c, dt);
      continue;
    }
    // Should be in scene but isn't — add it
    if (!c.go.parent) {
      scene.add(c.go);
      if (c.go.userData && c.go.userData.barTxt) c.go.userData.barTxt.style.display = 'block';
    }

    // ── Yellow name tag for party members ──
    if (c.go.userData && c.go.userData.barTxt) {
      var inParty = partyMembers.indexOf(i) >= 0;
      c.go.userData.barTxt.style.color = inParty ? '#ffdd44' : '#aaddff';
    }

    // Cooldowns
    for (var j = 0; j < c.cds.length; j++) {
      if (c.cds[j] > 0) c.cds[j] -= dt;
    }

    // Regen (much faster out of combat, like a resting player)
    var inCombat = (c.state === 'hunt' || c.state === 'attack');
    c.hp = Math.min(c.mhp, c.hp + (inCombat ? 1.5 : 10) * dt);
    c.mana = Math.min(c.mmana, c.mana + (inCombat ? 1.5 : 5) * dt);

    // ── Potion usage (separate HP/MP cooldowns) ──
    if (!c._hpPotCD) c._hpPotCD = 0;
    if (!c._mpPotCD) c._mpPotCD = 0;
    if (c._hpPotCD > 0) c._hpPotCD -= dt;
    if (c._mpPotCD > 0) c._mpPotCD -= dt;

    // Emergency heal when HP is critically low
    if (c.hp < c.mhp * 0.35 && c.hpPotions > 0 && c._hpPotCD <= 0) {
      c.hpPotions--;
      var healAmt = Math.floor(c.mhp * 0.35);
      c.hp = Math.min(c.mhp, c.hp + healAmt);
      c._hpPotCD = 8 + Math.random() * 4;
      companionSkillFX(c, { clr: 0x44ff44 }, c.go.position);
    }
    // Use MP potion when oom
    if (c.mana < c.mmana * 0.2 && c.mpPotions > 0 && c._mpPotCD <= 0) {
      c.mpPotions--;
      c.mana = Math.min(c.mmana, c.mana + 40);
      c._mpPotCD = 8 + Math.random() * 4;
    }

    // ── Auto-shop anywhere (every 40-80s if gold available) ──
    c._shopTimer -= dt;
    if (c._shopTimer <= 0 && c.gold >= 20) {
      c._shopTimer = 40 + Math.random() * 40;
      if (c.hpPotions < 5 && c.gold >= 30) { c.gold -= 30; c.hpPotions++; }
      if (c.mpPotions < 3 && c.gold >= 25) { c.gold -= 25; c.mpPotions++; }
      c.gold = Math.max(0, c.gold);
    }

    // ── Equipment upgrading: companions slowly enhance their gear ──
    if (c._upgTimer === undefined) c._upgTimer = 20 + Math.random() * 30;
    c._upgTimer -= dt;
    if (c._upgTimer <= 0) {
      c._upgTimer = 25 + Math.random() * 40;
      aiTryUpgrade(c);
    }

    // ── Map change: use portals instead of random teleport ──
    c.mapChangeTimer -= dt;
    // AI don't belong in town — nothing to hunt there, head back out quickly
    if (c.map === 'town') {
      if (c._townTimer === undefined) c._townTimer = 3 + Math.random() * 4;
      c._townTimer -= dt;
      if (c._townTimer <= 0) {
        c._townTimer = undefined;
        aiChangeMap(c);
      }
      continue;
    }
    if (c.mapChangeTimer <= 0) {
      c.mapChangeTimer = 60 + Math.random() * 60;
      aiUsePortal(c);
      continue;
    }

    // ── Smart target selection ──
    // Find the BEST target (not just nearest): prefer easy mobs
    var bestTarget = null, bestScore = 999999;
    for (var k = 0; k < mobs.length; k++) {
      var m = mobs[k];
      if (!m.alive || m._isDummy) continue;
      var dist = c.go.position.distanceTo(m.go.position);

      // Difficulty check: don't attack mobs much stronger than AI level
      var mobDiff = m.def.diff || 1;
      var aiPower = c.lv;
      if (mobDiff > aiPower + 3) continue; // way too strong, skip

      // Score: prefer closer + weaker mobs. HP matters too (weakened mobs are juicier)
      var hpRatio = m.hp / m.mhp;
      var score = dist * 0.5 + mobDiff * 3 + hpRatio * 5;
      if (score < bestScore) { bestScore = score; bestTarget = m; }
    }

    // ── Retreat check: low HP = run to spawn ──
    var hpPct = c.hp / c.mhp;
    if (hpPct < 0.25 && c.state !== 'retreat') {
      c.state = 'retreat';
      c.target = null;
      c._retreatTimer = 5 + Math.random() * 5;
    }

    if (c.state === 'retreat') {
      c._retreatTimer -= dt;
      // Move toward spawn point
      var sp = new THREE.Vector3(c.spawn[0], 0, c.spawn[2]);
      var rd = c.go.position.distanceTo(sp);
      if (rd > 0.5) {
        var rdir = sp.clone().sub(c.go.position).normalize();
        c.go.position.x += rdir.x * c.spd * 1.3 * dt;
        c.go.position.z += rdir.z * c.spd * 1.3 * dt;
        if (rdir.length() > 0.01) c.go.rotation.y = Math.atan2(rdir.x, rdir.z);
      }
      // Wait at spawn to regen
      if (hpPct > 0.5 || c._retreatTimer <= 0) {
        c.state = 'patrol';
        c.wanderTimer = 1;
      }
    }
    else if (c.state === 'patrol') {
      c.wanderTimer -= dt;
      if (c.wanderTimer <= 0) {
        c.wanderTimer = 2 + Math.random() * 4;
        c.wanderPt = [c.spawn[0] + (Math.random()-0.5)*16, 0, c.spawn[2] + (Math.random()-0.5)*16];
      }
      var wp = new THREE.Vector3(c.wanderPt[0], 0, c.wanderPt[2]);
      var wd = c.go.position.distanceTo(wp);
      if (wd > 0.5) {
        var wdir = wp.clone().sub(c.go.position).normalize();
        c.go.position.x += wdir.x * c.spd * 0.35 * dt;
        c.go.position.z += wdir.z * c.spd * 0.35 * dt;
        if (wdir.length() > 0.01) c.go.rotation.y = Math.atan2(wdir.x, wdir.z);
      }
      // Found a valid target? Hunt!
      if (bestTarget && hpPct > 0.35) {
        c.state = 'hunt'; c.target = bestTarget;
      }
    }
    else if (c.state === 'hunt') {
      // Lost target or it died
      if (!c.target || !c.target.alive) { c.state = 'patrol'; c.target = null; continue; }
      // Target got too far
      var td = c.go.position.distanceTo(c.target.go.position);
      if (td > 60) { c.state = 'patrol'; c.target = null; continue; }
      // Found a better target nearby?
      if (bestTarget && bestTarget !== c.target && bestScore < td * 0.5 + (c.target.def.diff||1)*3 + (c.target.hp/c.target.mhp)*5 - 2) {
        c.target = bestTarget;
      }
      // Close enough to attack
      if (td < 2.5) { c.state = 'attack'; c._atTimer = 0; }
      else {
        // Assassins sprint to close long gaps quickly
        var spIdx = -1;
        for (var spi = 0; spi < c.skills.length; spi++) { if (c.skills[spi].id === 7) { spIdx = spi; break; } }
        if (spIdx >= 0 && c.cds[spIdx] <= 0 && c.mana >= 15 && td > 6 && (!c._sprintTimer || c._sprintTimer <= 0)) {
          c.cds[spIdx] = 31;
          c.mana = Math.max(0, c.mana - 15);
          c._sprintTimer = 30;
          c.spd = c.cd.spd + 5;
          companionSkillFX(c, c.skills[spIdx], c.go.position);
        }
        var hd = c.target.go.position.clone().sub(c.go.position).normalize();
        c.go.position.x += hd.x * c.spd * dt;
        c.go.position.z += hd.z * c.spd * dt;
        if (hd.length() > 0.01) c.go.rotation.y = Math.atan2(hd.x, hd.z);
      }
    }
    else if (c.state === 'attack') {
      if (!c.target || !c.target.alive) { c.state = 'patrol'; c.target = null; continue; }
      var ad = c.go.position.distanceTo(c.target.go.position);
      if (ad > 5) { c.state = 'hunt'; continue; }

      // During combat, if HP drops critically low, retreat
      if (hpPct < 0.2) { c.state = 'retreat'; c._retreatTimer = 8; c.target = null; continue; }

      var adir = c.target.go.position.clone().sub(c.go.position);
      if (adir.length() > 0.01) c.go.rotation.y = Math.atan2(adir.x, adir.z);

      // ── Safe attack timer ──
      if (typeof c._atTimer !== 'number' || isNaN(c._atTimer)) c._atTimer = 0;
      c._atTimer -= dt;
      if (c._atTimer <= 0) {
        // Attack interval scales with the AI's attack speed
        c._atTimer = Math.max(0.35, (0.7 + Math.random() * 0.5) / (c.atkSpeed || 1));

        // Cap base damage at a reasonable value
        var dmg = Math.max(1, Math.min(c.atk * 1.2, c.atk * (0.7 + Math.random() * 0.3)));

        // Smart skill usage: pick the strongest damage skill off cooldown
        var bestSkill = null, bestMult = 0;
        for (var si = 0; si < c.skills.length; si++) {
          var sk = c.skills[si];
          var mult = sk.dmgMult || 0;
          if (mult > 0 && c.cds[si] <= 0 && c.mana >= sk.mana && mult > bestMult) {
            bestMult = mult;
            bestSkill = { skill: sk, idx: si };
          }
        }
        // Use skills aggressively (like a real player) with a cast wind-up
        if (bestSkill && Math.random() < 0.6 && c.hp / c.mhp > 0.35) {
          c.cds[bestSkill.idx] = bestSkill.skill.cd;
          c.mana = Math.max(0, c.mana - bestSkill.skill.mana);
          var skillDmg = Math.floor(c.atk * bestMult);
          aiLearn(c, 'skill', { skillName: bestSkill.skill.name, dmg: skillDmg, mana: bestSkill.skill.mana });
          // Wind-up cast animation, then fire the skill
          playAnim(c.go, 'cast', { clr: bestSkill.skill.clr, dur: 0.3 });
          (function(c, skill, dmgVal) {
            setTimeout(function() {
              if (!c.target || !c.target.alive || c.alive === false || c.map !== P.map) return;
              companionSkillFX(c, skill, c.target.go.position);
              aiDmgMob(c, c.target, dmgVal);
            }, 250);
          })(c, bestSkill.skill, skillDmg);
        }
        // Basic attack swing animation
        playAnim(c.go, 'attack', { dur: 0.25 });
        aiDmgMob(c, c.target, dmg);

        // Buff skills: cast if off cooldown and not already active
        var buffSkill = null, buffIdx = -1;
        for (var bsi = 0; bsi < c.skills.length; bsi++) {
          var bsk = c.skills[bsi];
          if (!bsk.buffs) continue;
          if (c.cds[bsi] > 0 || c.mana < bsk.mana) continue;
          var active = (c.buffs || []).some(function(b) { return b.name === bsk.name; });
          if (active) continue;
          buffSkill = bsk; buffIdx = bsi; break;
        }
        if (buffSkill) {
          c.cds[buffIdx] = buffSkill.cd;
          c.mana = Math.max(0, c.mana - buffSkill.mana);
          c.buffs = c.buffs || [];
          for (var bbi = 0; bbi < buffSkill.buffs.length; bbi++) {
            var bd = buffSkill.buffs[bbi];
            var bval = bd.val || 0;
            if (bd.pct) {
              if (bd.stat === 'atk') bval = Math.floor(c.atk * bd.pct);
              else if (bd.stat === 'def') bval = Math.floor(c.def * bd.pct);
              else if (bd.stat === 'crit') bval = bd.pct;
            }
            c.buffs.push({ name: buffSkill.name + (buffSkill.buffs.length > 1 ? ' ' + bd.stat : ''), icon: buffSkill.icon, stat: bd.stat, val: bval, dur: bd.dur || 20, timer: bd.dur || 20, clr: buffSkill.clr });
          }
          companionRecalc(c);
          playAnim(c.go, 'cast', { clr: buffSkill.clr, dur: 0.3 });
          companionSkillFX(c, buffSkill, c.go.position);
        }
      }
    }

    // HP bar update
    if (c.go.userData.bar) {
      c.go.userData.bar.scale.x = Math.max(0, c.hp / c.mhp);
      c.go.userData.bar.lookAt(camera.position);
    }
    if (c.go.userData.barTxt) {
      c.go.userData.barTxt.textContent = c.name + ' Lv.' + c.lv + ' ' + Math.ceil(c.hp) + '/' + c.mhp;
      var wp2 = c.go.position.clone(); wp2.y += 2.35; wp2.project(camera);
      c.go.userData.barTxt.style.left = ((wp2.x * 0.5 + 0.5) * window.innerWidth) + 'px';
      c.go.userData.barTxt.style.top  = ((-wp2.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      c.go.userData.barTxt.style.display = wp2.z > 1 ? 'none' : 'block';
    }

    // ── Priest: heal party members ──
    if (c.cls === 'priest' && partyMembers.indexOf(i) >= 0 && c.state !== 'retreat') {
      if (!c._healTimer) c._healTimer = 3;
      c._healTimer -= dt;
      if (c._healTimer <= 0 && c.mana >= 20) {
        // Find most damaged party member in range
        var healTarget = null, lowestHpPct = 0.7;
        // Check player first
        if (P.go) {
          var pDist = c.go.position.distanceTo(P.go.position);
          var pHpPct = P.hp / P.mhp;
          if (pDist < 10 && pHpPct < lowestHpPct) {
            lowestHpPct = pHpPct;
            healTarget = { isPlayer: true, go: P.go, hp: P.hp, mhp: P.mhp };
          }
        }
        // Check party AI
        for (var pi2 = 0; pi2 < partyMembers.length; pi2++) {
          var pm = companions[partyMembers[pi2]];
          if (!pm || !pm.go || pm === c || pm.alive === false) continue;
          var pmDist = c.go.position.distanceTo(pm.go.position);
          var pmHpPct = pm.hp / pm.mhp;
          if (pmDist < 10 && pmHpPct < lowestHpPct) {
            lowestHpPct = pmHpPct;
            healTarget = { isPlayer: false, companion: pm, go: pm.go, hp: pm.hp, mhp: pm.mhp };
          }
        }
        // Cast heal!
        if (healTarget) {
          c._healTimer = 6 + Math.random() * 4;
          var healAmt = Math.floor(c.atk * 0.8 + 15);
          c.mana -= 20;
          // Blue healing circle under target
          var hRing = new THREE.Mesh(
            new THREE.RingGeometry(0.3, 0.8, 24),
            new THREE.MeshBasicMaterial({ color: 0x4488ff, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
          );
          hRing.rotation.x = -Math.PI / 2;
          hRing.position.copy(healTarget.go.position);
          hRing.position.y = 0.06;
          scene.add(hRing);
          setTimeout(function() { scene.remove(hRing); }, 1200);
          // Apply heal
          if (healTarget.isPlayer) {
            P.hp = Math.min(P.mhp, P.hp + healAmt);
            dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2.5, 0)), -healAmt);
            updateHUD();
          } else {
            var tc = healTarget.companion;
            tc.hp = Math.min(tc.mhp, tc.hp + healAmt);
            dmgNum(tc.go.position.clone().add(new THREE.Vector3(0, 2.5, 0)), -healAmt);
          }
          addLog(c.name + ' healed ' + (healTarget.isPlayer ? 'you' : healTarget.companion.name) + ' for ' + healAmt + ' ❤️');
        } else {
          c._healTimer = 2; // check again sooner
        }
      }
    }
  }

  // ── Nuclear cleanup: absolutely remove any dead/off-map AI models ──
  for (var i2 = 0; i2 < companions.length; i2++) {
    var c2 = companions[i2];
    if (!c2.go || !c2.go.parent) continue;
    if (c2.alive === false || c2.map !== P.map) {
      scene.remove(c2.go);
      if (c2.go.userData && c2.go.userData.barTxt) c2.go.userData.barTxt.style.display = 'none';
    }
  }
}

// ── AI damages mob ──
function aiDmgMob(c, m, dmg) {
  if (!m.alive) return;
  var mobDef = m.def.def || 0;
  var finalDmg = Math.max(2, Math.floor(dmg - mobDef * 0.35));
  m.hp -= finalDmg;
  dmgNum(m.go.position.clone().add(new THREE.Vector3(0, 2, 0)), finalDmg);
  m.go.userData.bar.scale.x = Math.max(0, m.hp / m.mhp);
  if (m.go.userData.barTxt) {
    m.go.userData.barTxt.textContent = m.go.userData.defName + ' ' + Math.max(0, Math.ceil(m.hp)) + '/' + m.mhp;
  }
  playAnim(m.go, 'hit', { dur: 0.25 });
  if (m.hp <= 0) aiKillMob(c, m);
}

// ── AI kills mob ──
function aiKillMob(c, m) {
  m.alive = false;
  // ── Schedule independent respawn (~30s) for this mob's slot ──
  if (m._slotIdx >= 0) {
    if (!_slotRespawns[m._slotIdx]) _slotRespawns[m._slotIdx] = [];
    _slotRespawns[m._slotIdx].push({ timer: 30 });
  }
  playAnim(m.go, 'die', { dur: 0.5 });
  var mobXP = m.def.exp;
  var mobGold = Math.floor(Math.random() * 10) + 5 + (m.def.diff || 1) * 3;

  c.exp += mobXP;
  while (c.exp >= compReqExp(c)) {
    c.exp -= compReqExp(c);
    c.lv++;
    c.str++; c.dex++; c.int++; c.hpStat++;
    companionRecalc(c);
    c.hp = c.mhp; c.mana = c.mmana;
  }
  c.gold += mobGold;

  // ── Share XP & gold with player if in party and nearby ──
  var ci = companions.indexOf(c);
  if (partyMembers.indexOf(ci) >= 0 && P.go) {
    var dist = P.go.position.distanceTo(m.go.position);
    if (dist < 18) {
      var shareXP = Math.floor(mobXP * 0.4);
      var shareGold = Math.floor(mobGold * 0.4);
      P.exp += shareXP;
      gold += shareGold;
      addLog('🤝 Shared +' + shareXP + ' XP, +' + shareGold + 'g from ' + c.name);
      while (P.exp >= P.reqExp) lvUp();
      updateHUD();
    }
  }

  // AI loots gear — keeps what fits, stashes the rest for the auction house
  if (Math.random() < m.def.dc) {
    var diff = m.def.diff || 1;
    var tr = Math.random(), tier = 'c';
    if (diff >= 8) { tier = tr < 0.08 ? 'l' : tr < 0.35 ? 'e' : tr < 0.70 ? 'r' : 'c'; }
    else if (diff >= 5) { tier = tr < 0.05 ? 'l' : tr < 0.25 ? 'e' : tr < 0.60 ? 'r' : 'c'; }
    else if (diff >= 4) { tier = tr < 0.15 ? 'e' : tr < 0.50 ? 'r' : 'c'; }
    else if (diff >= 3) { tier = tr < 0.40 ? 'r' : 'c'; }
    else if (diff >= 2) { tier = tr < 0.50 ? 'r' : 'c'; }
    var gearPool = ITEMS.filter(function(it) {
      return ['weapon','armor','helmet','gloves','boots','acc','shield','ring','earring','pendant','belt','gauntlet','pauldron'].includes(it.t) && it.tier === tier;
    });
    if (gearPool.length > 0) {
      var drop = gearPool[Math.floor(Math.random() * gearPool.length)];
      var fits = (drop.cls === 'all' || drop.cls === c.cls);
      var eqSlot = (typeof auctionSlotFor === 'function') ? auctionSlotFor(c, drop) : null;
      var cur = eqSlot ? c.equip[eqSlot] : null;
      var dropScore = (getScaledStat(drop, 'atk') || 0) + (getScaledStat(drop, 'def') || 0);
      var curScore = cur ? ((getScaledStat(cur, 'atk') || 0) + (getScaledStat(cur, 'def') || 0)) : -1;
      if (fits && eqSlot && (!cur || dropScore > curScore)) {
        if (cur) aiStashItem(c, cur);
        c.equip[eqSlot] = { ...drop, upg: 0 };
        companionRecalc(c);
        applyGearVisuals(c.go, c.equip, c.cd.color);
        if (c.map === P.map) addLog(c.name + ' equipped ' + drop.n + '!');
      } else {
        aiStashItem(c, drop);
      }
    }
  }

  // Cleanup
  setTimeout(function() {
    if (m.go.userData.barTxt) m.go.userData.barTxt.remove();
    if (m.selRing) scene.remove(m.selRing);
    if (m.tgtMarker) scene.remove(m.tgtMarker);
    scene.remove(m.go);
    mobs = mobs.filter(function(x) { return x !== m; });
  }, 400);

  if (targetMob === m) { targetMob = null; targetUI.style.display = 'none'; }
}

// ── AI uses portal gates to change maps ──
function aiUsePortal(c) {
  if (c.alive === false) return;
  // Only change map if player is on same map (so we see the transition)
  if (c.map !== P.map) return;

  var mp = MAPS[c.map];
  if (!mp || !mp.portals) return;

  // Pick a random portal
  var portal = mp.portals[Math.floor(Math.random() * mp.portals.length)];
  // Pick a destination from the portal's dests list (AI hunt, never go to town)
  var dests = (portal.dests || (portal.tgt ? [portal.tgt] : [])).filter(function(d) { return d !== 'town'; });
  if (dests.length === 0) return;
  var newMap = dests[Math.floor(Math.random() * dests.length)];
  if (!MAPS[newMap]) return;

  // Walk to portal
  var pp = new THREE.Vector3(portal.p[0], 0, portal.p[2]);
  var dist = c.go.position.distanceTo(pp);
  if (dist > 1.5) {
    // Move toward portal quickly
    var d = pp.clone().sub(c.go.position).normalize();
    c.go.position.x += d.x * c.spd * 2 * 0.05; // one frame of fast movement
    c.go.position.z += d.z * c.spd * 2 * 0.05;
    c.mapChangeTimer = 0.1; // try again next frame
    return;
  }

  // Arrived at portal! Teleport
  var newMp = MAPS[newMap];
  var newPos = aiSpawnPos(newMap);

  // Remove from current scene
  if (c.go.parent) scene.remove(c.go);
  if (c.go.userData.barTxt) c.go.userData.barTxt.style.display = 'none';

  c.map = newMap;
  c.state = 'patrol';
  c.target = null;
  c.spawn = [newPos[0] + (Math.random()-0.5)*6, 0, newPos[2] + (Math.random()-0.5)*6];
  c.go.position.set(c.spawn[0], 0.05, c.spawn[2]);

  // Add to new scene if player is there
  if (newMap === P.map) {
    scene.add(c.go);
    if (c.go.userData.barTxt) c.go.userData.barTxt.style.display = 'block';
    addLog(c.name + ' arrived through ' + portal.n + ' portal');
  }
}

// ── Old random map change (used for respawn from town) ──
function aiChangeMap(c) {
  if (c.alive === false) return;
  // Prefer the level-appropriate hunting map; fall back to any hunting map
  var newMap = getLevelMap(c.lv);
  if (!newMap || newMap === c.map || !MAPS[newMap] || !MAPS[newMap].mobs) {
    var mapKeys = Object.keys(MAPS).filter(function(m) { return m !== c.map && MAPS[m].mobs; });
    if (mapKeys.length === 0) return;
    newMap = mapKeys[Math.floor(Math.random() * mapKeys.length)];
  }
  if (c.go.parent) scene.remove(c.go);
  if (c.go.userData.barTxt) c.go.userData.barTxt.style.display = 'none';
  c.map = newMap;
  c.state = 'patrol'; c.target = null;
  c._townTimer = undefined;
  var pos = aiSpawnPos(newMap);
  c.go.position.set(pos[0] + (Math.random()-0.5)*6, 0.05, pos[2] + (Math.random()-0.5)*6);
  c.spawn = [c.go.position.x, 0, c.go.position.z];
  if (newMap === P.map) {
    scene.add(c.go);
    if (c.go.userData.barTxt) c.go.userData.barTxt.style.display = 'block';
    addLog(c.name + ' arrived in ' + MAPS[newMap].name);
  }
}

function companionSkillFX(c, s, targetPos) {
  var ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 1, 16),
    new THREE.MeshBasicMaterial({ color: s.clr || 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(targetPos); ring.position.y = 0.08;
  scene.add(ring);
  setTimeout(function() { scene.remove(ring); }, 600);
}

// ── Share XP & gold with party AI when player kills ──
function shareXP(amount, sourcePos) {
  for (var i = 0; i < companions.length; i++) {
    var c = companions[i];
    if (!c.go || c.map !== P.map || c.alive === false) continue;
    if (partyMembers.indexOf(i) < 0) continue;
    var dist = c.go.position.distanceTo(sourcePos);
    if (dist < 18) {
      var share = Math.floor(amount * 0.4);
      c.exp += share;
      // Also share some gold
      var goldShare = Math.floor(Math.random() * 5) + 2;
      c.gold += goldShare;
      while (c.exp >= compReqExp(c)) {
        c.exp -= compReqExp(c);
        c.lv++;
        c.str++; c.dex++; c.int++; c.hpStat++;
        companionRecalc(c);
        c.hp = c.mhp; c.mana = c.mmana;
      }
    }
  }
}

function compReqExp(c) {
  var req = Math.floor(80 * Math.pow(1.4, c.lv - 1));
  return isFinite(req) ? Math.min(5000000, req) : 5000000;
}

// ── AI death ──
function aiDied(c) {
  var wasOnMap = (c.map === P.map); // capture before changing map
  c.alive = false;
  c.map = '_dead'; // immediately prevent mobs from targeting
  c.hp = 0;
  // Remove from party
  var idx = companions.indexOf(c);
  var pi = partyMembers.indexOf(idx);
  if (pi >= 0) partyMembers.splice(pi, 1);
  updatePartyUI();
  // Clean up 3D model — destroy barTxt completely
  if (c.go.userData && c.go.userData.barTxt) {
    c.go.userData.barTxt.remove();
    c.go.userData.barTxt = null;
  }
  if (c.go.parent) scene.remove(c.go);
  // Death particles + log (only when the player can actually see them)
  if (wasOnMap) {
    for (var i = 0; i < 6; i++) {
      var p = new THREE.Mesh(new THREE.SphereGeometry(0.06), bmat(c.cd.color));
      p.position.copy(c.go.position);
      p.userData = { v: new THREE.Vector3((Math.random()-0.5)*2, Math.random()*3, (Math.random()-0.5)*2) };
      scene.add(p);
      setTimeout(function() { scene.remove(p); }, 500);
    }
    addLog('💀 ' + c.name + ' has fallen!');
  }

  // Respawn in level-appropriate map after delay
  setTimeout(function() {
    c.alive = true;
    c.hp = Math.floor(c.mhp * 0.5);
    c.mana = c.mmana;
    var targetMap = getLevelMap(c.lv);
    c.map = targetMap;
    c.state = 'patrol';
    c.target = null;
    var spawnPos = aiSpawnPos(targetMap);
    c.spawn = [spawnPos[0] + (Math.random()-0.5)*6, 0, spawnPos[2] + (Math.random()-0.5)*6];
    c.go.position.set(c.spawn[0], 0.05, c.spawn[2]);
    if (!c.go.userData.barTxt) {
      var txt = document.createElement('div');
      txt.style.cssText = 'position:fixed;z-index:11;pointer-events:none;background:rgba(0,0,0,0.7);color:#aaddff;font-size:7px;padding:0 3px;border-radius:3px;white-space:nowrap';
      document.body.appendChild(txt);
      c.go.userData.barTxt = txt;
    }
    addLog(c.name + ' respawned in ' + MAPS[targetMap].name);
    c._shopTimer = 2;
    c.mapChangeTimer = 20 + Math.random() * 40;
  }, 8000 + Math.random() * 4000);
}
function mkCompanion(cd) {
  var g = buildHero(cd, {});
  var bg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.12), new THREE.MeshBasicMaterial({ color: 0x333, side: THREE.DoubleSide }));
  bg.position.y = 2.6; g.add(bg);
  var fill = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.12), new THREE.MeshBasicMaterial({ color: 0x44aaff, side: THREE.DoubleSide }));
  fill.position.y = 2.6; fill.position.z = 0.01; g.add(fill);
  var txt = document.createElement('div');
  txt.style.cssText = 'position:fixed;z-index:11;pointer-events:none;background:rgba(0,0,0,0.7);color:#aaddff;font-size:7px;padding:0 3px;border-radius:3px;white-space:nowrap';
  document.body.appendChild(txt);
  g.userData = { bar: fill, barTxt: txt };
  return g;
}

// ── Party UI ──
function toggleParty(idx) {
  var pi = partyMembers.indexOf(idx);
  if (pi >= 0) {
    partyMembers.splice(pi, 1);
    addLog(companions[idx].name + ' left the party.');
  } else {
    if (partyMembers.length >= 8) { addLog('Party is full (max 8)!'); return; }
    partyMembers.push(idx);
    addLog(companions[idx].name + ' joined your party! 🤝');
  }
  updatePartyUI();
}

function updatePartyUI() {
  var el = document.getElementById('party-panel');
  if (!el) return;
  el.innerHTML = '';
  if (partyMembers.length === 0) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.innerHTML = '<div style="color:#4488ff;font-size:10px;font-weight:bold;margin-bottom:3px">🤝 Party (' + partyMembers.length + '/8)</div>';

  // Player (self) row
  var pHpPct = Math.max(0, Math.floor(P.hp / P.mhp * 100));
  var pHpColor = pHpPct > 60 ? '#44ff44' : pHpPct > 30 ? '#ffaa00' : '#ff4444';
  var pr = document.createElement('div');
  pr.style.cssText = 'color:#8fd8c8;font-size:9px;margin-bottom:3px';
  pr.innerHTML = '<span style="font-size:11px">' + (PCLS ? PCLS.icon : '🧑') + '</span> Lv.' + P.lv + ' ' + (PCLS ? PCLS.name : 'You') + ' <span style="color:#8fd8c8">(You)</span>' +
    '<div style="background:rgba(255,255,255,0.1);border-radius:3px;height:5px;margin-top:2px;overflow:hidden">' +
    '<div style="width:' + pHpPct + '%;height:100%;background:' + pHpColor + ';border-radius:3px"></div></div>' +
    '<span style="font-size:7px;color:' + pHpColor + '">❤️' + Math.ceil(P.hp) + '/' + P.mhp + '</span>';
  el.appendChild(pr);

  // AI members
  for (var i = 0; i < partyMembers.length; i++) {
    var c = companions[partyMembers[i]];
    if (!c) continue;
    var hpPct = Math.max(0, Math.floor(c.hp / c.mhp * 100));
    var hpColor = hpPct > 60 ? '#44ff44' : hpPct > 30 ? '#ffaa00' : '#ff4444';
    var d = document.createElement('div');
    d.style.cssText = 'color:#aaddff;font-size:9px;margin-bottom:3px';
    d.innerHTML = '<span style="font-size:11px">' + c.cd.icon + '</span> Lv.' + c.lv + ' ' + c.name +
      '<div style="background:rgba(255,255,255,0.1);border-radius:3px;height:5px;margin-top:2px;overflow:hidden">' +
      '<div style="width:' + hpPct + '%;height:100%;background:' + hpColor + ';border-radius:3px"></div></div>' +
      '<span style="font-size:7px;color:' + hpColor + '">❤️' + Math.ceil(c.hp) + '/' + c.mhp + '</span>';
    el.appendChild(d);
  }
  var db = document.createElement('button');
  db.textContent = 'Disband';
  db.style.cssText = 'margin-top:4px;padding:2px 8px;font-size:8px;background:rgba(200,50,50,0.4);color:#f88;border:1px solid #c0392b;border-radius:4px;cursor:pointer;width:100%';
  db.addEventListener('click', function() { partyMembers = []; updatePartyUI(); addLog('Party disbanded.'); });
  el.appendChild(db);
}

// ── Show AI interaction window ──
function showAIWindow(idx) {
  var c = companions[idx];
  if (!c) return;
  var npcWin = $('npc-window'), title = $('npc-title'),
      desc = $('npc-desc'), actions = $('npc-actions');
  title.textContent = c.cd.icon + ' ' + c.name;
  $('npc-gold').textContent = 'Lv.' + c.lv + ' ' + c.cd.name + ' | ATK:' + Math.floor(c.atk) + ' DEF:' + Math.floor(c.def);
  desc.textContent = 'Hunting on: ' + (MAPS[c.map] ? MAPS[c.map].name : c.map);
  actions.innerHTML = '';

  var addBtn = function(txt, fn, keepOpen) {
    var b = document.createElement('button');
    b.textContent = txt;
    b.addEventListener('click', function() { fn(); if (!keepOpen) npcWin.style.display = 'none'; });
    actions.appendChild(b);
  };

  if (partyMembers.indexOf(idx) >= 0) {
    addBtn('❌ Remove from Party', function() { toggleParty(idx); }, true);
  } else {
    addBtn('🤝 Invite to Party', function() { toggleParty(idx); }, true);
  }
  addBtn('🎁 Give Item', function() { showGiveItemMenu(idx); }, true);
  npcWin.style.display = 'block';
}

// ── Give an item to a companion ──
function showGiveItemMenu(idx) {
  var c = companions[idx];
  if (!c) return;
  var npcWin = $('npc-window'), actions = $('npc-actions');
  actions.innerHTML = '<div style="color:#f0c040;font-size:11px;margin-bottom:6px">Give something to ' + c.name + '</div>';

  var addBtn = function(txt, fn) {
    var b = document.createElement('button');
    b.textContent = txt;
    b.addEventListener('click', function() { fn(); });
    actions.appendChild(b);
  };

  // Gold
  addBtn('💰 Give 25 gold', function() {
    if (gold >= 25) { gold -= 25; c.gold += 25; addLog('Gave 25g to ' + c.name + '.'); updInv(); updateHUD(); autoSave(); }
    else addLog('Not enough gold!');
  });
  // Potions
  if (hpPotions > 0) addBtn('🧪 Give 1 HP potion', function() {
    hpPotions--; c.hpPotions = (c.hpPotions || 0) + 1;
    addLog('Gave 1 HP potion to ' + c.name + '.'); updateHUD(); autoSave();
  });
  if (mpPotions > 0) addBtn('💧 Give 1 MP potion', function() {
    mpPotions--; c.mpPotions = (c.mpPotions || 0) + 1;
    addLog('Gave 1 MP potion to ' + c.name + '.'); updateHUD(); autoSave();
  });

  // Gear from player inventory
  var gearTypes = ['weapon','shield','helmet','gauntlet','pauldron','boots','gloves','ring','earring','pendant','belt','acc','armor'];
  var anyGear = false;
  for (var i = 0; i < 24; i++) {
    var it = inv[i];
    if (!it || !gearTypes.includes(it.t)) continue;
    if (it.cls !== 'all' && it.cls !== c.cls) continue;
    if (it.reqLv && c.lv < it.reqLv) continue;
    if (it.reqStat && (c[it.reqStat] || 0) < it.reqVal) continue;
    anyGear = true;
    (function(item, slot) {
      addBtn(item.icon + ' ' + item.n + (item.upg ? ' +' + item.upg : ''), function() {
        companionEquipItem(idx, slot, item);
      });
    })(it, i);
  }
  if (!anyGear) addBtn('(No compatible gear)', function() {});

  addBtn('← Back', function() { showAIWindow(idx); });
  npcWin.style.display = 'block';
}

function companionEquipItem(idx, invIdx, it) {
  var c = companions[idx];
  if (!c || !inv[invIdx]) return;
  var slotMap = { weapon:'weapon1', shield:'weapon2', helmet:'helmet', gauntlet:'gauntlet', pauldron:'pauldron',
                  boots:'boots', gloves:'gloves', ring:'ring1', earring:'earring1', pendant:'pendant', belt:'belt', armor:'gauntlet', acc:'ring2' };
  var slot = slotMap[it.t];
  if (!slot) { addLog('Cannot give that to ' + c.name + '.'); return; }
  if (slot === 'ring1' && c.equip.ring1) slot = 'ring2';
  if (slot === 'earring1' && c.equip.earring1) slot = 'earring2';
  var old = c.equip[slot] || null;
  c.equip[slot] = { ...it, upg: it.upg || 0 };
  inv[invIdx] = old;
  companionRecalc(c);
  c.hp = Math.min(c.hp, c.mhp);
  c.mana = Math.min(c.mana, c.mmana);
  applyGearVisuals(c.go, c.equip, c.cd.color);
  addLog(c.name + ' equipped ' + it.icon + ' ' + it.n + '.');
  updInv(); updateHUD(); autoSave();
  showGiveItemMenu(idx);
}
