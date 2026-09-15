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
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

var scene = new THREE.Scene();
var camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 1, 250);
camera.position.set(15, 20, 15);
camera.lookAt(0, 0, 0);

scene.add(new THREE.AmbientLight(0x8899aa, 1.3));
var sun = new THREE.DirectionalLight(0xffeedd, 3);
sun.position.set(40, 60, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -40;
sun.shadow.camera.right = 40;
sun.shadow.camera.top = 40;
sun.shadow.camera.bottom = -40;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 200;
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.02;
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);
scene.add(sun.target);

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
  if (e.key === '4') castUltimate();
});
window.addEventListener('keyup', function(e) { keys[e.key.toLowerCase()] = false; });

// ── Joystick (Brawl Stars-like: appears where you touch on left half) ──
(function() {
  var zone = $('move-zone'), stick = $('move-stick'), thumb = stick.querySelector('.thumb');
  var id = null, bx = 0, by = 0;

  function startAt(clientX, clientY, tid) {
    id = tid; bx = clientX; by = clientY;
    stick.style.left = clientX + 'px';
    stick.style.top  = clientY + 'px';
    stick.style.display = 'block';
  }
  function moveTo(clientX, clientY) {
    var dx = clientX - bx, dy = clientY - by;
    var mag = Math.sqrt(dx * dx + dy * dy);
    if (mag < 8) { // deadzone: tiny touches don't move the hero
      thumb.style.transform = 'translate(-50%,-50%)';
      moveInput.set(0, 0);
      return;
    }
    var dist = Math.min(60, mag);
    var ang = Math.atan2(dy, dx);
    var nx = Math.cos(ang), ny = Math.sin(ang);
    thumb.style.transform = 'translate(-50%,-50%) translate(' + nx * dist + 'px,' + ny * dist + 'px)';
    moveInput.set(nx * (dist / 60), -ny * (dist / 60));
  }
  function release() {
    id = null; stick.style.display = 'none';
    thumb.style.transform = 'translate(-50%,-50%)'; moveInput.set(0, 0);
  }

  // Touch: entire left half of the screen acts as the joystick zone
  function onJoystickSurface(t) {
    // Only start the joystick on empty space (the 3D canvas), never on UI elements —
    // otherwise preventDefault() would block taps on buttons/panels.
    return t === renderer.domElement || t === document.body || t === document.documentElement;
  }

  document.addEventListener('touchstart', function(e) {
    if (id !== null) return;
    var t = e.changedTouches[0];
    if (t.clientX > window.innerWidth * 0.5) return; // only left half
    if (!onJoystickSurface(e.target)) return; // let UI elements handle their own taps
    e.preventDefault();
    startAt(t.clientX, t.clientY, t.identifier);
  }, { passive: false });
  document.addEventListener('touchmove', function(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier !== id) continue;
      moveTo(t.clientX, t.clientY);
    }
  }, { passive: false });
  document.addEventListener('touchend', function(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier !== id) continue;
      release();
    }
  });
  document.addEventListener('touchcancel', release);

  // Mouse support (desktop testing)
  var mouseDown = false;
  document.addEventListener('mousedown', function(e) {
    if (e.clientX > window.innerWidth * 0.5) return;
    if (!onJoystickSurface(e.target)) return;
    mouseDown = true;
    startAt(e.clientX, e.clientY, 'mouse');
  });
  document.addEventListener('mousemove', function(e) {
    if (!mouseDown) return;
    moveTo(e.clientX, e.clientY);
  });
  document.addEventListener('mouseup', function() {
    if (!mouseDown) return;
    mouseDown = false;
    release();
  });
})();

// ── Skill & Attack buttons ──
skEls.forEach(function(el, i) {
  el.addEventListener('click', function() { castSkill(i); });
  el.addEventListener('touchend', function(e) { e.preventDefault(); castSkill(i); });
});
var ultEl = $('ult-btn');
if (ultEl) {
  ultEl.addEventListener('click', function() { castUltimate(); });
  ultEl.addEventListener('touchend', function(e) { e.preventDefault(); castUltimate(); });
}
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
  if (botActive && P.go) { _botAnchor = P.go.position.clone(); }
  addLog(botActive ? '🤖 Autobot ON' : '🤖 Autobot OFF');
});

// ── Autobot settings popup ──
$('bot-settings-btn').addEventListener('click', function() {
  $('bot-hp-pct').value = Math.round(botHPThreshold * 100);
  $('bot-mp-pct').value = Math.round(botMPThreshold * 100);
  $('bot-move').checked = botCanMove;
  $('bot-autopickup').checked = autoPickup;
  $('bot-radius').value = botMoveRadius;
  $('bot-hp-pct-label').textContent = Math.round(botHPThreshold * 100) + '%';
  $('bot-mp-pct-label').textContent = Math.round(botMPThreshold * 100) + '%';
  $('bot-radius-label').textContent = botMoveRadius;
  $('bot-settings-popup').style.display = 'block';
});
$('bot-settings-close').addEventListener('click', function() {
  $('bot-settings-popup').style.display = 'none';
  autoSave();
});
$('bot-hp-pct').addEventListener('input', function() {
  botHPThreshold = parseInt(this.value) / 100;
  $('bot-hp-pct-label').textContent = this.value + '%';
});
$('bot-mp-pct').addEventListener('input', function() {
  botMPThreshold = parseInt(this.value) / 100;
  $('bot-mp-pct-label').textContent = this.value + '%';
});
$('bot-move').addEventListener('change', function() {
  botCanMove = this.checked;
  if (botCanMove && P.go) { _botAnchor = P.go.position.clone(); }
});
$('bot-autopickup').addEventListener('change', function() {
  autoPickup = this.checked;
});
$('bot-radius').addEventListener('input', function() {
  botMoveRadius = parseInt(this.value);
  $('bot-radius-label').textContent = this.value;
  if (P.go) { _botAnchor = P.go.position.clone(); }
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
$('menu-pickup').addEventListener('click', pickupNearby);
$('menu-pickup').addEventListener('touchend', function(e) { e.preventDefault(); pickupNearby(); });
$('char-close').addEventListener('click', function() { $('char-popup').style.display = 'none'; });
$('char-close').addEventListener('touchend', function(e) { e.preventDefault(); $('char-popup').style.display = 'none'; });

// ── Stat allocation ──
document.querySelectorAll('.stat-btn').forEach(function(b) {
  b.addEventListener('click', function() {
    if (P.statPts <= 0) { addLog('No stat points!'); return; }
    var s = b.dataset.stat;
    if (P[s] >= 255) { addLog(s.toUpperCase() + ' is maxed (255)!'); return; }
    P[s]++; P.statPts--;
    recalc(); updateCharTab(); updateHUD(); autoSave();
    addLog('+1 ' + s.toUpperCase());
  });
  b.addEventListener('touchend', function(e) {
    e.preventDefault();
    if (P.statPts <= 0) return;
    var s = b.dataset.stat;
    if (P[s] >= 255) { addLog(s.toUpperCase() + ' is maxed (255)!'); return; }
    P[s]++; P.statPts--;
    recalc(); updateCharTab(); updateHUD(); autoSave();
  });
});

// ── Potion buttons ──
$('hp-potion').addEventListener('click', useBestHPPotion);
$('hp-potion').addEventListener('touchend', function(e) { e.preventDefault(); useBestHPPotion(); });
$('mp-potion').addEventListener('click', useBestMPPotion);
$('mp-potion').addEventListener('touchend', function(e) { e.preventDefault(); useBestMPPotion(); });

var _potionCD = 0;

function useBestHPPotion() {
  if (hpPotions <= 0) { addLog('No HP potions!'); return; }
  var now = performance.now() / 1000;
  if (now < _potionCD) return; // cooldown active
  _potionCD = now + 2; // 2s cooldown
  hpPotions--;
  var heal = bestPotHeal() || 40;
  P.hp = Math.min(P.mhp, P.hp + heal);
  addLog('Used HP Potion +' + heal);
  trackBestPotion(); updateHUD();
}

function useBestMPPotion() {
  if (mpPotions <= 0) { addLog('No MP potions!'); return; }
  var now = performance.now() / 1000;
  if (now < _potionCD) return; // cooldown active
  _potionCD = now + 2; // 2s cooldown
  mpPotions--;
  var mana = bestPotMana() || 40;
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
  // Only raycast when clicking the 3D canvas / empty space, never on UI elements.
  if (e.target !== renderer.domElement && e.target !== document.body && e.target !== document.documentElement) return;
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
  // Portals — open destination menu
  var ph = raycaster.intersectObjects(mapObs.portals, true);
  if (ph.length > 0) {
    var hg = ph[0].object;
    for (var j = 0; j < mapObs.portals.length; j++) {
      var p = mapObs.portals[j], pp = hg;
      while (pp) { if (pp === p) { openTravelMenu(p.userData.pd); return; } pp = pp.parent; }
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
          clearSelRing(targetMob);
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
    clearSelRing(targetMob);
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
  mobs.forEach(function(m) { clearSelRing(m); });
});

// ── Clear a mob's selection ring + floating target marker ──
function clearSelRing(m) {
  if (!m) return;
  if (m.selRing) { scene.remove(m.selRing); m.selRing = null; }
  if (m.tgtMarker) { scene.remove(m.tgtMarker); m.tgtMarker = null; }
}

// ── Game loop ──
var clock = new THREE.Clock();

function update(dt) {
  if (!P.go) return;
  gameTime += dt;

  // ── Animations (idle bob, run, attack, hit, cast, die) ──
  tickAnims(dt);

  // ── AI Companions ──
  tickCompanions(dt);
  tickAIParties(dt);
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
      var mapBound = (mapData && mapData.size) ? mapData.size / 2 - 5 : 40;
      P.go.position.x = Math.max(-mapBound, Math.min(mapBound, P.go.position.x));
      P.go.position.z = Math.max(-mapBound, Math.min(mapBound, P.go.position.z));
      if (mv.length() > 0.01) P.go.rotation.y = Math.atan2(mv.x, mv.z);
    }
  }

  // Camera
  camera.position.lerp(P.go.position.clone().add(new THREE.Vector3(12, 18, 12)), 4 * dt);
  // ── Screen shake (decays over time) ──
  if (_shake > 0.001) {
    var sh = _shake;
    camera.position.x += (Math.random() - 0.5) * sh;
    camera.position.y += (Math.random() - 0.5) * sh * 0.6;
    camera.position.z += (Math.random() - 0.5) * sh;
    _shake = Math.max(0, _shake - dt * 1.6);
  }
  camera.lookAt(P.go.position);

  // Keep the shadow light centered on the player for crisp, stable shadows
  sun.position.set(P.go.position.x + 40, 60, P.go.position.z + 20);
  sun.target.position.set(P.go.position.x, 0, P.go.position.z);

  // Cooldowns (radial sweep + numeric countdown)
  P.cds.forEach(function(cd, i) {
    if (cd > 0) {
      P.cds[i] -= dt;
      var ov = skEls[i].querySelector('.cd-overlay');
      var sw = skEls[i].querySelector('.cd-sweep');
      if (P.cds[i] > 0) {
        if (ov) { ov.style.display = 'flex'; ov.textContent = P.cds[i].toFixed(1); }
        if (sw) {
          sw.style.display = 'block';
          var total = P.skills[i] ? P.skills[i].cd : 1;
          var angle = Math.max(0, P.cds[i] / total) * 360;
          sw.style.background = 'conic-gradient(rgba(0,0,0,0.75) ' + angle + 'deg, transparent ' + angle + 'deg)';
        }
      } else {
        if (ov) ov.style.display = 'none';
        if (sw) sw.style.display = 'none';
      }
    }
  });

  // Potion cooldown indicator (shared 2s cooldown across all potions)
  var potNow = performance.now() / 1000;
  var potRem = Math.max(0, _potionCD - potNow);
  var potTotal = 2;
  ['hp-potion', 'mp-potion'].forEach(function(pid) {
    var pbtn = $(pid);
    if (!pbtn) return;
    var pov = pbtn.querySelector('.cd-overlay');
    var psw = pbtn.querySelector('.cd-sweep');
    if (potRem > 0) {
      if (pov) { pov.style.display = 'flex'; pov.textContent = potRem.toFixed(1); }
      if (psw) {
        psw.style.display = 'block';
        var pangle = Math.max(0, potRem / potTotal) * 360;
        psw.style.background = 'conic-gradient(rgba(0,0,0,0.75) ' + pangle + 'deg, transparent ' + pangle + 'deg)';
      }
    } else {
      if (pov) pov.style.display = 'none';
      if (psw) psw.style.display = 'none';
    }
  });

  // ── Ultimate button (Lv.50) — show/hide + cooldown ──
  if (ultEl) {
    var usk = P.ultimateSkill;
    if (usk && P.lv >= usk.lvlReq) {
      if (ultEl.style.display === 'none') ultEl.style.display = 'flex';
      var uic = $('ult-icon');
      if (uic && uic.textContent !== usk.icon) uic.textContent = usk.icon;
      // Tick cooldown down to 0 (never negative)
      if (P.ultimateCd > 0) P.ultimateCd = Math.max(0, P.ultimateCd - dt);
      var uov = ultEl.querySelector('.cd-overlay');
      var usw = ultEl.querySelector('.cd-sweep');
      if (P.ultimateCd > 0) {
        if (uov) { uov.style.display = 'flex'; uov.textContent = P.ultimateCd.toFixed(1); }
        if (usw) {
          usw.style.display = 'block';
          var uangle = Math.max(0, P.ultimateCd / usk.cd) * 360;
          usw.style.background = 'conic-gradient(rgba(0,0,0,0.75) ' + uangle + 'deg, transparent ' + uangle + 'deg)';
        }
      } else {
        // Always clear the overlay when the cooldown is ready (prevents a frozen countdown)
        if (uov) uov.style.display = 'none';
        if (usw) usw.style.display = 'none';
      }
    } else {
      ultEl.style.display = 'none';
    }
  }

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
        // Attack swing animation
        playAnim(m.go, 'attack', { dur: 0.25 });
        // Damage formula: atk reduced by target defense
        var rawDmg = m.def.atk;
        var defReduce = targetIsAI ? (targetObj ? targetObj.def * 0.35 : 5) : P.def * 0.35;
        var dmg = Math.max(1, Math.floor(rawDmg - defReduce));
        if (targetIsAI && targetObj) {
          var aiTaken = Math.ceil(dmg * (1 + (targetObj.dmgTaken || 0)));
          targetObj.hp -= aiTaken;
          aiLearn(targetObj, 'hit', { mobName: m.def.n, dmg: aiTaken });
          dmgNum(targetObj.go.position.clone().add(new THREE.Vector3(0, 2, 0)), dmg);
          if (targetObj.hp <= 0) {
            aiDied(targetObj);
          }
        } else {
          var pTaken = Math.ceil(dmg * (1 + (P.dmgTaken || 0)));
          P.hp -= pTaken;
          _lastHitBy = m.def.n; _lastHitDmg = pTaken;
          addDmgTaken(dmg + ' ← ' + m.def.n);
          // Mob debuff chance
          applyPlayerDebuff(m);
          if (stealthed) breakStealth();
          dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2, 0)), dmg);
          updateHUD();
          if (P.hp <= 0) playerDied();
        }
        // ── Boss enrage: faster + more AoE below 50% HP ──
        var enraged = m._isBoss && m.hp < m.mhp * 0.5;
        m.at = enraged ? 0.55 : 1.0;

        // ── AoE skill for powerful monsters (diff 3+) ──
        var aoeChance = enraged ? 0.6 : 0.3;
        if ((m._isBoss || (m.def.diff || 1) >= 3) && Math.random() < aoeChance) {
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

  // Mob respawn — independent per-mob timers (Knight Online style)
  if (mapData && mapData.slots) {
    var aliveNonBoss = 0;
    for (var mi = 0; mi < mobs.length; mi++) {
      if (mobs[mi].alive && !mobs[mi]._isBoss && !mobs[mi]._isDummy) aliveNonBoss++;
    }
    // Tick down each slot's pending respawn timers
    for (var si = 0; si < _slotRespawns.length; si++) {
      var pend = _slotRespawns[si];
      if (!pend) continue;
      for (var ri = pend.length - 1; ri >= 0; ri--) {
        pend[ri].timer -= dt;
        if (pend[ri].timer <= 0) {
          pend.splice(ri, 1);
          if (aliveNonBoss < MAX_MOBS) {
            spawnMob(si); // spawn directly into this slot
            aliveNonBoss++;
          }
        }
      }
      if (pend.length === 0) _slotRespawns[si] = null;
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
    var tgt = p.noHoming ? null : (p.target || targetMob); // fallback to current targetMob
    if (tgt && tgt.alive && tgt.go) {
      var toTarget = tgt.go.position.clone().sub(p.go.position);
      if (toTarget.length() > 0.01) {
        toTarget.normalize();
        p.dir = p.dir.clone().multiplyScalar(0.3).add(toTarget.clone().multiplyScalar(0.7)).normalize();
      }
    }
    p.go.position.add(p.dir.clone().multiplyScalar(p.spd * dt));
    // ── Rotate arrows and spells to face movement direction ──
    if (p.go.userData._isArrow || p.go.userData._isSpell) {
      var lookTarget = p.go.position.clone().add(p.dir);
      p.go.lookAt(lookTarget);
    }
    var hit = false;
    // Hit targeted mob first (priority), then nearest
    if (p.target && p.target.alive && p.go.position.distanceTo(p.target.go.position) < 1.5) {
      dmgMob(p.target, p.dmg, p.elem, { crit: p.crit, proc: true }); if (p.status) applyStatus(p.target, p.status, 3); hit = true;
      if (p.crit) addShake(0.15);
    } else {
      mobs.forEach(function(m) {
        if (!m.alive || hit || m._isDummy || m === p.target) return;
        if (p.go.position.distanceTo(m.go.position) < 1.2) { dmgMob(m, p.dmg, p.elem, { crit: p.crit, proc: true }); if (p.status) applyStatus(m, p.status, 3); hit = true; }
      });
    }
    if (hit || gameTime - p.sp > 3) { scene.remove(p.go); projectiles.splice(i, 1); }
  }

  // Loot pickup (auto-pickup with toggle)
  if (P.go) {
    var pickupRadius = autoPickup ? 3.5 : 1.5;
    for (var j = worldLoot.length - 1; j >= 0; j--) {
      var l = worldLoot[j];
      // Despawn old loot so the map floor doesn't fill with permanent drops
      if (gameTime - (l.sp || 0) > (l.chest ? 300 : 120)) {
        scene.remove(l.go);
        if (l.ring) scene.remove(l.ring);
        if (l.beam) scene.remove(l.beam);
        worldLoot.splice(j, 1);
        continue;
      }
      if (l.chest) {
        // Chests bob gently, don't spin
        l.go.position.y = 0.05 + Math.sin(gameTime * 2) * 0.1;
      } else {
        l.go.rotation.y += dt * 2;
        l.go.position.y = 0.5 + Math.sin(gameTime * 3) * 0.15;
      }
      if (l.ring) { l.ring.position.copy(l.go.position); l.ring.position.y = l.chest ? 0.03 : 0.02; l.ring.rotation.z += dt; }
      if (l.beam) {
        l.beam.position.copy(l.go.position); l.beam.position.y = 1.7;
        l.beam.material.opacity = 0.25 + Math.sin(gameTime * 4 + (l.beamPhase || 0)) * 0.15;
      }
      if (P.go.position.distanceTo(l.go.position) < pickupRadius) {
        if (addInv(l.it)) {
          addLog(l.chest ? 'Opened ' + l.it.n + ' from a chest!' : 'Picked up ' + l.it.n);
          if (l.chest && l.bonusGold) { gold += l.bonusGold; addLog('💰 +' + l.bonusGold + ' from the chest!'); updateHUD(); }
          scene.remove(l.go);
          if (l.ring) scene.remove(l.ring);
          if (l.beam) scene.remove(l.beam);
          worldLoot.splice(j, 1);
        }
      }
    }
  }

  // HP & Mana regen
  P.hp = Math.min(P.mhp, P.hp + 3 * dt);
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

  // Target UI + selection ring + floating marker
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
    if (!targetMob.tgtMarker) {
      targetMob.tgtMarker = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.45, 4),
        new THREE.MeshBasicMaterial({ color: 0xffcc00, transparent: true, opacity: 0.9 })
      );
      targetMob.tgtMarker.rotation.x = Math.PI;
      scene.add(targetMob.tgtMarker);
    }
    targetMob.tgtMarker.position.copy(targetMob.go.position);
    targetMob.tgtMarker.position.y = targetMob.go.position.y + 2.6 + Math.sin(Date.now() * 0.006) * 0.12;
  } else {
    clearSelRing(targetMob);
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

  // ── Particle effects (explosions/gibs) ──
  for (var fi = _fx.length - 1; fi >= 0; fi--) {
    var fx = _fx[fi];
    fx.t += dt;
    if (fx.t >= fx.life) { scene.remove(fx.mesh); _fx.splice(fi, 1); continue; }
    fx.mesh.position.addScaledVector(fx.v, dt);
    fx.v.y -= 7 * dt; // gravity
    fx.mesh.scale.setScalar(Math.max(0.05, 1 - fx.t / fx.life));
  }

  // ── Combo / kill streak timer ──
  if (_comboTimer > 0) {
    _comboTimer -= dt;
    if (_comboTimer <= 0) { _combo = 0; updateComboUI(); }
  }

  // ── Boss HP bar ──
  var bossMob = null;
  for (var bi = 0; bi < mobs.length; bi++) {
    if (mobs[bi]._isBoss && mobs[bi].alive) { bossMob = mobs[bi]; break; }
  }
  if (bossMob) {
    var bossWrap = document.getElementById('boss-bar-wrap');
    if (bossWrap && bossWrap.style.display === 'none' && typeof showBossBar === 'function') {
      showBossBar(bossMob.def.n, bossMob.mhp);
    }
    if (typeof updateBossBar === 'function') updateBossBar(bossMob.hp, bossMob.mhp);
  } else {
    if (typeof hideBossBar === 'function') hideBossBar();
  }

  if (typeof checkReachQuest === 'function') checkReachQuest();
  if (typeof tickAuction === 'function') tickAuction();

  // ── Set aura (full item-set bonus glow around the hero) ──
  if (P.go) {
    P.go.userData = P.go.userData || {};
    var setB = (typeof getActiveSetBonus === 'function') ? getActiveSetBonus() : null;
    if (setB && setB.set.clr !== undefined) {
      if (!P.go.userData._setAura) {
        var aura = new THREE.Mesh(
          new THREE.RingGeometry(0.9, 1.15, 40),
          new THREE.MeshBasicMaterial({ color: setB.set.clr, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
        );
        aura.rotation.x = -Math.PI / 2;
        aura.position.y = 0.1;
        P.go.add(aura);
        P.go.userData._setAura = aura;
      }
      var au = P.go.userData._setAura;
      au.rotation.z += dt * 0.6;
      au.material.opacity = 0.35 + Math.sin(performance.now() / 380) * 0.15;
      if (au.material.color.getHex() !== setB.set.clr) au.material.color.set(setB.set.clr);
    } else if (P.go.userData._setAura) {
      P.go.remove(P.go.userData._setAura);
      P.go.userData._setAura = null;
    }
  }

  // ── Weapon burn (upgrade +7 elemental flames, scales with level) ──
  if (P.go && typeof equip !== 'undefined' && equip.weapon1 && (equip.weapon1.upg || 0) >= 7) {
    var wu = equip.weapon1;
    var wg = null;
    for (var wci = 0; wci < P.go.children.length; wci++) {
      var wch = P.go.children[wci];
      if (wch.userData && wch.userData._gear === 'weapon') { wg = wch; break; }
    }
    if (wg) {
      if (!wg.userData._burnFx) {
        var encKey = (typeof itemEnchant === 'function') ? itemEnchant(wu) : 'flame';
        var eInfo = (typeof ENCHANTS !== 'undefined' && ENCHANTS[encKey]) ? ENCHANTS[encKey] : ENCHANTS.flame;
        wg.traverse(function(o) {
          if (o.material && o.material.emissive && o.material.emissive.set) {
            o.material.emissive.set(eInfo.clr);
            o.material.emissiveIntensity = Math.min(1.6, 0.35 + ((wu.upg || 7) - 6) * 0.22);
          }
        });
        var fc = wu.upg >= 11 ? 3 : (wu.upg >= 9 ? 2 : 1);
        var fg = new THREE.Group();
        for (var f = 0; f < fc; f++) {
          var cone = new THREE.Mesh(
            new THREE.ConeGeometry(0.09, 0.34, 5),
            new THREE.MeshBasicMaterial({ color: eInfo.clr, transparent: true, opacity: 0.85, depthWrite: false })
          );
          cone.position.set((f - (fc - 1) / 2) * 0.13, 1.05, 0);
          cone.userData = { _burnFlame: true, baseY: cone.position.y, phase: f * 1.3 };
          fg.add(cone);
        }
        wg.add(fg);
        wg.userData._burnFx = fg;
      }
      var tNow = performance.now() / 1000;
      var fg = wg.userData._burnFx;
      for (var fi = 0; fi < fg.children.length; fi++) {
        var cone = fg.children[fi];
        if (!cone.userData || !cone.userData._burnFlame) continue;
        var ph = cone.userData.phase || 0;
        cone.scale.setScalar(0.7 + Math.sin(tNow * 8 + ph) * 0.3);
        cone.position.y = cone.userData.baseY + Math.sin(tNow * 5 + ph) * 0.08;
        cone.material.opacity = 0.6 + Math.sin(tNow * 9 + ph) * 0.25;
      }
    }
  }

  updateHUD();
  drawMinimap();
}

function animate() {
  requestAnimationFrame(animate);
  var dt = Math.min(clock.getDelta(), 0.1);
  try {
    if (_hitStop > 0) {
      // Freeze-frame on big impacts: keep rendering, pause simulation briefly
      _hitStop -= dt;
    } else {
      update(dt);
    }
  } catch (e) {
    // Never let a single bad frame blank the screen — log once, but ALWAYS render below.
    if (!window._renderErrLogged) { window._renderErrLogged = true; console.error('Render error:', e); }
  }
  // Always render, even if update() threw, so the screen never flickers/stalls.
  renderer.render(scene, camera);
}

// ── Mob AoE attack (telegraphed: warning ring, then damage) ──
function mobAoE(m) {
  var pos = m.go.position.clone();
  var range = 4 + (m.def.diff || 1);
  if (m._isBoss) range += 2;

  // Telegraph ring (visible warning before damage)
  var ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, range, 32),
    new THREE.MeshBasicMaterial({ color: m._isBoss ? 0xff2200 : 0xff6600, side: THREE.DoubleSide, transparent: true, opacity: 0.4 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(pos.x, 0.1, pos.z);
  scene.add(ring);

  var delay = m._isBoss ? 900 : 650; // ms

  // Cast wind-up animation + charge visual before the AoE lands
  playAnim(m.go, 'cast', { clr: m._isBoss ? 0xff2200 : 0xff6600, dur: delay / 1000 });
  showCastCharge(pos, m._isBoss ? 0xff2200 : 0xff6600, delay / 1000);

  var t0 = performance.now();
  function pulse() {
    var el = performance.now() - t0;
    if (el >= delay) { scene.remove(ring); return; }
    var p = el / delay;
    ring.scale.set(0.5 + p * 0.5, 1, 0.5 + p * 0.5);
    ring.material.opacity = 0.3 + p * 0.55;
    requestAnimationFrame(pulse);
  }
  pulse();

  // Apply damage after telegraph delay
  setTimeout(function() {
    if (!m.alive) return;
    applyMobAoE(m, pos, range);
  }, delay);
}

function applyMobAoE(m, pos, range) {
  var aoeDmg = Math.floor((m.def.atk || 20) * 0.6);
  if (P.go && !P.dead && P.go.position.distanceTo(pos) < range) {
    var playerDmg = Math.max(1, Math.floor(aoeDmg - P.def * 0.25));
    var paoeTaken = Math.ceil(playerDmg * (1 + (P.dmgTaken || 0)));
    P.hp -= paoeTaken;
    _lastHitBy = m.def.n; _lastHitDmg = paoeTaken;
    addDmgTaken(playerDmg + ' ← ' + m.def.n + ' AoE');
    dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2, 0)), playerDmg, 'fire');
    addShake(0.25);
    updateHUD();
    if (P.hp <= 0) playerDied();
  }
  for (var ai = 0; ai < companions.length; ai++) {
    var ac = companions[ai];
    if (!ac.go || ac.alive === false || ac.map !== P.map) continue;
    if (ac.go.position.distanceTo(pos) < range) {
      var aiDmg = Math.max(1, Math.floor(aoeDmg - ac.def * 0.25));
      var aaoeTaken = Math.ceil(aiDmg * (1 + (ac.dmgTaken || 0)));
      ac.hp -= aaoeTaken;
      dmgNum(ac.go.position.clone().add(new THREE.Vector3(0, 2, 0)), aiDmg, 'fire');
      if (ac.hp <= 0) aiDied(ac);
    }
  }
}

// ── Particle explosion (gibs on kill) ──
function spawnExplosion(pos, color, count, spd) {
  count = count || 10;
  spd = spd || 4;
  for (var i = 0; i < count; i++) {
    var sz = 0.05 + Math.random() * 0.11;
    var p = new THREE.Mesh(new THREE.SphereGeometry(sz, 5, 4), bmat(color));
    p.position.copy(pos);
    p.position.y += 0.4 + Math.random() * 0.7;
    var v = new THREE.Vector3((Math.random() - 0.5), Math.random() * 0.9 + 0.25, (Math.random() - 0.5));
    v.normalize().multiplyScalar(spd * (0.35 + Math.random() * 0.8));
    scene.add(p);
    _fx.push({ mesh: p, v: v, life: 0.45 + Math.random() * 0.45, t: 0 });
  }
}

// ── Pick up all nearby loot (QoL magnet) ──
function pickupNearby() {
  if (!P.go || worldLoot.length === 0) { addLog('No loot nearby.'); return; }
  var radius = 8;
  var picked = 0;
  for (var j = worldLoot.length - 1; j >= 0; j--) {
    var l = worldLoot[j];
    if (P.go.position.distanceTo(l.go.position) <= radius) {
      if (addInv(l.it)) {
        picked++;
        if (l.chest && l.bonusGold) { gold += l.bonusGold; addLog('💰 +' + l.bonusGold + ' from the chest!'); }
        scene.remove(l.go);
        if (l.ring) scene.remove(l.ring);
        if (l.beam) scene.remove(l.beam);
        worldLoot.splice(j, 1);
      }
    }
  }
  addLog(picked > 0 ? '🧲 Picked up ' + picked + ' item' + (picked > 1 ? 's' : '') : 'No loot nearby.');
}

// ── Autobot AI ──
function tickBot(dt) {
  if (!P.go || P._frozen || P._stunned) return;
  // Use potions when low (configurable thresholds)
  if (P.hp < P.mhp * botHPThreshold && hpPotions > 0) {
    useBestHPPotion(); addLog('🤖 Used HP Potion');
  }
  if (P.mana < P.mmana * botMPThreshold && mpPotions > 0) {
    useBestMPPotion(); addLog('🤖 Used MP Potion');
  }

  // Find nearest alive mob within move radius
  var nearest = null, nearestDist = 999;
  for (var i = 0; i < mobs.length; i++) {
    if (!mobs[i].alive || mobs[i]._isDummy) continue;
    var d = P.go.position.distanceTo(mobs[i].go.position);
    if (_botAnchor && d > botMoveRadius) continue; // respect move radius
    if (d < nearestDist) { nearestDist = d; nearest = mobs[i]; }
  }
  if (!nearest) return;

  // Target it
  if (targetMob !== nearest) {
    clearSelRing(targetMob);
    targetMob = nearest;
  }

  var dist = P.go.position.distanceTo(nearest.go.position);
  var isRanged = (PCLS === CLASSES.mage || PCLS === CLASSES.priest || PCLS === CLASSES.archer);
  var engageDist = isRanged ? 7.5 : 2.5;

  // Run toward mob if too far (respect move toggle)
  if (dist > engageDist && botCanMove) {
    var dir = nearest.go.position.clone().sub(P.go.position).normalize();
    P.go.position.x += dir.x * P.spd * dt;
    P.go.position.z += dir.z * P.spd * dt;
    if (dir.length() > 0.01) P.go.rotation.y = Math.atan2(dir.x, dir.z);
  } else if (dist <= engageDist) {
    // Close enough — attack!
    basicAtk();
    // Use the STRONGEST skill off cooldown (not just first available)
    var bestS = -1, bestDmg = -1;
    for (var s = 0; s < P.cds.length; s++) {
      var sk = P.skills[s];
      if (P.cds[s] <= 0 && P.mana >= sk.mana && sk.dmgMult > 0) {
        if ((sk.dmgMult || 0) > bestDmg) { bestDmg = sk.dmgMult; bestS = s; }
      }
    }
    if (bestS >= 0) castSkill(bestS);
    // Fire the ultimate when it's ready and worth it (3+ mobs nearby)
    if (P.ultimateSkill && P.lv >= P.ultimateSkill.lvlReq && P.ultimateCd <= 0 && P.mana >= P.ultimateSkill.mana) {
      var nearby = 0;
      for (var nm = 0; nm < mobs.length; nm++) {
        if (mobs[nm].alive && !mobs[nm]._isDummy && P.go.position.distanceTo(mobs[nm].go.position) <= (P.ultimateSkill.range || 12)) nearby++;
      }
      if (nearby >= 3) castUltimate();
    }
  }
}
function drawMinimap() {
  var c = document.getElementById('minimap');
  if (!c) return;
  var ctx = c.getContext('2d');
  var w = c.width, h = c.height;
  ctx.clearRect(0, 0, w, h);

  // World size varies per map (town 90, Eslant 200). Map the full area to the canvas.
  var mapSize2 = (mapData && mapData.size) ? mapData.size : 90;
  var halfWorld = mapSize2 / 2;
  var scale = halfWorld / 80;
  var cx = w / 2, cy = h / 2;
  var half = halfWorld / scale;

  // Map area background + boundary (clearly visible)
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(cx - half, cy - half, half * 2, half * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - half, cy - half, half * 2, half * 2);

  // Subtle grid
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 0.5;
  for (var gx = 0; gx <= half * 2; gx += 16) {
    ctx.beginPath(); ctx.moveTo(cx - half + gx, cy - half); ctx.lineTo(cx - half + gx, cy + half); ctx.stroke();
  }
  for (var gy = 0; gy <= half * 2; gy += 16) {
    ctx.beginPath(); ctx.moveTo(cx - half, cy - half + gy); ctx.lineTo(cx + half, cy - half + gy); ctx.stroke();
  }

  function dot(x, y, r, fill, outline) {
    if (outline) { ctx.fillStyle = outline; ctx.beginPath(); ctx.arc(x, y, r + 1, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  // Portals (blue; purple for the dungeon gate)
  if (mapObs.portals) {
    for (var i = 0; i < mapObs.portals.length; i++) {
      var pd = mapObs.portals[i].userData.pd;
      var pp = pd.p;
      dot(cx + pp[0] / scale, cy + pp[2] / scale, 5, pd.kind === 'dungeon' ? '#aa44ff' : '#4488ff', pd.kind === 'dungeon' ? '#220033' : '#001122');
    }
  }
  // Mobs (orange, red for bosses) — spread across the whole map
  for (var j = 0; j < mobs.length; j++) {
    if (!mobs[j].alive) continue;
    var mp = mobs[j].go.position;
    dot(cx + mp.x / scale, cy + mp.z / scale, mobs[j]._isBoss ? 6 : 3.5, mobs[j]._isBoss ? '#ff4444' : '#ff8844', '#1a0a00');
  }
  // Player (green) with glow
  if (P.go) {
    dot(cx + P.go.position.x / scale, cy + P.go.position.z / scale, 5, '#44ff44', '#002200');
  }
  // Party members (yellow dots)
  for (var ppi = 0; ppi < partyMembers.length; ppi++) {
    var pc = companions[partyMembers[ppi]];
    if (!pc || !pc.go || pc.map !== P.map || pc.alive === false) continue;
    dot(cx + pc.go.position.x / scale, cy + pc.go.position.z / scale, 4, '#ffdd44', '#221a00');
  }
  // NPCs (cyan diamonds)
  if (mapObs.npcs) {
    for (var ni = 0; ni < mapObs.npcs.length; ni++) {
      var nd = mapObs.npcs[ni].userData && mapObs.npcs[ni].userData.nd;
      if (!nd) continue;
      var nx = cx + nd.p[0] / scale, ny = cy + nd.p[2] / scale;
      ctx.fillStyle = '#44dddd';
      ctx.beginPath();
      ctx.moveTo(nx, ny - 5); ctx.lineTo(nx + 5, ny); ctx.lineTo(nx, ny + 5); ctx.lineTo(nx - 5, ny);
      ctx.closePath(); ctx.fill();
    }
  }
  // Quest objective markers (gold stars / highlighted targets)
  if (quests.active !== null) {
    var aq = getActiveQuest && getActiveQuest();
    if (aq) {
      if (aq.obj.type === 'reach' && (!aq.map || aq.map === P.map)) {
        var qx = cx + aq.obj.x / scale, qy = cy + aq.obj.z / scale;
        // Radius ring
        ctx.strokeStyle = 'rgba(255,215,0,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(qx, qy, (aq.obj.radius || 6) / scale, 0, Math.PI * 2); ctx.stroke();
        // Pulsing star at exact objective location
        var pulse = 10 + Math.sin(Date.now() * 0.006) * 2.5;
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold ' + pulse + 'px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('★', qx, qy + pulse / 2 - 2);
      } else if (aq.obj.type === 'kill' && (!aq.map || aq.map === P.map) && mapData && mapData.slots) {
        // Mark every mob slot that can spawn the objective mob
        var markedSlot = null;
        for (var qi = 0; qi < mapData.slots.length; qi++) {
          var slot = mapData.slots[qi];
          if (slot.mobs && slot.mobs.indexOf(aq.obj.mob) >= 0) {
            var kx = cx + slot.p[0] / scale, ky = cy + slot.p[2] / scale;
            ctx.strokeStyle = 'rgba(255,215,0,0.5)';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(kx, ky, (slot.rad || 8) / scale, 0, Math.PI * 2); ctx.stroke();
            if (!markedSlot) markedSlot = slot;
          }
        }
        if (markedSlot) {
          var kpulse = 11 + Math.sin(Date.now() * 0.006) * 2;
          ctx.fillStyle = '#ffd700';
          ctx.font = 'bold ' + kpulse + 'px Arial';
          ctx.textAlign = 'center';
          ctx.fillText('★', cx + markedSlot.p[0] / scale, cy + markedSlot.p[2] / scale + kpulse / 2 - 2);
        }
      } else if (aq.obj.type === 'talk' && (!aq.map || aq.map === P.map) && mapObs.npcs) {
        // Highlight the NPC to talk to (pulsing gold diamond)
        for (var ti = 0; ti < mapObs.npcs.length; ti++) {
          var tn = mapObs.npcs[ti].userData && mapObs.npcs[ti].userData.nd;
          if (!tn || tn.n !== aq.obj.npc) continue;
          var tx = cx + tn.p[0] / scale, ty = cy + tn.p[2] / scale;
          var tpulse = 7 + Math.sin(Date.now() * 0.008) * 2.5;
          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = 2;
          ctx.strokeRect(tx - tpulse, ty - tpulse, tpulse * 2, tpulse * 2);
          ctx.fillStyle = '#ffd700';
          ctx.beginPath();
          ctx.moveTo(tx, ty - tpulse - 1); ctx.lineTo(tx + tpulse + 1, ty); ctx.lineTo(tx, ty + tpulse + 1); ctx.lineTo(tx - tpulse - 1, ty);
          ctx.closePath(); ctx.fill();
        }
      }
    }
  }

  // Map name label
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 10px Arial';
  ctx.textAlign = 'left';
  ctx.fillText((mapData && mapData.name) ? mapData.name : '', cx - half + 4, cy - half + 11);
}

window.addEventListener('resize', function() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

animate();
