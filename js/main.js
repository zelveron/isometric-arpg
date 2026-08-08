// ========================================
// MAIN — Three.js setup, UI controls, game loop
// ========================================

// ── DOM refs ──
var $ = function(id) { return document.getElementById(id); };
var charCreate = $('char-create'), gameUI = $('game-ui');
var hpFill = $('hp-fill'), mpFill = $('mp-fill'), expFill = $('exp-fill');
var lvlBadge = $('lvl-badge'), mapNameEl = $('map-name');
var lootLog = $('loot-log'), targetUI = $('target-ui');
var invPopup = $('inv-popup'), invGrid = $('inv-grid');
var startBtn = $('start-btn');
var skEls = [$('sk0'), $('sk1'), $('sk2')];

// ── Three.js setup ──
var renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

var scene = new THREE.Scene();
var camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 1, 150);
camera.position.set(15, 20, 15);
camera.lookAt(0, 0, 0);

scene.add(new THREE.AmbientLight(0x8899aa, 1.2));
var sun = new THREE.DirectionalLight(0xffeedd, 3);
sun.position.set(20, 30, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

// ── Material helpers ──
var mat = function(c, e) {
  return new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, emissive: e ? c : 0, emissiveIntensity: e ? 0.2 : 0 });
};
var bmat = function(c) {
  return new THREE.MeshBasicMaterial({ color: c });
};

// ── Movement ──
var moveInput = new THREE.Vector2();
var keys = {};

window.addEventListener('keydown', function(e) {
  keys[e.key.toLowerCase()] = true;
  if (e.key === 'i') invPopup.style.display = invPopup.style.display === 'block' ? 'none' : 'block';
  if (e.key === '1') castSkill(0);
  if (e.key === '2') castSkill(1);
  if (e.key === '3') castSkill(2);
});
window.addEventListener('keyup', function(e) { keys[e.key.toLowerCase()] = false; });

// ── Joystick (mobile) ──
(function() {
  var zone = $('move-zone'), stick = $('move-stick'), thumb = stick.querySelector('.thumb');
  var id = null, bx = 0, by = 0;
  zone.addEventListener('touchstart', function(e) {
    if (id !== null) return;
    var t = e.changedTouches[0];
    id = t.identifier; bx = t.clientX; by = t.clientY;
    stick.style.left = t.clientX + 'px';
    stick.style.top  = t.clientY + 'px';
    stick.style.display = 'block';
  }, { passive: false });
  zone.addEventListener('touchmove', function(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier !== id) continue;
      var dx = t.clientX - bx, dy = t.clientY - by;
      var dist = Math.min(55, Math.sqrt(dx * dx + dy * dy));
      var ang = Math.atan2(dy, dx);
      thumb.style.transform = 'translate(-50%,-50%) translate(' + Math.cos(ang) * dist + 'px,' + Math.sin(ang) * dist + 'px)';
      moveInput.set(dx / 55, -dy / 55);
    }
  }, { passive: false });
  zone.addEventListener('touchend', function(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier !== id) continue;
      id = null; stick.style.display = 'none';
      thumb.style.transform = 'translate(-50%,-50%)'; moveInput.set(0, 0);
    }
  });
  zone.addEventListener('touchcancel', function() {
    id = null; stick.style.display = 'none';
    thumb.style.transform = 'translate(-50%,-50%)'; moveInput.set(0, 0);
  });
})();

// ── Skill & Attack buttons ──
skEls.forEach(function(el, i) {
  el.addEventListener('click', function() { castSkill(i); });
  el.addEventListener('touchend', function(e) { e.preventDefault(); castSkill(i); });
});
$('attack-btn').addEventListener('click', basicAtk);
$('attack-btn').addEventListener('touchend', function(e) { e.preventDefault(); basicAtk(); });
$('target-btn').addEventListener('click', targetNearest);
$('target-btn').addEventListener('touchend', function(e) { e.preventDefault(); targetNearest(); });
$('inv-close').addEventListener('click', function() { invPopup.style.display = 'none'; });
$('save-btn').addEventListener('click', saveGame);
$('save-btn').addEventListener('touchend', function(e) { e.preventDefault(); saveGame(); });

// ── Autobot ──
$('bot-btn').addEventListener('click', function() {
  botActive = !botActive;
  $('bot-btn').textContent = botActive ? '⏸️' : '🤖';
  $('bot-btn').style.background = botActive ? 'rgba(100,200,100,0.4)' : 'rgba(200,150,50,0.3)';
  addLog(botActive ? '🤖 Autobot ON' : '🤖 Autobot OFF');
});

// ── Bottom menu ──
$('menu-char').addEventListener('click', function() { $('char-popup').style.display = 'block'; updateCharTab(); });
$('menu-char').addEventListener('touchend', function(e) { e.preventDefault(); $('char-popup').style.display = 'block'; updateCharTab(); });
$('menu-inv').addEventListener('click', function() { invPopup.style.display = 'block'; updInv(); });
$('menu-inv').addEventListener('touchend', function(e) { e.preventDefault(); invPopup.style.display = 'block'; updInv(); });
$('menu-skills').addEventListener('click', function() { openSkillTree(); });
$('menu-skills').addEventListener('touchend', function(e) {
  e.preventDefault();
  openSkillTree();
});
$('char-close').addEventListener('click', function() { $('char-popup').style.display = 'none'; });
$('char-close').addEventListener('touchend', function(e) { e.preventDefault(); $('char-popup').style.display = 'none'; });

// ── Stat allocation ──
document.querySelectorAll('.stat-btn').forEach(function(b) {
  b.addEventListener('click', function() {
    if (P.statPts <= 0) { addLog('No stat points!'); return; }
    var s = b.dataset.stat; P[s]++; P.statPts--;
    recalc(); updateCharTab(); updateHUD(); autoSave();
    addLog('+1 ' + s.toUpperCase());
  });
  b.addEventListener('touchend', function(e) {
    e.preventDefault();
    if (P.statPts <= 0) return;
    var s = b.dataset.stat; P[s]++; P.statPts--;
    recalc(); updateCharTab(); updateHUD(); autoSave();
  });
});

// ── Potion buttons ──
$('hp-potion').addEventListener('click', useBestHPPotion);
$('hp-potion').addEventListener('touchend', function(e) { e.preventDefault(); useBestHPPotion(); });
$('mp-potion').addEventListener('click', useBestMPPotion);
$('mp-potion').addEventListener('touchend', function(e) { e.preventDefault(); useBestMPPotion(); });

function useBestHPPotion() {
  if (hpPotions <= 0) { addLog('No HP potions!'); return; }
  hpPotions--;
  var heal = _hpPotHeal || 40;
  P.hp = Math.min(P.mhp, P.hp + heal);
  addLog('Used HP Potion +' + heal);
  trackBestPotion(); updateHUD();
}

function useBestMPPotion() {
  if (mpPotions <= 0) { addLog('No MP potions!'); return; }
  mpPotions--;
  var mana = _mpPotMana || 40;
  P.mana = Math.min(P.mmana, P.mana + mana);
  addLog('Used MP Potion +' + mana);
  trackBestPotion(); updateHUD();
}

// ── NPC close ──
$('npc-close').addEventListener('click', function() { $('npc-window').style.display = 'none'; });
$('npc-close').addEventListener('touchend', function(e) { e.preventDefault(); $('npc-window').style.display = 'none'; });

// ── Death respawn ──
$('death-respawn').addEventListener('click', function() {
  $('death-popup').style.display = 'none';
  P.dead = false; P.hp = P.mhp; P.mana = P.mmana;
  teleport('town'); updateHUD();
});
$('death-respawn').addEventListener('touchend', function(e) {
  e.preventDefault();
  $('death-popup').style.display = 'none';
  P.dead = false; P.hp = P.mhp; P.mana = P.mmana;
  teleport('town'); updateHUD();
});

// ── Click targeting ──
var raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2();
window.addEventListener('click', function(e) {
  if (charCreate.style.display !== 'none') return;
  if (e.target && e.target.closest && (e.target.closest('#skill-panel') || e.target.closest('#move-zone') || e.target.closest('#inv-popup') || e.target.closest('#npc-window') || e.target.closest('#char-popup') || e.target.closest('#death-popup') || e.target.closest('#upgrade-popup') || e.target.closest('#skill-tree-popup') || e.target.closest('#stash-popup') || e.target.closest('#party-panel'))) return;
  mouse.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(mouse, camera);

  // NPCs (highest priority)
  var nh = raycaster.intersectObjects(mapObs.npcs, true);
  if (nh.length > 0) {
    var hg = nh[0].object;
    for (var i = 0; i < mapObs.npcs.length; i++) {
      var n = mapObs.npcs[i], p = hg;
      while (p) { if (p === n) { handleNPC(n.userData.nd); return; } p = p.parent; }
    }
  }
  // Portals
  var ph = raycaster.intersectObjects(mapObs.portals, true);
  if (ph.length > 0) {
    var hg = ph[0].object;
    for (var j = 0; j < mapObs.portals.length; j++) {
      var p = mapObs.portals[j], pp = hg;
      while (pp) { if (pp === p) { teleport(p.userData.pd.tgt); return; } pp = pp.parent; }
    }
  }
  // Companions (click to open interaction window)
  for (var ci = 0; ci < companions.length; ci++) {
    var cc = companions[ci];
    if (!cc.go || !cc.go.parent || cc.map !== P.map || cc.alive === false) continue;
    var ch = raycaster.intersectObject(cc.go, true);
    if (ch.length > 0) { showAIWindow(ci); return; }
  }
  // Mobs via raycaster
  var mh = raycaster.intersectObjects(mobs.map(function(m) { return m.go; }), true);
  if (mh.length > 0) {
    var hg = mh[0].object;
    for (var k = 0; k < mobs.length; k++) {
      var m = mobs[k], pp = hg;
      while (pp) {
        if (pp === m.go) {
          if (targetMob && targetMob.selRing) { scene.remove(targetMob.selRing); targetMob.selRing = null; }
          targetMob = m; updateTargetUI(); return;
        }
        pp = pp.parent;
      }
    }
  }
  // Fallback: screen-space tap on mobs (mobile precision)
  var bestMob = null, bestDist = 60;
  for (var l = 0; l < mobs.length; l++) {
    var m = mobs[l];
    if (!m.alive) continue;
    var wp = m.go.position.clone(); wp.y += 1; wp.project(camera);
    var sx = (wp.x * 0.5 + 0.5) * window.innerWidth;
    var sy = (-wp.y * 0.5 + 0.5) * window.innerHeight;
    var d = Math.hypot(sx - e.clientX, sy - e.clientY);
    if (d < bestDist) { bestDist = d; bestMob = m; }
  }
  if (bestMob) {
    if (targetMob && targetMob.selRing) { scene.remove(targetMob.selRing); targetMob.selRing = null; }
    targetMob = bestMob; updateTargetUI(); return;
  }
  // Fallback: screen-space tap on NPCs (fixes missed raycaster hits)
  if (P.go && mapObs.npcs) {
    var bestNPC = null, bestNPCDist = 50;
    for (var ni = 0; ni < mapObs.npcs.length; ni++) {
      var np = mapObs.npcs[ni];
      if (!np.userData || !np.userData.nd) continue;
      var nwp = new THREE.Vector3(np.userData.nd.p[0], np.userData.nd.p[1] + 2, np.userData.nd.p[2]);
      nwp.project(camera);
      var nsx = (nwp.x * 0.5 + 0.5) * window.innerWidth;
      var nsy = (-nwp.y * 0.5 + 0.5) * window.innerHeight;
      var nd = Math.hypot(nsx - e.clientX, nsy - e.clientY);
      if (nd < bestNPCDist) { bestNPCDist = nd; bestNPC = np; }
    }
    if (bestNPC) { handleNPC(bestNPC.userData.nd); return; }
  }
  targetMob = null; targetUI.style.display = 'none';
  mobs.forEach(function(m) { if (m.selRing) { scene.remove(m.selRing); m.selRing = null; } });
});

// ── Game loop ──
var clock = new THREE.Clock();

function update(dt) {
  if (!P.go) return;
  gameTime += dt;

  // ── Animations (idle bob, run, attack, hit, cast, die) ──
  tickAnims(dt);

  // ── AI Companions ──
  tickCompanions(dt);
  tickDPS(dt);

  // ── Autobot ──
  if (botActive && !P.dead) tickBot(dt);
  if (partyMembers.length > 0 && Math.floor(gameTime * 2) !== Math.floor((gameTime - dt) * 2)) {
    updatePartyUI();
  }

  // ── AoE ring animations ──
  if (window._aoeRings) {
    for (var ri = window._aoeRings.length - 1; ri >= 0; ri--) {
      var rng = window._aoeRings[ri];
      rng.userData.timer -= dt;
      if (rng.userData.timer <= 0) {
        scene.remove(rng);
        window._aoeRings.splice(ri, 1);
      } else {
        var t = 1 - rng.userData.timer;
        rng.material.opacity = Math.max(0, 0.7 - t * 0.7);
        rng.scale.set(1 + t * 3, 1, 1 + t * 3);
      }
    }
  }

  // Movement (blocked if dead, frozen, or stunned)
  if (!P.dead && !P._frozen && !P._stunned) {
    var mx = moveInput.x, my = moveInput.y;
    if (keys['w'] || keys['arrowup'])    my += 1;
    if (keys['s'] || keys['arrowdown'])  my -= 1;
    if (keys['a'] || keys['arrowleft'])  mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    var mag = Math.sqrt(mx * mx + my * my);
    if (mag > 1) { mx /= mag; my /= mag; }

    if (mag > 0.05) {
      var f = new THREE.Vector3(1, 0, 1).normalize();
      var r = new THREE.Vector3(1, 0, -1).normalize();
      var mv = f.clone().multiplyScalar(-my).add(r.clone().multiplyScalar(mx));
      P.go.position.x += mv.x * P.spd * dt;
      P.go.position.z += mv.z * P.spd * dt;
      P.go.position.x = Math.max(-28, Math.min(28, P.go.position.x));
      P.go.position.z = Math.max(-28, Math.min(28, P.go.position.z));
      if (mv.length() > 0.01) P.go.rotation.y = Math.atan2(mv.x, mv.z);
    }
  }

  // Camera
  camera.position.lerp(P.go.position.clone().add(new THREE.Vector3(12, 18, 12)), 4 * dt);
  camera.lookAt(P.go.position);

  // Cooldowns
  P.cds.forEach(function(cd, i) {
    if (cd > 0) {
      P.cds[i] -= dt;
      var ov = skEls[i].querySelector('.cd-overlay');
      if (P.cds[i] > 0) { ov.style.display = 'flex'; ov.textContent = P.cds[i].toFixed(1); }
      else ov.style.display = 'none';
    }
  });

  // Mob AI
  mobs.forEach(function(m) {
    if (!m.alive || !P.go) return;
    // Skip training dummy entirely
    if (m._isDummy) {
      if (m.go.userData.bar) m.go.userData.bar.lookAt(camera.position);
      if (m.go.userData.barTxt) {
        var wp = m.go.position.clone(); wp.y += 3.1; wp.project(camera);
        m.go.userData.barTxt.style.left = ((wp.x * 0.5 + 0.5) * window.innerWidth) + 'px';
        m.go.userData.barTxt.style.top  = ((-wp.y * 0.5 + 0.5) * window.innerHeight) + 'px';
        m.go.userData.barTxt.style.display = wp.z > 1 ? 'none' : 'block';
      }
      return;
    }
    // Player dead — mobs stop attacking and return to patrol
    if (P.dead) {
      if (m.state !== 'patrol') { m.state = 'patrol'; m.pt = 0; m.ptgt.copy(m.spawn); }
      return;
    }

    // ── HP regen (stronger mobs regen faster) ──
    var regenRate = 1 + (m.def.diff || 1) * 0.8; // diff1: 1.8/s, diff4: 4.2/s, bosses: more
    if (m._isBoss) regenRate *= 2;
    m.hp = Math.min(m.mhp, m.hp + regenRate * dt);

    // Find closest target (player or AI) — skip stealthed player
    var bestTarget = stealthed ? null : P.go;
    var bestDist = stealthed ? 999 : m.go.position.distanceTo(P.go.position);
    if (!bestTarget) bestDist = 999;
    for (var ai = 0; ai < companions.length; ai++) {
      var ac = companions[ai];
      if (!ac.go || ac.alive === false || ac.map !== P.map) continue;
      var ad = m.go.position.distanceTo(ac.go.position);
      if (ad < bestDist) { bestDist = ad; bestTarget = ac.go; }
    }
    var targetIsAI = bestTarget && bestTarget !== P.go;
    var targetObj = targetIsAI ? companions.find(function(c) { return c.go === bestTarget; }) : null;
    if (!bestTarget) { m.state = 'patrol'; m.pt = 0; return; } // no valid target

    var dist = bestDist;
    var slotDist = m._slotRad ? m.go.position.distanceTo(m.spawn) : 99;
    var maxChase = Math.max(m._slotRad || 14, 16); // at least 16 for ranged attacks
    // Status effects prevent movement/attack
    if (m._frozen || m._stunned) { m.state = 'patrol'; m.pt = 0.5; return; }

    if (m.state === 'patrol') {
      m.pt -= dt;
      if (m.pt <= 0) {
        var td = m.go.position.distanceTo(m.ptgt);
        if (td > 0.5) {
          var d = m.ptgt.clone().sub(m.go.position).normalize();
          m.go.position.x += d.x * m.def.spd * 0.3 * dt;
          m.go.position.z += d.z * m.def.spd * 0.3 * dt;
          if (d.length() > 0.01) m.go.rotation.y = Math.atan2(d.x, d.z);
        } else {
          m.pt = 1 + Math.random() * 3;
          m.ptgt.set(m.spawn.x + (Math.random() - 0.5) * maxChase, 0, m.spawn.z + (Math.random() - 0.5) * maxChase);
        }
      }
      if (dist < 10 && slotDist < maxChase + 2) m.state = 'chase';
    }
    else if (m.state === 'chase') {
      // Drop target if AI died
      if (targetIsAI && (!targetObj || targetObj.alive === false || targetObj.map !== P.map)) {
        m.state = 'patrol'; m.pt = 0; m.ptgt.copy(m.spawn); return;
      }
      if (dist > 14 || slotDist > maxChase + 3) {
        m.state = 'patrol'; m.pt = 0; m.ptgt.copy(m.spawn); return;
      }
      var d = bestTarget.position.clone().sub(m.go.position).normalize();
      m.go.position.x += d.x * m.def.spd * dt;
      m.go.position.z += d.z * m.def.spd * dt;
      if (d.length() > 0.01) m.go.rotation.y = Math.atan2(d.x, d.z);
      if (dist < 2.5) { m.state = 'attack'; m.at = 0; }
    }
    else if (m.state === 'attack') {
      // Drop target if it's a dead/missing AI
      if (targetIsAI && (!targetObj || targetObj.alive === false || targetObj.map !== P.map)) {
        m.state = 'patrol'; m.pt = 0; m.ptgt.copy(m.spawn); return;
      }
      if (dist > 4.5 || slotDist > maxChase + 3) {
        m.state = 'patrol'; m.pt = 0; m.ptgt.copy(m.spawn); return;
      }
      var d = bestTarget.position.clone().sub(m.go.position).normalize();
      if (d.length() > 0.01) m.go.rotation.y = Math.atan2(d.x, d.z);
      m.at -= dt;
      if (m.at <= 0) {
        // Damage formula: atk reduced by target defense
        var rawDmg = m.def.atk;
        var defReduce = targetIsAI ? (targetObj ? targetObj.def * 0.35 : 5) : P.def * 0.35;
        var dmg = Math.max(1, Math.floor(rawDmg - defReduce));
        if (targetIsAI && targetObj) {
          targetObj.hp -= dmg;
          dmgNum(targetObj.go.position.clone().add(new THREE.Vector3(0, 2, 0)), dmg);
          if (targetObj.hp <= 0) {
            aiDied(targetObj);
          }
        } else {
          P.hp -= dmg;
          _lastHitBy = m.def.n; _lastHitDmg = dmg;
          addDmgTaken(dmg + ' ← ' + m.def.n);
          // Mob debuff chance
          applyPlayerDebuff(m);
          if (stealthed) breakStealth();
          dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2, 0)), dmg);
          updateHUD();
          if (P.hp <= 0) playerDied();
        }
        m.at = 1.0;

        // ── AoE skill for powerful monsters (diff 3+) ──
        if ((m.def.diff || 1) >= 3 && Math.random() < 0.3) {
          mobAoE(m);
        }
      }
    }

    // Billboarding
    if (m.go.userData.bar) { m.go.userData.bar.lookAt(camera.position); }
    if (m.go.userData.barTxt) {
      var wp = m.go.position.clone(); wp.y += 2.35; wp.project(camera);
      m.go.userData.barTxt.style.left = ((wp.x * 0.5 + 0.5) * window.innerWidth) + 'px';
      m.go.userData.barTxt.style.top  = ((-wp.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      m.go.userData.barTxt.style.display = wp.z > 1 ? 'none' : 'block';
    }
  });

  // Mob respawn — per-slot cooldowns based on mob difficulty
  if (mapData && mapData.slots) {
    // Tick down cooldowns
    for (var si = 0; si < _slotCooldowns.length; si++) {
      if (_slotCooldowns[si] && _slotCooldowns[si].timer > 0) _slotCooldowns[si].timer -= dt;
    }
    // Try to spawn from slots whose cooldown has expired
    var aliveNonBoss = 0;
    for (var mi = 0; mi < mobs.length; mi++) {
      if (mobs[mi].alive && !mobs[mi]._isBoss && !mobs[mi]._isDummy) aliveNonBoss++;
    }
    if (aliveNonBoss < MAX_MOBS) {
      // Find a slot that needs mobs AND cooldown is off
      for (var ssi = 0; ssi < mapData.slots.length; ssi++) {
        var slotCount = 0;
        for (var mj = 0; mj < mobs.length; mj++) {
          if (mobs[mj].alive && mobs[mj]._slotIdx === ssi) slotCount++;
        }
        var needed = (mapData.slots[ssi].count || 1) - slotCount;
        var cd = _slotCooldowns[ssi];
        if (needed > 0 && (!cd || cd.timer <= 0)) {
          spawnMob();
          break;
        }
      }
    }
  }
  // Boss timer
  if (mapData && mapData.boss && !bossAlive) {
    bossTimer += dt;
    if (bossTimer >= mapData.boss.interval) {
      spawnBoss();
    }
  }

  // Projectiles
  for (var i = projectiles.length - 1; i >= 0; i--) {
    var p = projectiles[i];
    // ── Homing: steer toward projectile's assigned target ──
    var tgt = p.target || targetMob; // fallback to current targetMob
    if (tgt && tgt.alive && tgt.go) {
      var toTarget = tgt.go.position.clone().sub(p.go.position);
      if (toTarget.length() > 0.01) {
        toTarget.normalize();
        p.dir = p.dir.clone().multiplyScalar(0.3).add(toTarget.clone().multiplyScalar(0.7)).normalize();
      }
    }
    p.go.position.add(p.dir.clone().multiplyScalar(p.spd * dt));
    // ── Rotate arrows to face movement direction ──
    if (p.go.userData._isArrow) {
      var lookTarget = p.go.position.clone().add(p.dir);
      p.go.lookAt(lookTarget);
    }
    var hit = false;
    // Hit targeted mob first (priority), then nearest
    if (p.target && p.target.alive && p.go.position.distanceTo(p.target.go.position) < 1.5) {
      dmgMob(p.target, p.dmg, p.elem); if (p.status) applyStatus(p.target, p.status, 3); hit = true;
    } else {
      mobs.forEach(function(m) {
        if (!m.alive || hit || m._isDummy || m === p.target) return;
        if (p.go.position.distanceTo(m.go.position) < 1.2) { dmgMob(m, p.dmg, p.elem); if (p.status) applyStatus(m, p.status, 3); hit = true; }
      });
    }
    if (hit || gameTime - p.sp > 3) { scene.remove(p.go); projectiles.splice(i, 1); }
  }

  // Loot pickup
  if (P.go) {
    for (var j = worldLoot.length - 1; j >= 0; j--) {
      var l = worldLoot[j];
      l.go.rotation.y += dt * 2;
      l.go.position.y = 0.5 + Math.sin(gameTime * 3) * 0.15;
      if (l.ring) { l.ring.position.copy(l.go.position); l.ring.position.y = 0.02; l.ring.rotation.z += dt; }
      if (P.go.position.distanceTo(l.go.position) < 1.5) {
        if (addInv(l.it)) {
          addLog('Picked up ' + l.it.n);
          scene.remove(l.go);
          if (l.ring) scene.remove(l.ring);
          worldLoot.splice(j, 1);
        }
      }
    }
  }

  // Mana regen
  P.mana = Math.min(P.mmana, P.mana + 1.5 * dt);

  // Buff timers
  if (P.buffs && P.buffs.length > 0) {
    for (var bi = P.buffs.length - 1; bi >= 0; bi--) {
      P.buffs[bi].timer -= dt;
      if (P.buffs[bi].timer <= 0) { P.buffs.splice(bi, 1); recalc(); }
    }
    updateBuffsDisplay();
  }

  // Player debuff timers
  if (P.debuffs && P.debuffs.length > 0) {
    for (var dbi = P.debuffs.length - 1; dbi >= 0; dbi--) {
      var pdb = P.debuffs[dbi];
      pdb.timer -= dt;
      if (pdb.type === 'poison' || pdb.type === 'burn') {
        pdb.ticker -= dt;
        if (pdb.ticker <= 0) {
          pdb.ticker = pdb.interval;
          P.hp -= pdb.dmg;
          dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2, 0)), pdb.dmg, pdb.type === 'burn' ? 'fire' : null);
          addDmgTaken(pdb.dmg + ' ' + (pdb.type === 'burn' ? '🔥' : '☠️') + ' tick');
          updateHUD();
          if (P.hp <= 0) playerDied();
        }
      }
      if (pdb.type === 'freeze') P._frozen = true;
      if (pdb.type === 'stun') P._stunned = true;
      if (pdb.timer <= 0) { P.debuffs.splice(dbi, 1); }
    }
    if (P.debuffs.length === 0) { P._frozen = false; P._stunned = false; }
  } else {
    P._frozen = false; P._stunned = false;
  }
  updateStatusBar();

  // ── Mob status effects ──
  for (var si = 0; si < mobs.length; si++) {
    var m = mobs[si];
    if (!m.alive || !m._status || m._isDummy) continue;
    var frozen = false, stunned = false;
    for (var sti = m._status.length - 1; sti >= 0; sti--) {
      var st = m._status[sti];
      st.timer -= dt;
      if (st.type === 'poison' || st.type === 'burn') {
        st.ticker -= dt;
        if (st.ticker <= 0) { st.ticker = st.interval; dmgMob(m, st.dmg); dmgNum(m.go.position.clone().add(new THREE.Vector3(0, 2, 0)), st.dmg, st.type === 'poison' ? null : 'fire'); }
      }
      if (st.type === 'freeze') frozen = true;
      if (st.type === 'stun') stunned = true;
      if (st.timer <= 0) {
        m._status.splice(sti, 1);
        // Reset visual
        if (m.go && m.go.children) {
          for (var ci2 = 0; ci2 < m.go.children.length; ci2++) {
            var c2 = m.go.children[ci2];
            if (c2.material && c2.material._origEmissive !== undefined) {
              c2.material.emissive.set(c2.material._origEmissive);
              c2.material.emissiveIntensity = 0;
            }
          }
        }
      }
    }
    m._frozen = frozen;
    m._stunned = stunned;
  }

  // Target UI + selection ring
  if (targetMob && targetMob.alive) {
    updateTargetUI();
    if (!targetMob.selRing) {
      targetMob.selRing = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 0.75, 24),
        new THREE.MeshBasicMaterial({ color: 0xff4444, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
      );
      targetMob.selRing.rotation.x = -Math.PI / 2;
      scene.add(targetMob.selRing);
    }
    targetMob.selRing.position.copy(targetMob.go.position);
    targetMob.selRing.position.y = 0.08;
  } else {
    if (targetMob && targetMob.selRing) { scene.remove(targetMob.selRing); targetMob.selRing = null; }
  }

  // NPC name labels
  mapObs.npcs.forEach(function(n) {
    if (n.userData.label && n.userData.nd) {
      var wp = new THREE.Vector3(n.userData.nd.p[0], n.userData.nd.p[1] + 2.5, n.userData.nd.p[2]);
      wp.project(camera);
      n.userData.label.style.left = ((wp.x * 0.5 + 0.5) * window.innerWidth) + 'px';
      n.userData.label.style.top  = ((-wp.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      n.userData.label.style.display = wp.z > 1 ? 'none' : 'block';
    }
  });

  updateHUD();
  drawMinimap();
}

function animate() {
  requestAnimationFrame(animate);
  update(Math.min(clock.getDelta(), 0.1));
  renderer.render(scene, camera);
}

// ── Mob AoE attack ──
function mobAoE(m) {
  var pos = m.go.position.clone();
  var range = 4 + (m.def.diff || 1);

  // Visual: expanding fire ring
  var ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, range, 32),
    new THREE.MeshBasicMaterial({ color: m._isBoss ? 0xff2200 : 0xff6600, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(pos.x, 0.1, pos.z);
  ring.userData = { timer: 1.0, maxScale: 3 };
  scene.add(ring);
  // Will be animated in update loop via ringTimer
  if (!window._aoeRings) window._aoeRings = [];
  window._aoeRings.push(ring);

  // Damage everything in range
  var aoeDmg = Math.floor((m.def.atk || 20) * 0.6);
  if (P.go && P.go.position.distanceTo(pos) < range) {
    var playerDmg = Math.max(1, Math.floor(aoeDmg - P.def * 0.25));
    P.hp -= playerDmg;
    addDmgTaken(playerDmg + ' ← ' + m.def.n + ' AoE');
    dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2, 0)), playerDmg, 'fire');
    updateHUD();
    if (P.hp <= 0) playerDied();
  }
  for (var ai = 0; ai < companions.length; ai++) {
    var ac = companions[ai];
    if (!ac.go || ac.alive === false || ac.map !== P.map) continue;
    if (ac.go.position.distanceTo(pos) < range) {
      var aiDmg = Math.max(1, Math.floor(aoeDmg - ac.def * 0.25));
      ac.hp -= aiDmg;
      dmgNum(ac.go.position.clone().add(new THREE.Vector3(0, 2, 0)), aiDmg, 'fire');
      if (ac.hp <= 0) aiDied(ac);
    }
  }
}

// ── Autobot AI ──
function tickBot(dt) {
  if (!P.go || P._frozen || P._stunned) return;
  // Use potions when low
  if (P.hp < P.mhp * 0.5 && hpPotions > 0) {
    useBestHPPotion(); addLog('🤖 Used HP Potion');
  }
  if (P.mana < P.mmana * 0.5 && mpPotions > 0) {
    useBestMPPotion(); addLog('🤖 Used MP Potion');
  }

  // Find nearest alive mob
  var nearest = null, nearestDist = 999;
  for (var i = 0; i < mobs.length; i++) {
    if (!mobs[i].alive || mobs[i]._isDummy) continue;
    var d = P.go.position.distanceTo(mobs[i].go.position);
    if (d < nearestDist) { nearestDist = d; nearest = mobs[i]; }
  }
  if (!nearest) return;

  // Target it
  if (targetMob !== nearest) {
    if (targetMob && targetMob.selRing) { scene.remove(targetMob.selRing); targetMob.selRing = null; }
    targetMob = nearest;
  }

  var dist = P.go.position.distanceTo(nearest.go.position);
  var isRanged = (PCLS === CLASSES.mage || PCLS === CLASSES.priest || PCLS === CLASSES.archer);
  var engageDist = isRanged ? 7.5 : 2.5;

  // Run toward mob if too far
  if (dist > engageDist) {
    var dir = nearest.go.position.clone().sub(P.go.position).normalize();
    P.go.position.x += dir.x * P.spd * dt;
    P.go.position.z += dir.z * P.spd * dt;
    if (dir.length() > 0.01) P.go.rotation.y = Math.atan2(dir.x, dir.z);
  } else {
    // Close enough — attack!
    basicAtk();
    // Use skills if off cooldown
    for (var s = 0; s < P.cds.length; s++) {
      if (P.cds[s] <= 0 && P.mana >= P.skills[s].mana && P.skills[s].dmgMult > 0) {
        castSkill(s);
        break;
      }
    }
  }
}
function drawMinimap() {
  var c = document.getElementById('minimap');
  if (!c) return;
  var ctx = c.getContext('2d');
  var w = c.width, h = c.height;
  ctx.clearRect(0, 0, w, h);

  // World is ~60x60 with player/mobs at ±28. Scale so full range uses ~85% of minimap.
  var scale = 0.48; // 28/0.48 ≈ 58px from center, canvas half = 65px
  var cx = w/2, cy = h/2;

  // Subtle grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 0.5;
  for (var gx = 0; gx < w; gx += 16) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
  }
  for (var gy = 0; gy < h; gy += 16) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
  }

  // World boundary
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - 28/scale, cy - 28/scale, 56/scale, 56/scale);

  // Portals (blue)
  if (mapObs.portals) {
    for (var i = 0; i < mapObs.portals.length; i++) {
      var pp = mapObs.portals[i].userData.pd.p;
      ctx.fillStyle = '#4488ff'; ctx.beginPath(); ctx.arc(cx + pp[0]/scale, cy + pp[2]/scale, 4, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = '#88bbff'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx + pp[0]/scale, cy + pp[2]/scale, 4, 0, Math.PI*2); ctx.stroke();
    }
  }
  // Mobs (orange/red)
  for (var j = 0; j < mobs.length; j++) {
    if (!mobs[j].alive) continue;
    var mp = mobs[j].go.position;
    ctx.fillStyle = mobs[j]._isBoss ? '#ff4444' : '#ff8844';
    ctx.beginPath(); ctx.arc(cx + mp.x/scale, cy + mp.z/scale, mobs[j]._isBoss ? 5 : 3, 0, Math.PI*2); ctx.fill();
  }
  // Player (green) — with glow
  if (P.go) {
    var px = cx + P.go.position.x/scale, py = cy + P.go.position.z/scale;
    ctx.fillStyle = '#44ff44'; ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#88ff88'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI*2); ctx.stroke();
  }
}

window.addEventListener('resize', function() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

animate();
