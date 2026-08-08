// ========================================
// COMBAT SYSTEM
// dmgNum:    floating damage number above target
// dmgMob:    apply damage to a mob, update HP bar, trigger death
// killMob:   handle mob death (EXP, loot drop, particles, cleanup)
// spawnLoot: create a 3D loot item on the ground
// basicAtk:  player basic attack on targeted mob
// castSkill: player skill usage (projectile / aoe / dash / melee / buff)
// getAim:    get aim direction (toward target or facing)
// plDist:    point-to-line-segment distance (for dash collision)
// applyStatus: apply a status effect to a mob
// getElemMult: get elemental damage multiplier based on mob weaknesses
// ========================================

// ── Status effect colors ──
var STATUS_COLORS = { poison: 0x44ff44, burn: 0xff6600, freeze: 0x44aaff, stun: 0xffff44 };

function dmgNum(pos, dmg, elem) {
  var d = document.createElement('div');
  var isHeal = dmg < 0;
  var absVal = Math.round(Math.abs(dmg));
  var clr = isHeal ? '#44ff44' : (elem === 'fire' ? '#ff6600' : elem === 'ice' ? '#44ccff' : elem === 'lightning' ? '#ffff44' : '#ff4444');
  d.textContent = (isHeal ? '+' : '') + absVal;
  d.style.cssText = 'position:fixed;color:' + clr + ';font-weight:bold;font-size:15px;pointer-events:none;z-index:30;transition:all 0.9s ease-out';
  var w = pos.clone().project(camera);
  d.style.left = ((w.x * 0.5 + 0.5) * window.innerWidth) + 'px';
  d.style.top  = ((-w.y * 0.5 + 0.5) * window.innerHeight) + 'px';
  document.body.appendChild(d);
  requestAnimationFrame(function() { d.style.transform = 'translateY(-35px)'; d.style.opacity = '0'; });
  setTimeout(function() { d.remove(); }, 1000);
}

function getElemMult(mob, elem) {
  if (!elem || elem === 'none') return 1.0;
  // Mobs have elemental weaknesses (additive with their biome)
  var mult = 1.0;
  // Fire mobs weak to ice, ice mobs weak to fire
  var n = (mob.def.n || '').toLowerCase();
  if (elem === 'ice' && (n.includes('fire') || n.includes('lava') || n.includes('magma') || n.includes('inferno'))) mult = 1.5;
  if (elem === 'fire' && n.includes('frost')) mult = 1.5;
  if (elem === 'lightning' && n.includes('golem')) mult = 1.3;
  return mult;
}

function applyStatus(mob, statusType, dur) {
  if (!mob.alive || mob._isBoss) return; // bosses immune to freeze/stun, resistant to dots
  mob._status = mob._status || [];
  // Remove existing same status
  mob._status = mob._status.filter(function(s) { return s.type !== statusType; });
  var d = dur || 3;
  if (mob._isBoss) d = d * 0.3; // bosses: shorter
  if (statusType === 'poison') mob._status.push({ type: 'poison', dmg: 3, timer: d, interval: 0.5, ticker: 0, clr: 0x44ff44 });
  else if (statusType === 'burn') mob._status.push({ type: 'burn', dmg: 5, timer: d, interval: 0.5, ticker: 0, clr: 0xff6600 });
  else if (statusType === 'freeze') { mob._status.push({ type: 'freeze', timer: d, clr: 0x44aaff }); mob._frozen = true; }
  else if (statusType === 'stun') { mob._status.push({ type: 'stun', timer: d, clr: 0xffff44 }); mob._stunned = true; }

  // Visual tint
  if (mob.go && mob.go.children && mob.go.children.length > 0) {
    for (var ci = 0; ci < mob.go.children.length; ci++) {
      var c = mob.go.children[ci];
      if (c.material && c.material.emissive) {
        c.material._origEmissive = c.material._origEmissive || c.material.emissive.getHex();
        c.material.emissive.set(STATUS_COLORS[statusType] || 0xffffff);
        c.material.emissiveIntensity = 0.5;
      }
    }
  }
}

// ── Apply debuff to player from mob hit ──
function applyPlayerDebuff(m) {
  P.debuffs = P.debuffs || [];
  var elem = m.def.element || '';
  var chance = 0.2 + ((m.def.diff || 1) - 1) * 0.1; // 20-50% based on difficulty
  if (Math.random() > chance) return;
  // Pick debuff based on mob element
  var type, dur = 3 + Math.random() * 2;
  if (elem === 'fire') type = 'burn';
  else if (elem === 'ice') type = 'freeze';
  else type = Math.random() < 0.5 ? 'poison' : 'burn';
  // Remove existing same type
  P.debuffs = P.debuffs.filter(function(d) { return d.type !== type; });
  if (type === 'poison') P.debuffs.push({ type:'poison', dmg:2+Math.floor(Math.random()*3), timer:dur, interval:1.0, ticker:1.0 });
  else if (type === 'burn') P.debuffs.push({ type:'burn', dmg:3+Math.floor(Math.random()*4), timer:dur, interval:1.0, ticker:1.0 });
  else if (type === 'freeze') P.debuffs.push({ type:'freeze', timer:dur });
  else if (type === 'stun') P.debuffs.push({ type:'stun', timer:dur });
  addLog('⚠ ' + m.def.n + ' ' + type + 's you!');
  updateStatusBar();
}

function dmgMob(m, dmg, elem) {
  if (!m.alive) return;
  // Training dummy: invincible, record DPS
  if (m._isDummy) {
    dmgNum(m.go.position.clone().add(new THREE.Vector3(0, 2, 0)), dmg, elem);
    recordDPSHit(dmg);
    return;
  }
  // Damage formula: base damage reduced by mob defense
  var mobDef = m.def.def || 0;
  var finalDmg = dmg > 0 ? Math.max(2, Math.round(dmg - mobDef * 0.3)) : dmg;
  var mult = getElemMult(m, elem);
  finalDmg = dmg > 0 ? Math.round(finalDmg * mult) : finalDmg;
  m.hp -= finalDmg;
  dmgNum(m.go.position.clone().add(new THREE.Vector3(0, 2, 0)), finalDmg, elem);
  addDmgDone(finalDmg + ' → ' + m.def.n);
  m.go.userData.bar.scale.x = Math.max(0, m.hp / m.mhp);
  if (m.go.userData.barTxt) {
    m.go.userData.barTxt.textContent = m.go.userData.defName + ' ' + Math.ceil(m.hp) + '/' + m.mhp;
  }
  // Hit animation: flash red
  playAnim(m.go, 'hit', { dur: 0.25 });
  // ── Aggro on hit: mob chases player ──
  if (!m._isDummy && m.state === 'patrol' && P.go) {
    m.state = 'chase';
    // Reset patrol timer so it doesn't immediately switch back
    m.pt = 3 + Math.random() * 3;
  }
  if (m.hp <= 0) killMob(m);
}

// ── Create arrow projectile mesh for Archer ──
function mkArrowProj(clr) {
  var g = new THREE.Group();
  // Shaft (cylinder along Z)
  var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), bmat(0x886644));
  shaft.rotation.x = Math.PI / 2; // rotate to point along Z
  g.add(shaft);
  // Tip (cone along Z)
  var tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 6), bmat(clr));
  tip.rotation.x = Math.PI / 2; tip.position.z = 0.35;
  g.add(tip);
  // Fletching
  var fletch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.02), bmat(0xdd4444));
  fletch.position.z = -0.22;
  g.add(fletch);
  g.userData = { _isArrow: true };
  return g;
}

function killMob(m) {
  if (m._isDummy) return; // dummy cannot die
  m.alive = false;
  // Death animation: shrink + fade
  playAnim(m.go, 'die', { dur: 0.5 });
  P.exp += m.def.exp;
  addLog('⭐ +' + m.def.exp + ' XP');
  while (P.exp >= P.reqExp) lvUp();

  // ── Quest progress ──
  questProgress(m.def.n);

  // ── Share XP with companions in party ──
  shareXP(m.def.exp, m.go.position);

  // ── Loot drop (scaled by mob difficulty) ──
  if (Math.random() < m.def.dc) {
    var diff = m.def.diff || 1;
    // Higher difficulty = better tier chances
    var tierChances = [
      { t:'c', min:0,    max:0.55 - diff*0.1 },  // common
      { t:'r', min:0.55, max:0.80 - diff*0.05 }, // rare
      { t:'e', min:0.80, max:0.93 - diff*0.02 }, // epic
      { t:'l', min:0.93, max:0.99 }               // legendary
    ];
    if (diff >= 4) tierChances.push({ t:'u', min:0.99, max:1.0 }); // unique for bosses
    var tr = Math.random();
    var tier = 'c';
    for (var ti = 0; ti < tierChances.length; ti++) {
      if (tr >= tierChances[ti].min && tr < tierChances[ti].max) { tier = tierChances[ti].t; break; }
    }

    // Boss: guaranteed unique from drop table
    if (m._isBoss && m.def.drops && Math.random() < 0.5) {
      var bossItem = ITEMS[m.def.drops[Math.floor(Math.random() * m.def.drops.length)]];
      if (bossItem) { spawnLoot(bossItem, m.go.position); }
    }

    // All items can drop for any class (can't equip wrong class, but can sell)
    var clsWeapons = ITEMS.filter(function(i) {
      return i.t === 'weapon' && i.tier === tier;
    });
    var armorPool = ITEMS.filter(function(i) {
      return ['helmet','gauntlet','pauldron','boots','gloves','shield','earring','pendant','belt','acc','ring'].includes(i.t) && i.tier === tier;
    });
    var pool = clsWeapons.concat(armorPool);
    var it = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : ITEMS[29];
    spawnLoot(it, m.go.position);
  }
  var goldDrop = Math.floor(Math.random() * 15) + 5 + (m.def.diff || 1) * 5;
  // Variant bonus
  if (m.def.n && m.def.n.startsWith('Golden')) goldDrop *= 3;
  if (m.def.n && m.def.n.startsWith('Albino')) goldDrop *= 2;
  gold += goldDrop;
  addLog('💰 +' + goldDrop + ' gold');

  // Boss killed
  if (m._isBoss) { bossAlive = false; bossTimer = 0; addLog('🏆 ' + m.def.n + ' defeated!'); }

  // ── Death particles ──
  for (var i = 0; i < 8; i++) {
    var p = new THREE.Mesh(new THREE.SphereGeometry(0.08), bmat(m.def.c));
    p.position.copy(m.go.position);
    p.userData = { v: new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 4, (Math.random() - 0.5) * 3) };
    scene.add(p);
    setTimeout(function() { scene.remove(p); }, 600);
  }

  // ── Cleanup ──
  setTimeout(function() {
    if (m.go.userData.barTxt) m.go.userData.barTxt.remove();
    if (m.selRing) scene.remove(m.selRing);
    scene.remove(m.go);
    mobs = mobs.filter(function(x) { return x !== m; });
  }, 400);

  // ── Set slot respawn cooldown based on mob difficulty ──
  if (m._slotIdx >= 0) {
    var diff = m.def.diff || 1;
    // Low diff (1): ~12s, High diff (4): ~28s
    var cdTime = 8 + diff * 5; // 13s for diff1, 18s for diff2, 23s for diff3, 28s for diff4
    if (!_slotCooldowns[m._slotIdx]) _slotCooldowns[m._slotIdx] = { timer: 0, max: 0 };
    _slotCooldowns[m._slotIdx].timer = cdTime;
    _slotCooldowns[m._slotIdx].max = cdTime;
  }

  if (targetMob === m) { targetMob = null; targetUI.style.display = 'none'; }
  updateHUD();
}

function spawnLoot(it, pos) {
  var tc = TIERS[it.tier] || TIERS.c;
  var c = itemColor(it);
  var go = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.35, 0.35),
    new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.3 })
  );
  go.position.set(pos.x, 0.5, pos.z);
  go.castShadow = true;
  scene.add(go);
  // Glow ring on ground
  var ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.45, 16),
    new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(pos.x, 0.02, pos.z);
  scene.add(ring);
  worldLoot.push({ go: go, it: it, sp: gameTime, ring: ring });
}

function basicAtk() {
  if (P.dead || P._stunned) return;
  if (P._frozen) { addLog('❄️ Frozen! Can\'t attack'); return; }
  if (!targetMob || !targetMob.go || !targetMob.alive) {
    targetMob = null; targetUI.style.display = 'none'; return;
  }

  // ── Ranged auto-attack for Mage & Priest ──
  var isRanged = (PCLS === CLASSES.mage || PCLS === CLASSES.priest || PCLS === CLASSES.archer);
  var atkRange = isRanged ? 10 : 3;
  var dist = P.go ? P.go.position.distanceTo(targetMob.go.position) : 999;

  if (dist > atkRange) {
    addLog(isRanged ? 'Out of range!' : 'Too far! Get closer.');
    return;
  }

  // Basic attack cooldown
  var now = performance.now() / 1000;
  if (P._lastBasicAtk && now - P._lastBasicAtk < 0.7) return;
  P._lastBasicAtk = now;

  var mobDef = targetMob.def.def || 0;
  var dmg = isRanged
    ? Math.max(2, Math.floor(P.atk * 0.65 - mobDef * 0.3))
    : Math.max(2, Math.floor(P.atk - mobDef * 0.4));

  if (PCLS === CLASSES.assassin && Math.random() < 0.3) dmg = Math.floor(dmg * 1.5);
  if (stealthBonus) { dmg = Math.floor(dmg * 2.5); breakStealth(); addLog('💀 Stealth strike! ' + dmg + ' damage'); }

  if (isRanged) {
    // Shoot projectile
    var dir = targetMob.go.position.clone().sub(P.go.position).normalize();
    if (dir.length() < 0.01) dir.set(0, 0, 1);
    var isArcher = PCLS === CLASSES.archer;
    var pclr = PCLS === CLASSES.mage ? 0x9944ff : (isArcher ? 0x66ff66 : 0xffdd44);
    var pg = isArcher ? mkArrowProj(pclr) : (function() {
      var g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), bmat(pclr)));
      return g;
    })();
    pg.position.copy(P.go.position).add(new THREE.Vector3(0, 1.2, 0));
    scene.add(pg);
    projectiles.push({ go: pg, dir: dir.clone(), dmg: dmg, spd: 12, sp: gameTime, elem: PCLS === CLASSES.priest ? 'lightning' : 'none', target: targetMob });
  } else {
    // Melee
    playAnim(P.go, 'attack', { dur: 0.25 });
    var trailClr = equip.weapon1 ? TIERS[equip.weapon1.tier].clr : 0xffffff;
    weaponTrail(P.go.position, targetMob.go.position, trailClr);
    dmgMob(targetMob, dmg);
  }

  if (!targetMob || !targetMob.alive) { targetMob = null; targetUI.style.display = 'none'; }
}

function castSkill(i) {
  if (P.dead || P._stunned) return;
  if (P._frozen) { addLog('❄️ Frozen! Can\'t cast'); return; }
  if (i < 0 || i >= P.skills.length) return;
  var s = P.skills[i];
  if (P.cds[i] > 0 || P.mana < s.mana) return;
  P.cds[i] = s.cd;
  P.mana -= s.mana;
  updateHUD();
  // Cast animation
  playAnim(P.go, 'cast', { clr: s.clr, dur: 0.5 });

  var pos = P.go.position.clone();
  var dir = getAim();
  var mult = s.dmgMult || 0;
  // Positive mult = damage, negative = healing, 0 = utility
  var rawDmg = mult !== 0 ? Math.floor(P.atk * Math.abs(mult)) : 0;
  var isHeal = mult < 0;

  if (s.type === 'projectile') {
    var pg;
    if (PCLS === CLASSES.archer) {
      pg = mkArrowProj(s.clr);
    } else {
      pg = new THREE.Group();
      pg.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), bmat(s.clr)));
    }
    pg.position.copy(pos).add(new THREE.Vector3(0, 1.2, 0));
    scene.add(pg);
    projectiles.push({ go: pg, dir: dir.clone(), dmg: isHeal ? 0 : rawDmg, spd: 14, sp: gameTime, elem: s.elem, status: s.status, target: targetMob });
  }
  else if (s.type === 'aoe') {
    var tp = pos.clone().add(dir.clone().multiplyScalar(4));
    tp.y = 0.1;
    var r = new THREE.Mesh(
      new THREE.RingGeometry(0.3, s.range, 24),
      new THREE.MeshBasicMaterial({ color: s.clr, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
    );
    r.rotation.x = -Math.PI / 2;
    r.position.copy(tp);
    scene.add(r);
    setTimeout(function() { scene.remove(r); }, 800);
    mobs.forEach(function(m) {
      if (!m.alive) return;
      if (new THREE.Vector2(m.go.position.x - tp.x, m.go.position.z - tp.z).length() <= s.range) {
        if (!isHeal && rawDmg > 0) { dmgMob(m, rawDmg, s.elem); if (s.status) applyStatus(m, s.status, 3); }
        else if (isHeal) { P.hp = Math.min(P.mhp, P.hp + rawDmg); addLog('Healed +' + rawDmg + '!'); }
      }
    });
  }
  else if (s.type === 'dash') {
    var end = pos.clone().add(dir.clone().multiplyScalar(s.range));
    end.y = 0.05;
    end.x = Math.max(-27, Math.min(27, end.x));
    end.z = Math.max(-27, Math.min(27, end.z));
    P.go.position.copy(end);
    mobs.forEach(function(m) {
      if (!m.alive) return;
      if (plDist(m.go.position, pos, end) < 2) {
        if (!isHeal && rawDmg > 0) dmgMob(m, rawDmg, s.elem);
      }
    });
    if (isHeal) { P.hp = Math.min(P.mhp, P.hp + rawDmg); addLog('Healed +' + rawDmg + '!'); }
  }
  else if (s.type === 'melee') {
    mobs.forEach(function(m) {
      if (!m.alive) return;
      if (P.go.position.distanceTo(m.go.position) <= s.range) { dmgMob(m, rawDmg, s.elem); if (s.status) applyStatus(m, s.status, 3); }
    });
  }
  else if (s.type === 'buff') {
    var dur = s.cd * 0.8;
    P.buffs = P.buffs || [];
    P.buffs = P.buffs.filter(function(b) { return b.name !== s.name; });
    if (isHeal && s.dmgMult < -1) {
      // Full heal (Resurrection)
      P.hp = P.mhp;
      dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2.5, 0)), -P.mhp);
      P.buffs.push({ name: s.name, icon: s.icon, stat: 'def', val: P.def * 0.5, dur: dur, timer: dur, clr: s.clr });
    } else if (isHeal) {
      P.hp = Math.min(P.mhp, P.hp + rawDmg);
      dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2.5, 0)), -rawDmg);
      P.buffs.push({ name: s.name, icon: s.icon, stat: 'def', val: P.def * 0.3, dur: dur, timer: dur, clr: s.clr });
    } else if (mult === 0) {
      // Pure buff — use ATK-based scaling
      if (s.name === 'Berserker Rage') {
        P.buffs.push({ name: s.name, icon: s.icon, stat: 'atk', val: Math.floor(P.atk * 0.5), dur: dur, timer: dur, clr: s.clr });
        addLog(s.icon + ' ATK boosted +' + Math.floor(P.atk * 0.5) + '!');
      } else {
        P.buffs.push({ name: s.name, icon: s.icon, stat: 'def', val: Math.floor(P.def * 0.5), dur: dur, timer: dur, clr: s.clr });
        addLog(s.icon + ' Shield +' + Math.floor(P.def * 0.5) + ' DEF!');
      }
    }
    recalc();
    // Visual: glow ring
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.2, 32),
      new THREE.MeshBasicMaterial({ color: s.clr, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.copy(P.go.position); ring.position.y = 0.08;
    scene.add(ring); setTimeout(function() { scene.remove(ring); }, 1500);
  }
  else if (s.type === 'stealth') {
    stealthed = true;
    stealthBonus = true;
    if (P.go) {
      P.go.children.forEach(function(ch) {
        if (ch.material && ch.material.opacity !== undefined && !ch.userData._gear && !(ch.userData._part)) {
          ch.material._origOpacity = ch.material.opacity !== undefined ? ch.material.opacity : 1;
          ch.material.transparent = true;
          ch.material.opacity = 0.2;
        }
      });
    }
    var smoke = new THREE.Mesh(
      new THREE.SphereGeometry(0.6, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0x444488, transparent: true, opacity: 0.5 })
    );
    smoke.position.copy(P.go.position); smoke.position.y += 1;
    scene.add(smoke);
    setTimeout(function() { scene.remove(smoke); }, 800);
    addLog('👻 Vanished! Next attack deals 2.5x damage.');
    setTimeout(function() { if (stealthed) breakStealth(); }, 8000);
  }
  updateHUD();
}

function getAim() {
  if (targetMob && targetMob.alive) {
    var d = targetMob.go.position.clone().sub(P.go.position);
    d.y = 0;
    if (d.length() > 0.1) return d.normalize();
  }
  return new THREE.Vector3(0, 0, 1).applyQuaternion(P.go.quaternion);
}

function plDist(p, a, b) {
  var ab = b.clone().sub(a);
  var ap = p.clone().sub(a);
  var t = Math.max(0, Math.min(1, ap.dot(ab) / ab.dot(ab)));
  return ap.distanceTo(ab.multiplyScalar(t));
}

// ── Weapon trail ──
function weaponTrail(from, to, clr) {
  var mid = from.clone().add(to).multiplyScalar(0.5);
  mid.y += 0.8;
  var arc = new THREE.Mesh(
    new THREE.TorusGeometry(0.25, 0.04, 6, 8, Math.PI),
    new THREE.MeshBasicMaterial({ color: clr, transparent: true, opacity: 0.7 })
  );
  arc.position.copy(mid);
  arc.lookAt(to);
  arc.rotateX(Math.PI / 2);
  scene.add(arc);
  setTimeout(function() { scene.remove(arc); }, 250);
}

// ── Break stealth ──
function breakStealth() {
  stealthed = false;
  stealthBonus = false;
  if (P.go) {
    P.go.children.forEach(function(ch) {
      if (ch.material && ch.material._origOpacity !== undefined) {
        ch.material.opacity = ch.material._origOpacity;
        ch.material.transparent = false;
      }
    });
  }
}

// ── Target nearest enemy ──
function targetNearest() {
  if (!P.go) return;
  var best = null, bestDist = 999;
  var facing = new THREE.Vector3(0, 0, 1).applyQuaternion(P.go.quaternion);
  for (var i = 0; i < mobs.length; i++) {
    var m = mobs[i];
    if (!m.alive) continue;
    var toMob = m.go.position.clone().sub(P.go.position);
    var dist = toMob.length();
    var dot = facing.dot(toMob.normalize());
    if (dist < bestDist && (dot > -0.3 || dist < 8)) {
      bestDist = dist; best = m;
    }
  }
  if (best) {
    if (targetMob && targetMob.selRing) { scene.remove(targetMob.selRing); targetMob.selRing = null; }
    targetMob = best;
    updateTargetUI();
  }
}

// ── Update target UI display ──
// ── Update target UI display ──

// ── DPS Tracker ──
var _dpsHits = 0, _dpsDmg = 0, _dpsTimer = 0, _dpsActive = false;

function startDPS() {
  if (_dpsActive) return; // already running
  _dpsHits = 0; _dpsDmg = 0; _dpsTimer = 3; _dpsActive = true;
}

function recordDPSHit(dmg) {
  if (!_dpsActive) return;
  _dpsHits++; _dpsDmg += dmg;
}

function tickDPS(dt) {
  if (!_dpsActive) return;
  // Stop if no longer targeting dummy
  if (!targetMob || !targetMob._isDummy) {
    _dpsActive = false;
    var el = document.getElementById('dps-display');
    if (el) el.style.display = 'none';
    return;
  }
  _dpsTimer -= dt;
  if (_dpsTimer <= 0) {
    var dps = _dpsHits > 0 ? (_dpsDmg / 3).toFixed(1) : 0;
    var el = document.getElementById('dps-display');
    if (el) { el.textContent = '🎯 DPS: ' + dps + ' (' + _dpsHits + ' hits/3s)'; el.style.display = 'block'; }
    _dpsHits = 0; _dpsDmg = 0; _dpsTimer = 3;
  }
}

function updateTargetUI() {
  if (targetMob && targetMob.alive) {
    targetUI.style.display = 'block';
    if (targetMob._isDummy) {
      targetUI.innerHTML = '🎯 Training Dummy';
      startDPS();
    } else {
      var html = targetMob.def.n + '<br><span style="color:#ff4444">❤️ ' + Math.ceil(targetMob.hp) + '/' + targetMob.mhp + '</span>';
      if (targetMob._status && targetMob._status.length > 0) {
        html += '<br>';
        for (var si = 0; si < targetMob._status.length; si++) {
          var st = targetMob._status[si];
          var icn = st.type === 'poison' ? '☠️' : st.type === 'burn' ? '🔥' : st.type === 'freeze' ? '❄️' : st.type === 'stun' ? '💫' : '⚡';
          html += icn + ' ' + st.type + ' ' + st.timer.toFixed(1) + 's ';
        }
      }
      targetUI.innerHTML = html;
    }
  } else {
    targetUI.style.display = 'none';
  }
}
