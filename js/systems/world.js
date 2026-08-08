// ========================================
// WORLD SYSTEM
// 3D model builders: mkPlayer, mkMob, mkTownDeco, mkTree, mkNPC, mkPortal
// Map management:   buildMap, spawnMob, teleport
// NPC interaction:  handleNPC
// ========================================

function mkPlayer(cls) {
  var g = new THREE.Group();
  // Body
  g.add((function() {
    var b = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.8, 4, 8), mat(cls.color));
    b.position.y = 1; b.castShadow = true; b.userData = { _part: 'body' }; return b;
  })());
  // Head
  g.add((function() {
    var h = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mat(0xffcc99));
    h.position.y = 2.1; h.castShadow = true; h.userData = { _part: 'head' }; return h;
  })());
  // Eyes
  [-0.1, 0.1].forEach(function(x) {
    var e = new THREE.Mesh(new THREE.SphereGeometry(0.05), mat(0));
    e.position.set(x, 2.3, -0.22); g.add(e);
  });
  return g;
}

// ── Shared gear visuals (player + AI) ──
function applyGearVisuals(g, equip, baseColor) {
  // Remove old gear meshes
  for (var i = g.children.length - 1; i >= 0; i--) {
    if (g.children[i].userData && g.children[i].userData._gear) {
      g.remove(g.children[i]);
    }
  }

  var rightHand = new THREE.Vector3(0.5, 1.0, 0.1);

  // ── WEAPON (weapon1 slot) ──
  var wpn = equip.weapon1;
  if (wpn) {
    var tierClr = TIERS[wpn.tier] ? TIERS[wpn.tier].clr : 0x999999;
    var wg = new THREE.Group();
    wg.position.copy(rightHand);
    wg.userData = { _gear: 'weapon' };

    if (wpn.cls === 'warrior') {
      if (wpn.icon === '🪓') {
        var blade = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.35, 0.6), mat(tierClr));
        blade.position.set(0, 0.3, 0.3); wg.add(blade);
        var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.8), mat(0x664422));
        handle.position.set(0, -0.2, 0.1); wg.add(handle);
      } else {
        var blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.35), mat(tierClr));
        blade.position.set(0, 0.5, 0); wg.add(blade);
        var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.35), mat(0x886644));
        handle.position.set(0, -0.1, 0); wg.add(handle);
        var guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.12), mat(0xccaa44));
        guard.position.set(0, 0.1, 0); wg.add(guard);
      }
    } else if (wpn.cls === 'assassin') {
      var blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.2), mat(tierClr));
      blade.position.set(0, 0.3, 0); wg.add(blade);
      var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.25), mat(0x664422));
      handle.position.set(0, -0.05, 0); wg.add(handle);
    } else if (wpn.cls === 'archer') {
      // Bow visual: curved arc
      var bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 6, 12, Math.PI), mat(tierClr));
      bowArc.rotation.y = Math.PI / 2; bowArc.rotation.z = Math.PI / 2;
      bowArc.position.set(0, 0.35, 0); wg.add(bowArc);
      var bowStr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.8), mat(0xddddcc));
      bowStr.position.set(0, 0.35, 0); wg.add(bowStr);
    } else if (wpn.cls === 'mage') {
      var orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(tierClr, true));
      orb.position.set(0, 0.6, 0); wg.add(orb);
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9), mat(0x886644));
      shaft.position.set(0, 0.1, 0); wg.add(shaft);
    } else if (wpn.cls === 'priest') {
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 4), mat(tierClr, true));
      head.position.set(0, 0.55, 0); wg.add(head);
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.7), mat(0xccaa44));
      shaft.position.set(0, 0.1, 0); wg.add(shaft);
    }
    wg.rotation.z = -0.5;
    g.add(wg);
  }

  // ── OFFHAND (weapon2 or shield) ──
  var offhand = equip.weapon2;
  if (offhand) {
    if (offhand.t === 'weapon') {
      // Second weapon (dual-wield)
      var tierClr2 = TIERS[offhand.tier] ? TIERS[offhand.tier].clr : 0x999999;
      var wg2 = new THREE.Group();
      wg2.position.set(-0.5, 1.0, 0.1);
      wg2.userData = { _gear: 'offhand' };
      var blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.2), mat(tierClr2));
      blade2.position.set(0, 0.3, 0); wg2.add(blade2);
      var handle2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.25), mat(0x664422));
      handle2.position.set(0, -0.05, 0); wg2.add(handle2);
      wg2.rotation.z = 0.5;
      g.add(wg2);
    } else if (offhand.t === 'shield') {
      // Shield
      var sc = TIERS[offhand.tier] ? TIERS[offhand.tier].clr : 0x999999;
      var s = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 16), mat(sc));
      s.position.set(-0.45, 1.2, 0); s.rotation.z = 0.3; s.userData = { _gear: 'offhand' }; g.add(s);
    }
  }

  // ── GAUNTLET (chest/body armor) ──
  var arm = equip.gauntlet || equip.pauldron;
  if (arm) {
    var ac = TIERS[arm.tier] ? TIERS[arm.tier].clr : 0x999999;
    for (var j = 0; j < g.children.length; j++) {
      var ch = g.children[j];
      if (ch.userData && ch.userData._part === 'body' && ch.material && ch.material.color) {
        ch.material.color.set(ac);
      }
    }
    var sp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.3), mat(ac));
    sp.position.set(0, 1.7, 0); sp.userData = { _gear: 'armor' }; g.add(sp);
  } else {
    for (var j = 0; j < g.children.length; j++) {
      var ch = g.children[j];
      if (ch.userData && ch.userData._part === 'body' && ch.material && ch.material.color) {
        ch.material.color.set(baseColor);
      }
    }
  }

  // ── HELMET ──
  var helm = equip.helmet;
  if (helm) {
    var hc = TIERS[helm.tier] ? TIERS[helm.tier].clr : 0x999999;
    var h = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), mat(hc));
    h.position.set(0, 2.1, 0); h.userData = { _gear: 'helmet' }; g.add(h);
    var v = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.1), mat(0x333333));
    v.position.set(0, 2.1, -0.2); v.userData = { _gear: 'helmet' }; g.add(v);
  }
  // ── HELMET ──
  if (equip.gloves) {
    var gc = TIERS[equip.gloves.tier] ? TIERS[equip.gloves.tier].clr : 0x999999;
    var gl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), mat(gc));
    gl.position.set(0.45, 1.5, 0); gl.userData = { _gear: 'gloves' }; g.add(gl);
    gl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), mat(gc));
    gl.position.set(-0.45, 1.5, 0); gl.userData = { _gear: 'gloves' }; g.add(gl);
  }
  // ── BOOTS ──
  if (equip.boots) {
    var bc = TIERS[equip.boots.tier] ? TIERS[equip.boots.tier].clr : 0x999999;
    var bt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.3), mat(bc));
    bt.position.set(0.15, 0.2, 0); bt.userData = { _gear: 'boots' }; g.add(bt);
    bt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.3), mat(bc));
    bt.position.set(-0.15, 0.2, 0); bt.userData = { _gear: 'boots' }; g.add(bt);
  }
}

function mkMob(def) {
  var g = new THREE.Group();
  var baseName = (def.n || '').replace('Albino ', '').replace('Golden ', '');

  if (baseName === 'Wolf') {
    g.add((function() {
      var b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 1.2), mat(def.c));
      b.position.y = 0.5; b.castShadow = true; return b;
    })());
    g.add((function() {
      var h = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 6), mat(def.c));
      h.position.set(0, 0.8, 0.7); h.rotation.x = Math.PI / 2; return h;
    })());
  } else if (baseName === 'Treant') {
    g.add((function() {
      var t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2), mat(0x664422));
      t.position.y = 1; t.castShadow = true; return t;
    })());
    g.add((function() {
      var l = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), mat(def.c));
      l.position.y = 2.2; return l;
    })());
  } else if (baseName === 'Skeleton') {
    g.add((function() {
      var b = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.7, 4, 6), mat(def.c));
      b.position.y = 0.8; b.castShadow = true; return b;
    })());
    g.add((function() {
      var h = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), mat(def.c));
      h.position.y = 1.7; return h;
    })());
  } else if (baseName === 'Wraith') {
    g.add((function() {
      var b = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.2, 6), mat(def.c, true));
      b.position.y = 0.6; b.castShadow = true; return b;
    })());
  } else if (baseName === 'Golem') {
    g.add((function() {
      var b = new THREE.Mesh(new THREE.BoxGeometry(1, 1.8, 1), mat(def.c));
      b.position.y = 0.9; b.castShadow = true; return b;
    })());
    g.add((function() {
      var h = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat(def.c));
      h.position.y = 2.2; return h;
    })());
  } else if (baseName === 'Lava Golem') {
    g.add((function() {
      var b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 1.1), mat(def.c));
      b.position.y = 0.95; b.castShadow = true; return b;
    })());
    g.add((function() {
      var h = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.6), mat(def.c));
      h.position.y = 2.3; return h;
    })());
    // Glow
    g.add((function() {
      var s = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 4), mat(0xff4400, true));
      s.position.y = 0.9; s.scale.set(1.3, 1.3, 1.3); return s;
    })());
  } else if (baseName === 'Fire Drake') {
    g.add((function() {
      var b = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.2, 6, 6), mat(def.c));
      b.position.y = 0.9; b.castShadow = true; return b;
    })());
    g.add((function() {
      var h = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 6), mat(def.c));
      h.position.set(0, 1.4, -0.6); h.rotation.x = -0.3; return h;
    })());
    // Wings
    g.add((function() {
      var w = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.2), mat(def.c, true));
      w.position.set(0.7, 1.2, 0); w.rotation.y = 0.4; w.scale.set(0.5, 0.5, 0.5); return w;
    })());
    g.add((function() {
      var w = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.2), mat(def.c, true));
      w.position.set(-0.7, 1.2, 0); w.rotation.y = -0.4; w.scale.set(0.5, 0.5, 0.5); return w;
    })());
  } else if (baseName === 'Magma Serpent') {
    g.add((function() {
      var c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.5, 8), mat(def.c));
      c.position.y = 0.7; c.castShadow = true; return c;
    })());
    for (var si = 0; si < 3; si++) {
      g.add((function(ii) {
        var s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), mat(def.c));
        s.position.set(Math.sin(ii*1.2)*0.25, 0.3 + (ii*0.5), Math.cos(ii*1.2)*0.25); return s;
      })(si));
    }
    g.add((function() {
      var h = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 4), mat(def.c));
      h.position.y = 1.5; return h;
    })());
  } else if (baseName === 'Fire Imp') {
    g.add((function() {
      var b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 4), mat(def.c));
      b.position.y = 0.5; b.castShadow = true; return b;
    })());
    g.add((function() {
      var b2 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 4), mat(def.c));
      b2.position.y = 1.0; return b2;
    })());
    g.add((function() {
      var h = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.4, 4), mat(0xffff00));
      h.position.y = 1.4; return h;
    })());
  } else {
    // Default mob shape (Goblin-like)
    g.add((function() {
      var b = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.7, 4, 6), mat(def.c));
      b.position.y = 0.7; b.castShadow = true; return b;
    })());
    g.add((function() {
      var h = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), mat(def.c));
      h.position.y = 1.5; return h;
    })());
  }

  // HP bar background
  var bg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.14),
    new THREE.MeshBasicMaterial({ color: 0x333, side: THREE.DoubleSide })
  );
  bg.position.y = 2.2; g.add(bg);

  // HP bar fill
  var fill = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide })
  );
  fill.position.y = 2.2; fill.position.z = 0.01; g.add(fill);

  // HP text via CSS overlay
  var txt = document.createElement('div');
  txt.style.cssText = 'position:fixed;color:#fff;font-size:8px;font-weight:bold;text-shadow:0 0 4px #000;pointer-events:none;z-index:11';
  txt.textContent = def.n + ' ' + def.hp + '/' + def.hp;
  document.body.appendChild(txt);
  g.userData = { bar: fill, barTxt: txt, defName: def.n };
  return g;
}

// ── Map building ──

function buildMap(k) {
  // Clean up floating damage numbers from previous map
  var dn = document.querySelectorAll('div[style*="position:fixed"][style*="font-weight:bold"]');
  for (var di = 0; di < dn.length; di++) dn[di].remove();

  // Clean up current map
  mapObs.trees.forEach(function(t) { scene.remove(t); });
  mapObs.portals.forEach(function(p) { scene.remove(p); });
  mapObs.npcs.forEach(function(n) {
    if (n.userData && n.userData.label) n.userData.label.remove();
    scene.remove(n);
  });
  mobs.forEach(function(m) {
    if (m.selRing) scene.remove(m.selRing);
    if (m.go.userData.barTxt) m.go.userData.barTxt.remove();
    scene.remove(m.go);
  });
  worldLoot.forEach(function(l) { scene.remove(l.go); if (l.ring) scene.remove(l.ring); });
  projectiles.forEach(function(p) { scene.remove(p.go); });

  mobs = []; worldLoot = []; projectiles = [];
  _slotCooldowns = []; bossAlive = false; bossTimer = 0;
  if (window._aoeRings) { window._aoeRings.forEach(function(r) { scene.remove(r); }); window._aoeRings = []; }
  // Clean up companions
  companions.forEach(function(c) {
    if (c.go.userData.barTxt) c.go.userData.barTxt.remove();
    scene.remove(c.go);
  });
  companions = []; partyMembers = [];
  updatePartyUI();
  // Reset all animation state on map change
  _anims = {};
  mapObs = { trees: [], portals: [], npcs: [] };
  targetMob = null; targetUI.style.display = 'none';

  // Set up new map
  var mp = MAPS[k];
  mapData = mp;
  P.map = k;
  mapNameEl.textContent = mp.name;

  scene.background = new THREE.Color(mp.sky);
  scene.fog = new THREE.Fog(mp.sky, mp.fogN, mp.fogF);

  var gnd = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: mp.gnd, roughness: 0.9 })
  );
  gnd.rotation.x = -Math.PI / 2;
  gnd.receiveShadow = true;
  scene.add(gnd);
  mapObs.ground = gnd;

  // Scenery
  var sceneryCount = k === 'town' ? 35 : 25;
  for (var i = 0; i < sceneryCount; i++) {
    var p = [(Math.random() - 0.5) * 55, 0, (Math.random() - 0.5) * 55];
    if (Math.abs(p[0]) < 4 && Math.abs(p[2]) < 4) continue;
    var t = k === 'town' ? mkTownDeco(p) : (k === 'volcano' ? mkVolcanoDeco(p) : (k === 'ice_cavern' ? mkIceDeco(p) : mkTree(p, k === 'dungeon')));
    scene.add(t);
    mapObs.trees.push(t);
  }

  if (mp.npcs) mp.npcs.forEach(function(n) {
    var o = mkNPC(n); scene.add(o); mapObs.npcs.push(o);
  });
  // Spawn AI players on hunting maps (1-2 per map, max 6 total)
  if (mp.mobs && companions.length < MAX_COMPANIONS) {
    var classes = ['warrior', 'assassin', 'mage', 'priest', 'archer'];
    var sp = mp.slots ? mp.slots[0].p : [0, 0, 0];
    var onThisMap = companions.filter(function(c) { return c.map === k; }).length;
    // Always spawn 1, chance for 2nd, cap at 3 per map
    var target = onThisMap === 0 ? 1 : (onThisMap < 2 && Math.random() < 0.6 ? 2 : (onThisMap < 3 && companions.length < 4 && Math.random() < 0.3 ? 3 : onThisMap));
    while (onThisMap + companions.filter(function(c) { return c.map === k; }).length - onThisMap < target && companions.length < MAX_COMPANIONS) {
      var cls = classes[Math.floor(Math.random() * classes.length)];
      spawnCompanion(cls, [sp[0] + (Math.random()-0.5)*10, 0, sp[2] + (Math.random()-0.5)*10], k);
    }
  }
  // Remove AI not on this map from scene, add those that are here
  for (var ai = 0; ai < companions.length; ai++) {
    var ac = companions[ai];
    var shouldShow = (ac.alive !== false && ac.map === k);
    if (shouldShow && !ac.go.parent) {
      scene.add(ac.go);
      if (ac.go.userData && ac.go.userData.barTxt) ac.go.userData.barTxt.style.display = 'block';
    } else if (!shouldShow && ac.go.parent) {
      scene.remove(ac.go);
      if (ac.go.userData && ac.go.userData.barTxt) ac.go.userData.barTxt.style.display = 'none';
    }
  }
  if (mp.portals) mp.portals.forEach(function(p) {
    var o = mkPortal(p); scene.add(o); mapObs.portals.push(o);
  });
  if (mp.slots) {
    var spawned = 0;
    for (var s = 0; s < mp.slots.length; s++) {
      var count = mp.slots[s].count || 1;
      for (var c = 0; c < count; c++) {
        if (spawned >= MAX_MOBS) break;
        spawnMob();
        spawned++;
      }
      if (spawned >= MAX_MOBS) break;
    }
  }
  bossAlive = false; bossTimer = 0;

  // ── Training Dummy (town only) ──
  if (k === 'town' && mp.dummy) {
    spawnDummy(mp.dummy);
  }
}

function mkTownDeco(p) {
  var g = new THREE.Group();
  var typ = Math.random();

  if (typ < 0.2) {
    // Fountain — stone base + water
    g.add((function() {
      var base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 0.4, 12), mat(0x999988));
      base.position.set(p[0], 0.2, p[2]); base.castShadow = true; return base;
    })());
    g.add((function() {
      var pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.8, 8), mat(0xaaaa99));
      pillar.position.set(p[0], 0.8, p[2]); return pillar;
    })());
    g.add((function() {
      var bowl = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 4, 0, Math.PI*2, 0, Math.PI/2), mat(0x888877));
      bowl.position.set(p[0], 1.2, p[2]); return bowl;
    })());
    g.add((function() {
      var water = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), mat(0x4488cc, true));
      water.rotation.x = -Math.PI/2; water.position.set(p[0], 1.21, p[2]); return water;
    })());
  } else if (typ < 0.4) {
    // Lamp post
    g.add((function() {
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.5), mat(0x554433));
      pole.position.set(p[0], 1.25, p[2]); pole.castShadow = true; return pole;
    })());
    g.add((function() {
      var light = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 4), mat(0xffff88, true));
      light.position.set(p[0], 2.6, p[2]); return light;
    })());
  } else if (typ < 0.55) {
    // Market stall
    g.add((function() {
      var table = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.8), mat(0x886644));
      table.position.set(p[0], 0.9, p[2]); table.castShadow = true; return table;
    })());
    for (var l = -1; l <= 1; l+=2) {
      g.add((function() {
        var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85), mat(0x664422));
        leg.position.set(p[0] + l*0.5, 0.45, p[2] + 0.3); return leg;
      })());
      g.add((function() {
        var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85), mat(0x664422));
        leg.position.set(p[0] + l*0.5, 0.45, p[2] - 0.3); return leg;
      })());
    }
    g.add((function() {
      var canopy = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 1.0), mat(0xcc4444));
      canopy.position.set(p[0], 1.4, p[2]); return canopy;
    })());
  } else if (typ < 0.7) {
    // Flower bed
    g.add((function() {
      var bed = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.3, 8), mat(0x887744));
      bed.position.set(p[0], 0.15, p[2]); bed.castShadow = true; return bed;
    })());
    var flowerColors = [0xff6688, 0xffaa44, 0xffff44, 0xff44aa, 0x88ff88];
    for (var f = 0; f < 5; f++) {
      g.add((function() {
        var fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 4, 4), mat(flowerColors[f]));
        fl.position.set(p[0] + (Math.random()-0.5)*0.5, 0.45, p[2] + (Math.random()-0.5)*0.5); return fl;
      })());
    }
  } else {
    // Bench
    g.add((function() {
      var seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.4), mat(0x664422));
      seat.position.set(p[0], 0.6, p[2]); seat.castShadow = true; return seat;
    })());
    for (var b = -1; b <= 1; b+=2) {
      g.add((function() {
        var leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.4), mat(0x553311));
        leg.position.set(p[0] + b*0.6, 0.3, p[2]); return leg;
      })());
    }
  }
  return g;
}

function mkTree(p, dk) {
  var g = new THREE.Group();
  g.add((function() {
    var t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 2), mat(0x664422));
    t.position.set(p[0], 1, p[2]); t.castShadow = true; return t;
  })());
  g.add((function() {
    var l = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2, 6), mat(dk ? 0x224422 : 0x337733));
    l.position.set(p[0], 2.5, p[2]); return l;
  })());
  return g;
}

function mkVolcanoDeco(p) {
  var g = new THREE.Group();
  // Rock / lava boulder
  var typ = Math.random();
  if (typ < 0.5) {
    g.add((function() {
      var r = new THREE.Mesh(new THREE.SphereGeometry(0.5 + Math.random() * 0.6, 5, 4), mat(0x332222));
      r.position.set(p[0], 0.4, p[2]); r.scale.y = 0.5 + Math.random() * 0.4; r.castShadow = true; return r;
    })());
    g.add((function() {
      var l = new THREE.Mesh(new THREE.SphereGeometry(0.15, 4, 3), mat(0xff4400, true));
      l.position.set(p[0], 0.6, p[2]); return l;
    })());
  } else {
    // Dark spire
    g.add((function() {
      var c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.5 + Math.random() * 1.5, 6), mat(0x221111));
      c.position.set(p[0], 0.7, p[2]); c.castShadow = true; return c;
    })());
  }
  return g;
}

function mkIceDeco(p) {
  var g = new THREE.Group();
  var typ = Math.random();
  if (typ < 0.4) {
    // Ice crystal cluster
    for (var i = 0; i < 3; i++) {
      g.add((function() {
        var sz = 0.15 + Math.random() * 0.5;
        var c = new THREE.Mesh(new THREE.ConeGeometry(sz, 1.5 + Math.random() * 1.5, 6), mat(0xaaddff, true));
        c.position.set(p[0] + (Math.random()-0.5)*1.2, sz*2, p[2] + (Math.random()-0.5)*1.2);
        return c;
      })());
    }
  } else if (typ < 0.7) {
    // Frozen boulder
    g.add((function() {
      var r = new THREE.Mesh(new THREE.SphereGeometry(0.5 + Math.random() * 0.4, 5, 4), mat(0x8899aa));
      r.position.set(p[0], 0.4, p[2]); r.scale.y = 0.4 + Math.random() * 0.3; r.castShadow = true; return r;
    })());
    g.add((function() {
      var r2 = new THREE.Mesh(new THREE.SphereGeometry(0.25, 4, 3), mat(0xaaccff, true));
      r2.position.set(p[0] + 0.2, 0.7, p[2] - 0.1); return r2;
    })());
  } else {
    // Frost pillar / stalagmite
    g.add((function() {
      var c = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 1.5 + Math.random() * 1.5, 6), mat(0x99bbdd));
      c.position.set(p[0], 0.7, p[2]); c.castShadow = true; return c;
    })());
    g.add((function() {
      var top = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.4, 6), mat(0xccddff, true));
      top.position.set(p[0], 1.8, p[2]); return top;
    })());
  }
  return g;
}

function mkNPC(d) {
  var g = new THREE.Group();
  g.add((function() {
    var b = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.6, 4, 6), mat(d.c));
    b.position.set(d.p[0], 1, d.p[2]); b.castShadow = true; return b;
  })());
  g.add((function() {
    var h = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), mat(0xffcc99));
    h.position.set(d.p[0], 2, d.p[2]); return h;
  })());
  g.add((function() {
    var r = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 16), bmat(0xffcc00));
    r.rotation.x = -Math.PI / 2; r.position.set(d.p[0], 0.05, d.p[2]); return r;
  })());
  g.userData = { nd: d };

  // Name label
  var lbl = document.createElement('div');
  lbl.className = 'npc-label';
  lbl.textContent = d.n;
  lbl.style.cssText = 'position:fixed;z-index:12;pointer-events:none';
  document.body.appendChild(lbl);
  g.userData.label = lbl;
  return g;
}

function mkPortal(d) {
  var g = new THREE.Group();
  g.add((function() {
    var r = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.15, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x4488ff, emissive: 0x2266cc, emissiveIntensity: 0.8 })
    );
    r.position.set(d.p[0], 1.5, d.p[2]); return r;
  })());
  g.add((function() {
    var i = new THREE.Mesh(
      new THREE.CircleGeometry(1, 16),
      new THREE.MeshBasicMaterial({ color: 0xaaccff, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
    );
    i.position.set(d.p[0], 1.5, d.p[2]); return i;
  })());
  [-0.8, 0.8].forEach(function(x) {
    g.add((function() {
      var p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3), mat(0x888888));
      p.position.set(d.p[0] + x, 1.5, d.p[2]); return p;
    })());
  });
  // Portal label
  var canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  var ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
  ctx.fillText(d.n, 128, 38);
  var tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  spr.position.set(d.p[0], 3.8, d.p[2]); spr.scale.set(3, 0.75, 1);
  g.add(spr);
  g.userData = { pd: d };
  return g;
}

// ── Spawn training dummy ──
function spawnDummy(d) {
  var g = new THREE.Group();
  g.add((function() {
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 2.5), mat(0x8B6914));
    post.position.y = 1.25; post.castShadow = true; return post;
  })());
  g.add((function() {
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), mat(0xDDCC88));
    head.position.y = 2.6; return head;
  })());
  g.add((function() {
    var target = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 16), mat(0xcc3333));
    target.position.set(0, 2.6, 0.35); target.rotation.x = Math.PI / 2; return target;
  })());
  g.position.set(d.pos[0], 0.05, d.pos[2]);
  scene.add(g);

  // HP bar (always full, just for display)
  var bg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.14), new THREE.MeshBasicMaterial({ color: 0x333, side: THREE.DoubleSide }));
  bg.position.y = 3.0; g.add(bg);
  var fill = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.14), new THREE.MeshBasicMaterial({ color: 0xffcc00, side: THREE.DoubleSide }));
  fill.position.y = 3.0; fill.position.z = 0.01; g.add(fill);

  var txt = document.createElement('div');
  txt.style.cssText = 'position:fixed;z-index:12;pointer-events:none;background:rgba(0,0,0,0.7);color:#ffcc00;font-size:8px;padding:0 4px;border-radius:3px;white-space:nowrap';
  txt.textContent = '🎯 Training Dummy';
  document.body.appendChild(txt);
  g.userData = { bar: fill, barTxt: txt, defName: 'Training Dummy' };

  mobs.push({
    go: g, def: { n:'Training Dummy', hp:9999999, atk:0, def:0, exp:0, c:0xDDCC88, dc:0, diff:0 },
    hp: 9999999, mhp: 9999999,
    spawn: new THREE.Vector3(d.pos[0], 0, d.pos[2]),
    _slotIdx: -1, _slotRad: 0,
    _isDummy: true,
    state: 'patrol', ptgt: new THREE.Vector3(d.pos[0], 0, d.pos[2]), pt: 99,
    at: 0, alive: true
  });
}

// ── Slotted spawning (each slot spawns count mobs of the same pack) ──
function spawnMob() {
  if (!mapData || !mapData.slots) return;
  var slots = mapData.slots;

  // Find a slot that needs more mobs
  var candidates = [];
  for (var i = 0; i < slots.length; i++) {
    var count = 0;
    for (var j = 0; j < mobs.length; j++) {
      if (mobs[j].alive && mobs[j]._slotIdx === i) count++;
    }
    var needed = (slots[i].count || 1) - count;
    if (needed > 0) candidates.push({ idx: i, needed: needed });
  }
  if (candidates.length === 0) return;

  var pick = candidates[Math.floor(Math.random() * candidates.length)];
  var slot = slots[pick.idx];
  var mobName = slot.mobs[Math.floor(Math.random() * slot.mobs.length)];

  var def = null;
  for (var k = 0; k < mapData.mobs.length; k++) {
    if (mapData.mobs[k].n === mobName) { def = mapData.mobs[k]; break; }
  }
  if (!def) return;

  var go = mkMob(def);

  // ── Monster variants (5% chance) ──
  var variant = null;
  if (Math.random() < 0.05) {
    var vRoll = Math.random();
    if (vRoll < 0.5) {
      variant = 'albino'; // 2.5% — 2x HP, white, 2x XP
      def = { ...def, hp: def.hp * 2, mhp: def.hp * 2, c: 0xeeeeee, exp: def.exp * 2, n: 'Albino ' + def.n };
    } else {
      variant = 'golden';
      def = { ...def, hp: Math.floor(def.hp * 1.5), mhp: Math.floor(def.hp * 1.5), c: 0xffcc00, n: 'Golden ' + def.n };
    }
  }
  var pos = slot.p;
  // Slight random offset so they don't stack
  var ox = (Math.random() - 0.5) * 3;
  var oz = (Math.random() - 0.5) * 3;
  go.position.set(pos[0] + ox, 0.05, pos[2] + oz);
  // Scale variant models
  if (variant === 'albino') go.scale.set(1.2, 1.2, 1.2);
  if (variant === 'golden') go.scale.set(1.15, 1.15, 1.15);
  go.userData.bar.scale.x = 1;
  go.userData._baseY = go.position.y;
  scene.add(go);
  playAnim(go, 'spawn', { dur: 0.5 });

  mobs.push({
    go: go, def: def,
    hp: def.hp, mhp: def.hp,
    spawn: new THREE.Vector3(pos[0], 0, pos[2]),
    _slotIdx: pick.idx,
    _slotRad: slot.rad || 6,
    state: 'patrol',
    ptgt: new THREE.Vector3(pos[0] + (Math.random() - 0.5) * slot.rad * 1.5, 0, pos[2] + (Math.random() - 0.5) * slot.rad * 1.5),
    pt: 1 + Math.random() * 3,
    at: 0, alive: true
  });
  // Silent spawn (no log clutter)
}

// ── Boss spawning ──
function spawnBoss() {
  if (!mapData || !mapData.boss || bossAlive) return;
  var bd = mapData.boss;
  var go = mkMob(bd);
  // Spawn boss at a random slot far from player
  var bp = [0, 0, 0];
  if (mapData.slots && mapData.slots.length > 0) {
    var slot = mapData.slots[Math.floor(Math.random() * mapData.slots.length)];
    bp = slot.p;
  }
  go.position.set(bp[0], 0.05, bp[2]);
  go.userData.bar.scale.x = 1;
  go.userData._baseY = go.position.y;
  // Make boss bigger
  go.scale.set(1.5, 1.5, 1.5);
  scene.add(go);
  playAnim(go, 'spawn', { dur: 0.8 });

  mobs.push({
    go: go, def: bd,
    hp: bd.hp, mhp: bd.hp,
    spawn: go.position.clone(),
    _slotIdx: -1,       // boss has no slot
    _slotRad: 12,        // boss can chase further
    _isBoss: true,
    state: 'patrol',
    ptgt: new THREE.Vector3(bp[0] + (Math.random() - 0.5) * 10, 0, bp[2] + (Math.random() - 0.5) * 10),
    pt: 2, at: 0, alive: true
  });
  bossAlive = true;
  bossTimer = 0;
  addLog('⚠️ ' + bd.n + ' has appeared!');
}

function teleport(k) {
  buildMap(k);
  P.go.position.set(0, 0.05, k === 'town' ? 15 : -15);
  autoSave();
}

// ── NPC interaction ──

function handleNPC(d) {
  _lastNPC = d; // store for Back button
  var npcWin = $('npc-window'), title = $('npc-title'),
      desc = $('npc-desc'), actions = $('npc-actions');
  title.textContent = d.n;
  $('npc-gold').textContent = '💰 ' + gold + 'g';
  desc.textContent = d.d;
  actions.innerHTML = '';

  var addBtn = function(txt, fn, keepOpen) {
    var b = document.createElement('button');
    b.textContent = txt;
    b.addEventListener('click', function() { fn(); if (!keepOpen) npcWin.style.display = 'none'; });
    b.addEventListener('touchend', function(e) { e.preventDefault(); fn(); if (!keepOpen) npcWin.style.display = 'none'; });
    actions.appendChild(b);
  };

  if (d.t === 'upgrade') {
    npcWin.style.display = 'none';
    openUpgrade();
  } else if (d.t === 'blacksmith') {
    var weapons = ITEMS.filter(function(i) { return i.t === 'weapon' && i.tier === 'c'; });
    var armors = ITEMS.filter(function(i) { return ['helmet','gauntlet','pauldron','boots','gloves','shield'].includes(i.t) && i.tier === 'c'; });
    addBtn('⚔️ Weapons', function() { showShopItems(weapons, 'Weapons'); }, true);
    addBtn('🛡️ Armors', function() { showShopItems(armors, 'Armors'); }, true);
    addBtn('💰 Sell Items', function() { openSellMenu(); }, true);
  } else if (d.t === 'quest') {
    var aq = getActiveQuest();
    if (aq) {
      addBtn('📋 Active: ' + aq.n, function() {}, true);
      addBtn('❌ Abandon', function() { quests.active = null; quests.progress = {}; addLog('Quest abandoned.'); updateHUD(); }, true);
    }
    var nextQ = QUESTS.find(function(q) {
      return !quests.completed.includes(q.id) && quests.active === null && (!q.prereq || quests.completed.includes(q.prereq));
    });
    if (nextQ) addBtn('📋 Accept: ' + nextQ.n + '\n' + nextQ.desc, function() { acceptQuest(nextQ); }, true);
    if (!aq && !nextQ) addBtn('(All quests done!)', function() {}, true);
  } else if (d.t === 'potion') {
    var potions = [
      { id:100, n:'Small HP (+25)', cost:15 },
      { id:29,  n:'Medium HP (+40)', cost:30 },
      { id:101, n:'Large HP (+80)', cost:55 },
      { id:102, n:'Small MP (+25)', cost:12 },
      { id:30,  n:'Medium MP (+40)', cost:25 },
      { id:103, n:'Large MP (+80)', cost:45 }
    ];
    for (var pi = 0; pi < potions.length; pi++) {
      (function(p) {
        addBtn(p.n + ' — ' + p.cost + 'g', function() {
          var it = ITEMS.find(function(x) { return x.id === p.id; });
          if (it) buyPotion(it, p.cost);
        }, true);
      })(potions[pi]);
    }
  } else if (d.t === 'bank') {
    addBtn('💰 Deposit 50g', function() {
      if (gold >= 50) { gold -= 50; bankGold += 50; addLog('Deposited 50g. Bank: ' + bankGold + 'g'); }
      else addLog('Need 50 gold!');
    });
    addBtn('💰 Deposit All (' + gold + 'g)', function() {
      if (gold > 0) { bankGold += gold; addLog('Deposited ' + gold + 'g. Bank: ' + bankGold + 'g'); gold = 0; }
      else addLog('No gold!');
    });
    addBtn('📤 Withdraw 50g', function() {
      if (bankGold >= 50) { bankGold -= 50; gold += 50; addLog('Withdrew 50g'); }
      else addLog('Bank empty!');
    });
    addBtn('📤 Withdraw All (' + bankGold + 'g)', function() {
      if (bankGold > 0) { gold += bankGold; addLog('Withdrew ' + bankGold + 'g'); bankGold = 0; }
      else addLog('Bank empty!');
    });
    // Stash
    addBtn('📦 Open Stash', function() {
      openStash();
    });
  }

  npcWin.style.display = 'block';
}

// ── Show shop items list ──
function showShopItems(items, title) {
  var actions = $('npc-actions');
  actions.innerHTML = '<div style="color:#f0c040;font-size:11px;margin-bottom:4px">' + title + ' — pick one:</div>';
  for (var i = 0; i < items.length; i++) {
    (function(it) {
      var b = document.createElement('button');
      b.textContent = it.icon + ' ' + it.n + ' [' + it.cls + '] — ' + it.cost + 'g';
      b.style.cssText = 'display:block;width:100%;margin:2px 0;padding:6px;background:rgba(255,255,255,0.08);border:1px solid #555;border-radius:6px;color:#fff;font-size:10px;cursor:pointer;text-align:left';
      b.addEventListener('click', function() {
        if (gold >= it.cost) { gold -= it.cost; addInv({ ...it, qty: 1, upg: 0 }); addLog('Bought ' + it.n); updateHUD(); showShopItems(items, title); }
        else addLog('Need ' + it.cost + ' gold!');
      });
      actions.appendChild(b);
    })(items[i]);
  }
  var cb = document.createElement('button');
  cb.textContent = 'Back';
  cb.style.cssText = 'margin-top:6px;padding:4px 12px;background:rgba(200,50,50,0.3);color:#f88;border:1px solid #c0392b;border-radius:4px;cursor:pointer;font-size:10px';
  cb.addEventListener('click', function() {
    // Re-open the original NPC menu instead of closing
    if (_lastNPC) handleNPC(_lastNPC);
    else $('npc-window').style.display = 'none';
  });
  actions.appendChild(cb);
}

// ── Buy potion with quantity picker ──
function buyPotion(it, cost) {
  var actions = $('npc-actions');
  // Build ALL HTML at once (innerHTML += destroys event listeners!)
  actions.innerHTML =
    '<div style="color:#f0c040;font-size:11px;margin-bottom:4px">' + it.icon + ' ' + it.n + ' — ' + cost + 'g each</div>' +
    '<div style="display:flex;gap:4px;align-items:center;justify-content:center;margin:8px 0">' +
    '<button id="pot-qty-minus" style="padding:6px 12px;background:rgba(255,255,255,0.1);border:1px solid #555;color:#fff;border-radius:4px;cursor:pointer;font-size:14px">-</button>' +
    '<span id="pot-qty" style="color:#fff;font-size:16px;min-width:30px;text-align:center">1</span>' +
    '<button id="pot-qty-plus" style="padding:6px 12px;background:rgba(255,255,255,0.1);border:1px solid #555;color:#fff;border-radius:4px;cursor:pointer;font-size:14px">+</button>' +
    '</div>' +
    '<button id="pot-buy" style="padding:8px;width:100%;background:rgba(100,200,100,0.3);color:#8f8;border:1px solid #4a4;border-radius:8px;cursor:pointer;font-size:12px">Buy 1x (' + cost + 'g)</button>' +
    '<button id="pot-back" style="margin-top:6px;padding:4px 12px;width:100%;background:rgba(200,50,50,0.3);color:#f88;border:1px solid #c0392b;border-radius:4px;cursor:pointer;font-size:10px">Back</button>';

  // Attach event listeners AFTER all HTML is set
  var qtyEl = document.getElementById('pot-qty');
  document.getElementById('pot-qty-minus').addEventListener('click', function(e) {
    e.stopPropagation();
    var q = Math.max(1, parseInt(qtyEl.textContent) - 1);
    qtyEl.textContent = q;
    document.getElementById('pot-buy').textContent = 'Buy ' + q + 'x (' + (q * cost) + 'g)';
  });
  document.getElementById('pot-qty-plus').addEventListener('click', function(e) {
    e.stopPropagation();
    var q = Math.min(99, parseInt(qtyEl.textContent) + 1);
    qtyEl.textContent = q;
    document.getElementById('pot-buy').textContent = 'Buy ' + q + 'x (' + (q * cost) + 'g)';
  });
  document.getElementById('pot-buy').addEventListener('click', function(e) {
    e.stopPropagation();
    var q = parseInt(qtyEl.textContent);
    var total = q * cost;
    if (gold >= total) {
      gold -= total;
      for (var i = 0; i < q; i++) addInv({ ...it, qty: 1, upg: 0 });
      addLog('Bought ' + q + 'x ' + it.n + ' for ' + total + 'g');
      updateHUD();
      $('npc-window').style.display = 'none';
    } else {
      addLog('Need ' + total + ' gold! (have ' + gold + ')');
    }
  });
  document.getElementById('pot-back').addEventListener('click', function() {
    if (_lastNPC) handleNPC(_lastNPC);
    else $('npc-window').style.display = 'none';
  });
}
