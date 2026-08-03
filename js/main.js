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
$('hp-potion').addEventListener('click', function() {
  if (hpPotions > 0) { hpPotions--; P.hp = Math.min(P.mhp, P.hp + 40); addLog('Used HP Potion! +40'); updateHUD(); }
  else addLog('No HP potions!');
});
$('hp-potion').addEventListener('touchend', function(e) {
  e.preventDefault();
  if (hpPotions > 0) { hpPotions--; P.hp = Math.min(P.mhp, P.hp + 40); addLog('Used HP Potion!'); updateHUD(); }
  else addLog('No HP potions!');
});
$('mp-potion').addEventListener('click', function() {
  if (mpPotions > 0) { mpPotions--; P.mana = Math.min(P.mmana, P.mana + 40); addLog('Used Mana Potion!'); updateHUD(); }
  else addLog('No mana potions!');
});
$('mp-potion').addEventListener('touchend', function(e) {
  e.preventDefault();
  if (mpPotions > 0) { mpPotions--; P.mana = Math.min(P.mmana, P.mana + 40); addLog('Used Mana Potion!'); updateHUD(); }
  else addLog('No mana potions!');
});

// ── NPC close ──
$('npc-close').addEventListener('click', function() { $('npc-window').style.display = 'none'; });
$('npc-close').addEventListener('touchend', function(e) { e.preventDefault(); $('npc-window').style.display = 'none'; });

// ── Death respawn ──
$('death-respawn').addEventListener('click', function() {
  $('death-popup').style.display = 'none';
  P.hp = P.mhp; P.mana = P.mmana;
  teleport('town'); updateHUD();
});
$('death-respawn').addEventListener('touchend', function(e) {
  e.preventDefault();
  $('death-popup').style.display = 'none';
  P.hp = P.mhp; P.mana = P.mmana;
  teleport('town'); updateHUD();
});

// ── Click targeting ──
var raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2();
window.addEventListener('click', function(e) {
  if (charCreate.style.display !== 'none') return;
  if (e.target.closest('#skill-panel') || e.target.closest('#move-zone') || e.target.closest('#inv-popup')) return;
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

  // Movement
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
    var dist = m.go.position.distanceTo(P.go.position);
    var slotDist = m._slotRad ? m.go.position.distanceTo(m.spawn) : 99;
    var maxChase = m._slotRad || 14;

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
      if (dist < 7 && slotDist < maxChase + 2) m.state = 'chase';
    }
    else if (m.state === 'chase') {
      if (dist > 14 || slotDist > maxChase + 3) {
        m.state = 'patrol'; m.pt = 0; m.ptgt.copy(m.spawn); return;
      }
      var d = P.go.position.clone().sub(m.go.position).normalize();
      m.go.position.x += d.x * m.def.spd * dt;
      m.go.position.z += d.z * m.def.spd * dt;
      if (d.length() > 0.01) m.go.rotation.y = Math.atan2(d.x, d.z);
      if (dist < 2.5) { m.state = 'attack'; m.at = 0; }
    }
    else if (m.state === 'attack') {
      if (dist > 4.5 || slotDist > maxChase + 3) {
        m.state = 'patrol'; m.pt = 0; m.ptgt.copy(m.spawn); return;
      }
      var d = P.go.position.clone().sub(m.go.position).normalize();
      if (d.length() > 0.01) m.go.rotation.y = Math.atan2(d.x, d.z);
      m.at -= dt;
      if (m.at <= 0) {
        var dmg = Math.max(1, m.def.atk - P.def * 0.3);
        P.hp -= dmg;
        dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2, 0)), dmg);
        m.at = 1.0;
        updateHUD();
        if (P.hp <= 0) playerDied();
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

  // Mob respawn — fill empty slots
  if (mapData && mapData.slots && mobs.filter(function(m) { return m.alive && !m._isBoss; }).length < MAX_MOBS && Math.random() < 0.5 * dt) {
    spawnMob();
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
    p.go.position.add(p.dir.clone().multiplyScalar(p.spd * dt));
    var hit = false;
    mobs.forEach(function(m) {
      if (!m.alive || hit) return;
      if (p.go.position.distanceTo(m.go.position) < 1.2) { dmgMob(m, p.dmg); hit = true; }
    });
    if (hit || gameTime - p.sp > 3) { scene.remove(p.go); projectiles.splice(i, 1); }
  }

  // Loot pickup
  if (P.go) {
    for (var j = worldLoot.length - 1; j >= 0; j--) {
      var l = worldLoot[j];
      l.go.rotation.y += dt * 2;
      l.go.position.y = 0.5 + Math.sin(gameTime * 3) * 0.15;
      if (P.go.position.distanceTo(l.go.position) < 1.5) {
        if (addInv(l.it)) {
          addLog('Picked up ' + l.it.n);
          scene.remove(l.go);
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

// ── Mini-map ──
function drawMinimap() {
  var c = document.getElementById('minimap');
  if (!c) return;
  var ctx = c.getContext('2d');
  var w = c.width, h = c.height;
  ctx.clearRect(0, 0, w, h);
  var scale = 1.8, cx = w/2, cy = h/2;

  // Portals (blue)
  if (mapObs.portals) {
    for (var i = 0; i < mapObs.portals.length; i++) {
      var pp = mapObs.portals[i].userData.pd.p;
      ctx.fillStyle = '#4488ff'; ctx.beginPath(); ctx.arc(cx + pp[0]/scale, cy + pp[2]/scale, 3, 0, Math.PI*2); ctx.fill();
    }
  }
  // Mobs (orange/red)
  for (var j = 0; j < mobs.length; j++) {
    if (!mobs[j].alive) continue;
    var mp = mobs[j].go.position;
    ctx.fillStyle = mobs[j]._isBoss ? '#ff4444' : '#ff8844';
    ctx.beginPath(); ctx.arc(cx + mp.x/scale, cy + mp.z/scale, mobs[j]._isBoss ? 4 : 2, 0, Math.PI*2); ctx.fill();
  }
  // Player (green)
  if (P.go) {
    ctx.fillStyle = '#44ff44'; ctx.beginPath(); ctx.arc(cx + P.go.position.x/scale, cy + P.go.position.z/scale, 3, 0, Math.PI*2); ctx.fill();
  }
}

window.addEventListener('resize', function() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

animate();
