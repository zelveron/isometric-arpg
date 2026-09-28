// ========================================
// WORLD SYSTEM
// Spawns, map lifecycle, NPC interactions. Art assets live in js/visuals.
// Map management:   buildMap, spawnMob, teleport
// NPC interaction:  handleNPC
// ========================================

function mesh(geo, mat, pos, rot, shadow) {
  var m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) { m.rotation.x = rot[0] || 0; m.rotation.y = rot[1] || 0; m.rotation.z = rot[2] || 0; }
  if (shadow) m.castShadow = true;
  return m;
}

function applyGearVisuals(g, equipment, baseColor) {
  equipHeroArt(g,equipment);
}

function buildMap(k) {
  clearVisualWorld();
  mapEpoch++; _scheduledActions=[]; P._casting=null; P._actionLock=0;
  hazards.forEach(h=>disposeObject(h.go)); hazards=[];
  transientEffects.forEach(f=>disposeObject(f.go)); transientEffects=[];
  _healingReservations.clear(); _interruptReservations.clear();
  mobs.forEach(function(m) { m.alive=false; });
  companions.forEach(function(c) { c._casting=null; c.target=null; });
  // Clean up floating damage numbers from previous map
  var dn = document.querySelectorAll('div[style*="position:fixed"][style*="font-weight:bold"]');
  for (var di = 0; di < dn.length; di++) dn[di].remove();

  // Clean up current map
  mapObs.trees.forEach(function(t) { disposeObject(t); });
  mapObs.portals.forEach(function(p) { disposeObject(p); });
  mapObs.npcs.forEach(function(n) {
    if (n.userData && n.userData.label) n.userData.label.remove();
    disposeObject(n);
  });
  mobs.forEach(function(m) {
    if (m.selRing) disposeObject(m.selRing);
    if (m.tgtMarker) disposeObject(m.tgtMarker);
    if (m.go.userData.barTxt) m.go.userData.barTxt.remove();
    disposeObject(m.go);
  });
  worldLoot.forEach(function(l) { disposeObject(l.go); if (l.ring) disposeObject(l.ring); if (l.beam) disposeObject(l.beam); });
  projectiles.forEach(function(p) { disposeObject(p.go); });
  _fx.forEach(function(f) { disposeObject(f.mesh); });
  _fx = [];

  // Remove the old ground plane — otherwise big maps (Eslant) overlap and z-fight
  // with smaller maps' ground, causing black flickering noise.
  if (mapObs.ground) disposeObject(mapObs.ground);

  mobs = []; worldLoot = []; projectiles = [];
  _slotRespawns = []; bossAlive = false; bossTimer = 0; warKillfeed=[];updateWarKillfeed();
  if (window._aoeRings) { window._aoeRings.forEach(function(r) { disposeObject(r); }); window._aoeRings = []; }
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
  [P].concat(companions).forEach(a=>{a._warRecovery=[];a._warHealBurst=null;a._warAIHealing=null;a._channel=null;endActorStealth(a);});
  updateAutobotAvailability();
  if(k==='warfront')REGION_LEVELS.warfront=[Math.max(20,P.lv),Math.min(70,Math.max(20,P.lv)+3)];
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

  buildEnvironment(k,mp);

  if (mp.npcs) mp.npcs.filter(n=>n.t!=="test" || window.ARPG_DEV===true).forEach(function(n) {
    var o = (n.t === 'auction') ? mkAuctionHouse(n) : mkNPC(n);
    scene.add(o); mapObs.npcs.push(o);
  });
  if(!window._restoringWorld)ensureHuntingPopulation(k);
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
  if(mp.slots) {
    var spawned=0;
    var rounds=Math.max(...mp.slots.map(s=>s.count||1));
    for(var round=0;round<rounds&&spawned<mapMobLimit();round++)for(var slot=0;slot<mp.slots.length&&spawned<mapMobLimit();slot++) {
      if(round<(mp.slots[slot].count||1)) {
        if(spawnMob(slot))spawned++;
        else (_slotRespawns[slot]||(_slotRespawns[slot]=[])).push({timer:2});
      }
    }
  }

  bossAlive = false; bossTimer = 0;
  ensureBossSchedule(k);

  // ── Training Dummy (town only) ──
  if (k === 'town' && mp.dummy) { spawnDummy(mp.dummy); }
  if(!window._restoringWorld) { if(k==='town')ensureTownRecruits(); rallyParty(true); }
  if(k==='warfront')initializeWarfront();
  else syncWarCombatants();
  if(typeof applyGameSettings==='function')applyGameSettings();
}

function attachNPCLabel(g,d,height) {
  var lbl=document.createElement('div');lbl.className='npc-label';lbl.textContent=d.n;
  lbl.style.cssText='position:fixed;z-index:12;pointer-events:none;transform:translate(-50%,-100%);background:#101a2be8;color:#fff0bf;border:1px solid #ba9857;border-radius:5px;padding:4px 7px;font-size:11px;font-weight:700;white-space:nowrap;text-shadow:0 1px 2px #000';
  document.body.appendChild(lbl);g.userData.nd=d;g.userData.label=lbl;g.userData.labelHeight=height;
}
function bakeServiceArt(g) {
  // Vendors are static: batch their ornamentation while retaining the clickable root.
  var position=g.position.clone(),rotation=g.quaternion.clone(),scale=g.scale.clone();
  g.position.set(0,0,0);g.quaternion.identity();g.scale.set(1,1,1);bakeScenery(g);
  g.position.copy(position);g.quaternion.copy(rotation);g.scale.copy(scale);g.updateMatrixWorld(true);
  delete g.userData.rig;g.userData.gearRoots=[];g.userData.upgradeNodes=[];rememberActorMaterials(g);
}
function mkNPC(d) {
  var cls=d.t==='potion'?'mage':d.t==='quest'?'archer':d.t==='bank'?'priest':'warrior';
  var g=buildHero(CLASSES[cls],{});g.position.fromArray(d.p);g.scale.setScalar(1.35);
  g.rotation.y=Math.atan2(-d.p[0],2-d.p[2]);
  var metal=vMaterial(0xc7a66a,.65),stone=vMaterial(0x35404e),accent=vMaterial(d.c,.3,.5);
  var clothing=g.userData.rig.defaults.shoulders;
  clothing.forEach(m=>m.material=accent);
  var gear={};
  if(d.t==='blacksmith')gear.weapon1={...ITEM_BY_ID[40],upg:5};
  if(d.t==='potion')gear.weapon1={...ITEMS.find(it=>it.cls==='mage'&&it.t==='weapon'),upg:5};
  if(d.t==='quest')gear.weapon1={...ITEMS.find(it=>it.cls==='archer'&&it.t==='weapon'),upg:3};
  applyGearVisuals(g,gear,d.c);
  vMesh(g,new THREE.CylinderGeometry(.9,1,.16,12),stone,0,.03,0);
  vMesh(g,new THREE.TorusGeometry(.84,.026,5,32),accent,0,.13,0,[Math.PI/2,0,0]);
  // Heraldic crest, tall silhouette and role-specific workbench distinguish vendors.
  var crest=vMesh(g,new THREE.OctahedronGeometry(.18,0),accent,0,2.6,0);crest.scale.y=1.3;
  vMesh(g,new THREE.TorusGeometry(.29,.025,6,24),metal,0,2.6,0);
  if(d.t==='upgrade'||d.t==='blacksmith') {
    vBox(g,stone,.95,.38,.12,.65,.65,.65);vBox(g,metal,.95,.77,.12,.9,.22,.45);
    vMesh(g,new THREE.ConeGeometry(.2,.45,4),metal,1.53,.78,.12,[0,0,-Math.PI/2]);
    if(d.t==='upgrade')for(var n=0;n<3;n++)vMesh(g,new THREE.OctahedronGeometry(.08,0),accent,.72+n*.22,1.06,.12);
  } else if(d.t==='quest') {
    vBox(g,vMaterial(0x69523d),-.9,.8,.06,.12,1.6,.12);
    vBox(g,metal,-.9,1.5,.06,.85,.65,.07);
    vBox(g,vMaterial(0xe3d7b4),-.9,1.5,.11,.65,.48,.02);
  } else if(d.t==='potion'||d.t==='bank') {
    vBox(g,vMaterial(0x69523d),.9,.45,.1,.8,.8,.6);
    for(var j=0;j<3;j++)vMesh(g,new THREE.SphereGeometry(.11,8,6),accent,.65+j*.23,.98,.1);
  }
  bakeServiceArt(g);attachNPCLabel(g,d,4.25);return g;
}

// One building, one interaction root, with all geometry in local coordinates.
function mkAuctionHouse(d) {
  var g=new THREE.Group();g.name='Auction House';g.position.fromArray(d.p);
  var goldMat=vMaterial(0xd4af37,.7),marble=vMaterial(0xc7c4b0),dark=vMaterial(0x303f52),light=vMaterial(0xfbd782,.25,.65);
  vBox(g,marble,0,.18,0,5,.36,4.6);vBox(g,marble,0,.06,2.6,2.6,.12,1.1);
  vBox(g,dark,0,1.65,-.45,3.7,2.9,2.7);
  vBox(g,vMaterial(0x73532f),0,1.25,.94,1.15,2.3,.12);
  for(var side of [-1,1]) {
    vBox(g,goldMat,side*.62,1.3,1.03,.1,2.5,.15);
    for(var z of [-1.65,1.65]) {
      vMesh(g,new THREE.CylinderGeometry(.2,.27,2.85,10),marble,side*1.9,1.7,z);
      vBox(g,goldMat,side*1.9,3.18,z,.6,.2,.6);
      vMesh(g,new THREE.TorusGeometry(.23,.045,5,12),goldMat,side*1.9,.4,z,[Math.PI/2,0,0]);
    }
    vBox(g,light,side*1.22,1.75,.94,.44,.78,.1);
  }
  var roof=vMesh(g,new THREE.ConeGeometry(3.45,1.2,4),goldMat,0,3.9,0,[0,Math.PI/4,0]);roof.scale.z=.93;
  vMesh(g,new THREE.TorusGeometry(.35,.085,8,24),goldMat,0,4.88,0);
  vMesh(g,new THREE.CircleGeometry(.31,24),light,0,4.88,0);
  bakeServiceArt(g);attachNPCLabel(g,d,5.65);
  var obstacle=new THREE.Object3D();obstacle.position.copy(g.position);obstacle.userData.solidRadius=2.15;mapObs.trees.push(obstacle);
  return g;
}
function mkPortal(d) { return buildPortalArt(d); }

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
function mapMobLimit(){return (mapData?.slots||[]).reduce((n,s)=>n+(s.count||1),0);}
function tickMonsterRespawns(dt){
  // Spread mesh creation over frames when a whole pack dies together. A blocked
  // spawn retains its pending ticket instead of permanently emptying the camp.
  var budget=2;
  for(var si=0;si<_slotRespawns.length;si++){
    var pending=_slotRespawns[si];if(!pending)continue;
    for(var i=pending.length-1;i>=0;i--){
      pending[i].timer-=dt;
      if(pending[i].timer>0||budget<=0)continue;
      budget--;
      var full=mobs.filter(m=>m.alive&&m._slotIdx===si).length>=(mapData.slots[si]?.count||0);
      if(full||spawnMob(si))pending.splice(i,1);else pending[i].timer=.5;
    }
    if(!pending.length)_slotRespawns[si]=null;
  }
}
function campSpawnPoint(slot,radius){
  var rotation=Math.random()*Math.PI*2;
  for(var i=0;i<48;i++){
    var angle=rotation+i*2.399963,spread=Math.sqrt((i+.5)/48)*slot.rad*.85;
    var point=new THREE.Vector3(slot.p[0]+Math.cos(angle)*spread,.05,slot.p[2]+Math.sin(angle)*spread);
    if(!validWalkPoint(point,radius,null)||warBaseAt(point)&&P.map==='warfront')continue;
    if(P.go&&planarDistance(point,P.go.position)<radius+1.5)continue;
    if(mobs.some(m=>m.alive&&planarDistance(point,m.go.position)<radius+(m.go.userData.bodyRadius||1)*m.go.scale.x+.35))continue;
    return point;
  }
  return null;
}
function campMonsterStats(def,slot){return slot.bowl?{...def,hp:Math.round(def.hp*2),atk:Math.round(def.atk*1.5),exp:def.exp*3,coinMultiplier:3,bowl:true}:def;}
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

  def=balancedMonster(def,P.map,false);
  def=campMonsterStats(def,slot);
  if(mapData.chaosMod) { def.hp=Math.round(def.hp*mapData.chaosMod.hpMul); def.atk=Math.round(def.atk*mapData.chaosMod.atkMul); def.exp=Math.round(def.exp*mapData.chaosMod.expMul); }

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
  var point=campSpawnPoint(slot,(go.userData.bodyRadius||1)*(variant==='albino'?1.2:variant==='golden'?1.15:1));
  if(!point){disposeObject(go);return null;}
  go.position.copy(point);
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
    spawn: go.position.clone(),
    _slotIdx: pick.idx,
    _slotRad: slot.rad || 6,
    state: 'patrol',
    ptgt: new THREE.Vector3(pos[0] + (Math.random() - 0.5) * slot.rad * 1.5, 0, pos[2] + (Math.random() - 0.5) * slot.rad * 1.5),
    pt: 1 + Math.random() * 3,
    at: 0, alive: true
  });
  // Silent spawn (no log clutter)
  return mobs[mobs.length-1];
}

// ── Boss spawning ──
function restoreBossSchedule(saved) {
  var out={};
  if(!saved||typeof saved!=='object'||Array.isArray(saved))return out;
  for(var key of Object.keys(MAPS))if(MAPS[key].boss&&Number.isFinite(saved[key])&&saved[key]>=0)out[key]=Math.min(saved[key],Date.now()+MAPS[key].boss.interval*1000);
  return out;
}
function ensureBossSchedule(map) {
  if(!MAPS[map]?.boss)return;
  if(!Number.isFinite(bossSchedule[map])) {
    bossSchedule[map]=Date.now()+(map==='forest'?180:300)*1000;
    markSaveDirty();
  }
}
function tickBossSchedule() {
  if(!mapData?.boss||bossAlive)return;
  ensureBossSchedule(P.map);
  if(Date.now()>=bossSchedule[P.map])spawnBoss();
}
function scheduleBossRespawn(map) {
  bossSchedule[map]=Date.now()+MAPS[map].boss.interval*1000;
  // Include the cooldown in the player's next manual save.
  markSaveDirty();
}
function spawnBoss() {
  if (!mapData || !mapData.boss || bossAlive) return;
  var bd = mapData.boss;
  bd=balancedMonster(bd,P.map,true);

  var go = mkMob(bd);
  // Spawn boss at a random slot far from player
  var bp = [0, 0, 0];
  if (mapData.slots && mapData.slots.length > 0) {
    var slot = mapData.slots[Math.floor(Math.random() * mapData.slots.length)];
    bp = slot.p;
  }
  go.position.copy(safeWorldPoint(new THREE.Vector3(bp[0],.05,bp[2]),null,go.userData.bodyRadius||2));
  go.userData.bar.scale.x = 1;
  go.userData._baseY = go.position.y;
  // Make boss bigger
  // Boss proportions are authored in the species model.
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
}

// ── Minimum level required to enter a map ──
function mapLevelReq(k) {
  if(k==='warfront')return 20;
  if(k==='moonfen')return 15;
  var gates = { dungeon: 11, ice_cavern: 21, volcano: 31, abyss: ABYSS_MIN_LEVEL, eslant: 40, chaos: 50 };
  return gates[k] || 0;
}

function teleport(k) {
  if(!MAPS[k] || P.dead)return false;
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
    markSaveDirty();
  }
  buildMap(k);
  var spw = (MAPS[k] && MAPS[k].spawn) ? MAPS[k].spawn : [0, 0.05, k === 'town' ? 15 : -15];
  P.go.position.copy(safeWorldPoint(new THREE.Vector3().fromArray(spw),P,.6));
  rallyParty(true);
  markSaveDirty();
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
  npcWin.dataset.service='travel';
  actions.scrollTop=0; actions.innerHTML = '';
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
      b.textContent = label; b.className='travel-destination'; b.disabled=P.lv<req; b.dataset.region=dest;
      b.addEventListener('click', function() {
        if (teleport(dest)) { npcWin.style.display = 'none'; addLog('Traveled to ' + mp.name); }
      });
      actions.appendChild(b);
    })(dests[i]);
  }
  var close = document.createElement('button');
  close.textContent = 'Stay';
  close.style.cssText = 'background:rgba(200,50,50,0.4);border-color:#c0392b';
  close.addEventListener('click', function() { npcWin.style.display = 'none'; });
  actions.appendChild(close);
  npcWin.style.display = 'block';
}

// ── NPC interaction ──

function handleNPC(d) {
  _lastNPC = d; // store for Back button
  if (typeof questTalk === 'function') questTalk(d.n);
  var npcWin = $('npc-window'), title = $('npc-title'),
      desc = $('npc-desc'), actions = $('npc-actions');
  npcWin.dataset.service=d.t; actions.scrollTop=0;
  title.textContent = d.n;
  $('npc-gold').textContent = '💰 ' + gold + 'g';
  desc.textContent = d.d;
  actions.innerHTML = '';

  var addBtn = function(txt, fn, keepOpen) {
    var b = document.createElement('button');
    b.textContent = txt;
    b.addEventListener('click', function() { fn(); if (!keepOpen) npcWin.style.display = 'none'; });
    actions.appendChild(b);
  };

  if(d.t==='national') { npcWin.style.display='none';showNationalShop();return; }
  if (d.t === 'upgrade') {
    npcWin.style.display = 'none';
    openUpgrade(); return;
  } else if (d.t === 'auction') {
    npcWin.style.display = 'none';
    if (typeof openAuction === 'function') openAuction(); return;
  } else if (d.t === 'blacksmith') {
    var weapons = ITEMS.filter(function(i) { return i.t === 'weapon' && i.tier === 'c'; });
    var armors = ITEMS.filter(function(i) { return ['armor','helmet','gauntlet','pauldron','boots','gloves','shield'].includes(i.t) && i.tier === 'c'; });
    var accessories = ITEMS.filter(function(i) { return ['ring','earring','pendant','belt','acc'].includes(i.t) && i.tier === 'c' && !i.region; });
    var scrolls = ITEMS.filter(function(i) { return i.t === 'scroll'; });
    addBtn('⚔️ Weapons', function() { showShopItems(weapons, 'Weapons'); }, true);
    addBtn('🛡️ Armors', function() { showShopItems(armors, 'Armors'); }, true);
    addBtn('💍 Accessories', function() { showShopItems(accessories, 'Accessories'); }, true);
    addBtn('📜 Scrolls', function() { showShopItems(scrolls, 'Scrolls'); }, true);
    addBtn('💰 Sell Items', function() { openSellMenu(); }, true);
  } else if (d.t === 'quest') {
    var aq = getActiveQuest();
    if (aq) {
      addBtn('📋 Active: ' + aq.n, function() {}, true);
      addBtn('❌ Abandon', function() { quests.active = null; quests.progress = {}; addLog('Quest abandoned.'); updateHUD(); markSaveDirty(); }, true);
    }
    var nextQ = QUESTS.slice().sort((a,b)=>mapLevelReq(a.map)-mapLevelReq(b.map)).find(function(q) {
      return !quests.completed.includes(q.id) && quests.active === null && (q.prereq===null || quests.completed.includes(q.prereq)) && P.lv>=mapLevelReq(q.map);
    });
    if (nextQ) addBtn('📋 Accept: ' + nextQ.n + '\n' + nextQ.desc, function() { acceptQuest(nextQ); }, true);
    addBtn('Open regional contract board',showContractBoard);
    addBtn('Open guild contracts',showGuildContracts);
    if (!aq && !nextQ) addBtn('(Explore or level up for more regional quests)', function() {}, true);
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
        var row=actions.lastElementChild;row.className='shop-potion';
        row.innerHTML=itemIconHTML(ITEM_BY_ID[p.id],42)+'<span><strong>'+p.n+'</strong><small>'+p.restore+'</small></span><b>'+p.cost+'g</b>';
      })(potions[pi]);
    }
  } else if (d.t === 'bank') {
    addBtn('💰 Deposit 50g', function() {
      if (gold >= 50) { gold -= 50; bankGold += 50; markSaveDirty(); addLog('Deposited 50g. Bank: ' + bankGold + 'g'); }
      else addLog('Need 50 gold!');
    });
    addBtn('💰 Deposit All (' + gold + 'g)', function() {
      if (gold > 0) { bankGold += gold; addLog('Deposited ' + gold + 'g. Bank: ' + bankGold + 'g'); gold = 0; markSaveDirty(); }
      else addLog('No gold!');
    });
    addBtn('📤 Withdraw 50g', function() {
      if (bankGold >= 50) { bankGold -= 50; markSaveDirty(); gold += 50; addLog('Withdrew 50g'); }
      else addLog('Bank empty!');
    });
    addBtn('📤 Withdraw All (' + bankGold + 'g)', function() {
      if (bankGold > 0) { gold += bankGold; addLog('Withdrew ' + bankGold + 'g'); bankGold = 0; markSaveDirty(); }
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
  if(window.ARPG_DEV!==true)return;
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
      b.innerHTML = itemIconHTML(it,38) + ' ' + it.n + ' [' + it.cls + '] — ' + it.cost + 'g';
      b.style.cssText = 'display:block;width:100%;margin:2px 0;padding:6px;background:rgba(255,255,255,0.08);border:1px solid #555;border-radius:6px;color:#fff;font-size:10px;cursor:pointer;text-align:left';
      b.addEventListener('click', function() {
        if (gold >= it.cost) { if(!addInv({ ...it, qty:1, upg:0 })) { addLog('Inventory full.'); return; } gold-=it.cost; markSaveDirty(); addLog('Bought '+it.n); updateHUD(); showShopItems(items,title); }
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
    '<div style="color:#f0c040;font-size:11px;margin-bottom:4px">' + itemIconHTML(it,40) + ' ' + it.n + restoreTxt + ' — ' + cost + 'g each</div>' +
    '<div style="display:flex;gap:4px;align-items:center;justify-content:center;margin:8px 0">' +
    '<button id="pot-qty-minus" style="padding:6px 12px;background:rgba(255,255,255,0.1);border:1px solid #555;color:#fff;border-radius:4px;cursor:pointer;font-size:14px">-</button>' +
    '<span id="pot-qty" style="color:#fff;font-size:16px;min-width:30px;text-align:center">1</span>' +
    '<button id="pot-qty-plus" style="padding:6px 12px;background:rgba(255,255,255,0.1);border:1px solid #555;color:#fff;border-radius:4px;cursor:pointer;font-size:14px">+</button>' +
    '</div>' +
    '<button id="pot-buy" style="padding:8px;width:100%;background:rgba(100,200,100,0.3);color:#8f8;border:1px solid #4a4;border-radius:8px;cursor:pointer;font-size:12px">Buy 1x (' + cost + 'g)</button>' +
    '<button id="pot-back" style="margin-top:6px;padding:4px 12px;width:100%;background:rgba(200,50,50,0.3);color:#f88;border:1px solid #c0392b;border-radius:4px;cursor:pointer;font-size:10px">Back</button>';

  // Attach event listeners AFTER all HTML is set
  actions.scrollTop=0;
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
      if(it.t==='speed_potion'&&!inv.some(x=>x&&x.id===it.id)&&inv.indexOf(null)<0) { addLog('Inventory full.'); return; }
      gold -= total;
      for (var i = 0; i < q; i++) addInv({ ...it, qty: 1, upg: 0 });
      markSaveDirty();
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
function buildHero(cd,opts) { return makeHeroModel(cd,opts); }

// ── Build a distinct mob model from its shape ──
function buildMob(def) { return makeMonsterModel(def); }

function mkPlayer(cls) { return buildHero(cls, {}); }
function mkMob(def) { return buildMob(def); }
