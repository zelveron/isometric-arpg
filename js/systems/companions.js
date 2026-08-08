// ========================================
// AI PLAYERS — independent hunters, level up, equip gear, party system
// ========================================

const MAX_COMPANIONS = 6;
let companions = [];
let partyMembers = [];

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

  var names = ['Aric','Lyra','Thorn','Kael','Sera','Durn','Mira','Vex','Nyla','Gorn'];
  var name = names[Math.floor(Math.random() * names.length)];

  var c = {
    go: go, cls: cls, cd: cd, name: name, map: map,
    hp: cd.mhp, mhp: cd.mhp, mana: cd.mmana, mmana: cd.mmana,
    lv: Math.max(1, P.lv - 2 + Math.floor(Math.random() * 4)),
    exp: 0,
    atk: cd.atk, def: cd.def, spd: cd.spd,
    str: cd.str, dex: cd.dex, int: cd.int, hpStat: cd.hpStat,
    skills: cd.skills.slice(0, 3), cds: [0, 0, 0],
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
    _shopTimer: 60 + Math.random() * 120 // visit shop every 1-3 min
  };

  for (var i = 2; i <= c.lv; i++) {
    c.str++; c.dex++; c.int++; c.hpStat++;
  }
  companionRecalc(c);
  c.hp = c.mhp; c.mana = c.mmana;
  applyGearVisuals(c.go, c.equip, cd.color);

  companions.push(c);
  return c;
}

function companionRecalc(c) {
  var cd = c.cd;
  var sc = cd.statScale;
  var statMult = sc === 'str' ? c.str : sc === 'dex' ? c.dex : c.int;
  var weaponAtk = 0;
  if (c.equip.weapon1) {
    weaponAtk = getScaledStat(c.equip.weapon1, 'atk') * Math.pow(1.1, c.equip.weapon1.upg || 0);
  }
  if (c.equip.weapon2 && c.equip.weapon2.t === 'weapon') {
    weaponAtk += getScaledStat(c.equip.weapon2, 'atk') * Math.pow(1.1, c.equip.weapon2.upg || 0) * 0.6;
  }
  c.atk = weaponAtk * (1 + statMult * 0.08) * (1 + (c.lv - 1) * 0.05) + cd.atk * 0.3;
  c.mhp = cd.mhp + c.hpStat * 10 + (c.lv - 1) * 15;
  c.mmana = cd.mmana + c.int * 3 + (c.lv - 1) * 6;
  c.def = cd.def + (c.lv - 1) * 1;
  c.spd = cd.spd + c.dex * 0.08;
  for (var k in c.equip) {
    var it = c.equip[k];
    if (!it || k === 'weapon1' || k === 'weapon2') continue;
    var um = Math.pow(1.1, it.upg || 0);
    c.atk += getScaledStat(it, 'atk') * um;
    c.def += getScaledStat(it, 'def') * um;
    c.mhp += getScaledStat(it, 'hpB') * um;
    c.mmana += (it.mana || 0) * um;
    c.spd += getScaledStat(it, 'spdB') * um;
  }
}

// ── Smart AI tick ──
function tickCompanions(dt) {
  if (!P.go) return;
  for (var i = 0; i < companions.length; i++) {
    var c = companions[i];
    if (!c.go) continue;

    // ── Safety: dead AI or wrong-map AI must NEVER be in scene ──
    var shouldBeInScene = (c.alive !== false && c.map === P.map);
    if (!shouldBeInScene) {
      if (c.go.parent) scene.remove(c.go);
      if (c.go.userData && c.go.userData.barTxt) c.go.userData.barTxt.style.display = 'none';
      continue;
    }
    // Should be in scene but isn't — add it
    if (!c.go.parent) {
      scene.add(c.go);
      if (c.go.userData && c.go.userData.barTxt) c.go.userData.barTxt.style.display = 'block';
    }

    // Cooldowns
    for (var j = 0; j < c.cds.length; j++) {
      if (c.cds[j] > 0) c.cds[j] -= dt;
    }

    // Regen
    c.hp = Math.min(c.mhp, c.hp + 1.5 * dt);
    c.mana = Math.min(c.mmana, c.mana + 1 * dt);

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

    // ── Map change: use portals instead of random teleport ──
    c.mapChangeTimer -= dt;
    if (c.mapChangeTimer <= 0 && c.map !== 'town') {
      c.mapChangeTimer = 20 + Math.random() * 40;
      aiUsePortal(c);
      continue;
    }

    // ── Smart target selection ──
    // Find the BEST target (not just nearest): prefer easy mobs
    var bestTarget = null, bestScore = 9999;
    for (var k = 0; k < mobs.length; k++) {
      var m = mobs[k];
      if (!m.alive) continue;
      var dist = c.go.position.distanceTo(m.go.position);
      if (dist > 16) continue; // too far

      // Difficulty check: don't attack mobs much stronger than AI level
      var mobDiff = m.def.diff || 1;
      var aiPower = c.lv;
      if (mobDiff > aiPower + 2) continue; // way too strong, skip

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
      if (td > 18) { c.state = 'patrol'; c.target = null; continue; }
      // Found a better target nearby?
      if (bestTarget && bestTarget !== c.target && bestScore < td * 0.5 + (c.target.def.diff||1)*3 + (c.target.hp/c.target.mhp)*5 - 2) {
        c.target = bestTarget;
      }
      // Close enough to attack
      if (td < 2.5) { c.state = 'attack'; c._atTimer = 0; }
      else {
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
        // Minimum 0.6s between attacks
        c._atTimer = Math.max(0.6, 0.7 + Math.random() * 0.5);

        // Cap base damage at a reasonable value
        var dmg = Math.max(1, Math.min(c.atk * 1.2, c.atk * (0.7 + Math.random() * 0.3)));

        // Smart skill usage: only use if cooldown is ready AND mana is sufficient
        var bestSkill = null, bestSkillDmg = -1;
        for (var si = 0; si < c.skills.length; si++) {
          var sk = c.skills[si];
          if (c.cds[si] <= 0 && c.mana >= sk.mana && sk.dmg > bestSkillDmg && sk.dmg > 0) {
            bestSkillDmg = sk.dmg;
            bestSkill = { skill: sk, idx: si };
          }
        }
        // Use skill less aggressively
        if (bestSkill && Math.random() < 0.25 && c.hp / c.mhp > 0.4) {
          c.cds[bestSkill.idx] = bestSkill.skill.cd;
          c.mana = Math.max(0, c.mana - bestSkill.skill.mana);
          dmg += bestSkill.skill.dmg;
          companionSkillFX(c, bestSkill.skill, c.target.go.position);
        }
        aiDmgMob(c, c.target, dmg);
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
    m.go.userData.barTxt.textContent = m.go.userData.defName + ' ' + Math.ceil(m.hp) + '/' + m.mhp;
  }
  playAnim(m.go, 'hit', { dur: 0.25 });
  if (m.hp <= 0) aiKillMob(c, m);
}

// ── AI kills mob ──
function aiKillMob(c, m) {
  m.alive = false;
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

  // AI loots gear
  if (Math.random() < m.def.dc) {
    var diff = m.def.diff || 1;
    var tierChances = [
      { t:'c', min:0, max:0.55-diff*0.1 },
      { t:'r', min:0.55, max:0.80-diff*0.05 },
      { t:'e', min:0.80, max:0.93-diff*0.02 },
      { t:'l', min:0.93, max:0.99 }
    ];
    if (diff >= 4) tierChances.push({ t:'u', min:0.99, max:1.0 });
    var tr = Math.random(), tier = 'c';
    for (var ti = 0; ti < tierChances.length; ti++) {
      if (tr >= tierChances[ti].min && tr < tierChances[ti].max) { tier = tierChances[ti].t; break; }
    }
    var gearPool = ITEMS.filter(function(it) {
      return ['weapon','armor','helmet','gloves','boots','acc','shield'].includes(it.t) &&
        (it.cls === 'all' || it.cls === c.cls) && it.tier === tier;
    });
    if (gearPool.length > 0) {
      var drop = gearPool[Math.floor(Math.random() * gearPool.length)];
      var slot = drop.t;
      var cur = c.equip[slot];
      var dropAtk = getScaledStat(drop, 'atk') || 0;
      var dropDef = getScaledStat(drop, 'def') || 0;
      var curAtk = cur ? (getScaledStat(cur, 'atk') || 0) : -1;
      var curDef = cur ? (getScaledStat(cur, 'def') || 0) : -1;
      if (!cur || (dropAtk + dropDef > curAtk + curDef)) {
        c.equip[slot] = { ...drop, upg: 0 };
        companionRecalc(c);
        applyGearVisuals(c.go, c.equip, c.cd.color);
        if (c.map === P.map) addLog(c.name + ' equipped ' + drop.n + '!');
      }
    }
  }

  // Cleanup
  setTimeout(function() {
    if (m.go.userData.barTxt) m.go.userData.barTxt.remove();
    if (m.selRing) scene.remove(m.selRing);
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
  if (!MAPS[portal.tgt]) return;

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
  var newMap = portal.tgt;
  var newMp = MAPS[newMap];
  var newPos = newMp.slots ? newMp.slots[0].p : [0, 0, 0];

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
  var mapKeys = Object.keys(MAPS).filter(function(m) { return m !== c.map && MAPS[m].mobs; });
  if (mapKeys.length === 0) return;
  var newMap = mapKeys[Math.floor(Math.random() * mapKeys.length)];
  if (c.go.parent) scene.remove(c.go);
  if (c.go.userData.barTxt) c.go.userData.barTxt.style.display = 'none';
  c.map = newMap;
  c.state = 'patrol'; c.target = null;
  if (newMap === P.map) {
    var mp = MAPS[newMap];
    var pos = mp.slots ? mp.slots[0].p : [0, 0, 0];
    c.go.position.set(pos[0] + (Math.random()-0.5)*6, 0.05, pos[2] + (Math.random()-0.5)*6);
    c.spawn = [c.go.position.x, 0, c.go.position.z];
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
  return Math.floor(80 * Math.pow(1.4, c.lv - 1));
}

// ── AI death ──
function aiDied(c) {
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
  // Death particles
  for (var i = 0; i < 6; i++) {
    var p = new THREE.Mesh(new THREE.SphereGeometry(0.06), bmat(c.cd.color));
    p.position.copy(c.go.position);
    p.userData = { v: new THREE.Vector3((Math.random()-0.5)*2, Math.random()*3, (Math.random()-0.5)*2) };
    scene.add(p);
    setTimeout(function() { scene.remove(p); }, 500);
  }
  addLog('💀 ' + c.name + ' has fallen!');

  // Respawn in town after delay
  setTimeout(function() {
    c.alive = true;
    c.hp = Math.floor(c.mhp * 0.5);
    c.mana = c.mmana;
    c.map = 'town';
    c.state = 'patrol';
    c.target = null;
    c.spawn = [(Math.random()-0.5)*8, 0, (Math.random()-0.5)*8];
    c.go.position.set(c.spawn[0], 0.05, c.spawn[2]);
    // Recreate HP label since it was destroyed on death
    if (!c.go.userData.barTxt) {
      var txt = document.createElement('div');
      txt.style.cssText = 'position:fixed;z-index:11;pointer-events:none;background:rgba(0,0,0,0.7);color:#aaddff;font-size:7px;padding:0 3px;border-radius:3px;white-space:nowrap';
      document.body.appendChild(txt);
      c.go.userData.barTxt = txt;
    }
    if (c.map === P.map) {
      scene.add(c.go);
      if (c.go.userData.barTxt) c.go.userData.barTxt.style.display = 'block';
    }
    addLog(c.name + ' respawned in Town');
    c._shopTimer = 2;
    c.mapChangeTimer = 8 + Math.random() * 12;
  }, 8000 + Math.random() * 4000);
}
function mkCompanion(cd) {
  var g = new THREE.Group();
  g.add((function() {
    var b = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.7, 4, 6), mat(cd.color));
    b.position.y = 0.7; b.castShadow = true; b.userData = { _part: 'body' }; return b;
  })());
  g.add((function() {
    var h = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 4), mat(cd.color));
    h.position.y = 1.55; h.userData = { _part: 'head' }; return h;
  })());
  var bg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.12), new THREE.MeshBasicMaterial({ color: 0x333, side: THREE.DoubleSide }));
  bg.position.y = 2.3; g.add(bg);
  var fill = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.12), new THREE.MeshBasicMaterial({ color: 0x44aaff, side: THREE.DoubleSide }));
  fill.position.y = 2.3; fill.position.z = 0.01; g.add(fill);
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
    if (partyMembers.length >= 4) { addLog('Party is full (max 4)!'); return; }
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
  el.innerHTML = '<div style="color:#4488ff;font-size:10px;font-weight:bold;margin-bottom:3px">🤝 Party (' + partyMembers.length + '/4)</div>';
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
  npcWin.style.display = 'block';
}
