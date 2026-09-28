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
var skEls = Array.from({length:GAME_RULES.skillSlots},(_,i)=>$('sk'+i));

// ── Three.js setup ──
var renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

var scene = new THREE.Scene();
var camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 1, 250);
camera.position.set(15, 20, 15);
camera.lookAt(0, 0, 0);

var hemisphere=new THREE.HemisphereLight(0xc5dbe4,0x41493b,1.55);
scene.add(hemisphere);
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
initializeArtLighting();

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
  if(e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  if($('skill-tree-popup').style.display==='block'){
    if(/^[1-5]$/.test(e.key)){e.preventDefault();equipSkill(Number(e.key)-1);}
    if(e.key==='Escape')$('skill-tree-popup').style.display='none';
    e.stopImmediatePropagation();return;
  }
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'i') { invPopup.style.display = invPopup.style.display === 'block' ? 'none' : 'block'; updInv(); }
  if (/^[1-5]$/.test(e.key)) castSkill(Number(e.key)-1);
  if (e.key.toLowerCase() === 'r') castUltimate();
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
  window.addEventListener('arpg-clear-input',function() { mouseDown=false; release(); });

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
$('inv-close').addEventListener('click', closeInventory);
$('save-btn').addEventListener('click',function() { saveGame(); });

// ── Autobot ──
$('bot-btn').addEventListener('click', function() {
  if(P.map==='warfront') { updateAutobotAvailability(); return; }
  botActive = !botActive;
  $('bot-btn').textContent = botActive ? '⏸️' : '🤖';
  $('bot-btn').style.background = botActive ? 'rgba(100,200,100,0.4)' : 'rgba(200,150,50,0.3)';
  if (botActive && P.go) { _botAnchor = P.go.position.clone(); }
  addLog(botActive ? '🤖 Autobot ON' : '🤖 Autobot OFF');
});

// ── Autobot settings popup ──
$('bot-settings-btn').addEventListener('click', function() {
  if(P.map==='warfront')return;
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
  markSaveDirty();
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
$('menu-inv').addEventListener('click', function() { invPopup.style.display = 'block'; updInv(); });
$('menu-skills').addEventListener('click', function() { openSkillTree(); });
$('menu-pickup').addEventListener('click', pickupNearby);
$('char-close').addEventListener('click', function() { $('char-popup').style.display = 'none'; });

// ── Stat allocation ──
document.querySelectorAll('.stat-btn').forEach(function(b) {
  b.addEventListener('click', function() {
    if (P.statPts <= 0) { addLog('No stat points!'); return; }
    var s = b.dataset.stat;
    if (P[s] >= 255) { addLog(s.toUpperCase() + ' is maxed (255)!'); return; }
    P[s]++; P.statPts--;
    recalc(); updateCharTab(); updateHUD(); markSaveDirty();
    addLog('+1 ' + s.toUpperCase());
  });

});

// ── Potion buttons ──
$('hp-potion').addEventListener('click', useBestHPPotion);
$('hp-potion').addEventListener('touchend', function(e) { e.preventDefault(); useBestHPPotion(); });
$('mp-potion').addEventListener('click', useBestMPPotion);
$('mp-potion').addEventListener('touchend', function(e) { e.preventDefault(); useBestMPPotion(); });

var _potionCD = 0;

function useBestHPPotion() { return useActorPotion(P,'hp'); }
function useBestMPPotion() { return useActorPotion(P,'mp'); }

// ── NPC close ──
$('npc-close').addEventListener('click', function() { $('npc-window').style.display = 'none'; });

// ── Death respawn ──
$('death-respawn').addEventListener('click', function() {
  $('death-popup').style.display = 'none';
  P.dead = false; P.hp = P.mhp; P.mana = P.mmana;
  if(P.map==='warfront')respawnWarHero();else teleport('town'); updateHUD();
});
$('death-respawn').addEventListener('touchend', function(e) {
  e.preventDefault();
  $('death-popup').style.display = 'none';
  P.dead = false; P.hp = P.mhp; P.mana = P.mmana;
  if(P.map==='warfront')respawnWarHero();else teleport('town'); updateHUD();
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
    var wp = m.go.position.clone(); wp.y += (m.go.userData.visualHeight||2)*m.go.scale.y*.5; wp.project(camera);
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
      var nwp = np.position.clone();nwp.y+=np.userData.labelHeight||3;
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
  if (m.selRing) { disposeObject(m.selRing); m.selRing = null; }
  if (m.tgtMarker) { disposeObject(m.tgtMarker); m.tgtMarker = null; }
}

// ── Game loop ──
var clock = new THREE.Clock();

function update(dt) {
  if(typeof saveTransferOpen!=='undefined'&&saveTransferOpen)return;
  if (!P.go) return;
  gameTime += dt;
  syncWarCombatants();
  tickActorState(P,dt); tickScheduledActions(); tickHazards(dt);
  if(typeof tickPlayerControls==='function')tickPlayerControls(dt);

  // ── Animations (idle bob, run, attack, hit, cast, die) ──
  tickAnims(dt);

  // ── AI Companions ──
  tickCompanions(dt);
  tickAIParties(dt);
  tickWarfront(dt);
  tickDPS(dt);

  // ── Autobot ──
  if (botActive && !P.dead && !manualMovementActive()) tickBot(dt);
  if (partyMembers.length > 0 && Math.floor(gameTime * 2) !== Math.floor((gameTime - dt) * 2)) {
    updatePartyUI();
  }

  // ── AoE ring animations ──
  if (window._aoeRings) {
    for (var ri = window._aoeRings.length - 1; ri >= 0; ri--) {
      var rng = window._aoeRings[ri];
      rng.userData.timer -= dt;
      if (rng.userData.timer <= 0) {
        disposeObject(rng);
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
      moveActor(P,P.go.position.clone().add(mv),dt,P.spd);
      var mapBound = (mapData && mapData.size) ? mapData.size / 2 - 5 : 40;
      P.go.position.x = Math.max(-mapBound, Math.min(mapBound, P.go.position.x));
      P.go.position.z = Math.max(-mapBound, Math.min(mapBound, P.go.position.z));
      if(botActive) recenterBotAfterManualMove();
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
    if(cd<=0) { var overlay=skEls[i].querySelector('.cd-overlay'), sweep=skEls[i].querySelector('.cd-sweep'); if(overlay)overlay.style.display='none'; if(sweep)sweep.style.display='none'; return; }
    if (cd > 0) {
      // Cooldowns advance once in tickActorState.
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

  // Potion cooldown indicator (shared across all potion types).
  var potRem=P._potionCD||0;
  var potTotal=GAME_RULES.potionCooldown;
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
      // Ultimate cooldown uses the same ability ledger.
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

  tickMonsters(dt);

  tickMonsterRespawns(dt);
  tickBossSchedule();

  tickProjectiles(dt);

  // Loot pickup (auto-pickup with toggle)
  if (P.go) {
    var pickupRadius = autoPickup && !P.dead ? 3.5 : 0;
    for (var j = worldLoot.length - 1; j >= 0; j--) {
      var l = worldLoot[j];
      // Despawn old loot so the map floor doesn't fill with permanent drops
      if (gameTime - (l.sp || 0) > (l.chest ? 300 : 120)) {
        disposeObject(l.go);
        if (l.ring) disposeObject(l.ring);
        if (l.beam) disposeObject(l.beam);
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
          disposeObject(l.go);
          if (l.ring) disposeObject(l.ring);
          if (l.beam) disposeObject(l.beam);
          worldLoot.splice(j, 1);
        }
      }
    }
  }

  updateBuffsDisplay(); updateStatusBar();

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
    targetMob.selRing.scale.setScalar(Math.max(1,monsterReach(targetMob)/.6));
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
    targetMob.tgtMarker.position.y = targetMob.go.position.y + (targetMob.go.userData.barHeight||2.6)*targetMob.go.scale.y + Math.sin(Date.now() * 0.006) * 0.12;
  } else {
    clearSelRing(targetMob);
  }

  // NPC name labels
  mapObs.npcs.forEach(function(n) {
    if (n.userData.label && n.userData.nd) {
      var wp = n.position.clone();wp.y+=n.userData.labelHeight||3;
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
    if (fx.t >= fx.life) { disposeObject(fx.mesh); _fx.splice(fi, 1); continue; }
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
  updateWarKillfeed();

  if (typeof checkReachQuest === 'function') checkReachQuest();
  tickGuildContract();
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
      disposeObject(P.go.userData._setAura);
      P.go.userData._setAura = null;
    }
  }

  tickEnvironment(dt); tickVisualEffects(dt);

  if(Math.floor(gameTime*10)!==Math.floor((gameTime-dt)*10)) { updateHUD(); drawMinimap(); }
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
function mobAoE(m) { startMonsterHazard(m,m.targetActor||P); }
function applyMobAoE(m,pos,range) {
  if(!m.alive||!mobs.includes(m))return;
  [P].concat(companions).filter(a=>a.go&&a.map===P.map&&actorAlive(a)&&planarDistance(a.go.position,pos)<range).forEach(a=>damageActor(a,m.def.atk,m.def.element,m));
}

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
        disposeObject(l.go);
        if (l.ring) disposeObject(l.ring);
        if (l.beam) disposeObject(l.beam);
        worldLoot.splice(j, 1);
      }
    }
  }
  addLog(picked > 0 ? '🧲 Picked up ' + picked + ' item' + (picked > 1 ? 's' : '') : 'No loot nearby.');
}

// Bounded navigation cache. Targets behind scenery must not stall the bot forever.
var _botNavigation={epoch:-1,paths:[],blocked:new Map(),nextPlan:0,target:null};
function botWalkPath(target) {
  var cell=1.25,start=P.go.position,range=Math.max(1,basicRange(P)+monsterReach(target)-0.55),anchor=_botAnchor||start;
  var open=[],seen=new Map(),closed=new Set();
  function key(x,z) { return x+','+z; }
  function point(x,z) { return new THREE.Vector3(x*cell,0.05,z*cell); }
  function valid(p) { return validWalkPoint(p,.55,P)&&planarDistance(p,anchor)<=botMoveRadius; }
  function node(x,z,g,parent) { var p=point(x,z); return {x,z,g,parent,p,f:g+Math.max(0,planarDistance(p,target.go.position)-range)}; }
  var first=node(Math.round(start.x/cell),Math.round(start.z/cell),0,null);first.p=start.clone();open.push(first);seen.set(key(first.x,first.z),0);
  for(var visited=0;open.length&&visited<1200;visited++) {
    open.sort((a,b)=>b.f-a.f);var current=open.pop(),id=key(current.x,current.z);if(closed.has(id))continue;closed.add(id);
    if(planarDistance(current.p,target.go.position)<=range&&hasLineOfSight(current.p,target.go.position)) {
      var path=[];for(var step=current;step.parent;step=step.parent)path.unshift(step.p);return path;
    }
    for(var dx=-1;dx<=1;dx++)for(var dz=-1;dz<=1;dz++) {
      if(!dx&&!dz)continue;
      var x=current.x+dx,z=current.z+dz,k=key(x,z),p=point(x,z);
      if(closed.has(k)||!valid(p)||!hasLineOfSight(current.p,p))continue;
      if(dx&&dz&&(!valid(point(x,current.z))||!valid(point(current.x,z))))continue;
      var g=current.g+Math.hypot(dx,dz)*cell;if(seen.has(k)&&seen.get(k)<=g)continue;
      seen.set(k,g);open.push(node(x,z,g,current));
    }
  }
  return null;
}
// ── Autobot AI ──
function botSupportAction(enemy) {
  var choices=[];
  for(var s of P.skills) {
    var ally=s.revive||s.dmgMult<0||s.allyTarget?skillPlayerTarget(s):null;
    if(s.revive) { if(skillReady(P,s,ally)&&(_healingReservations.get(ally)||0)<=gameTime)choices.push({s,ally,score:150}); }
    else if(s.dmgMult<0&&ally&&skillReady(P,s,ally)&&(_healingReservations.get(ally)||0)<=gameTime) {
      var useful=healingRecipients(P,s,ally).reduce((sum,a)=>sum+Math.min(a.mhp-a.hp,P.atk*Math.abs(s.dmgMult)),0);
      if(ally.hp/ally.mhp<.8&&useful>P.atk*.4)choices.push({s,ally,score:60+100*(1-ally.hp/ally.mhp)});
    } else if(enemy&&s.type==='buff') {
      var recipient=s.allyTarget?ally:P;
      if(!recipient||!skillReady(P,s,s.allyTarget?recipient:enemy)||(recipient.buffs||[]).some(b=>b.source===s.name||s.buffGroup&&b.group===s.buffGroup))continue;
      if(s.buffGroup!=='guard'||recipient.hp/recipient.mhp<.8)choices.push({s,ally:s.allyTarget?recipient:enemy,score:25});
    } else if(enemy&&s.type==='stealth'&&P._stealthUntil<=gameTime&&skillReady(P,s,enemy))choices.push({s,ally:enemy,score:30});
  }
  var emergency=P.ultimateSkill;
  if(emergency?.friendlyUltimate&&alliesOf(P).filter(a=>a.hp/a.mhp<.45).length>=2&&skillReady(P,emergency,null))choices.push({s:emergency,ally:null,score:200});
  choices.sort((a,b)=>b.score-a.score);
  var pick=choices[0];
  if(!pick||!actorCastSkill(P,pick.s,pick.ally))return false;
  if(pick.s.revive)_healingReservations.set(pick.ally,gameTime+2);
  if(pick.s.dmgMult<0)healingRecipients(P,pick.s,pick.ally).forEach(a=>_healingReservations.set(a,gameTime+.8));
  return true;
}
function manualMovementActive() {
  return moveInput.length()>.05||['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].some(k=>keys[k]);
}
function recenterBotAfterManualMove() {
  var nav=_botNavigation;
  if(targetMob===nav.target) { clearSelRing(targetMob);targetMob=null; }
  _botAnchor=P.go.position.clone(); nav.epoch=mapEpoch; nav.target=null; nav.paths=[]; nav.nextPlan=0; nav.blocked.clear();
}
function tickBot(dt) {
  if(P.map==='warfront') { updateAutobotAvailability(); return; }
  if (!P.go || P.dead || P._frozen || P._stunned) return;
  if(manualMovementActive()) { recenterBotAfterManualMove(); return; }
  var nav=_botNavigation;
  if(nav.epoch!==mapEpoch) { nav.epoch=mapEpoch;nav.target=null;nav.paths=[];nav.blocked.clear();nav.nextPlan=0;_botAnchor=P.go.position.clone(); }
  // Use potions when low (configurable thresholds)
  if (P.hp < P.mhp * botHPThreshold && hpPotions > 0) {
    useBestHPPotion();
  }
  if (P.mana < P.mmana * botMPThreshold && mpPotions > 0) {
    useBestMPPotion();
  }
  if(botSupportAction(null))return;

  nav.blocked.forEach((until,m)=>{if(!m.alive||until<=gameTime||!mobs.includes(m))nav.blocked.delete(m);});
  var candidates=mobs.filter(m=>m.alive&&!m._isDummy&&warDamageAllowed(P,m)&&!nav.blocked.has(m)&&planarDistance(_botAnchor,m.go.position)<=botMoveRadius&&
    (botCanMove||(combatDistance(P,m)<=basicRange(P)&&hasLineOfSight(P.go.position,m.go.position))));
  candidates.sort((a,b)=>(actorDistance(P,a)+(hasLineOfSight(P.go.position,a.go.position)?0:6))-(actorDistance(P,b)+(hasLineOfSight(P.go.position,b.go.position)?0:6)));
  var nearest=candidates.includes(nav.target)?nav.target:candidates[0];
  if(!nearest) { if(targetMob===nav.target) { clearSelRing(targetMob);targetMob=null; }nav.target=null;return; }
  if(nav.target!==nearest) { nav.paths=[];nav.nextPlan=0;nav.target=nearest; }
  if (targetMob !== nearest) {
    clearSelRing(targetMob);
    targetMob = nearest;
  }

  var dist=combatDistance(P,nearest),visible=hasLineOfSight(P.go.position,nearest.go.position);
  if(dist>basicRange(P)||!visible) {
    if(!botCanMove||P._casting)return;
    if(visible&&(!nav.paths||!nav.paths.length)&&moveActor(P,nearest.go.position,dt,P.spd))return;
    if(gameTime>=nav.nextPlan) {
      nav.paths=botWalkPath(nearest);nav.nextPlan=gameTime+1;
      if(!nav.paths) { nav.blocked.set(nearest,gameTime+4);nav.target=null;return; }
    }
    while(nav.paths&&nav.paths.length&&planarDistance(P.go.position,nav.paths[0])<.3)nav.paths.shift();
    if(nav.paths&&nav.paths[0])moveActor(P,nav.paths[0],dt,P.spd);
    return;
  }
  var ultimate=P.ultimateSkill;
  if(botSupportAction(nearest))return;
  if(ultimate&&skillReady(P,ultimate,nearest)&&(nearest._isBoss||mobs.filter(m=>m.alive&&!m._isDummy&&planarDistance(skillCenter(P,ultimate,nearest),m.go.position)<(ultimate.range||12)).length>=3)&&castUltimate())return;
  var skills=P.skills.map((s,i)=>({s,i})).filter(o=>o.s.dmgMult>0&&skillReady(P,o.s,nearest)).sort((a,b)=>b.s.dmgMult-a.s.dmgMult);
  if(skills[0]&&castSkill(skills[0].i))return;
  basicAtk();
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

  // Use the same world positions as the town scene, so layout edits stay aligned.
  if(P.map==='town') {
    ctx.fillStyle='rgba(171,158,126,.38)';
    (mapData.buildings||[]).forEach(b=>ctx.fillRect(cx+(b[0]-2.5)/scale,cy+(b[1]-2)/scale,5/scale,4/scale));
    ctx.strokeStyle='rgba(205,191,153,.25)';ctx.lineWidth=2;
    mapObs.npcs.forEach(n=>{ctx.beginPath();ctx.moveTo(cx,cy+2/scale);ctx.lineTo(cx+n.position.x/scale,cy+n.position.z/scale);ctx.stroke();});
  }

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
  if(P.map==='warfront'){
    ctx.fillStyle='#d7a94635';ctx.strokeStyle='#e9c66a';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,34/scale,0,Math.PI*2);ctx.fill();ctx.stroke();
    for(var slot of mapData.slots||[])dot(cx+slot.p[0]/scale,cy+slot.p[2]/scale,slot.bowl?2:1.5,slot.bowl?'#ffdc83':'#bca377');
    ctx.font='bold 9px Arial';ctx.fillStyle='#ffe0a0';ctx.textAlign='center';ctx.fillText('BOWL',cx,cy-36/scale);
    for(var base of [-WAR_BASE_X,WAR_BASE_X]){ctx.fillStyle=base<0?'#478fea44':'#df594244';ctx.beginPath();ctx.arc(cx+base/scale,cy,WAR_BASE_RADIUS/scale,0,Math.PI*2);ctx.fill();}}
  companions.filter(a=>a.alive&&a.map===P.map&&!partyMembers.includes(companions.indexOf(a))).forEach(a=>dot(cx+a.go.position.x/scale,cy+a.go.position.z/scale,2.7,'#6ccbe3'));
  // Mobs (orange, red for bosses) — spread across the whole map
  for (var j = 0; j < mobs.length; j++) {
    if (!mobs[j].alive) continue;
    var mp = mobs[j].go.position;
    dot(cx + mp.x / scale, cy + mp.z / scale, mobs[j]._isBoss ? 6 : 3.5, mobs[j]._warOrc?'#e25164':mobs[j]._isBoss ? '#ff4444' : '#ff8844', '#1a0a00');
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
      var nx = cx + mapObs.npcs[ni].position.x / scale, ny = cy + mapObs.npcs[ni].position.z / scale;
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
  if(P.go) { ctx.font='9px Arial'; ctx.fillText('x '+Math.round(P.go.position.x)+'  z '+Math.round(P.go.position.z),cx-half+4,cy+half-4); }
  var contract=guildProgress.activeContract;
  if(contract&&contract.kind==='scout'&&contract.map===P.map&&contract.spots[contract.count]) {
    var marker=contract.spots[contract.count]; dot(cx+marker[0]/scale,cy+marker[2]/scale,5,'#66ffff','#001122');
  }
}

window.addEventListener('resize', function() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

animate();
