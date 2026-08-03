// ========================================
// COMBAT SYSTEM
// dmgNum:    floating damage number above target
// dmgMob:    apply damage to a mob, update HP bar, trigger death
// killMob:   handle mob death (EXP, loot drop, particles, cleanup)
// spawnLoot: create a 3D loot item on the ground
// basicAtk:  player basic attack on targeted mob
// castSkill: player skill usage (projectile / aoe / dash / melee)
// getAim:    get aim direction (toward target or facing)
// plDist:    point-to-line-segment distance (for dash collision)
// ========================================

function dmgNum(pos, dmg) {
  var d = document.createElement('div');
  var isHeal = dmg < 0;
  var absVal = Math.round(Math.abs(dmg));
  d.textContent = (isHeal ? '+' : '') + absVal;
  d.style.cssText = 'position:fixed;color:' + (isHeal ? '#44ff44' : '#ff4444') + ';font-weight:bold;font-size:15px;pointer-events:none;z-index:30;transition:all 0.9s ease-out';
  var w = pos.clone().project(camera);
  d.style.left = ((w.x * 0.5 + 0.5) * window.innerWidth) + 'px';
  d.style.top  = ((-w.y * 0.5 + 0.5) * window.innerHeight) + 'px';
  document.body.appendChild(d);
  requestAnimationFrame(function() { d.style.transform = 'translateY(-35px)'; d.style.opacity = '0'; });
  setTimeout(function() { d.remove(); }, 1000);
}

function dmgMob(m, dmg) {
  if (!m.alive) return;
  m.hp -= dmg;
  dmgNum(m.go.position.clone().add(new THREE.Vector3(0, 2, 0)), dmg);
  m.go.userData.bar.scale.x = Math.max(0, m.hp / m.mhp);
  if (m.go.userData.barTxt) {
    m.go.userData.barTxt.textContent = m.go.userData.defName + ' ' + Math.ceil(m.hp) + '/' + m.mhp;
  }
  // Hit animation: flash red
  playAnim(m.go, 'hit', { dur: 0.25 });
  if (m.hp <= 0) killMob(m);
}

function killMob(m) {
  m.alive = false;
  // Death animation: shrink + fade
  playAnim(m.go, 'die', { dur: 0.5 });
  P.exp += m.def.exp;
  while (P.exp >= P.reqExp) lvUp();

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

    var clsWeapons = ITEMS.filter(function(i) {
      return i.t === 'weapon' && (i.cls === window.selectedClass || i.cls === 'all') && i.tier === tier;
    });
    var armorPool = ITEMS.filter(function(i) {
      return ['armor', 'helmet', 'gloves', 'boots', 'acc', 'shield'].includes(i.t) && (i.cls === 'all' || i.cls === window.selectedClass) && i.tier === tier;
    });
    var pool = clsWeapons.concat(armorPool);
    var it = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : ITEMS[29];
    spawnLoot(it, m.go.position);
  }
  var goldDrop = Math.floor(Math.random() * 15) + 5 + (m.def.diff || 1) * 5;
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

  if (targetMob === m) { targetMob = null; targetUI.style.display = 'none'; }
  updateHUD();
}

function spawnLoot(it, pos) {
  var go = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.35, 0.35),
    new THREE.MeshStandardMaterial({ color: itemColor(it), emissive: itemColor(it), emissiveIntensity: 0.4 })
  );
  go.position.set(pos.x, 0.5, pos.z);
  go.castShadow = true;
  scene.add(go);
  worldLoot.push({ go: go, it: it, sp: gameTime });
}

function basicAtk() {
  if (!targetMob || !targetMob.go || !targetMob.alive) {
    targetMob = null; targetUI.style.display = 'none'; return;
  }
  if (!P.go || P.go.position.distanceTo(targetMob.go.position) > 3) {
    addLog('Too far! Get closer.'); return;
  }
  var dmg = P.atk + (PCLS === CLASSES.rogue && Math.random() < 0.3 ? P.atk * 0.5 : 0);
  // Player attack animation (flash only, no position lunge)
  playAnim(P.go, 'attack', { dur: 0.25 });
  dmgMob(targetMob, dmg);
  if (!targetMob || !targetMob.alive) { targetMob = null; targetUI.style.display = 'none'; }
}

function castSkill(i) {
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

  if (s.type === 'projectile') {
    var pg = new THREE.Group();
    pg.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), bmat(s.clr)));
    pg.position.copy(pos).add(new THREE.Vector3(0, 1.2, 0));
    scene.add(pg);
    projectiles.push({ go: pg, dir: dir.clone(), dmg: s.dmg + (s.dmg > 0 ? P.atk * 0.3 : 0), spd: 14, sp: gameTime });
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
        if (s.dmg > 0) dmgMob(m, s.dmg + P.atk * 0.4);
        else { P.hp = Math.min(P.mhp, P.hp - s.dmg); addLog('Healed!'); }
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
      if (plDist(m.go.position, pos, end) < 2) dmgMob(m, s.dmg > 0 ? s.dmg : s.dmg);
    });
    if (s.dmg < 0) { P.hp = Math.min(P.mhp, P.hp - s.dmg); addLog('Healed!'); }
  }
  else if (s.type === 'melee') {
    mobs.forEach(function(m) {
      if (!m.alive) return;
      if (P.go.position.distanceTo(m.go.position) <= s.range) dmgMob(m, s.dmg + P.atk * 0.5);
    });
  }
  else if (s.type === 'buff') {
    // Apply temporary buff
    var dur = s.cd * 0.8; // buff lasts 80% of cooldown
    P.buffs = P.buffs || [];
    // Remove existing buff of same name
    P.buffs = P.buffs.filter(function(b) { return b.name !== s.name; });
    if (s.dmg < 0) {
      // Healing buff (Resurrection, Blessing)
      P.hp = Math.min(P.mhp, P.hp - s.dmg);
      dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2.5, 0)), s.dmg);
      P.buffs.push({ name: s.name, icon: s.icon, stat: 'def', val: 20, dur: dur, timer: dur, clr: s.clr });
    } else if (s.dmg === 0) {
      // Pure buff (Arcane Shield, Divine Shield, Berserker Rage)
      if (s.name === 'Berserker Rage') {
        P.buffs.push({ name: s.name, icon: s.icon, stat: 'atk', val: P.atk * 0.5, dur: dur, timer: dur, clr: s.clr });
        addLog(s.icon + ' ATK boosted!');
      } else {
        P.buffs.push({ name: s.name, icon: s.icon, stat: 'def', val: P.def * 0.5, dur: dur, timer: dur, clr: s.clr });
        addLog(s.icon + ' Shield active!');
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
function updateTargetUI() {
  if (targetMob && targetMob.alive) {
    targetUI.style.display = 'block';
    targetUI.innerHTML = targetMob.def.n + '<br><span style="color:#ff4444">❤️ ' + Math.ceil(targetMob.hp) + '/' + targetMob.mhp + '</span>';
  } else {
    targetUI.style.display = 'none';
  }
}
