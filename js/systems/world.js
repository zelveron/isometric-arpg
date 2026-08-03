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
    b.position.y = 1; b.castShadow = true; return b;
  })());
  // Head
  g.add((function() {
    var h = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mat(0xffcc99));
    h.position.y = 2.1; h.castShadow = true; return h;
  })());
  // Class-specific hat
  if (cls === CLASSES.warrior) {
    var h = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.3, 8), mat(0x886644));
    h.position.y = 2.4; g.add(h);
  } else if (cls === CLASSES.mage) {
    var h = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 8), mat(0x443388));
    h.position.y = 2.5; g.add(h);
  } else if (cls === CLASSES.rogue) {
    var h = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 6), mat(0x226622));
    h.position.y = 2.45; h.rotation.z = 0.3; g.add(h);
  }
  // Eyes
  [-0.1, 0.1].forEach(function(x) {
    var e = new THREE.Mesh(new THREE.SphereGeometry(0.05), mat(0));
    e.position.set(x, 2.3, -0.22); g.add(e);
  });
  return g;
}

function mkMob(def) {
  var g = new THREE.Group();

  if (def.n === 'Wolf') {
    g.add((function() {
      var b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 1.2), mat(def.c));
      b.position.y = 0.5; b.castShadow = true; return b;
    })());
    g.add((function() {
      var h = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 6), mat(def.c));
      h.position.set(0, 0.8, 0.7); h.rotation.x = Math.PI / 2; return h;
    })());
  } else if (def.n === 'Treant') {
    g.add((function() {
      var t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2), mat(0x664422));
      t.position.y = 1; t.castShadow = true; return t;
    })());
    g.add((function() {
      var l = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), mat(def.c));
      l.position.y = 2.2; return l;
    })());
  } else if (def.n === 'Skeleton') {
    g.add((function() {
      var b = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.7, 4, 6), mat(def.c));
      b.position.y = 0.8; b.castShadow = true; return b;
    })());
    g.add((function() {
      var h = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), mat(def.c));
      h.position.y = 1.7; return h;
    })());
  } else if (def.n === 'Wraith') {
    g.add((function() {
      var b = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.2, 6), mat(def.c, true));
      b.position.y = 0.6; b.castShadow = true; return b;
    })());
  } else if (def.n === 'Golem') {
    g.add((function() {
      var b = new THREE.Mesh(new THREE.BoxGeometry(1, 1.8, 1), mat(def.c));
      b.position.y = 0.9; b.castShadow = true; return b;
    })());
    g.add((function() {
      var h = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat(def.c));
      h.position.y = 2.2; return h;
    })());
  } else if (def.n === 'Lava Golem') {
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
  } else if (def.n === 'Fire Drake') {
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
  } else if (def.n === 'Magma Serpent') {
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
  } else if (def.n === 'Fire Imp') {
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
  var dn = document.querySelectorAll('div[style*="position:fixed"][style*="color:#ff4444"]');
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
  worldLoot.forEach(function(l) { scene.remove(l.go); });
  projectiles.forEach(function(p) { scene.remove(p.go); });

  mobs = []; worldLoot = []; projectiles = [];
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
  for (var i = 0; i < 25; i++) {
    var p = [(Math.random() - 0.5) * 55, 0, (Math.random() - 0.5) * 55];
    if (Math.abs(p[0]) < 4 && Math.abs(p[2]) < 4) continue;
    var t = k === 'town' ? mkTownDeco(p) : (k === 'volcano' ? mkVolcanoDeco(p) : mkTree(p, k === 'dungeon'));
    scene.add(t);
    mapObs.trees.push(t);
  }

  if (mp.npcs) mp.npcs.forEach(function(n) {
    var o = mkNPC(n); scene.add(o); mapObs.npcs.push(o);
  });
  if (mp.portals) mp.portals.forEach(function(p) {
    var o = mkPortal(p); scene.add(o); mapObs.portals.push(o);
  });
  if (mp.slots) {
    for (var s = 0; s < mp.slots.length; s++) {
      var count = mp.slots[s].count || 1;
      for (var c = 0; c < count; c++) spawnMob();
    }
  }
  bossAlive = false; bossTimer = 0;
}

function mkTownDeco(p) {
  var g = new THREE.Group();
  g.add((function() {
    var b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), mat(0xccaa88));
    b.position.set(p[0], 0.6, p[2]); b.castShadow = true; return b;
  })());
  g.add((function() {
    var r = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.8, 4), mat(0x884422));
    r.position.set(p[0], 1.6, p[2]); r.rotation.y = Math.PI / 4; return r;
  })());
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
  g.userData = { pd: d };
  return g;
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
  var pos = slot.p;
  // Slight random offset so they don't stack
  var ox = (Math.random() - 0.5) * 3;
  var oz = (Math.random() - 0.5) * 3;
  go.position.set(pos[0] + ox, 0.05, pos[2] + oz);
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
  var npcWin = $('npc-window'), title = $('npc-title'),
      desc = $('npc-desc'), actions = $('npc-actions');
  title.textContent = d.n;
  $('npc-gold').textContent = '💰 ' + gold + 'g';
  desc.textContent = d.d;
  actions.innerHTML = '';

  var addBtn = function(txt, fn) {
    var b = document.createElement('button');
    b.textContent = txt;
    b.addEventListener('click', function() { fn(); npcWin.style.display = 'none'; });
    b.addEventListener('touchend', function(e) { e.preventDefault(); fn(); npcWin.style.display = 'none'; });
    actions.appendChild(b);
  };

  if (d.t === 'upgrade') {
    npcWin.style.display = 'none';
    openUpgrade();
  } else if (d.t === 'shop') {
    var clsItems = ITEMS.filter(function(i) {
      return i.t === 'weapon' && (i.cls === window.selectedClass || i.cls === 'all');
    });
    var armorItems = ITEMS.filter(function(i) {
      return ['armor', 'helmet', 'gloves', 'boots', 'acc'].includes(i.t) && i.cls === 'all';
    });
    var pickTier = function() {
      return Math.random() < 0.6 ? 'c' : Math.random() < 0.8 ? 'r' : Math.random() < 0.95 ? 'e' : 'l';
    };

    addBtn('⚔️ Buy Weapon (' + clsItems[0].cost + 'g)', function() {
      var it = clsItems.find(function(i) { return i.tier === pickTier(); }) || clsItems[0];
      var tc = TIERS[it.tier];
      var cost = Math.floor(it.cost * tc.costMul);
      if (gold >= cost) { gold -= cost; addInv({ ...it, qty: 1, upg: 0 }); addLog('Bought ' + tc.n + ' ' + it.n); }
      else addLog('Need ' + cost + ' gold!');
    });
    addBtn('🛡️ Buy Armor (70g+)', function() {
      var it = armorItems[Math.floor(Math.random() * armorItems.length)];
      var tc = TIERS[it.tier];
      var cost = Math.floor(it.cost * tc.costMul);
      if (gold >= cost) { gold -= cost; addInv({ ...it, qty: 1, upg: 0 }); addLog('Bought ' + tc.n + ' ' + it.n); }
      else addLog('Need ' + cost + ' gold!');
    });
    addBtn('📜 Buy Scroll (200g)', function() {
      if (gold >= 200) { gold -= 200; addInv({ ...ITEMS[28], qty: 1, upg: 0 }); addLog('Bought Blessed Scroll'); }
      else addLog('Need 200 gold!');
    });
    addBtn('🧪 Buy HP Potion (30g)', function() {
      if (gold >= 30) { gold -= 30; addInv({ ...ITEMS[29], qty: 1, upg: 0 }); addLog('Bought HP Potion'); }
      else addLog('Need 30 gold!');
    });
    addBtn('💧 Buy MP Potion (25g)', function() {
      if (gold >= 25) { gold -= 25; addInv({ ...ITEMS[30], qty: 1, upg: 0 }); addLog('Bought MP Potion'); }
      else addLog('Need 25 gold!');
    });
  } else if (d.t === 'heal') {
    addBtn('💚 Full Heal (50g)', function() {
      if (gold >= 50) { gold -= 50; P.hp = P.mhp; P.mana = P.mmana; updateHUD(); addLog('Fully healed!'); }
      else addLog('Need 50 gold!');
    });
    addBtn('🧪 Buy HP Potion (30g)', function() {
      if (gold >= 30) { gold -= 30; addInv({ ...ITEMS[29], qty: 1, upg: 0 }); addLog('Bought HP Potion'); }
      else addLog('Need 30 gold!');
    });
    addBtn('💧 Buy MP Potion (25g)', function() {
      if (gold >= 25) { gold -= 25; addInv({ ...ITEMS[30], qty: 1, upg: 0 }); addLog('Bought MP Potion'); }
      else addLog('Need 25 gold!');
    });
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
  }

  npcWin.style.display = 'block';
}
