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

function dmgNum(pos, dmg, elem, isCrit, source) {
  // Floating numbers are the local player's outgoing damage, including their DoTs.
  if(source!==P||dmg<=0)return;
  var d = document.createElement('div');
  d.className='combat-number';d.dataset.owner='player';
  var existing=document.querySelectorAll('.combat-number');if(existing.length>=18)existing[0].remove();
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
function showCastCharge(pos,clr,dur) {
  runeSigil(pos,.75,clr||0xffffff,dur||.3);
}

function showComboPopup() {}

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

function applyStatus(mob,statusType,dur,source) {
  if(!mob.alive || mob._isDummy)return;
  source=source||P;if(!warDamageAllowed(source,mob))return; var control=statusType==='freeze'||statusType==='stun';
  if(control && mob._isBoss) { interruptMonster(mob,source); return; }
  if(control && (mob._controlImmuneUntil||0)>gameTime)return;
  mob._status=(mob._status||[]).filter(s=>s.type!==statusType);
  var duration=dur||3;
  mob._status.push({type:statusType,source:source,timer:duration,interval:1,ticker:1,dmg:control?0:Math.max(2,source.atk*0.12)});
  if(control) { mob._controlImmuneUntil=gameTime+duration+2; mob[statusType==='freeze'?'_frozen':'_stunned']=true; mob._castUntil=0; mob._warCastToken=(mob._warCastToken||0)+1; hazards.filter(h=>h.owner===mob).forEach(h=>h.cancelled=true); }
}

function applyPlayerDebuff(m) { applyMonsterDebuff(P,m); }

function dmgMob(m,damage,element,opts) {
  if(!m || !m.alive || !mobs.includes(m))return 0;
  opts=opts||{}; var source=opts.source||P;
  if(!source || !actorAlive(source) || source.map!==P.map)return 0;
  if(m._marks&&m._marks.get(source)>gameTime)damage*=1.2;
  if(!warDamageAllowed(source,m))return 0;
  var finalDamage=m._warOrc?incomingDamage(m.warStats,damage*WAR_DAMAGE,element):Math.max(1,Math.round(damage*armorMultiplier(m.def.def||0)*getElemMult(m,element)));
  var eq=actorEquipment(source);
  if(m.hp<m.mhp*0.25 && Object.values(eq).some(it=>it&&it.proc==='execute'))finalDamage=Math.round(finalDamage*1.4);
  if(m._isDummy) { if(source===P)recordDPSHit(finalDamage);dmgNum(m.go.position.clone().add(new THREE.Vector3(0,2,0)),finalDamage,element,opts.crit,source);combatImpact(source,m,element,opts.crit);return finalDamage; }
  addThreat(m,source,finalDamage); m.contributors=m.contributors||new Map(); m.contributors.set(source,(m.contributors.get(source)||0)+Math.min(m.hp,finalDamage));
  var drained=Math.min(m.hp,finalDamage)*(source.buffs||[]).reduce((n,b)=>Math.max(n,b.timer>0?b.lifesteal||0:0),0);
  m.hp-=finalDamage; if(drained>0)healActor(source,source,drained); m.state='chase'; m.lastSource=source;
  dmgNum(m.go.position.clone().add(new THREE.Vector3(0,2,0)),finalDamage,element,opts.crit,source);
  combatImpact(source,m,element,opts.crit);
  if(source===P)addDmgDone(finalDamage+' → '+m.def.n);
  if(m.go.userData.bar)m.go.userData.bar.scale.x=Math.max(0,m.hp/m.mhp);
  if(m.hp<=0)killMob(m,source);
  else if(opts.proc)triggerProcs(m,finalDamage,source);
  return finalDamage;
}

function triggerProcs(m,damage,source) {
  source=source||P; var fired=new Set();
  Object.values(actorEquipment(source)).forEach(function(it) {
    var id=it&&it.proc, pr=PROCS[id];
    if(!m.alive || !pr || pr.passive || fired.has(id) || fired.size>=2 || Math.random()>pr.chance*(source.procRate||1))return;
    fired.add(id);
    if(['ignite','inferno','bleed','grievous','soulvamp','frost','stun'].includes(id)) {
      var type=id==='stun'?'stun':id==='frost'?'freeze':id==='ignite'||id==='inferno'?'burn':'poison'; applyStatus(m,type,3,source);
      if(id==='inferno'&&actorClassKey(source)!=='assassin')mobs.filter(n=>n.alive&&planarDistance(n.go.position,m.go.position)<4).forEach(n=>applyStatus(n,'burn',3,source));
    }
    if(id==='soulvamp')healActor(source,source,damage*0.15);
    if(id==='manaleech')source.mana=Math.min(source.mmana,source.mana+source.mmana*0.06);
    if(id==='holyfire') { dmgMob(m,damage*1.5,'lightning',{source:source}); healActor(source,source,source.mhp*0.08); }
    if(id==='divineward')healActor(source,source,source.mhp*0.10);
    if(['fury','aegis','divineward'].includes(id))applyActorBuff(source,{name:pr.n,clr:pr.clr,icon:pr.icon},[{stat:id==='fury'?'atk':'def',pct:id==='fury'?0.5:0.4,dur:4}]);
    if(['cleave','detonate','stormcall'].includes(id)&&actorClassKey(source)!=='assassin')mobs.filter(n=>n.alive&&n!==m&&planarDistance(n.go.position,m.go.position)<5).slice(0,id==='stormcall'?3:8).forEach(n=>dmgMob(n,damage*(id==='detonate'?0.8:0.5),id==='stormcall'?'lightning':'none',{source:source}));
    if(source===P)procPop(m.go.position.clone().add(new THREE.Vector3(0,2,0)),pr);
  });
}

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
  decorateProjectile(g,'none',clr,true);
  return g;
}

// ── Create a distinct elemental spell projectile for Mage/Priest ──
function mkSpellProj(elem, clr) {
  var g = new THREE.Group(),color=clr||0xafa3ff;
  function crystal(radius,length,c){var mesh=new THREE.Mesh(new THREE.OctahedronGeometry(radius,0),bmat(c));mesh.scale.z=length;g.add(mesh);return mesh;}
  if (elem === 'fire') {
    g.name='Ember comet';crystal(.21,2.5,0xff7733);crystal(.105,3.5,0xffefd0).position.z=.12;
    for(var i=0;i<3;i++){var flame=crystal(.07,3,0xffac48);flame.position.set(Math.cos(i*2.1)*.18,Math.sin(i*2.1)*.18,-.24);}
  } else if (elem === 'ice') {
    g.name='Frost lance';crystal(.17,4,0x76d7ff);crystal(.08,5,0xe7fbff).position.z=.25;
    for(var i=0;i<3;i++){var shard=crystal(.055,3,0xbceaff);shard.position.set(Math.cos(i*2.1)*.21,Math.sin(i*2.1)*.21,-.24);}
  } else if (elem === 'lightning') {
    g.name='Lightning bolt';var points=[];for(var i=0;i<7;i++)points.push(new THREE.Vector3((i%2?1:-1)*.13,0,i*.17-.5));
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xf2edff})));
    crystal(.07,5,0xa99aff);
  } else if(elem==='holy') {
    g.name='Holy lance';crystal(.1,6,0xfff3bd);
    var cross=new THREE.Mesh(new THREE.BoxGeometry(.42,.075,.075),bmat(0xffdd83));cross.position.z=-.1;g.add(cross);
    var halo=new THREE.Mesh(new THREE.TorusGeometry(.19,.022,5,20),bmat(0xffedb0));halo.position.z=-.28;g.add(halo);
  } else {
    g.name='Arcane dart';crystal(.15,3,color);var halo=new THREE.Mesh(new THREE.TorusGeometry(.22,.022,5,16),bmat(0xded8ff));halo.rotation.y=.45;g.add(halo);
  }
  g.userData = { _isSpell: true };
  decorateProjectile(g,elem,color,false);
  return g;
}

function monsterLootProfile(def,boss) {
  var lv=def.level||1,weights;
  if(boss)weights=lv>=60&&def.uniqueLoot?{l:.88,u:.12}:lv>=45?{l:1}:lv>=35?{e:.8,l:.2}:lv>=25?{e:1}:lv>=15?{r:.3,e:.7}:{r:1};
  else weights=lv>=60?{e:.55,l:.45}:lv>=45?{e:.8,l:.2}:lv>=35?{r:.2,e:.75,l:.05}:lv>=25?{r:.6,e:.4}:lv>=15?{c:.15,r:.7,e:.15}:lv>=5?{c:.65,r:.35}:{c:1};
  if(!boss&&lv>=45) {
    // Keep later enemies improving even when newly unlocked armor broadens a table.
    var legendary=lv>=60?.45+(lv-60)*.01:.2+Math.min(5,lv-45)*.03+Math.max(0,lv-50)*.01;
    weights={e:1-legendary,l:legendary};
  }
  var elite=/^(Golden|Albino) /.test(def.n||'');
  return {gearChance:boss?1:def.bowl?.60:Math.min(.55,Math.min(.38,.2+lv*.0025)*(elite?1.5:1)),weights:weights,scrollChance:boss?.25:.08,rank:boss?(lv>=45?3:lv>=20?2:1):elite?1:0};
}
function lootItemPower(it) {
  // Compare the budget assigned to each slot, rather than pretending a ring
  // needs the raw attack of a two-handed weapon to be an equally good reward.
  if(it.powerBudget)return it.powerBudget*upgradeScale(it);
  return itemStat(it,'atk')*2+itemStat(it,'def')+itemStat(it,'hpB')*.08+itemStat(it,'mana')*.04+['strB','dexB','intB'].reduce((n,k)=>n+itemStat(it,k)*2,0);
}
function monsterLootPool(def,tier,boss) {
  var lv=def.level||1;
  if(tier==='u'&&(!boss||!def.uniqueLoot||lv<60))return [];
  var pool=ITEMS.filter(it=>isAuctionGear(it)&&it.tier===tier&&(!it.region||it.region===def.region)&&(it.reqLv||1)<=lv+2&&(tier!=='u'||(def.drops||[]).includes(it.id)));
  // Keep viable gear for each equipment family; don't fall back to another region
  // or allow obsolete starter weapons to dilute an endgame monster's table.
  var best={};pool.forEach(it=>{var key=it.cls+':'+it.t;best[key]=Math.max(best[key]||0,lootItemPower(it));});
  return pool.filter(it=>lootItemPower(it)>=best[it.cls+':'+it.t]*.65);
}
function monsterLootTable(def,boss) {
  var profile=monsterLootProfile(def,boss),rows=Object.entries(profile.weights).map(([tier,weight])=>({tier,weight,items:monsterLootPool(def,tier,boss)})).filter(row=>row.items.length);
  var total=rows.reduce((n,row)=>n+row.weight,0);
  var table=rows.map(row=>({...row,chance:row.weight/total}));
  if(def.region==='warfront'&&!boss){
    var regional=ITEMS.filter(it=>isAuctionGear(it)&&!it.npOnly&&it.region==='warfront'&&it.reqLv<=(def.level||1)+2),best=Math.max(...regional.map(it=>it.reqLv));regional=regional.filter(it=>it.reqLv===best);
    if(regional.length){var chance=def.bowl?.5:.16;table.forEach(row=>row.chance*=1-chance);table.push({tier:regional[0].tier,weight:chance,chance,items:regional,regional:true,rank:def.bowl?1:0});}
  }
  return table;
}
function rollMonsterLoot(def,preferredClass,boss) {
  var table=monsterLootTable(def,!!boss);if(!table.length)return null;
  var roll=Math.random(),row=table[table.length-1];
  for(var entry of table){roll-=entry.chance;if(roll<0){row=entry;break;}}
  var pool=row.items,useful=pool.filter(it=>it.cls===preferredClass||it.cls==='all');
  if(useful.length&&Math.random()<.8)pool=useful;
  var signature=pool.filter(it=>(def.drops||[]).includes(it.id));
  if(boss&&signature.length&&Math.random()<.5)pool=signature;
  var selected=pool[Math.floor(Math.random()*pool.length)];
  return ensureUid({...selected,upg:isAccessory(selected)?0:row.rank??monsterLootProfile(def,boss).rank});
}
function killMob(m,source) {
  if(!m || !m.alive || m._isDummy)return;
  source=source||m.lastSource||P;if(m._warOrc){killWarOrc(m,source);return;} m.alive=false; m.hp=0;
  var contributors=m.contributors||new Map([[source,1]]), playerParty=[P].concat(partyMembers.map(i=>companions[i]));
  var eligibleParty=playerParty.some(a=>contributors.has(a));
  var playerCredit=eligibleParty&&actorAlive(P)&&planarDistance(P.go.position,m.go.position)<26;
  var xp=m.def.exp, goldDrop=(8+(m.def.level||1)*2)*(m.def.coinMultiplier||1);
  if(m.def.n.startsWith('Golden'))goldDrop*=3;
  if(playerCredit) {
    var earnedXP=grantXP(P,xp); gold+=goldDrop;
    addLog(m.def.n+' defeated: +'+earnedXP+' XP · +'+goldDrop+' coins'+(P.lv>=GAME_RULES.levelCap?' (level cap)':'')+'.');
    questProgress(m.def.species||m.def.n); shareXP(xp,m.go.position); advanceGuildContract(m);
    _sessionKills++; _combo++; _comboTimer=4; updateComboUI(); if(_combo%5===0)showComboPopup(_combo+' KILL STREAK!','#ffaa44');
    partyMembers.forEach(function(i) { var c=companions[i]; if(c&&c.map===P.map&&actorDistance(c,m)<26) { c.gold+=Math.floor(goldDrop*0.5); c.relationship=Math.min(100,c.relationship+0.05); aiLearn(c,'kill',{mobName:m.def.species,xp:xp}); } });
    if(m._isBoss) {
      guildProgress.bossKills++; guildProgress.reputation+=25;
      spawnBossChest(m.go.position,goldDrop*5,[rollMonsterLoot(m.def,window.selectedClass,true)].filter(Boolean));
    } else if(Math.random()<monsterLootProfile(m.def,false).gearChance) { var drop=rollMonsterLoot(m.def,window.selectedClass,false); if(drop)spawnLoot(drop,m.go.position); }
    if(Math.random()<monsterLootProfile(m.def,m._isBoss).scrollChance)spawnLoot(ITEM_BY_ID[28],m.go.position);
  }
  var rewarded=new Set();contributors.forEach((damage,a)=>{if(a!==P&&!playerParty.includes(a))alliesOf(a).forEach(x=>{if(x.map===P.map&&actorDistance(x,m)<24)rewarded.add(x);});});
  rewarded.forEach(function(a) {
    if(a===P || eligibleParty&&playerParty.includes(a) || !actorAlive(a))return;
    grantXP(a,xp); a.gold+=goldDrop; aiLearn(a,'kill',{mobName:m.def.species,xp:xp});
    if(Math.random()<monsterLootProfile(m.def,m._isBoss).gearChance) { var drop=rollMonsterLoot(m.def,a.cls,m._isBoss); if(drop)aiConsiderItem(a,drop); }
  });
  if(m._isBoss) { bossAlive=false; bossTimer=0;scheduleBossRespawn(P.map);if(playerCredit)addLog(m.def.n+' defeated! Next sighting in '+Math.round(mapData.boss.interval/60)+' minutes.'); }
  playAnim(m.go,'die',{dur:0.4}); spawnExplosion(m.go.position,m.def.c,6,3);
  scheduleAction(0.45,null,function() { disposeObject(m.selRing); disposeObject(m.tgtMarker); disposeObject(m.go); mobs=mobs.filter(x=>x!==m); });
  if(m._slotIdx>=0) { _slotRespawns[m._slotIdx]=_slotRespawns[m._slotIdx]||[]; _slotRespawns[m._slotIdx].push({timer:(mapData.slots[m._slotIdx].respawn||25)+Math.random()*2}); }
  if(targetMob===m) { targetMob=null; targetUI.style.display='none'; }
  markSaveDirty(); updateHUD();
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
  // An empty table must never fabricate an unrestricted Legendary item.
  var it=items?.filter(Boolean)[0];if(!it)return;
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

  worldLoot.push({ go: go, it: it, sp: gameTime, ring: ring, beam: null, chest: true, bonusGold: bonusGold });
}

function basicAtk() { if(!targetMob||!targetMob.alive)targetNearest(); return actorBasicAttack(P,targetMob); }
function castSkill(i) { var s=P.skills[i];return actorCastSkill(P,s,skillPlayerTarget(s)); }
function executeSkill(s) { return actorCastSkill(P,s,skillPlayerTarget(s)); }
function castUltimate() { return actorCastSkill(P,P.ultimateSkill,skillPlayerTarget(P.ultimateSkill)); }
function executeUltimate(s) { return actorCastSkill(P,s,skillPlayerTarget(s)); }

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
  var t = Math.max(0, Math.min(1, ap.dot(ab) / Math.max(0.0001, ab.dot(ab))));
  return ap.distanceTo(ab.multiplyScalar(t));
}

// ── Weapon trail ──
function weaponTrail(from,to,color) { slashVisual(from,to,color); }

// ── Break stealth ──
function breakStealth() {
  P._stealthUntil=0;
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
    if (!m.alive||!warDamageAllowed(P,m)) continue;
    var toMob = m.go.position.clone().sub(P.go.position);
    var dist = toMob.length();
    var dot = facing.dot(toMob.normalize());
    if (dist < 24 && dist < bestDist && hasLineOfSight(P.go.position,m.go.position) && (dot > -0.3 || dist < 8)) {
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
    if(!targetUI.querySelector('.target-health'))targetUI.innerHTML='<div class="target-name"></div><div class="target-health" role="progressbar" aria-label="Selected enemy health"><div class="target-health-fill"></div><span class="target-health-value"></span></div><div class="target-status"></div>';
    var hp=Math.max(0,Math.ceil(targetMob.hp)),max=Math.max(1,Math.ceil(targetMob.mhp)),bar=targetUI.querySelector('.target-health');
    targetUI.querySelector('.target-name').textContent=targetMob.def.n+(targetMob.def.level?' · Lv.'+targetMob.def.level:'');
    targetUI.querySelector('.target-health-fill').style.width=Math.min(100,hp/max*100)+'%';
    targetUI.querySelector('.target-health-value').textContent=hp.toLocaleString()+' / '+max.toLocaleString();
    bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',max);bar.setAttribute('aria-valuenow',hp);
    targetUI.querySelector('.target-status').textContent=(targetMob._status||[]).filter(s=>s.timer>0).map(s=>s.type+' '+Math.ceil(s.timer)+'s').join(' · ');
    if(targetMob._isDummy)startDPS();
  } else {
    targetUI.style.display = 'none';
  }
}
