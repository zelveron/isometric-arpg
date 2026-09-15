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

function dmgNum(pos, dmg, elem, isCrit) {
  var d = document.createElement('div');
  var isHeal = dmg < 0;
  var absVal = Math.round(Math.abs(dmg));
  var clr = isHeal ? '#44ff44' : (elem === 'fire' ? '#ff6600' : elem === 'ice' ? '#44ccff' : elem === 'lightning' ? '#ffff44' : isCrit ? '#ffaa00' : '#ff4444');
  d.textContent = (isHeal ? '+' : '') + absVal + (isCrit ? '!' : '');
  d.style.cssText = 'position:fixed;color:' + clr + ';font-weight:bold;font-size:' + (isCrit ? '24px' : '15px') +
    ';pointer-events:none;z-index:30;transition:all 0.9s ease-out;text-shadow:0 0 6px #000' +
    (isCrit ? ',0 0 12px #ffaa00' : '');
  var w = pos.clone().project(camera);
  d.style.left = ((w.x * 0.5 + 0.5) * window.innerWidth) + 'px';
  d.style.top  = ((-w.y * 0.5 + 0.5) * window.innerHeight) + 'px';
  document.body.appendChild(d);
  requestAnimationFrame(function() { d.style.transform = 'translateY(-' + (isCrit ? 50 : 35) + 'px) scale(' + (isCrit ? 1.4 : 1) + ')'; d.style.opacity = '0'; });
  setTimeout(function() { d.remove(); }, 1000);
}

// ── Screen shake (combat feel) ──
function addShake(amt) {
  if (typeof _shake === 'undefined') window._shake = 0;
  _shake = Math.max(_shake, amt);
}

// ── Hit-stop: brief freeze-frame on big impacts ──
function addHitStop(amt) {
  if (typeof _hitStop === 'undefined') return;
  _hitStop = Math.max(_hitStop, amt);
}

// ── Charge-up visual while a spell is being cast ──
function showCastCharge(pos, clr, dur) {
  if (typeof scene === 'undefined') return;
  var orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: clr || 0xffffff, transparent: true, opacity: 0.85 }));
  orb.position.copy(pos); orb.position.y += 1.4;
  scene.add(orb);
  var ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.35, 20), new THREE.MeshBasicMaterial({ color: clr || 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(pos); ring.position.y = 0.12;
  scene.add(ring);
  var t0 = performance.now();
  var total = Math.max(50, (dur || 0.3) * 1000);
  function pulse() {
    var el = performance.now() - t0;
    if (el >= total) { scene.remove(orb); scene.remove(ring); return; }
    var p = el / total;
    orb.scale.setScalar(1 + p * 1.6);
    orb.material.opacity = Math.max(0, 0.85 - p * 0.6);
    ring.scale.set(1 + p * 2.2, 1, 1 + p * 2.2);
    ring.material.opacity = Math.max(0, 0.7 - p * 0.6);
    requestAnimationFrame(pulse);
  }
  pulse();
}

// ── Combo popup (DOUBLE KILL! etc.) ──
function showComboPopup(text, clr) {
  var d = document.createElement('div');
  d.textContent = text;
  d.style.cssText = 'position:fixed;top:32%;left:50%;transform:translate(-50%,-50%);color:' + (clr || '#ffdd44') +
    ';font-weight:900;font-size:34px;pointer-events:none;z-index:60;text-shadow:0 0 10px #000,0 0 24px ' + (clr || '#ffdd44') + ';letter-spacing:2px;opacity:1';
  document.body.appendChild(d);
  requestAnimationFrame(function() {
    d.style.transition = 'all 1.0s ease-out';
    d.style.opacity = '0';
    d.style.transform = 'translate(-50%,-80%) scale(1.3)';
  });
  setTimeout(function() { d.remove(); }, 1100);
}

// ── Small floating "SUPER EFFECTIVE!" callout ──
function superEffectivePop(pos) {
  var d = document.createElement('div');
  d.textContent = '💥 SUPER!';
  d.style.cssText = 'position:fixed;color:#66ff99;font-weight:bold;font-size:13px;pointer-events:none;z-index:30;text-shadow:0 0 4px #000;opacity:1';
  var w = pos.project(camera);
  d.style.left = ((w.x * 0.5 + 0.5) * window.innerWidth) + 'px';
  d.style.top = ((-w.y * 0.5 + 0.5) * window.innerHeight - 22) + 'px';
  document.body.appendChild(d);
  requestAnimationFrame(function() { d.style.transition = 'all 0.7s ease-out'; d.style.opacity = '0'; d.style.transform = 'translateY(-28px)'; });
  setTimeout(function() { d.remove(); }, 800);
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
  // Dark / desert (Eslant) creatures are vulnerable to holy lightning
  if (elem === 'lightning' && (n.includes('eslant') || n.includes('dark') || n.includes('wraith') || n.includes('warlord') || n.includes('desert') || n.includes('overlord'))) mult = Math.max(mult, 1.4);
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
  else if (elem === 'dark') type = 'poison';
  else type = Math.random() < 0.5 ? 'poison' : 'burn';
  // Remove existing same type
  P.debuffs = P.debuffs.filter(function(d) { return d.type !== type; });
  if (type === 'poison') P.debuffs.push({ type:'poison', dmg:2+Math.floor(Math.random()*3), timer:dur, interval:1.0, ticker:1.0 });
  else if (type === 'burn') P.debuffs.push({ type:'burn', dmg:3+Math.floor(Math.random()*4), timer:dur, interval:1.0, ticker:1.0 });
  else if (type === 'freeze') P.debuffs.push({ type:'freeze', timer:dur });
  else if (type === 'stun') P.debuffs.push({ type:'stun', timer:dur });
  var verb = type === 'poison' ? 'poisons' : type === 'burn' ? 'burns' : type === 'freeze' ? 'freezes' : 'stuns';
  addLog('⚠ ' + m.def.n + ' ' + (elem === 'dark' ? 'curses' : verb) + ' you!');
  updateStatusBar();
}

function dmgMob(m, dmg, elem, opts) {
  if (!m.alive) return;
  opts = opts || {};
  // Training dummy: invincible, record DPS
  if (m._isDummy) {
    dmgNum(m.go.position.clone().add(new THREE.Vector3(0, 2, 0)), dmg, elem, opts.crit);
    recordDPSHit(dmg);
    return;
  }
  // Damage formula: base damage reduced by mob defense
  var mobDef = m.def.def || 0;
  var finalDmg = dmg > 0 ? Math.max(2, Math.round(dmg - mobDef * 0.3)) : dmg;
  var mult = getElemMult(m, elem);
  finalDmg = dmg > 0 ? Math.round(finalDmg * mult) : finalDmg;
  if (mult > 1.01) superEffectivePop(m.go.position.clone().add(new THREE.Vector3(0, 2.6, 0)));
  // ── Passive proc: Executioner (+40% vs low HP) ──
  if (dmg > 0) {
    for (var pk in equip) {
      var pit = equip[pk];
      if (pit && pit.proc === 'execute' && m.hp < m.mhp * 0.25) { finalDmg = Math.floor(finalDmg * 1.4); break; }
    }
  }
  m.hp -= finalDmg;
  dmgNum(m.go.position.clone().add(new THREE.Vector3(0, 2, 0)), finalDmg, elem, opts.crit);
  if (opts.crit) { addShake(0.18); addHitStop(0.06); }
  addDmgDone(finalDmg + ' → ' + m.def.n);
  m.go.userData.bar.scale.x = Math.max(0, m.hp / m.mhp);
  if (m.go.userData.barTxt) {
    m.go.userData.barTxt.textContent = m.go.userData.defName + ' ' + Math.max(0, Math.ceil(m.hp)) + '/' + m.mhp;
  }
  // Hit animation: flash red
  playAnim(m.go, 'hit', { dur: 0.25 });
  // ── Knockback (melee impact) ──
  if (opts.kb && !m._isBoss && !m._frozen) {
    var kbBound = (mapData && mapData.size) ? mapData.size / 2 - 5 : 44;
    m.go.position.x += opts.kb.dir.x * opts.kb.str;
    m.go.position.z += opts.kb.dir.z * opts.kb.str;
    m.go.position.x = Math.max(-kbBound, Math.min(kbBound, m.go.position.x));
    m.go.position.z = Math.max(-kbBound, Math.min(kbBound, m.go.position.z));
  }
  // ── Aggro on hit: mob chases player ──
  if (!m._isDummy && m.state === 'patrol' && P.go) {
    m.state = 'chase';
    // Reset patrol timer so it doesn't immediately switch back
    m.pt = 3 + Math.random() * 3;
  }
  // ── On-hit proc affixes (only for player-sourced hits) ──
  if (m.hp > 0 && opts.proc) triggerProcs(m, finalDmg);
  if (m.hp <= 0) killMob(m);
}

// ── On-hit proc system: roll equipped item procs and fire their effects ──
function triggerProcs(m, dmg) {
  if (!m.alive || typeof PROCS === 'undefined') return;
  var procs = [];
  for (var k in equip) {
    if (equip[k] && equip[k].proc && PROCS[equip[k].proc]) procs.push(equip[k]);
  }
  if (procs.length === 0) return;
  // Shuffle so multiple proc items are rolled fairly
  for (var i = procs.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = procs[i]; procs[i] = procs[j]; procs[j] = t;
  }
  var fired = 0;
  for (var s = 0; s < procs.length; s++) {
    var it = procs[s];
    var pr = PROCS[it.proc];
    if (!pr || pr.passive || !pr.effect) continue;
    if (fired >= 2) break; // cap procs per hit
    if (Math.random() <= (pr.chance || 0) * (P.procRate || 1)) {
      try { pr.effect(m, dmg); } catch (e) {}
      procPop(m.go.position.clone().add(new THREE.Vector3(0, 2.2, 0)), pr);
      fired++;
    }
  }
}

// ── Floating proc label ──
function procPop(pos, pr) {
  var d = document.createElement('div');
  d.textContent = (pr.icon || '') + ' ' + pr.n;
  d.style.cssText = 'position:fixed;color:#' + (pr.clr ? pr.clr.toString(16).padStart(6, '0') : 'ffaa44') +
    ';font-weight:bold;font-size:12px;pointer-events:none;z-index:30;text-shadow:0 0 4px #000;opacity:1';
  var w = pos.project(camera);
  d.style.left = ((w.x * 0.5 + 0.5) * window.innerWidth) + 'px';
  d.style.top = ((-w.y * 0.5 + 0.5) * window.innerHeight - 26) + 'px';
  document.body.appendChild(d);
  requestAnimationFrame(function() { d.style.transition = 'all 0.8s ease-out'; d.style.opacity = '0'; d.style.transform = 'translateY(-24px)'; });
  setTimeout(function() { d.remove(); }, 900);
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

// ── Create a distinct elemental spell projectile for Mage/Priest ──
function mkSpellProj(elem, clr) {
  var g = new THREE.Group();
  if (elem === 'fire') {
    // Fireball: orange shell + hot yellow core + embers
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), bmat(0xff5500)));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 4), bmat(0xffdd44)));
    for (var e = 0; e < 3; e++) {
      var ember = new THREE.Mesh(new THREE.SphereGeometry(0.05, 4, 3), bmat(0xff8800));
      ember.position.set((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4);
      g.add(ember);
    }
  } else if (elem === 'ice') {
    // Ice shard: cyan crystal + bright core
    g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.24), bmat(0x66ccff)));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), bmat(0xddf4ff)));
  } else if (elem === 'lightning') {
    // Lightning: bright yellow core + crossed bolts
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), bmat(0xffff55)));
    var bolt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.5), bmat(0xffffcc));
    g.add(bolt);
    var bolt2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.35), bmat(0xffffcc));
    bolt2.rotation.y = Math.PI / 4;
    g.add(bolt2);
  } else {
    // Arcane orb (default): purple sphere + halo ring
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), bmat(clr || 0x9944ff)));
    var halo = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 6, 14), bmat(0xddccff));
    halo.rotation.y = Math.PI / 2;
    g.add(halo);
  }
  g.userData = { _isSpell: true };
  return g;
}

function killMob(m) {
  if (m._isDummy) return; // dummy cannot die
  m.alive = false;
  _sessionKills++;
  // ── Combo / kill streak ──
  _combo++;
  _comboTimer = 3;
  updateComboUI();
  if (_combo === 2) showComboPopup('DOUBLE KILL!', '#44ff44');
  else if (_combo === 3) showComboPopup('TRIPLE KILL!', '#44aaff');
  else if (_combo === 4) showComboPopup('QUAD KILL!', '#aa44ff');
  else if (_combo === 5) showComboPopup('RAMPAGE!', '#ff8800');
  else if (_combo > 5 && _combo % 5 === 0) showComboPopup(_combo + ' KILL STREAK!', '#ff4444');
  // Death animation: shrink + fade
  playAnim(m.go, 'die', { dur: 0.5 });
  P.exp += m.def.exp;
  addLog('⭐ +' + m.def.exp + ' XP');
  while (P.exp >= P.reqExp) lvUp();

  // ── Quest progress ──
  questProgress(m.def.n);

  // ── Share XP with companions in party ──
  shareXP(m.def.exp, m.go.position);

  // ── Loot drop (tier scales with monster difficulty) ──
  if (Math.random() < m.def.dc) {
    var diff = m.def.diff || 1;
    var tier = 'c'; // default common

    if (m._isBoss) {
      // Boss chest: guaranteed unique + bonus gold
      var bossDrops = (m.def.drops || []).map(function(id) { return ITEMS[id]; }).filter(Boolean);
      spawnBossChest(m.go.position, 200 + (m.def.diff || 1) * 60, bossDrops);
      // Boss also drops a regular item: 40% legendary, 60% epic
      tier = Math.random() < 0.4 ? 'l' : 'e';
    } else {
      var r = Math.random();
      // Unique: bosses only. Higher-difficulty zones drop better tiers.
      if (diff >= 8) {
        if (r < 0.08) tier = 'l';
        else if (r < 0.35) tier = 'e';
        else if (r < 0.70) tier = 'r';
        else tier = 'c';
      } else if (diff >= 5) {
        if (r < 0.05) tier = 'l';
        else if (r < 0.22) tier = 'e';
        else if (r < 0.60) tier = 'r';
        else tier = 'c';
      } else if (diff >= 4) {
        if (r < 0.12) tier = 'e';
        else if (r < 0.50) tier = 'r';
        else tier = 'c';
      } else if (diff >= 3) {
        tier = r < 0.40 ? 'r' : 'c';
      } else if (diff >= 2) {
        tier = r < 0.50 ? 'r' : 'c';
      }
      // else stays 'c'
    }

    // Filter items by tier
    var clsWeapons = ITEMS.filter(function(i) {
      return i.t === 'weapon' && i.tier === tier;
    });
    var armorPool = ITEMS.filter(function(i) {
      return ['helmet','gauntlet','pauldron','boots','gloves','shield','earring','pendant','belt','acc','ring'].includes(i.t) && i.tier === tier;
    });
    var pool = clsWeapons.concat(armorPool);
    if (pool.length > 0) {
      var it = pool[Math.floor(Math.random() * pool.length)];
      spawnLoot(it, m.go.position);
    }
  }
  var goldDrop = Math.floor(Math.random() * 15) + 5 + (m.def.diff || 1) * 5;
  // Variant bonus
  if (m.def.n && m.def.n.startsWith('Golden')) goldDrop *= 3;
  if (m.def.n && m.def.n.startsWith('Albino')) goldDrop *= 2;
  gold += goldDrop;
  addLog('💰 +' + goldDrop + ' gold');

  // Boss killed
  if (m._isBoss) {
    bossAlive = false; bossTimer = 0; addLog('🏆 ' + m.def.n + ' defeated!');
    addShake(0.45); addHitStop(0.14);
  }

  // ── Death explosion (gibs) ──
  spawnExplosion(m.go.position, m.def.c, m._isBoss ? 24 : 10, m._isBoss ? 6 : 4);
  addHitStop(m._isBoss ? 0.1 : 0.03);

  // ── Cleanup ──
  setTimeout(function() {
    if (m.go.userData.barTxt) m.go.userData.barTxt.remove();
    if (m.selRing) scene.remove(m.selRing);
    if (m.tgtMarker) scene.remove(m.tgtMarker);
    scene.remove(m.go);
    mobs = mobs.filter(function(x) { return x !== m; });
  }, 400);

  // ── Schedule independent respawn (~30s) for this mob's slot ──
  if (m._slotIdx >= 0) {
    if (!_slotRespawns[m._slotIdx]) _slotRespawns[m._slotIdx] = [];
    _slotRespawns[m._slotIdx].push({ timer: 30 });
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
  // Rarity beam (vertical light pillar)
  var beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.24, 3.4, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.set(pos.x, 1.7, pos.z);
  scene.add(beam);
  worldLoot.push({ go: go, it: it, sp: gameTime, ring: ring, beam: beam, beamPhase: Math.random() * Math.PI * 2 });
}

// ── Boss chest: golden chest with a guaranteed high-tier reward + bonus gold ──
function spawnBossChest(pos, bonusGold, items) {
  var go = new THREE.Group();
  go.position.set(pos.x, 0, pos.z);
  var body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.55), new THREE.MeshStandardMaterial({ color: 0x7a5a1e, roughness: 0.35, emissive: 0x2a1a05, emissiveIntensity: 0.3 }));
  body.position.y = 0.3; body.castShadow = true; go.add(body);
  var band = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.57), new THREE.MeshStandardMaterial({ color: 0xffcc00, roughness: 0.25, emissive: 0x664400, emissiveIntensity: 0.5 }));
  band.position.y = 0.58; go.add(band);
  var lid = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.14, 0.6), new THREE.MeshStandardMaterial({ color: 0xa8842e, roughness: 0.3 }));
  lid.position.y = 0.66; go.add(lid);
  var ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.7, 24), new THREE.MeshBasicMaterial({ color: 0xffcc00, side: THREE.DoubleSide, transparent: true, opacity: 0.6 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(pos.x, 0.03, pos.z);
  scene.add(ring);
  scene.add(go);

  var it = (items && items.length) ? items[Math.floor(Math.random() * items.length)] : null;
  if (!it) {
    var leg = ITEMS.filter(function(i) { return i.tier === 'l' && (i.t === 'weapon' || i.t === 'armor' || i.t === 'helmet' || i.t === 'boots'); });
    it = leg.length ? leg[Math.floor(Math.random() * leg.length)] : ITEMS[0];
  }
  worldLoot.push({ go: go, it: it, sp: gameTime, ring: ring, beam: null, chest: true, bonusGold: bonusGold });
}

function basicAtk() {
  if (P.dead || P._stunned) return;
  if (P._frozen) { addLog('❄️ Frozen! Can\'t attack'); return; }
  if (!targetMob || !targetMob.go || !targetMob.alive) {
    targetMob = null; targetUI.style.display = 'none'; return;
  }

  // ── Ranged auto-attack for Mage & Priest ──
  var isRanged = (PCLS === CLASSES.mage || PCLS === CLASSES.priest || PCLS === CLASSES.archer);
  var atkRange = (isRanged ? 10 : 3) + (P.atkRange || 0);
  var dist = P.go ? P.go.position.distanceTo(targetMob.go.position) : 999;

  if (dist > atkRange) {
    if (!isRanged && dist < 10 && P.go) {
      // Auto-advance toward the target so repeated attack presses close the gap
      var dd = targetMob.go.position.clone().sub(P.go.position);
      dd.y = 0; if (dd.length() > 0.01) dd.normalize();
      var step = Math.min(P.spd * 0.5, 1.2); // small controlled step per attack press
      P.go.position.x += dd.x * step;
      P.go.position.z += dd.z * step;
      if (dd.length() > 0.01) P.go.rotation.y = Math.atan2(dd.x, dd.z);
      return;
    }
    addLog(isRanged ? 'Out of range!' : 'Too far! Get closer.');
    return;
  }

  // Basic attack cooldown (scales with attack speed)
  var now = performance.now() / 1000;
  var atkInterval = 0.7 / (P.atkSpeed || 1);
  if (P._lastBasicAtk && now - P._lastBasicAtk < atkInterval) return;
  P._lastBasicAtk = now;

  var mobDef = targetMob.def.def || 0;
  var dmg = isRanged
    ? Math.max(2, Math.floor(P.atk * 0.65 - mobDef * 0.3))
    : Math.max(2, Math.floor(P.atk - mobDef * 0.4));

  if (PCLS === CLASSES.assassin && Math.random() < 0.3) dmg = Math.floor(dmg * 1.5);
  if (stealthBonus) { dmg = Math.floor(dmg * 2.5); breakStealth(); addLog('💀 Stealth strike! ' + dmg + ' damage'); }

  // ── Critical hit roll ──
  var crit = Math.random() < (P.critChance || 0.05);
  if (crit) dmg = Math.floor(dmg * (P.critMult || 2));

  // ── +7 weapon burn: basic attacks carry the weapon's elemental enchant ──
  var ench = (typeof weaponEnchantInfo === 'function') ? weaponEnchantInfo() : null;

  if (isRanged) {
    // Shoot projectile — quick draw/point animation
    playAnim(P.go, 'attack', { dur: 0.2 });
    var dir = targetMob.go.position.clone().sub(P.go.position).normalize();
    if (dir.length() < 0.01) dir.set(0, 0, 1);
    var isArcher = PCLS === CLASSES.archer;
    var pElem = ench ? ench.elem : (PCLS === CLASSES.priest ? 'lightning' : 'none');
    var pclr = ench ? ench.clr : (PCLS === CLASSES.mage ? 0x9944ff : (isArcher ? 0x66ff66 : 0xffdd44));
    var pg = isArcher ? mkArrowProj(pclr) : mkSpellProj(pElem, pclr);
    pg.position.copy(P.go.position).add(new THREE.Vector3(0, 1.2, 0));
    scene.add(pg);
    projectiles.push({ go: pg, dir: dir.clone(), dmg: dmg, spd: 12, sp: gameTime, elem: pElem, target: targetMob, crit: crit });
  } else {
    // Melee
    playAnim(P.go, 'attack', { dur: 0.25 });
    var trailClr = ench ? ench.clr : (equip.weapon1 ? TIERS[equip.weapon1.tier].clr : 0xffffff);
    weaponTrail(P.go.position, targetMob.go.position, trailClr);
    // Knockback away from player
    var kbDir = targetMob.go.position.clone().sub(P.go.position);
    kbDir.y = 0; if (kbDir.length() < 0.01) kbDir.set(0, 0, 1); kbDir.normalize();
    dmgMob(targetMob, dmg, ench ? ench.elem : undefined, { crit: crit, kb: { dir: kbDir, str: crit ? 1.2 : 0.7 }, proc: true });
    if (crit) addShake(0.18);
  }

  if (!targetMob || !targetMob.alive) { targetMob = null; targetUI.style.display = 'none'; }
}

function castSkill(i) {
  if (P.dead || P._stunned) return;
  if (P._frozen) { addLog('❄️ Frozen! Can\'t cast'); return; }
  if (i < 0 || i >= P.skills.length) return;
  var s = P.skills[i];
  if (P.cds[i] > 0 || P.mana < s.mana) return;
  if (P._casting) return; // already mid-cast
  P.cds[i] = s.cd;
  P.mana -= s.mana;
  updateHUD();
  P._casting = true;

  // ── Cast wind-up: charge animation before the skill fires ──
  var isSpell = (s.type === 'projectile' || s.type === 'aoe' || s.type === 'nova');
  var castDelay = isSpell ? 0.32 : 0.12;
  playAnim(P.go, isSpell ? 'cast' : 'attack', { clr: s.clr, dur: castDelay + 0.1 });
  if (isSpell) showCastCharge(P.go.position, s.clr, castDelay);

  setTimeout(function() {
    P._casting = false;
    if (P.dead) return;
    executeSkill(s);
  }, castDelay * 1000);
}

function executeSkill(s) {
  var pos = P.go.position.clone();
  var dir = getAim();
  var mult = s.dmgMult || 0;
  // Positive mult = damage, negative = healing, 0 = utility
  var isHeal = mult < 0;
  // Skill power scales with player level (+2% per level above unlock, capped at +50%)
  var lvScale = Math.min(1.5, 1 + Math.max(0, P.lv - (s.lvlReq || 1)) * 0.02);
  var rawDmg = mult !== 0 ? Math.floor(P.atk * Math.abs(mult) * lvScale) : 0;

  // ── Critical hit roll (damage skills only) ──
  var crit = !isHeal && rawDmg > 0 && Math.random() < (P.critChance || 0.05);
  if (crit) rawDmg = Math.floor(rawDmg * (P.critMult || 2));

  if (s.type === 'projectile') {
    var n = s.multi || 1;
    for (var pi = 0; pi < n; pi++) {
      var pdir = dir.clone();
      if (n > 1) {
        var spread = (pi - (n - 1) / 2) * 0.16;
        if (spread) pdir.applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
      }
      var pg = (PCLS === CLASSES.archer) ? mkArrowProj(s.clr) : mkSpellProj(s.elem, s.clr);
      pg.position.copy(pos).add(new THREE.Vector3(0, 1.2, 0));
      scene.add(pg);
      projectiles.push({ go: pg, dir: pdir, dmg: isHeal ? 0 : rawDmg, spd: 14, sp: gameTime, elem: s.elem, status: s.status, target: (n > 1 ? null : targetMob), noHoming: n > 1, crit: crit });
    }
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
    if (isHeal) {
      // Heal the player + nearby party members (once each)
      var healed = 0;
      if (new THREE.Vector2(P.go.position.x - tp.x, P.go.position.z - tp.z).length() <= s.range) {
        P.hp = Math.min(P.mhp, P.hp + rawDmg);
        dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2.5, 0)), -rawDmg);
        healed = 1;
      }
      for (var hpi = 0; hpi < partyMembers.length; hpi++) {
        var pm = companions[partyMembers[hpi]];
        if (!pm || !pm.go || pm.alive === false || pm.map !== P.map) continue;
        if (new THREE.Vector2(pm.go.position.x - tp.x, pm.go.position.z - tp.z).length() <= s.range) {
          pm.hp = Math.min(pm.mhp, pm.hp + rawDmg);
          dmgNum(pm.go.position.clone().add(new THREE.Vector3(0, 2.2, 0)), -rawDmg);
          healed = 1;
        }
      }
      if (healed) addLog(s.icon + ' Healed +' + rawDmg + '!');
    } else {
      mobs.forEach(function(m) {
        if (!m.alive) return;
        if (new THREE.Vector2(m.go.position.x - tp.x, m.go.position.z - tp.z).length() <= s.range) {
          dmgMob(m, rawDmg, s.elem, { crit: crit, proc: true });
          if (s.status) applyStatus(m, s.status, 3);
        }
      });
    }
  }
  else if (s.type === 'nova') {
    var npos = pos.clone(); npos.y = 0.1;
    var nring = new THREE.Mesh(
      new THREE.RingGeometry(0.3, s.range, 32),
      new THREE.MeshBasicMaterial({ color: s.clr, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    nring.rotation.x = -Math.PI / 2;
    nring.position.copy(npos);
    scene.add(nring);
    // Expanding shockwave animation
    (function(rr) {
      var t = 0;
      var iv = setInterval(function() {
        t++;
        rr.scale.set(1 + t * 0.7, 1, 1 + t * 0.7);
        rr.material.opacity = Math.max(0, 0.8 - t * 0.09);
        if (t >= 10) { clearInterval(iv); if (rr.parent) scene.remove(rr); }
      }, 55);
    })(nring);
    mobs.forEach(function(m) {
      if (!m.alive) return;
      if (new THREE.Vector2(m.go.position.x - npos.x, m.go.position.z - npos.z).length() <= s.range) {
        if (!isHeal && rawDmg > 0) { dmgMob(m, rawDmg, s.elem, { crit: crit, proc: true }); if (s.status) applyStatus(m, s.status, 3); }
      }
    });
    addShake(0.25);
    addHitStop(0.08);
  }
  else if (s.type === 'dash') {
    var end = pos.clone().add(dir.clone().multiplyScalar(s.range));
    end.y = 0.05;
    var dashBound = (mapData && mapData.size) ? mapData.size / 2 - 5 : 27;
    end.x = Math.max(-dashBound, Math.min(dashBound, end.x));
    end.z = Math.max(-dashBound, Math.min(dashBound, end.z));
    P.go.position.copy(end);
    mobs.forEach(function(m) {
      if (!m.alive) return;
      if (plDist(m.go.position, pos, end) < 2) {
        if (!isHeal && rawDmg > 0) dmgMob(m, rawDmg, s.elem, { crit: crit, proc: true });
      }
    });
    if (isHeal) { P.hp = Math.min(P.mhp, P.hp + rawDmg); addLog('Healed +' + rawDmg + '!'); }
  }
  else if (s.type === 'melee') {
    mobs.forEach(function(m) {
      if (!m.alive) return;
      if (P.go.position.distanceTo(m.go.position) <= s.range) {
        var kbm = m.go.position.clone().sub(P.go.position); kbm.y = 0;
        if (kbm.length() < 0.01) kbm.set(0, 0, 1); kbm.normalize();
        dmgMob(m, rawDmg, s.elem, { crit: crit, kb: { dir: kbm, str: crit ? 1.4 : 0.9 }, proc: true });
        if (s.status) applyStatus(m, s.status, 3);
      }
    });
    if (crit) addShake(0.2);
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
      if (s.name === 'Sprint') {
        P.buffs.push({ name: s.name, icon: s.icon, stat: 'spd', val: 5, dur: 30, timer: 30, clr: s.clr });
        addLog(s.icon + ' Sprint! +5 SPD for 30s!');
      } else if (s.name === 'Berserker Rage') {
        P.buffs.push({ name: s.name, icon: s.icon, stat: 'atk', val: Math.floor(P.atk * 0.5), dur: dur, timer: dur, clr: s.clr });
        addLog(s.icon + ' ATK boosted +' + Math.floor(P.atk * 0.5) + '!');
      } else if (s.name === 'Eagle Eye') {
        P.buffs.push({ name: s.name, icon: s.icon, stat: 'atk', val: Math.floor(P.atk * 0.4), dur: dur, timer: dur, clr: s.clr });
        P.buffs.push({ name: s.name + ' Crit', icon: s.icon, stat: 'crit', val: 0.30, dur: dur, timer: dur, clr: s.clr });
        addLog(s.icon + ' ATK +40%, Crit +30% for ' + Math.round(dur) + 's!');
      } else if (s.buffs) {
        // Generic buffs (new Lv.20-45 skills)
        for (var bbi = 0; bbi < s.buffs.length; bbi++) {
          var bd = s.buffs[bbi];
          var bval = bd.val || 0;
          if (bd.pct) {
            if (bd.stat === 'atk') bval = Math.floor(P.atk * bd.pct);
            else if (bd.stat === 'def') bval = Math.floor(P.def * bd.pct);
            else if (bd.stat === 'crit') bval = bd.pct;
          }
          P.buffs.push({ name: s.name + (s.buffs.length > 1 ? ' ' + bd.stat : ''), icon: s.icon, stat: bd.stat, val: bval, dur: bd.dur || 20, timer: bd.dur || 20, clr: s.clr });
        }
        addLog(s.icon + ' ' + s.name + ' active!');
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

// ── Ultimate skills (unlocked at Lv.50, huge power, long cooldown) ──
function castUltimate() {
  if (!P.ultimateSkill) return;
  var u = P.ultimateSkill;
  if (P.lv < u.lvlReq) { addLog('🔒 Ultimate unlocks at Lv.' + u.lvlReq + '!'); return; }
  if (P.ultimateCd > 0) { addLog('⭐ ' + u.name + ' is on cooldown!'); return; }
  if (P.mana < u.mana) { addLog('Not enough mana for ' + u.name + '!'); return; }
  P.mana -= u.mana;
  P.ultimateCd = u.cd;
  addLog('⭐ ULTIMATE: ' + u.name + '!');
  executeUltimate(u);
  updateHUD();
}

function executeUltimate(u) {
  var pos = P.go.position.clone();
  var dir = getAim();
  var rawDmg = Math.floor(P.atk * (u.dmgMult || 1));
  var ult = u.ult || '';

  if (ult === 'earthshaker') {
    // ── Warrior: massive slam, stun + knockback everything nearby ──
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(0.5, u.range, 40),
      new THREE.MeshBasicMaterial({ color: u.clr, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.copy(pos); ring.position.y = 0.12; scene.add(ring);
    var t0 = performance.now();
    (function expand() {
      var k = Math.min(1, (performance.now() - t0) / 500);
      ring.scale.setScalar(0.1 + k * 0.9);
      ring.material.opacity = 0.8 * (1 - k);
      if (k < 1) requestAnimationFrame(expand); else scene.remove(ring);
    })();
    addShake(0.9); addHitStop(0.22);
    mobs.forEach(function(m) {
      if (!m.alive) return;
      if (pos.distanceTo(m.go.position) <= u.range) {
        var kb = m.go.position.clone().sub(pos); kb.y = 0;
        if (kb.length() < 0.01) kb.set(0, 0, 1); kb.normalize();
        dmgMob(m, rawDmg, 'none', { kb: { dir: kb, str: 2.5 }, proc: true });
        if (!m._isBoss) applyStatus(m, 'stun', 3);
      }
    });
  }
  else if (ult === 'deathmark') {
    // ── Assassin: mark everything, then shadow-strike each in sequence ──
    var marked = mobs.filter(function(m) { return m.alive && pos.distanceTo(m.go.position) <= u.range; }).slice(0, 8);
    marked.forEach(function(m, idx) {
      var mark = new THREE.Mesh(
        new THREE.ConeGeometry(0.4, 1, 4),
        new THREE.MeshBasicMaterial({ color: u.clr, transparent: true, opacity: 0.9 })
      );
      mark.rotation.x = Math.PI; mark.position.copy(m.go.position); mark.position.y = m.go.position.y + 2.8; scene.add(mark);
      setTimeout(function() {
        scene.remove(mark);
        if (!m.alive) return;
        var slash = new THREE.Mesh(
          new THREE.TorusGeometry(0.6, 0.08, 6, 12),
          new THREE.MeshBasicMaterial({ color: u.clr, transparent: true, opacity: 0.9 })
        );
        slash.position.copy(m.go.position); slash.position.y = 1.2; scene.add(slash);
        setTimeout(function() { scene.remove(slash); }, 300);
        dmgMob(m, rawDmg, 'none', { crit: true, proc: true });
        addShake(0.12);
      }, 250 + idx * 120);
    });
    addLog('💀 Death Mark: ' + marked.length + ' targets marked!');
  }
  else if (ult === 'arrowrain') {
    // ── Archer: 5 waves of arrows over a large area ──
    var center = pos.clone().add(dir.clone().multiplyScalar(8)); center.y = 0.1;
    var waves = 5;
    for (var w = 0; w < waves; w++) {
      (function(wave) {
        setTimeout(function() {
          var rr = new THREE.Mesh(
            new THREE.RingGeometry(0.3, u.range, 32),
            new THREE.MeshBasicMaterial({ color: u.clr, side: THREE.DoubleSide, transparent: true, opacity: 0.4 })
          );
          rr.rotation.x = -Math.PI / 2; rr.position.copy(center); scene.add(rr);
          setTimeout(function() { if (rr.parent) scene.remove(rr); }, 500);
          for (let a = 0; a < 8; a++) {
            var ap = center.clone().add(new THREE.Vector3((Math.random() - 0.5) * 16, 9 + Math.random() * 4, (Math.random() - 0.5) * 16));
            let arrow = mkArrowProj(u.clr);
            arrow.position.copy(ap); arrow.rotation.x = -Math.PI / 2;
            scene.add(arrow);
            let fall = setInterval(function() {
              arrow.position.y -= 0.55;
              // Stop and remove the arrow when it reaches the ground
              if (arrow.position.y <= 0.15) {
                clearInterval(fall);
                if (arrow.parent) scene.remove(arrow);
              }
            }, 16);
            setTimeout(function() {
              clearInterval(fall);
              if (arrow.parent) scene.remove(arrow);
            }, 700);
          }
          mobs.forEach(function(m) {
            if (!m.alive) return;
            if (new THREE.Vector2(m.go.position.x - center.x, m.go.position.z - center.z).length() <= u.range) {
              dmgMob(m, Math.floor(rawDmg), 'none', { proc: true });
            }
          });
          addShake(0.15);
        }, wave * 600);
      })(w);
    }
  }
  else if (ult === 'meteorswarm') {
    // ── Mage: 6 meteors, each AoE + burn ──
    var center = pos.clone().add(dir.clone().multiplyScalar(8)); center.y = 0.1;
    var meteors = 6;
    for (var mi = 0; mi < meteors; mi++) {
      (function(idx) {
        setTimeout(function() {
          var ip = center.clone().add(new THREE.Vector3((Math.random() - 0.5) * 14, 0, (Math.random() - 0.5) * 14)); ip.y = 0.1;
          spawnExplosion(ip, u.clr, 18, 6);
          addShake(0.3);
          mobs.forEach(function(m) {
            if (!m.alive) return;
            if (ip.distanceTo(m.go.position) <= 5) {
              dmgMob(m, Math.floor(rawDmg), 'fire', { proc: true });
              if (!m._isBoss) applyStatus(m, 'burn', 3);
            }
          });
        }, idx * 500);
      })(mi);
    }
  }
  else if (ult === 'divinewrath') {
    // ── Priest: smite everything, full heal self + party, DEF buff ──
    mobs.forEach(function(m) {
      if (!m.alive) return;
      if (pos.distanceTo(m.go.position) <= u.range) {
        dmgMob(m, Math.floor(rawDmg), 'lightning', { crit: true, proc: true });
        var pil = new THREE.Mesh(
          new THREE.CylinderGeometry(0.5, 0.5, 4, 8),
          new THREE.MeshBasicMaterial({ color: u.clr, transparent: true, opacity: 0.7 })
        );
        pil.position.copy(m.go.position); pil.position.y = 2; scene.add(pil);
        setTimeout(function() { scene.remove(pil); }, 600);
      }
    });
    P.hp = P.mhp;
    partyMembers.forEach(function(pi) {
      var c = companions[pi];
      if (c && c.alive) { c.hp = c.mhp; }
    });
    P.buffs = P.buffs || [];
    P.buffs = P.buffs.filter(function(b) { return b.name !== 'Divine Wrath'; });
    P.buffs.push({ name: 'Divine Wrath', icon: u.icon, stat: 'def', val: Math.floor(P.def * 0.5), dur: 8, timer: 8, clr: u.clr });
    recalc();
    addShake(0.5); addHitStop(0.15);
    addLog('✨ Divine Wrath! Full heal + defense!');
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
    if (typeof clearSelRing === 'function') clearSelRing(targetMob);
    else if (targetMob && targetMob.selRing) { scene.remove(targetMob.selRing); targetMob.selRing = null; }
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
