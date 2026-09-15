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
  var sh = def.shape || 'humanoid';
  var clr = def.c;
  var sc = def.dc || 0.5;

  if (sh === 'beast_small') {
    // Tiny creature: small box + tiny cone nose
    g.add(mesh(new THREE.BoxGeometry(0.4*sc, 0.3*sc, 0.7*sc), mat(clr), [0, 0.35*sc, 0]));
    g.add(mesh(new THREE.ConeGeometry(0.15*sc, 0.3*sc, 5), mat(clr), [0, 0.5*sc, 0.45*sc], [Math.PI/2,0,0]));
  } else if (sh === 'beast') {
    // Wolf/Boar: box body + cone head + ears
    g.add(mesh(new THREE.BoxGeometry(0.7*sc, 0.5*sc, 1.2*sc), mat(clr), [0, 0.5*sc, 0], null, true));
    g.add(mesh(new THREE.ConeGeometry(0.3*sc, 0.6*sc, 6), mat(clr), [0, 0.8*sc, 0.7*sc], [Math.PI/2,0,0]));
    // Ears
    [-1,1].forEach(function(s) {
      g.add(mesh(new THREE.ConeGeometry(0.12*sc, 0.3*sc, 4), mat(clr), [s*0.15*sc, 1.1*sc, 0.55*sc], [0.3*s, 0, 0]));
    });
  } else if (sh === 'beast_large') {
    // Bear/Dire Wolf: larger box + big cone
    g.add(mesh(new THREE.BoxGeometry(1.0*sc, 0.7*sc, 1.5*sc), mat(clr), [0, 0.65*sc, 0], null, true));
    g.add(mesh(new THREE.ConeGeometry(0.4*sc, 0.8*sc, 6), mat(clr), [0, 1.1*sc, 0.9*sc], [Math.PI/2,0,0]));
  } else if (sh === 'humanoid') {
    // Goblin/Bandit/Orc: capsule body + sphere head
    g.add(mesh(new THREE.CapsuleGeometry(0.35*sc, 0.7*sc, 4, 6), mat(clr), [0, 0.7*sc, 0], null, true));
    g.add(mesh(new THREE.SphereGeometry(0.25*sc, 6, 4), mat(clr), [0, 1.5*sc, 0]));
    // Eyes
    [-0.08, 0.08].forEach(function(x) {
      g.add(mesh(new THREE.SphereGeometry(0.04*sc, 4, 4), mat(0x000000), [x, 1.55*sc, -0.18*sc]));
    });
  } else if (sh === 'giant') {
    // Ogre/Troll/Yeti: large capsule + big head
    g.add(mesh(new THREE.CapsuleGeometry(0.5*sc, 1.0*sc, 4, 6), mat(clr), [0, 1.0*sc, 0], null, true));
    g.add(mesh(new THREE.SphereGeometry(0.35*sc, 6, 4), mat(clr), [0, 2.1*sc, 0]));
    // Horns
    [-1,1].forEach(function(s) {
      g.add(mesh(new THREE.ConeGeometry(0.1*sc, 0.4*sc, 5), mat(clr), [s*0.15*sc, 2.4*sc, 0], [0.2*s,0,0]));
    });
  } else if (sh === 'plant') {
    // Treant: trunk + sphere canopy
    g.add(mesh(new THREE.CylinderGeometry(0.25*sc, 0.35*sc, 2*sc), mat(0x664422), [0, 1*sc, 0], null, true));
    g.add(mesh(new THREE.SphereGeometry(1*sc, 6, 4), mat(clr), [0, 2.2*sc, 0]));
  } else if (sh === 'insect') {
    // Spider: sphere body + 4 legs
    g.add(mesh(new THREE.SphereGeometry(0.35*sc, 6, 4), mat(clr), [0, 0.5*sc, 0]));
    g.add(mesh(new THREE.SphereGeometry(0.2*sc, 6, 4), mat(clr), [0, 0.9*sc, 0]));
    for (var li = 0; li < 4; li++) {
      var a = li * Math.PI/2;
      g.add(mesh(new THREE.CylinderGeometry(0.04*sc, 0.04*sc, 0.8*sc, 4), mat(clr), [Math.cos(a)*0.4*sc, 0.3*sc, Math.sin(a)*0.4*sc], [0.5*Math.cos(a),0,0.5*Math.sin(a)]));
    }
  } else if (sh === 'spirit') {
    // Wraith/Specter: cone with glow
    var cone = mesh(new THREE.ConeGeometry(0.35*sc, 1.4*sc, 6), mat(clr, true), [0, 0.7*sc, 0], null, true);
    if (cone.material && cone.material.emissive) cone.material.emissive.set(clr);
    g.add(cone);
    g.add(mesh(new THREE.SphereGeometry(0.15*sc, 4, 4), mat(0xffffff, true), [0, 1.4*sc, 0]));
  } else if (sh === 'golem') {
    // Golem: box body + box head
    g.add(mesh(new THREE.BoxGeometry(1.0*sc, 1.8*sc, 1.0*sc), mat(clr), [0, 0.9*sc, 0], null, true));
    g.add(mesh(new THREE.BoxGeometry(0.6*sc, 0.6*sc, 0.6*sc), mat(clr), [0, 2.2*sc, 0]));
    // Glow inside
    g.add(mesh(new THREE.SphereGeometry(0.3*sc, 6, 4), mat(0xff4400, true), [0, 0.9*sc, 0]));
  } else if (sh === 'reptile') {
    // Drake/Dragon: capsule body + cone head + wings
    g.add(mesh(new THREE.CapsuleGeometry(0.5*sc, 1.2*sc, 6, 6), mat(clr), [0, 0.9*sc, 0], null, true));
    g.add(mesh(new THREE.ConeGeometry(0.4*sc, 0.8*sc, 6), mat(clr), [0, 1.4*sc, -0.6*sc], [-0.3,0,0]));
    // Wings
    [-1,1].forEach(function(s) {
      g.add(mesh(new THREE.PlaneGeometry(0.6*sc, 1.4*sc), mat(clr, true), [s*0.7*sc, 1.2*sc, 0], [0, s*0.5, 0]));
    });
    // Tail
    g.add(mesh(new THREE.CylinderGeometry(0.06*sc, 0.12*sc, 0.8*sc, 6), mat(clr), [0, 0.3*sc, 0.8*sc], [-0.4,0,0]));
  } else if (sh === 'serpent') {
    // Snake: segmented cylinder + sphere head
    g.add(mesh(new THREE.CylinderGeometry(0.15*sc, 0.2*sc, 1.5*sc, 8), mat(clr), [0, 0.7*sc, 0], null, true));
    for (var si = 0; si < 3; si++) {
      g.add(mesh(new THREE.SphereGeometry(0.18*sc, 6, 4), mat(clr), [Math.sin(si*1.2)*0.25*sc, 0.3*sc + (si*0.5*sc), Math.cos(si*1.2)*0.25*sc]));
    }
    g.add(mesh(new THREE.SphereGeometry(0.25*sc, 6, 4), mat(clr), [0, 1.5*sc, 0]));
  } else if (sh === 'bird') {
    // Harpy: capsule body + wings + beak
    g.add(mesh(new THREE.CapsuleGeometry(0.3*sc, 0.7*sc, 4, 6), mat(clr), [0, 0.7*sc, 0], null, true));
    g.add(mesh(new THREE.SphereGeometry(0.22*sc, 6, 4), mat(0xffcc99), [0, 1.4*sc, 0]));
    // Beak
    g.add(mesh(new THREE.ConeGeometry(0.08*sc, 0.2*sc, 4), mat(0xffaa00), [0, 1.45*sc, -0.2*sc], [Math.PI/2,0,0]));
    // Wings
    [-1,1].forEach(function(s) {
      g.add(mesh(new THREE.PlaneGeometry(0.5*sc, 0.9*sc), mat(clr, true), [s*0.5*sc, 1.0*sc, 0], [0, s*0.4, 0]));
    });
  } else if (sh === 'spiked') {
    // Thorn Beast/Demon: spiky body
    g.add(mesh(new THREE.CapsuleGeometry(0.45*sc, 0.9*sc, 4, 6), mat(clr), [0, 0.8*sc, 0], null, true));
    g.add(mesh(new THREE.SphereGeometry(0.3*sc, 6, 4), mat(clr), [0, 1.6*sc, 0]));
    // Spikes
    for (var sp = 0; sp < 6; sp++) {
      var sa = sp * Math.PI/3;
      g.add(mesh(new THREE.ConeGeometry(0.08*sc, 0.35*sc, 4), mat(clr), [Math.cos(sa)*0.5*sc, 0.8*sc, Math.sin(sa)*0.5*sc], [Math.cos(sa)*0.5, 0, 0]));
    }
  } else if (sh === 'vampire') {
    // Lich/Vampire: humanoid + cape
    g.add(mesh(new THREE.CapsuleGeometry(0.32*sc, 0.7*sc, 4, 6), mat(clr), [0, 0.7*sc, 0], null, true));
    g.add(mesh(new THREE.SphereGeometry(0.22*sc, 6, 4), mat(clr), [0, 1.4*sc, 0]));
    // Cape
    g.add(mesh(new THREE.ConeGeometry(0.4*sc, 1.0*sc, 6), mat(0x221122, true), [0, 0.9*sc, 0.3*sc], [0.3,0,0]));
    // Glow eyes
    [-0.06,0.06].forEach(function(x) {
      g.add(mesh(new THREE.SphereGeometry(0.03*sc, 4, 4), mat(0xff0000, true), [x, 1.45*sc, -0.16*sc]));
    });
  } else if (sh === 'fire_imp') {
    // Fire Imp/Elemental: two spheres + flame
    g.add(mesh(new THREE.SphereGeometry(0.3*sc, 6, 4), mat(clr), [0, 0.5*sc, 0], null, true));
    g.add(mesh(new THREE.SphereGeometry(0.2*sc, 6, 4), mat(clr), [0, 1.0*sc, 0]));
    g.add(mesh(new THREE.ConeGeometry(0.15*sc, 0.5*sc, 4), mat(0xffff00, true), [0, 1.4*sc, 0]));
  } else {
    // Default humanoid
    g.add(mesh(new THREE.CapsuleGeometry(0.35*sc, 0.7*sc, 4, 6), mat(clr), [0, 0.7*sc, 0], null, true));
    g.add(mesh(new THREE.SphereGeometry(0.25*sc, 6, 4), mat(clr), [0, 1.5*sc, 0]));
  }

  // HP bar background + fill (scaled by dc)
  var barW = 1.4 * (def.dc || 0.5);
  var bg = new THREE.Mesh(new THREE.PlaneGeometry(barW, 0.14), new THREE.MeshBasicMaterial({ color: 0x333, side: THREE.DoubleSide }));
  bg.position.y = 2.2 * (def.dc || 0.5) + 0.3; g.add(bg);
  var fill = new THREE.Mesh(new THREE.PlaneGeometry(barW, 0.14), new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide }));
  fill.position.y = 2.2 * (def.dc || 0.5) + 0.3; fill.position.z = 0.01; g.add(fill);

  var txt = document.createElement('div');
  txt.style.cssText = 'position:fixed;color:#fff;font-size:8px;font-weight:bold;text-shadow:0 0 4px #000;pointer-events:none;z-index:11';
  txt.textContent = def.n + ' ' + def.hp + '/' + def.hp;
  document.body.appendChild(txt);
  g.userData = { bar: fill, barTxt: txt, defName: def.n };
  return g;
}

// Helper: create mesh with optional position, rotation, and shadow
function mesh(geo, mat, pos, rot, shadow) {
  var m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) { m.rotation.x = rot[0] || 0; m.rotation.y = rot[1] || 0; m.rotation.z = rot[2] || 0; }
  if (shadow) m.castShadow = true;
  return m;
}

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
// Tier-aware materials + detailed geometry so higher tiers look mighty / legendary.
function applyGearVisuals(g, equip, baseColor) {
  // Remove old gear meshes (top-level children tagged _gear)
  for (var i = g.children.length - 1; i >= 0; i--) {
    if (g.children[i].userData && g.children[i].userData._gear) {
      g.remove(g.children[i]);
    }
  }

  // ── Material factories ──
  function gm(tier, color, extraGlow) {
    var metal = 0.35, rough = 0.6, emis = 0, emisInt = 0;
    if (tier === 'r') { metal = 0.55; rough = 0.45; emis = color; emisInt = 0.22; }
    else if (tier === 'e') { metal = 0.75; rough = 0.28; emis = color; emisInt = 0.42; }
    else if (tier === 'l') { metal = 0.9; rough = 0.16; emis = color; emisInt = 0.7; }
    else if (tier === 'u') { metal = 0.98; rough = 0.08; emis = color; emisInt = 1.0; }
    if (extraGlow) emisInt = Math.max(emisInt, extraGlow);
    return new THREE.MeshStandardMaterial({ color: color, roughness: rough, metalness: metal, emissive: emis, emissiveIntensity: emisInt });
  }
  function glowM(color, intensity) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: 0.08, metalness: 0.1, emissive: color, emissiveIntensity: intensity || 1.2, transparent: true, opacity: 0.9 });
  }
  function darkM() {
    return new THREE.MeshStandardMaterial({ color: 0x2e1f14, roughness: 0.7, metalness: 0.25 });
  }
  function add(grp, geo, m, x, y, z, rx, ry, rz) {
    var mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) { mesh.rotation.x = rx || 0; mesh.rotation.y = ry || 0; mesh.rotation.z = rz || 0; }
    mesh.castShadow = true;
    grp.add(mesh);
    return mesh;
  }

  var rightHand = new THREE.Vector3(0.5, 1.0, 0.1);

  // ── WEAPON (weapon1 slot) ──
  var wpn = equip.weapon1;
  if (wpn) {
    var tier = wpn.tier || 'c';
    var tierClr = TIERS[tier] ? TIERS[tier].clr : 0x999999;
    var metal = gm(tier, tierClr);
    var wg = new THREE.Group();
    wg.position.copy(rightHand);
    wg.userData = { _gear: 'weapon' };

    if (wpn.cls === 'warrior') {
      if (wpn.icon === '🪓') {
        // ── Mighty battle axe ──
        add(wg, new THREE.CylinderGeometry(0.045, 0.06, 1.1, 7), darkM(), 0, 0.2, 0);
        [-1, 1].forEach(function(s) {
          var blade = add(wg, new THREE.BoxGeometry(0.1, 0.52, 0.06), metal, s * 0.24, 0.72, 0);
          blade.rotation.z = s * 0.18;
          add(wg, new THREE.ConeGeometry(0.06, 0.22, 4), metal, s * 0.34, 0.72, 0, 0, 0, s * 1.57);
        });
        add(wg, new THREE.ConeGeometry(0.06, 0.28, 5), metal, 0, 1.18, 0);
        add(wg, new THREE.SphereGeometry(0.07, 6, 5), metal, 0, -0.34, 0);
        add(wg, new THREE.CylinderGeometry(0.06, 0.06, 0.16, 6), darkM(), 0, 0.1, 0);
      } else {
        // ── Greatsword ──
        add(wg, new THREE.BoxGeometry(0.09, 0.95, 0.14), metal, 0, 0.55, 0);
        add(wg, new THREE.ConeGeometry(0.075, 0.24, 4), metal, 0, 1.12, 0);
        add(wg, new THREE.BoxGeometry(0.05, 0.82, 0.15), gm('c', 0x555555), 0, 0.5, 0);
        add(wg, new THREE.BoxGeometry(0.32, 0.07, 0.13), metal, 0, 0.14, 0);
        add(wg, new THREE.BoxGeometry(0.06, 0.1, 0.15), metal, 0, 0.14, 0);
        add(wg, new THREE.CylinderGeometry(0.045, 0.05, 0.34, 6), darkM(), 0, -0.08, 0);
        add(wg, new THREE.SphereGeometry(0.07, 6, 5), metal, 0, -0.28, 0);
        if (tier === 'e' || tier === 'l' || tier === 'u') {
          add(wg, new THREE.OctahedronGeometry(0.06, 0), glowM(tierClr, 1.5), 0, 0.14, 0.09);
        }
      }
      if (tier === 'l' || tier === 'u') {
        var rune = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 6, 14), glowM(tierClr, 1.3));
        rune.position.set(0, 0.5, 0.03);
        wg.add(rune);
      }
    } else if (wpn.cls === 'assassin') {
      // ── Wicked curved dagger ──
      add(wg, new THREE.BoxGeometry(0.05, 0.5, 0.12), metal, 0, 0.32, 0);
      add(wg, new THREE.ConeGeometry(0.055, 0.2, 4), metal, 0, 0.66, 0);
      for (var t = 0; t < 3; t++) {
        add(wg, new THREE.ConeGeometry(0.025, 0.06, 4), metal, 0.065, 0.36 - t * 0.12, 0, 0, 0, 1.57);
      }
      add(wg, new THREE.BoxGeometry(0.14, 0.045, 0.06), metal, 0, 0.14, 0);
      add(wg, new THREE.CylinderGeometry(0.035, 0.04, 0.22, 6), darkM(), 0, 0.0, 0);
      add(wg, new THREE.SphereGeometry(0.05, 6, 5), glowM(tierClr, 1.4), 0, -0.13, 0);
    } else if (wpn.cls === 'archer') {
      // ── Recurve longbow ──
      var bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 18, Math.PI * 1.05), metal);
      bowArc.rotation.y = Math.PI / 2; bowArc.rotation.z = Math.PI / 2;
      bowArc.position.set(0, 0.35, 0); wg.add(bowArc);
      var bowArc2 = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.024, 6, 14, Math.PI * 1.0), darkM());
      bowArc2.rotation.y = Math.PI / 2; bowArc2.rotation.z = Math.PI / 2;
      bowArc2.position.set(0, 0.35, 0); wg.add(bowArc2);
      var str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.8, 4), new THREE.MeshBasicMaterial({ color: 0xeeeccc }));
      str.position.set(0, 0.35, 0); wg.add(str);
      add(wg, new THREE.ConeGeometry(0.04, 0.14, 4), metal, 0, 0.78, 0);
      add(wg, new THREE.ConeGeometry(0.04, 0.14, 4), metal, 0, -0.08, 0);
      add(wg, new THREE.OctahedronGeometry(0.05, 0), glowM(tierClr, 1.4), 0, 0.35, 0.06);
    } else if (wpn.cls === 'mage') {
      // ── Ornate staff ──
      add(wg, new THREE.CylinderGeometry(0.035, 0.05, 1.05, 7), darkM(), 0, 0.15, 0);
      add(wg, new THREE.TorusGeometry(0.16, 0.025, 6, 10), metal, 0, 0.72, 0);
      add(wg, new THREE.TorusGeometry(0.13, 0.02, 6, 10), metal, 0, 0.76, 0, Math.PI / 2, 0, 0);
      add(wg, new THREE.SphereGeometry(0.13, 10, 8), glowM(tierClr, 1.7), 0, 0.74, 0);
      if (tier === 'e' || tier === 'l' || tier === 'u') {
        for (var c = 0; c < 3; c++) {
          var a = c * Math.PI * 2 / 3;
          add(wg, new THREE.ConeGeometry(0.03, 0.16, 4), metal, Math.cos(a) * 0.21, 0.74, Math.sin(a) * 0.21, 0, -a, 0);
        }
      }
      add(wg, new THREE.ConeGeometry(0.06, 0.2, 4), metal, 0, -0.32, 0);
    } else if (wpn.cls === 'priest') {
      // ── Flanged holy mace ──
      add(wg, new THREE.CylinderGeometry(0.04, 0.055, 0.85, 7), darkM(), 0, 0.05, 0);
      add(wg, new THREE.SphereGeometry(0.11, 8, 6), metal, 0, 0.55, 0);
      for (var f = 0; f < 6; f++) {
        var fa = f * Math.PI / 3;
        add(wg, new THREE.BoxGeometry(0.05, 0.22, 0.05), metal, Math.cos(fa) * 0.15, 0.55, Math.sin(fa) * 0.15, 0, -fa, 0);
      }
      add(wg, new THREE.OctahedronGeometry(0.06, 0), glowM(tierClr, 1.6), 0, 0.68, 0);
      add(wg, new THREE.SphereGeometry(0.06, 6, 5), metal, 0, -0.42, 0);
    }
    wg.rotation.z = -0.45;
    g.add(wg);
  }

  // ── OFFHAND (weapon2 or shield) ──
  var offhand = equip.weapon2;
  if (offhand) {
    if (offhand.t === 'weapon') {
      // Second weapon (dual-wield dagger)
      var otier = offhand.tier || 'c';
      var oclr = TIERS[otier] ? TIERS[otier].clr : 0x999999;
      var omat = gm(otier, oclr);
      var wg2 = new THREE.Group();
      wg2.position.set(-0.5, 1.0, 0.1);
      wg2.userData = { _gear: 'offhand' };
      add(wg2, new THREE.BoxGeometry(0.05, 0.45, 0.12), omat, 0, 0.3, 0);
      add(wg2, new THREE.ConeGeometry(0.05, 0.18, 4), omat, 0, 0.6, 0);
      add(wg2, new THREE.CylinderGeometry(0.035, 0.04, 0.2, 6), darkM(), 0, 0.0, 0);
      add(wg2, new THREE.SphereGeometry(0.05, 6, 5), glowM(oclr, 1.4), 0, -0.12, 0);
      wg2.rotation.z = 0.45;
      g.add(wg2);
    } else if (offhand.t === 'shield') {
      // ── Kite shield with boss + rim ──
      var sc = TIERS[offhand.tier] ? TIERS[offhand.tier].clr : 0x999999;
      var shMat = gm(offhand.tier, sc);
      var shGroup = new THREE.Group();
      shGroup.userData = { _gear: 'offhand' };
      shGroup.position.set(-0.45, 1.1, 0);
      var shield = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 18), shMat);
      shield.scale.set(1, 1.3, 1);
      shGroup.add(shield);
      var boss = add(shGroup, new THREE.SphereGeometry(0.1, 8, 6), gm('c', 0x999999), 0, 0, 0.05);
      boss.scale.set(1, 1, 0.6);
      var rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 18), shMat);
      rim.scale.set(1, 1.3, 1); rim.position.z = 0.01; shGroup.add(rim);
      if (offhand.tier === 'e' || offhand.tier === 'l' || offhand.tier === 'u') {
        add(shGroup, new THREE.OctahedronGeometry(0.05, 0), glowM(sc, 1.5), 0, 0, 0.1);
      }
      g.add(shGroup);
    }
  }

  // ── CHEST ARMOR (this game stores the chest plate in the "gauntlet" slot) ──
  var chest = equip.gauntlet;
  if (chest) {
    var ac = TIERS[chest.tier] ? TIERS[chest.tier].clr : 0x999999;
    var armMat = gm(chest.tier, ac);
    for (var j = 0; j < g.children.length; j++) {
      var ch = g.children[j];
      if (ch.userData && ch.userData._part === 'body' && ch.material && ch.material.color) {
        ch.material.color.set(ac);
      }
    }
    var armGroup = new THREE.Group();
    armGroup.userData = { _gear: 'armor' };
    add(armGroup, new THREE.BoxGeometry(0.58, 0.64, 0.2), armMat, 0, 1.26, 0.24);
    add(armGroup, new THREE.BoxGeometry(0.58, 0.64, 0.14), armMat, 0, 1.26, -0.2);
    add(armGroup, new THREE.BoxGeometry(0.42, 0.3, 0.16), armMat, 0, 0.88, 0.23);
    [-1, 1].forEach(function(s) {
      var p = add(armGroup, new THREE.SphereGeometry(0.17, 8, 6), armMat, s * 0.42, 1.62, 0);
      p.scale.set(1, 0.7, 1);
      if (chest.tier === 'e' || chest.tier === 'l' || chest.tier === 'u') {
        add(armGroup, new THREE.ConeGeometry(0.05, 0.2, 5), armMat, s * 0.42, 1.82, 0);
      }
    });
    add(armGroup, new THREE.CylinderGeometry(0.33, 0.35, 0.1, 8), gm('c', 0x4a3520), 0, 0.88, 0);
    if (chest.tier === 'e' || chest.tier === 'l' || chest.tier === 'u') {
      add(armGroup, new THREE.OctahedronGeometry(0.06, 0), glowM(ac, 1.5), 0, 1.28, 0.36);
    }
    g.add(armGroup);
  } else {
    for (var j = 0; j < g.children.length; j++) {
      var ch = g.children[j];
      if (ch.userData && ch.userData._part === 'body' && ch.material && ch.material.color) {
        ch.material.color.set(baseColor);
      }
    }
  }

  // ── PAULDRONS (separate shoulder armor) ──
  var pad = equip.pauldron;
  if (pad) {
    var pc = TIERS[pad.tier] ? TIERS[pad.tier].clr : 0x999999;
    var padMat = gm(pad.tier, pc);
    var padGroup = new THREE.Group();
    padGroup.userData = { _gear: 'pauldron' };
    [-1, 1].forEach(function(s) {
      add(padGroup, new THREE.SphereGeometry(0.17, 8, 6), padMat, s * 0.44, 1.6, 0);
      add(padGroup, new THREE.BoxGeometry(0.14, 0.2, 0.1), padMat, s * 0.52, 1.48, 0);
    });
    g.add(padGroup);
  }

  // ── HELMET ──
  var helm = equip.helmet;
  if (helm) {
    var hc = TIERS[helm.tier] ? TIERS[helm.tier].clr : 0x999999;
    var helmMat = gm(helm.tier, hc);
    var helmGroup = new THREE.Group();
    helmGroup.userData = { _gear: 'helmet' };
    add(helmGroup, new THREE.SphereGeometry(0.32, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), helmMat, 0, 2.05, 0);
    add(helmGroup, new THREE.BoxGeometry(0.2, 0.13, 0.06), gm('c', 0x2a2a2a), 0, 2.0, -0.3);
    add(helmGroup, new THREE.BoxGeometry(0.27, 0.045, 0.05), helmMat, 0, 2.0, -0.27);
    if (helm.tier === 'r') {
      add(helmGroup, new THREE.ConeGeometry(0.05, 0.2, 5), helmMat, 0, 2.3, 0);
    } else if (helm.tier === 'e') {
      add(helmGroup, new THREE.ConeGeometry(0.06, 0.26, 5), helmMat, 0, 2.34, 0);
      [-1, 1].forEach(function(s) { add(helmGroup, new THREE.ConeGeometry(0.04, 0.2, 5), helmMat, s * 0.17, 2.24, 0, 0, 0, s * 0.5); });
    } else if (helm.tier === 'l' || helm.tier === 'u') {
      for (var s2 = 0; s2 < 6; s2++) {
        var ha = s2 * Math.PI / 3;
        add(helmGroup, new THREE.ConeGeometry(0.04, 0.24, 5), helmMat, Math.cos(ha) * 0.21, 2.28, Math.sin(ha) * 0.21);
      }
      add(helmGroup, new THREE.OctahedronGeometry(0.06, 0), glowM(hc, 1.5), 0, 2.32, 0);
    }
    g.add(helmGroup);
  }

  // ── GLOVES / GAUNTLETS ──
  if (equip.gloves) {
    var gc = TIERS[equip.gloves.tier] ? TIERS[equip.gloves.tier].clr : 0x999999;
    var glMat = gm(equip.gloves.tier, gc);
    var glGroup = new THREE.Group();
    glGroup.userData = { _gear: 'gloves' };
    [-1, 1].forEach(function(s) {
      add(glGroup, new THREE.SphereGeometry(0.11, 6, 5), glMat, s * 0.45, 0.98, 0.04);
      add(glGroup, new THREE.CylinderGeometry(0.07, 0.09, 0.28, 6), glMat, s * 0.45, 1.1, 0.04);
    });
    g.add(glGroup);
  }

  // ── BOOTS / GREAVES ──
  if (equip.boots) {
    var bc = TIERS[equip.boots.tier] ? TIERS[equip.boots.tier].clr : 0x999999;
    var btMat = gm(equip.boots.tier, bc);
    var btGroup = new THREE.Group();
    btGroup.userData = { _gear: 'boots' };
    [-1, 1].forEach(function(s) {
      add(btGroup, new THREE.BoxGeometry(0.2, 0.22, 0.34), btMat, s * 0.17, 0.18, 0.05);
      add(btGroup, new THREE.BoxGeometry(0.17, 0.15, 0.12), btMat, s * 0.17, 0.42, 0.03);
    });
    g.add(btGroup);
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
    if (m.tgtMarker) scene.remove(m.tgtMarker);
    if (m.go.userData.barTxt) m.go.userData.barTxt.remove();
    scene.remove(m.go);
  });
  worldLoot.forEach(function(l) { scene.remove(l.go); if (l.ring) scene.remove(l.ring); if (l.beam) scene.remove(l.beam); });
  projectiles.forEach(function(p) { scene.remove(p.go); });
  _fx.forEach(function(f) { scene.remove(f.mesh); });
  _fx = [];

  // Remove the old ground plane — otherwise big maps (Eslant) overlap and z-fight
  // with smaller maps' ground, causing black flickering noise.
  if (mapObs.ground) scene.remove(mapObs.ground);

  mobs = []; worldLoot = []; projectiles = [];
  _slotRespawns = []; bossAlive = false; bossTimer = 0;
  if (window._aoeRings) { window._aoeRings.forEach(function(r) { scene.remove(r); }); window._aoeRings = []; }
  // Hide companions not on this map (don't destroy - they persist across maps)
  companions.forEach(function(c) {
    if (c.go.parent) scene.remove(c.go);
    if (c.go.userData && c.go.userData.barTxt) c.go.userData.barTxt.style.display = 'none';
  });
  // Keep party across maps — just update UI (members on other maps are hidden)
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

  // Chaos Dungeon: roll a random mod that changes mob stats/rewards every visit
  if (k === 'chaos' && mp.mobs) {
    var chaosMods = [
      { name: 'Frenzy',      hpMul: 1.0, atkMul: 1.35, expMul: 1.4 },
      { name: 'Fortified',   hpMul: 1.6, atkMul: 1.0,  expMul: 1.5 },
      { name: 'Swift Chaos', hpMul: 1.0, atkMul: 1.15, expMul: 1.25 },
      { name: 'Bloodmoon',   hpMul: 1.3, atkMul: 1.2,  expMul: 1.6 }
    ];
    mp.chaosMod = chaosMods[Math.floor(Math.random() * chaosMods.length)];
    addLog('🌀 Chaos mod: ' + mp.chaosMod.name + '!');
  }

  scene.background = new THREE.Color(mp.sky);
  scene.fog = new THREE.Fog(mp.sky, mp.fogN, mp.fogF);

  var mapSize = mp.size || 90;
  var gnd = new THREE.Mesh(
    new THREE.PlaneGeometry(mapSize, mapSize),
    new THREE.MeshStandardMaterial({ color: mp.gnd, roughness: 0.9 })
  );
  gnd.rotation.x = -Math.PI / 2;
  gnd.receiveShadow = true;
  scene.add(gnd);
  mapObs.ground = gnd;

  // Scenery
  var sceneryCount = Math.floor((mp.size || 90) / 90 * (k === 'town' ? 50 : 40));
  for (var i = 0; i < sceneryCount; i++) {
    var p = [(Math.random() - 0.5) * (mp.size || 90), 0, (Math.random() - 0.5) * (mp.size || 90)];
    if (Math.abs(p[0]) < 4 && Math.abs(p[2]) < 4) continue;
    var t = k === 'town' ? mkTownDeco(p) : (k === 'eslant' ? mkEslantDeco(p) : (k === 'volcano' ? mkVolcanoDeco(p) : (k === 'ice_cavern' ? mkIceDeco(p) : mkTree(p, k === 'dungeon'))));
    scene.add(t);
    mapObs.trees.push(t);
  }

  if (mp.npcs) mp.npcs.forEach(function(n) {
    var o = (n.t === 'auction') ? mkAuctionHouse(n) : mkNPC(n);
    scene.add(o); mapObs.npcs.push(o);
  });
  // Spawn AI players on hunting maps (5-8 per map, spread across slots).
  // Instance dungeons (abyss) stay player-only — no AI auto-spawn there.
  if (mp.mobs && k !== 'abyss' && companions.length < MAX_COMPANIONS) {
    var classes = ['warrior', 'assassin', 'mage', 'priest', 'archer'];
    var onThisMap = companions.filter(function(c) { return c.map === k; }).length;
    var target = onThisMap < 5 ? 5 + Math.floor(Math.random() * 4) : onThisMap;
    while (companions.filter(function(c) { return c.map === k; }).length < target && companions.length < MAX_COMPANIONS) {
      var cls = classes[Math.floor(Math.random() * classes.length)];
      // Spawn AI at a random position AWAY from mob slots
      var sp = null, attempts = 0;
      while (!sp && attempts < 20) {
        attempts++;
        var rx = (Math.random() - 0.5) * 70;
        var rz = (Math.random() - 0.5) * 70;
        var farFromSlots = true;
        for (var sIdx = 0; sIdx < mp.slots.length; sIdx++) {
          var slotPos = mp.slots[sIdx].p;
          if (Math.abs(rx - slotPos[0]) < 12 && Math.abs(rz - slotPos[2]) < 12) { farFromSlots = false; break; }
        }
        if (farFromSlots) sp = [rx, 0, rz];
      }
      if (!sp) sp = [mp.slots[0].p[0] + 15, 0, mp.slots[0].p[2] + 15];
      var c = spawnCompanion(cls, [sp[0], 0, sp[2]], k);
      if (!c) break;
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
        spawnMob(s); // spawn directly into this slot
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

// ── Eslant desert decoration (cacti, rocks, dead trees, dunes) ──
function mkEslantDeco(p) {
  var g = new THREE.Group();
  var typ = Math.random();
  if (typ < 0.35) {
    // Rock boulder
    g.add((function() {
      var r = new THREE.Mesh(new THREE.SphereGeometry(0.5 + Math.random() * 0.7, 5, 4), mat(0x8a7a5a));
      r.position.set(p[0], 0.4, p[2]); r.scale.y = 0.5 + Math.random() * 0.4; r.castShadow = true; return r;
    })());
  } else if (typ < 0.6) {
    // Cactus
    g.add((function() {
      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.2 + Math.random(), 6), mat(0x3a6a3a));
      trunk.position.set(p[0], 0.7, p[2]); trunk.castShadow = true; return trunk;
    })());
    g.add((function() {
      var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.5, 6), mat(0x3a6a3a));
      arm.position.set(p[0] + 0.22, 0.9, p[2]); arm.rotation.z = -0.9; return arm;
    })());
  } else if (typ < 0.8) {
    // Dead tree
    g.add((function() {
      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 1.6, 6), mat(0x5a4433));
      trunk.position.set(p[0], 0.8, p[2]); trunk.castShadow = true; return trunk;
    })());
    g.add((function() {
      var br = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.8, 4), mat(0x5a4433));
      br.position.set(p[0] + 0.4, 1.2, p[2]); br.rotation.z = -0.8; return br;
    })());
  } else {
    // Sand dune
    g.add((function() {
      var d = new THREE.Mesh(new THREE.ConeGeometry(0.8 + Math.random() * 0.8, 0.5, 6), mat(0xaa9966));
      d.position.set(p[0], 0.28, p[2]); d.castShadow = true; return d;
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
    r.rotation.x = -Math.PI / 2; r.position.set(d.p[0], 0.07, d.p[2]); return r;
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

// ── Fancy Auction House building (gold temple with pillars + coin emblem) ──
function mkAuctionHouse(d) {
  var g = mkNPC(d); // keeps the clickable figure + name label

  var gold = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.7 });
  var marble = new THREE.MeshStandardMaterial({ color: 0xf5f0e0, roughness: 0.5 });

  // Raised marble platform
  var base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 3.4), marble);
  base.position.set(d.p[0], 0.15, d.p[2]); base.castShadow = true; base.receiveShadow = true; g.add(base);

  // Four gold columns
  [[-1.35,-1.35],[1.35,-1.35],[-1.35,1.35],[1.35,1.35]].forEach(function(p) {
    var pil = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 3.0, 10), gold);
    pil.position.set(d.p[0] + p[0], 1.7, d.p[2] + p[1]); pil.castShadow = true; g.add(pil);
    var cap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.55), gold);
    cap.position.set(d.p[0] + p[0], 3.25, d.p[2] + p[1]); g.add(cap);
  });

  // Pediment roof (pyramid) + gold coin emblem on top
  var roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.95, 4), gold);
  roof.position.set(d.p[0], 3.85, d.p[2]); roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  var coin = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 8, 20), gold);
  coin.position.set(d.p[0], 4.5, d.p[2]); coin.rotation.x = Math.PI / 2; g.add(coin);
  var coinFace = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: 0xffdd88, side: THREE.DoubleSide }));
  coinFace.position.set(d.p[0], 4.5, d.p[2]); g.add(coinFace);

  return g;
}

function mkPortal(d) {
  var g = new THREE.Group();

  // ── Abyss Gate: distinct dark stone archway for the daily dungeon ──
  if (d.kind === 'dungeon') {
    var stone = new THREE.MeshStandardMaterial({ color: 0x2a2038, roughness: 0.9 });
    [-0.85, 0.85].forEach(function(x) {
      var pil = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 3.4, 8), stone);
      pil.position.set(d.p[0] + x, 1.7, d.p[2]); pil.castShadow = true; g.add(pil);
    });
    var beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 0.5), stone);
    beam.position.set(d.p[0], 3.45, d.p[2]); beam.castShadow = true; g.add(beam);
    for (var si = -2; si <= 2; si++) {
      var spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 4), stone);
      spike.position.set(d.p[0] + si * 0.45, 3.85, d.p[2]); g.add(spike);
    }
    var purpRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.14, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x9933ff, emissive: 0x441188, emissiveIntensity: 0.9 })
    );
    purpRing.position.set(d.p[0], 1.7, d.p[2]); g.add(purpRing);
    var disk = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: 0x7722cc, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }));
    disk.position.set(d.p[0], 1.7, d.p[2]); g.add(disk);
    var core = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), new THREE.MeshBasicMaterial({ color: 0x1a0033, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
    core.position.set(d.p[0], 1.7, d.p[2] + 0.02); g.add(core);
    [-0.5, 0.5].forEach(function(x) {
      var crys = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 5), new THREE.MeshStandardMaterial({ color: 0xaa44ff, emissive: 0x5522aa, emissiveIntensity: 0.8 }));
      crys.position.set(d.p[0] + x, 0.3, d.p[2] + 0.95); crys.rotation.z = x * 0.5; g.add(crys);
    });
    // Purple label
    var canvas2 = document.createElement('canvas');
    canvas2.width = 256; canvas2.height = 64;
    var ctx2 = canvas2.getContext('2d');
    ctx2.fillStyle = '#cc88ff'; ctx2.font = 'bold 24px Arial'; ctx2.textAlign = 'center';
    ctx2.fillText(d.n, 128, 38);
    var tex2 = new THREE.CanvasTexture(canvas2);
    tex2.minFilter = THREE.LinearFilter;
    var spr2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex2, transparent: true, depthTest: false }));
    spr2.position.set(d.p[0], 4.6, d.p[2]); spr2.scale.set(3, 0.75, 1);
    g.add(spr2);
    g.userData = { pd: d };
    return g;
  }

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

// ── Endgame balance tables: scale mob/boss stats by difficulty (diff) ──
// Higher-difficulty monsters become dramatically tankier & hit harder so that
// Lv.40+ maps stay dangerous even with full endgame gear (no more one-shots).
const MOB_BALANCE = {
  1:{hp:1.0,atk:1.0,def:1.0}, 2:{hp:1.0,atk:1.0,def:1.0}, 3:{hp:1.05,atk:1.05,def:1.0},
  4:{hp:1.15,atk:1.1,def:1.05}, 5:{hp:1.3,atk:1.2,def:1.1}, 6:{hp:1.5,atk:1.3,def:1.15},
  7:{hp:1.8,atk:1.45,def:1.25}, 8:{hp:2.2,atk:1.6,def:1.35}, 9:{hp:2.8,atk:1.85,def:1.5},
  10:{hp:3.6,atk:2.15,def:1.65}, 11:{hp:4.8,atk:2.5,def:1.8}, 12:{hp:6.5,atk:2.9,def:2.0},
  13:{hp:9.0,atk:3.4,def:2.2}, 14:{hp:12.5,atk:3.9,def:2.4}, 15:{hp:17.5,atk:4.5,def:2.6}, 16:{hp:25,atk:5.2,def:2.9}
};
const BOSS_BALANCE = {
  7:{hp:1.6,atk:1.3,def:1.1}, 8:{hp:1.8,atk:1.5,def:1.2}, 9:{hp:2.0,atk:1.6,def:1.3},
  10:{hp:2.4,atk:1.8,def:1.4}, 11:{hp:2.8,atk:2.0,def:1.5}, 12:{hp:3.2,atk:2.1,def:1.6},
  13:{hp:3.6,atk:2.3,def:1.7}, 14:{hp:4.0,atk:2.5,def:1.9}, 15:{hp:4.5,atk:2.7,def:2.0}, 16:{hp:5.0,atk:3.0,def:2.2}
};

// ── Slotted spawning (each slot spawns count mobs of the same pack) ──
function spawnMob(forceSlotIdx) {
  if (!mapData || !mapData.slots) return;
  var slots = mapData.slots;

  var candidates = [];
  if (forceSlotIdx !== undefined && forceSlotIdx !== null) {
    // Forced slot: only use this slot if it's under capacity
    var fc = 0;
    for (var j0 = 0; j0 < mobs.length; j0++) {
      if (mobs[j0].alive && mobs[j0]._slotIdx === forceSlotIdx) fc++;
    }
    if ((slots[forceSlotIdx].count || 1) - fc > 0) candidates.push({ idx: forceSlotIdx, needed: 1 });
  } else {
    // Find slots that need more mobs
    for (var i = 0; i < slots.length; i++) {
      var count = 0;
      for (var j = 0; j < mobs.length; j++) {
        if (mobs[j].alive && mobs[j]._slotIdx === i) count++;
      }
      var needed = (slots[i].count || 1) - count;
      if (needed > 0) candidates.push({ idx: i, needed: needed });
    }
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

  // Apply Chaos Dungeon random mod to this mob's stats
  if (mapData && mapData.chaosMod) {
    var cm = mapData.chaosMod;
    def = { ...def, hp: Math.round(def.hp * cm.hpMul), atk: Math.round(def.atk * cm.atkMul), exp: Math.round(def.exp * cm.expMul) };
  }

  // Apply difficulty-based balance scaling (keeps high-level maps challenging)
  var bal = MOB_BALANCE[def.diff] || { hp: 1, atk: 1, def: 1 };
  def = { ...def,
    hp: Math.round(def.hp * bal.hp),
    atk: Math.round(def.atk * bal.atk),
    def: Math.round(def.def * bal.def) };

  // ── Monster variants (5% chance): roll BEFORE building the model so the
  //     variant name, color, and glow all apply to the mesh + HP label. ──
  var variant = null;
  if (Math.random() < 0.05) {
    var vRoll = Math.random();
    if (vRoll < 0.5) {
      variant = 'albino'; // 2.5% — 2x HP, white, 2x XP
      def = { ...def, hp: Math.round(def.hp * 2), c: 0xeeeeee, exp: Math.round(def.exp * 2), n: 'Albino ' + def.n };
    } else {
      variant = 'golden'; // 2.5% — 1.5x HP, gold, 3x gold on kill
      def = { ...def, hp: Math.round(def.hp * 1.5), c: 0xffcc00, n: 'Golden ' + def.n };
    }
    def.mhp = def.hp;
  }

  var go = mkMob(def);
  var pos = slot.p;
  // Slight random offset so they don't stack
  var ox = (Math.random() - 0.5) * 3;
  var oz = (Math.random() - 0.5) * 3;
  go.position.set(pos[0] + ox, 0.05, pos[2] + oz);
  // Variant visuals: bigger model + emissive glow
  if (variant === 'albino') {
    go.scale.set(1.2, 1.2, 1.2);
    go.traverse(function(o) { if (o.material && o.material.emissive !== undefined) { o.material.emissive.set(0xffffff); o.material.emissiveIntensity = 0.45; } });
  } else if (variant === 'golden') {
    go.scale.set(1.15, 1.15, 1.15);
    go.traverse(function(o) { if (o.material && o.material.emissive !== undefined) { o.material.emissive.set(0xffaa00); o.material.emissiveIntensity = 0.55; } });
  }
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
  var bBal = BOSS_BALANCE[bd.diff] || { hp: 1, atk: 1, def: 1 };
  bd = { ...bd,
    hp: Math.round(bd.hp * bBal.hp),
    atk: Math.round(bd.atk * bBal.atk),
    def: Math.round(bd.def * bBal.def) };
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
  addHitStop(0.55);
  addShake(0.5);
  if (typeof showBossBar === 'function') showBossBar(bd.n, bd.hp);
}

// ── Minimum level required to enter a map ──
function mapLevelReq(k) {
  var gates = { dungeon: 11, ice_cavern: 21, volcano: 31, abyss: ABYSS_MIN_LEVEL, eslant: 40, chaos: 50 };
  return gates[k] || 0;
}

function teleport(k) {
  // ── Level gates for high-level maps ──
  var req = mapLevelReq(k);
  if (req && P.lv < req) {
    addLog('🔒 ' + MAPS[k].name + ' requires Lv.' + req + '+ (you are Lv.' + P.lv + ')');
    return false;
  }
  // ── Abyssal Crypt: daily instance with cooldown gate (level gate handled above) ──
  if (k === 'abyss') {
    var now = Date.now();
    if (_dailyAbyss && (now - _dailyAbyss) < ABYSS_COOLDOWN_MS) {
      var remH = Math.ceil((ABYSS_COOLDOWN_MS - (now - _dailyAbyss)) / 3600000);
      addLog('⏳ Abyssal Crypt reopens in ~' + remH + 'h');
      return false;
    }
    _dailyAbyss = now;
    addLog('🏰 Entering the Abyssal Crypt...');
    autoSave();
  }
  buildMap(k);
  var spw = (MAPS[k] && MAPS[k].spawn) ? MAPS[k].spawn : [0, 0.05, k === 'town' ? 15 : -15];
  P.go.position.set(spw[0], spw[1], spw[2]);
  autoSave();
  return true;
}

// ── Travel gate menu ──
function openTravelMenu(pd) {
  var npcWin = $('npc-window'), title = $('npc-title'),
      desc = $('npc-desc'), actions = $('npc-actions');
  title.textContent = (pd.kind === 'dungeon' ? '💀 ' : '🚪 ') + (pd.n || 'Travel Gate');
  $('npc-gold').textContent = '💰 ' + gold + 'g';
  desc.textContent = pd.kind === 'dungeon'
    ? 'A forbidden crypt for Lv.' + ABYSS_MIN_LEVEL + '+ heroes. One entry per day.'
    : 'Where would you like to travel?';
  actions.innerHTML = '';
  var dests = pd.dests || [];
  for (var i = 0; i < dests.length; i++) {
    (function(dest) {
      var mp = MAPS[dest];
      if (!mp) return;
      var b = document.createElement('button');
      var label = mp.name;
      var req = mapLevelReq(dest);
      if (req) {
        label += ' (Lv.' + req + '+';
        if (dest === 'abyss' && _dailyAbyss && Date.now() - _dailyAbyss < ABYSS_COOLDOWN_MS) {
          label += ' · ⏳' + Math.ceil((ABYSS_COOLDOWN_MS - (Date.now() - _dailyAbyss)) / 3600000) + 'h';
        }
        label += ')';
      }
      b.textContent = label;
      b.addEventListener('click', function() {
        if (teleport(dest)) { npcWin.style.display = 'none'; addLog('Traveled to ' + mp.name); }
      });
      b.addEventListener('touchend', function(e) {
        e.preventDefault();
        if (teleport(dest)) { npcWin.style.display = 'none'; addLog('Traveled to ' + mp.name); }
      });
      actions.appendChild(b);
    })(dests[i]);
  }
  var close = document.createElement('button');
  close.textContent = 'Stay';
  close.style.cssText = 'background:rgba(200,50,50,0.4);border-color:#c0392b';
  close.addEventListener('click', function() { npcWin.style.display = 'none'; });
  close.addEventListener('touchend', function(e) { e.preventDefault(); npcWin.style.display = 'none'; });
  actions.appendChild(close);
  npcWin.style.display = 'block';
}

// ── NPC interaction ──

function handleNPC(d) {
  _lastNPC = d; // store for Back button
  if (typeof questTalk === 'function') questTalk(d.n);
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
  } else if (d.t === 'auction') {
    npcWin.style.display = 'none';
    if (typeof openAuction === 'function') openAuction();
  } else if (d.t === 'blacksmith') {
    var weapons = ITEMS.filter(function(i) { return i.t === 'weapon' && i.tier === 'c'; });
    var armors = ITEMS.filter(function(i) { return ['helmet','gauntlet','pauldron','boots','gloves','shield'].includes(i.t) && i.tier === 'c'; });
    var scrolls = ITEMS.filter(function(i) { return i.t === 'scroll'; });
    addBtn('⚔️ Weapons', function() { showShopItems(weapons, 'Weapons'); }, true);
    addBtn('🛡️ Armors', function() { showShopItems(armors, 'Armors'); }, true);
    addBtn('📜 Scrolls', function() { showShopItems(scrolls, 'Scrolls'); }, true);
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
      { id:100, n:'Small HP Potion',   restore:'+25 HP', cost:15 },
      { id:29,  n:'HP Potion',         restore:'+40 HP', cost:30 },
      { id:101, n:'Large HP Potion',   restore:'+80 HP', cost:55 },
      { id:124, n:'Greater HP Potion', restore:'+250 HP', cost:140 },
      { id:125, n:'Major HP Potion',   restore:'+700 HP', cost:340 },
      { id:126, n:'Supreme HP Elixir', restore:'+50% Max HP', cost:900 },
      { id:102, n:'Small MP Potion',   restore:'+25 MP', cost:12 },
      { id:30,  n:'MP Potion',         restore:'+40 MP', cost:25 },
      { id:103, n:'Large MP Potion',   restore:'+80 MP', cost:45 },
      { id:127, n:'Greater MP Potion', restore:'+200 MP', cost:120 },
      { id:128, n:'Major MP Potion',   restore:'+550 MP', cost:300 },
      { id:129, n:'Supreme MP Elixir', restore:'+50% Max MP', cost:800 },
      { id:104, n:'Speed Potion',      restore:'+5 SPD · 60min', cost:50 }
    ];
    for (var pi = 0; pi < potions.length; pi++) {
      (function(p) {
        addBtn(p.n + ' — ' + p.restore + ' — ' + p.cost + 'g', function() {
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
  } else if (d.t === 'test') {
    addBtn('🧪 Grant Test Setup (gold + Lv.60 + gear)', function() { giveTestSetup(); }, true);
  }

  npcWin.style.display = 'block';
}

// ── Dev Test NPC: grant gold, full class gear, and level 60 ──
function _testItem(id) {
  var it = ITEMS.find(function(x) { return x.id === id; });
  return it ? ensureUid({ ...it, upg: 0 }) : null;
}

function giveTestSetup() {
  var cls = window.selectedClass || 'warrior';
  gold = 99999999;
  P.lv = 70; P.exp = 0;
  var testReq = Math.floor(100 * Math.pow(1.5, 69));
  P.reqExp = isFinite(testReq) ? Math.min(5000000, testReq) : 5000000;
  P.str = PCLS.str; P.dex = PCLS.dex; P.int = PCLS.int; P.hpStat = PCLS.hpStat;
  P.statPts = 5 * 69; // all stat points from levels 2..70, ready to distribute

  var t = _testItem;
  equip.helmet   = t(118); // Chaos Crown
  equip.gauntlet = t(119); // Chaos Plate (chest)
  equip.pauldron = t(120); // Chaos Pauldron
  equip.boots    = t(121); // Chaos Greaves
  equip.gloves   = t(115); // Eslant Gauntlets
  equip.belt     = t(116); // Eslant War Belt
  equip.ring1    = t(122); // Chaos Loop
  equip.ring2    = t(27);  // Diamond Ring
  equip.earring1 = t(95);  // Silver Earring
  equip.earring2 = t(95);  // Silver Earring
  equip.pendant  = t(123); // Chaos Pendant

  var w1 = null, w2 = null;
  if (cls === 'warrior')  { w1 = 48; }
  else if (cls === 'assassin') { w1 = 60; w2 = 60; }
  else if (cls === 'archer')   { w1 = 61; }
  else if (cls === 'mage')     { w1 = 74; }
  else if (cls === 'priest')   { w1 = 86; w2 = 87; }
  equip.weapon1 = w1 ? t(w1) : null;
  equip.weapon2 = w2 ? t(w2) : null;

  hpPotions = 99; mpPotions = 99; _hpPotHeal = 700; _mpPotMana = 550; _hpPotHealPct = 0.5; _mpPotManaPct = 0.5;
  for (var i = 0; i < 24; i++) inv[i] = null;
  inv[0] = { id:28, n:'Blessed Scroll', t:'scroll', cls:'all', icon:'📜', tier:'c', qty:50, cost:200 };

  rebuildSkills();
  refreshStats();
  P.hp = P.mhp; P.mana = P.mmana;
  addLog('🧪 Test setup granted: 99,999,999g, Lv.70, full ' + PCLS.name + ' gear!');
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
  var restoreTxt = '';
  if (it.healPct) restoreTxt = ' — restores +' + Math.round(it.healPct * 100) + '% Max HP';
  else if (it.manaPct) restoreTxt = ' — restores +' + Math.round(it.manaPct * 100) + '% Max MP';
  else if (it.heal) restoreTxt = ' — restores +' + it.heal + ' HP';
  else if (it.mana) restoreTxt = ' — restores +' + it.mana + ' MP';
  // Build ALL HTML at once (innerHTML += destroys event listeners!)
  actions.innerHTML =
    '<div style="color:#f0c040;font-size:11px;margin-bottom:4px">' + it.icon + ' ' + it.n + restoreTxt + ' — ' + cost + 'g each</div>' +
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

// ========================================
// RICH CHARACTER MODELS (overrides mkPlayer / mkMob)
// Every class gets a distinct, detailed hero; every mob shape is unique.
// ========================================

// ── Build a detailed, class-specific hero model ──
function buildHero(cd, opts) {
  opts = opts || {};
  var g = new THREE.Group();
  var cls = (cd.name || '').toLowerCase();
  var bodyC = cd.color || 0x888888;
  var skin = 0xffcc99;

  var isWarrior = cls === 'warrior';
  var isAssassin = cls === 'assassin';
  var isArcher = cls === 'archer';
  var isMage = cls === 'mage';
  var isPriest = cls === 'priest';

  function M(geo, m, x, y, z, rx, ry, rz, shadow, part) {
    var mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    if (rx || ry || rz) { mesh.rotation.x = rx || 0; mesh.rotation.y = ry || 0; mesh.rotation.z = rz || 0; }
    if (shadow) mesh.castShadow = true;
    if (part) mesh.userData = { _part: part };
    g.add(mesh);
    return mesh;
  }

  // ── Legs + boots ──
  var legClr = isWarrior ? 0x554433 : isAssassin ? 0x1c2a1c : (isMage || isPriest) ? 0x443355 : 0x4a4a4a;
  [-0.17, 0.17].forEach(function(s) {
    M(new THREE.CylinderGeometry(0.11, 0.13, 0.65, 6), mat(legClr), s, 0.4, 0, 0, 0, 0, true, 'leg');
    M(new THREE.BoxGeometry(0.2, 0.16, 0.32), mat(0x2a1d12), s, 0.1, 0.05, 0, 0, 0, true, 'boot');
  });

  // ── Torso (body) ──
  var tr = isWarrior ? 0.3 : 0.24;
  M(new THREE.CapsuleGeometry(tr, 0.7, 4, 8), mat(bodyC), 0, 1.15, 0, 0, 0, 0, true, 'body');

  // ── Arms + hands ──
  [-1, 1].forEach(function(s) {
    M(new THREE.CylinderGeometry(0.085, 0.1, 0.6, 6), mat(bodyC), s * 0.4, 1.28, 0, 0, 0, s * 0.15, true, 'arm');
    M(new THREE.SphereGeometry(0.1, 6, 5), mat(skin), s * 0.45, 0.98, 0.04, 0, 0, 0, false, 'hand');
  });

  // ── Head + face ──
  M(new THREE.SphereGeometry(0.27, 10, 8), mat(skin), 0, 2.05, 0, 0, 0, 0, true, 'head');
  [-0.09, 0.09].forEach(function(x) {
    M(new THREE.SphereGeometry(0.045, 6, 5), bmat(0x141414), x, 2.14, -0.21, 0, 0, 0);
    M(new THREE.SphereGeometry(0.018, 4, 4), bmat(0xffffff), x, 2.16, -0.245, 0, 0, 0);
  });
  M(new THREE.BoxGeometry(0.09, 0.025, 0.02), bmat(0x332222), 0, 1.97, -0.26, 0, 0, 0);

  // ── Class-specific features ──
  if (isWarrior) {
    // Helm with horns + heavy pauldrons + cape
    M(new THREE.SphereGeometry(0.3, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0x998877), 0, 2.1, 0, 0, 0, 0);
    [-1, 1].forEach(function(s) {
      M(new THREE.ConeGeometry(0.07, 0.3, 5), mat(0xccbb99), s * 0.2, 2.4, 0, 0, 0, s * 0.5);
      M(new THREE.SphereGeometry(0.17, 6, 5), mat(0x887766), s * 0.4, 1.66, 0, 0, 0, 0);
    });
    var cape = M(new THREE.PlaneGeometry(0.56, 1.15), mat(0x773333), 0, 1.5, -0.36, -0.22, 0, 0);
    cape.material.side = THREE.DoubleSide;
  } else if (isAssassin) {
    // Hood + face mask + scarf
    M(new THREE.ConeGeometry(0.32, 0.55, 6), mat(0x182818), 0, 2.38, -0.02, 0.22, 0, 0);
    M(new THREE.BoxGeometry(0.26, 0.09, 0.03), mat(0x111111), 0, 2.12, -0.27, 0, 0, 0);
    M(new THREE.BoxGeometry(0.3, 0.5, 0.12), mat(0x223322), 0, 1.55, -0.24, 0, 0, 0);
    // Twin dagger sheaths on back
    [-1, 1].forEach(function(s) {
      M(new THREE.CylinderGeometry(0.03, 0.035, 0.4, 5), mat(0x3a2a1a), s * 0.2, 1.6, -0.3, -0.6, s * 0.15, 0);
    });
  } else if (isArcher) {
    // Hood + quiver with arrows + arm guard
    M(new THREE.ConeGeometry(0.3, 0.5, 6), mat(0x24331c), 0, 2.36, -0.03, 0.2, 0, 0);
    M(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 8), mat(0x553322), -0.27, 1.5, -0.27, 0.4, 0, 0);
    for (var aq = 0; aq < 3; aq++) {
      M(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 4), mat(0xccbb99), -0.27 + (aq - 1) * 0.06, 1.64, -0.28, 0.4, 0, 0);
    }
    M(new THREE.BoxGeometry(0.16, 0.3, 0.05), mat(0x553322), 0.3, 0.95, -0.16, 0, 0, 0.3);
  } else if (isMage) {
    // Pointed hat + robe skirt + spell orb
    M(new THREE.ConeGeometry(0.34, 0.14, 10), mat(0x442288), 0, 2.24, 0, 0, 0, 0);
    M(new THREE.ConeGeometry(0.17, 0.72, 8), mat(0x442288), 0, 2.62, 0, 0, 0, 0);
    M(new THREE.ConeGeometry(0.55, 0.9, 8), mat(bodyC), 0, 0.8, 0, 0, 0, 0);
    var orb = M(new THREE.SphereGeometry(0.09, 6, 5), bmat(0xcc88ff), -0.1, 0.4, -0.05, 0, 0, 0);
    orb.material.transparent = true; orb.material.opacity = 0.8;
  } else if (isPriest) {
    // Halo + robe + holy emblem
    var halo = M(new THREE.TorusGeometry(0.29, 0.035, 8, 20), bmat(0xffe066), 0, 2.52, 0, Math.PI / 2, 0, 0);
    halo.material.transparent = true; halo.material.opacity = 0.9;
    M(new THREE.ConeGeometry(0.5, 0.85, 8), mat(0xeeeccb), 0, 0.78, 0, 0, 0, 0);
    M(new THREE.SphereGeometry(0.07, 6, 5), bmat(0xffdd44), 0, 1.35, -0.32, 0, 0, 0);
  }

  return g;
}

// ── Build a distinct mob model from its shape ──
function buildMob(def) {
  var g = new THREE.Group();
  var clr = def.c;
  var sc = (def.shape && def.shape !== 'default') ? 1 : 1;
  var sh = def.shape || 'humanoid';

  function M(geo, m, x, y, z, rx, ry, rz, shadow) {
    var mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    if (rx || ry || rz) { mesh.rotation.x = rx || 0; mesh.rotation.y = ry || 0; mesh.rotation.z = rz || 0; }
    if (shadow) mesh.castShadow = true;
    g.add(mesh);
    return mesh;
  }
  function eyes(xs, ys, zs) {
    xs.forEach(function(x) {
      M(new THREE.SphereGeometry(0.04, 4, 4), bmat(0x000000), x, ys, zs);
    });
  }

  var barY = 2.2, barW = 1.4;

  if (sh === 'beast_small') {
    M(new THREE.BoxGeometry(0.4, 0.3, 0.7), mat(clr), 0, 0.35, 0, 0, 0, 0, true);
    M(new THREE.ConeGeometry(0.15, 0.3, 5), mat(clr), 0, 0.5, 0.45, Math.PI / 2, 0, 0);
    eyes([-0.07, 0.07], 0.55, 0.32);
    barY = 1.1; barW = 1.1;
  } else if (sh === 'beast') {
    M(new THREE.BoxGeometry(0.7, 0.5, 1.2), mat(clr), 0, 0.5, 0, 0, 0, 0, true);
    M(new THREE.ConeGeometry(0.3, 0.6, 6), mat(clr), 0, 0.8, 0.7, Math.PI / 2, 0, 0);
    [-1, 1].forEach(function(s) {
      M(new THREE.ConeGeometry(0.12, 0.3, 4), mat(clr), s * 0.15, 1.1, 0.55, 0.3 * s, 0, 0);
    });
    [-0.2, 0.2].forEach(function(x) {
      [-0.45, 0.45].forEach(function(z) {
        M(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 5), mat(0x333333), x, 0.2, z, 0, 0, 0);
      });
    });
    eyes([-0.12, 0.12], 0.85, 0.78);
    barY = 1.7; barW = 1.5;
  } else if (sh === 'beast_large') {
    M(new THREE.BoxGeometry(1.0, 0.7, 1.5), mat(clr), 0, 0.65, 0, 0, 0, 0, true);
    M(new THREE.ConeGeometry(0.4, 0.8, 6), mat(clr), 0, 1.1, 0.9, Math.PI / 2, 0, 0);
    [-1, 1].forEach(function(s) {
      M(new THREE.ConeGeometry(0.13, 0.35, 4), mat(clr), s * 0.2, 1.35, 0.65, 0.3 * s, 0, 0);
    });
    eyes([-0.16, 0.16], 1.15, 1.0);
    barY = 2.0; barW = 1.8;
  } else if (sh === 'humanoid') {
    M(new THREE.CapsuleGeometry(0.35, 0.7, 4, 6), mat(clr), 0, 0.7, 0, 0, 0, 0, true);
    M(new THREE.SphereGeometry(0.25, 6, 4), mat(clr), 0, 1.5, 0, 0, 0, 0);
    [-0.4, 0.4].forEach(function(x) {
      M(new THREE.CylinderGeometry(0.08, 0.09, 0.6, 5), mat(clr), x, 0.8, 0, 0, 0, 0);
    });
    eyes([-0.08, 0.08], 1.55, -0.18);
    barY = 2.1;
  } else if (sh === 'giant') {
    M(new THREE.CapsuleGeometry(0.5, 1.0, 4, 6), mat(clr), 0, 1.0, 0, 0, 0, 0, true);
    M(new THREE.SphereGeometry(0.35, 6, 4), mat(clr), 0, 2.1, 0, 0, 0, 0);
    [-1, 1].forEach(function(s) {
      M(new THREE.ConeGeometry(0.1, 0.4, 5), mat(clr), s * 0.15, 2.4, 0, 0.2 * s, 0, 0);
      M(new THREE.CylinderGeometry(0.14, 0.15, 0.8, 5), mat(clr), s * 0.6, 1.1, 0, 0, 0, s * 0.2);
    });
    eyes([-0.13, 0.13], 2.18, -0.24);
    barY = 2.9; barW = 2.0;
  } else if (sh === 'plant') {
    M(new THREE.CylinderGeometry(0.25, 0.35, 2, 6), mat(0x664422), 0, 1, 0, 0, 0, 0, true);
    M(new THREE.SphereGeometry(1, 6, 4), mat(clr), 0, 2.2, 0, 0, 0, 0);
    eyes([-0.2, 0.2], 2.3, -0.85);
    barY = 3.5; barW = 2.0;
  } else if (sh === 'insect') {
    M(new THREE.SphereGeometry(0.35, 6, 4), mat(clr), 0, 0.5, 0, 0, 0, 0, true);
    M(new THREE.SphereGeometry(0.2, 6, 4), mat(clr), 0, 0.9, 0, 0, 0, 0);
    for (var li = 0; li < 4; li++) {
      var a = li * Math.PI / 2;
      M(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 4), mat(clr), Math.cos(a) * 0.4, 0.3, Math.sin(a) * 0.4, 0.5 * Math.cos(a), 0, 0.5 * Math.sin(a));
    }
    eyes([-0.1, 0.1], 0.95, -0.16);
    barY = 1.5; barW = 1.2;
  } else if (sh === 'spirit') {
    var cone = M(new THREE.ConeGeometry(0.35, 1.4, 6), mat(clr, true), 0, 0.7, 0, 0, 0, 0, true);
    cone.material.transparent = true; cone.material.opacity = 0.85;
    eyes([-0.08, 0.08], 1.2, -0.2);
    barY = 2.3; barW = 1.4;
  } else if (sh === 'golem') {
    M(new THREE.BoxGeometry(1.0, 1.8, 1.0), mat(clr), 0, 0.9, 0, 0, 0, 0, true);
    M(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat(clr), 0, 2.2, 0, 0, 0, 0);
    M(new THREE.SphereGeometry(0.3, 6, 4), mat(0xff4400, true), 0, 0.9, 0, 0, 0, 0);
    barY = 2.9; barW = 1.8;
  } else if (sh === 'reptile') {
    M(new THREE.CapsuleGeometry(0.5, 1.2, 6, 6), mat(clr), 0, 0.9, 0, 0, 0, 0, true);
    M(new THREE.ConeGeometry(0.4, 0.8, 6), mat(clr), 0, 1.4, -0.6, -0.3, 0, 0);
    [-1, 1].forEach(function(s) {
      M(new THREE.PlaneGeometry(0.6, 1.4), mat(clr, true), s * 0.7, 1.2, 0, 0, s * 0.5, 0);
    });
    M(new THREE.CylinderGeometry(0.06, 0.12, 0.8, 6), mat(clr), 0, 0.3, 0.8, -0.4, 0, 0);
    eyes([-0.14, 0.14], 1.5, -0.85);
    barY = 2.6; barW = 1.8;
  } else if (sh === 'serpent') {
    M(new THREE.CylinderGeometry(0.15, 0.2, 1.5, 8), mat(clr), 0, 0.7, 0, 0, 0, 0, true);
    for (var si = 0; si < 3; si++) {
      M(new THREE.SphereGeometry(0.18, 6, 4), mat(clr), Math.sin(si * 1.2) * 0.25, 0.3 + si * 0.5, Math.cos(si * 1.2) * 0.25);
    }
    M(new THREE.SphereGeometry(0.25, 6, 4), mat(clr), 0, 1.5, 0, 0, 0, 0);
    eyes([-0.08, 0.08], 1.55, -0.2);
    barY = 2.0; barW = 1.4;
  } else if (sh === 'bird') {
    M(new THREE.CapsuleGeometry(0.3, 0.7, 4, 6), mat(clr), 0, 0.7, 0, 0, 0, 0, true);
    M(new THREE.SphereGeometry(0.22, 6, 4), mat(0xffcc99), 0, 1.4, 0, 0, 0, 0);
    M(new THREE.ConeGeometry(0.08, 0.2, 4), mat(0xffaa00), 0, 1.45, -0.2, Math.PI / 2, 0, 0);
    [-1, 1].forEach(function(s) {
      M(new THREE.PlaneGeometry(0.5, 0.9), mat(clr, true), s * 0.5, 1.0, 0, 0, s * 0.4, 0);
    });
    barY = 2.1; barW = 1.4;
  } else if (sh === 'spiked') {
    M(new THREE.CapsuleGeometry(0.45, 0.9, 4, 6), mat(clr), 0, 0.8, 0, 0, 0, 0, true);
    M(new THREE.SphereGeometry(0.3, 6, 4), mat(clr), 0, 1.6, 0, 0, 0, 0);
    for (var sp = 0; sp < 6; sp++) {
      var sa = sp * Math.PI / 3;
      M(new THREE.ConeGeometry(0.08, 0.35, 4), mat(clr), Math.cos(sa) * 0.5, 0.8, Math.sin(sa) * 0.5, Math.cos(sa) * 0.5, 0, 0);
    }
    eyes([-0.1, 0.1], 1.65, -0.22);
    barY = 2.3; barW = 1.5;
  } else if (sh === 'vampire') {
    M(new THREE.CapsuleGeometry(0.32, 0.7, 4, 6), mat(clr), 0, 0.7, 0, 0, 0, 0, true);
    M(new THREE.SphereGeometry(0.22, 6, 4), mat(clr), 0, 1.4, 0, 0, 0, 0);
    M(new THREE.ConeGeometry(0.4, 1.0, 6), mat(0x221122), 0, 0.9, 0.3, 0.3, 0, 0);
    [-0.06, 0.06].forEach(function(x) {
      M(new THREE.SphereGeometry(0.03, 4, 4), mat(0xff0000, true), x, 1.45, -0.16);
    });
    barY = 2.2; barW = 1.4;
  } else if (sh === 'fire_imp') {
    M(new THREE.SphereGeometry(0.3, 6, 4), mat(clr), 0, 0.5, 0, 0, 0, 0, true);
    M(new THREE.SphereGeometry(0.2, 6, 4), mat(clr), 0, 1.0, 0, 0, 0, 0);
    M(new THREE.ConeGeometry(0.15, 0.5, 4), mat(0xffff00, true), 0, 1.4, 0, 0, 0, 0);
    eyes([-0.08, 0.08], 1.05, -0.16);
    barY = 2.0; barW = 1.2;
  } else {
    // Default: goblin-like humanoid
    M(new THREE.CapsuleGeometry(0.35, 0.7, 4, 6), mat(clr), 0, 0.7, 0, 0, 0, 0, true);
    M(new THREE.SphereGeometry(0.25, 6, 4), mat(clr), 0, 1.5, 0, 0, 0, 0);
    eyes([-0.08, 0.08], 1.55, -0.18);
    barY = 2.1;
  }

  // ── HP bar + name tag ──
  var bg = new THREE.Mesh(new THREE.PlaneGeometry(barW, 0.14), new THREE.MeshBasicMaterial({ color: 0x333, side: THREE.DoubleSide }));
  bg.position.y = barY; g.add(bg);
  var fill = new THREE.Mesh(new THREE.PlaneGeometry(barW, 0.14), new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide }));
  fill.position.y = barY; fill.position.z = 0.01; g.add(fill);

  var txt = document.createElement('div');
  txt.style.cssText = 'position:fixed;color:#fff;font-size:8px;font-weight:bold;text-shadow:0 0 4px #000;pointer-events:none;z-index:11';
  txt.textContent = def.n + ' ' + def.hp + '/' + def.hp;
  document.body.appendChild(txt);

  // ── Elemental aura ring (fire / ice / lightning mobs) ──
  if (def.element) {
    var auraClr = def.element === 'fire' ? 0xff4400 : def.element === 'ice' ? 0x44aaff : 0xffff44;
    var aura = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.85, 20),
      new THREE.MeshBasicMaterial({ color: auraClr, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.04;
    g.add(aura);
  }

  g.userData = { bar: fill, barTxt: txt, defName: def.n };
  return g;
}

// Override earlier definitions (later declarations win in classic scripts)
function mkPlayer(cls) { return buildHero(cls, {}); }
function mkMob(def) { return buildMob(def); }
