// Shared character rules. Player input and companion decisions use these same rules.
const GAME_RULES = Object.freeze({ levelCap: 70, maxUpgrade: 10, maxAccessoryUpgrade:5,
  partySize: 6, skillSlots:5, armorConstant: 100, resistanceCap: 0.65, potionCooldown: 8 });
const REGION_LEVELS = { town:[1,1], forest:[1,10], dungeon:[11,20], moonfen:[15,24],
  ice_cavern:[21,30], volcano:[31,40], abyss:[15,25], eslant:[40,49], chaos:[50,70], warfront:[20,30] };
const ITEM_BY_ID = Object.fromEntries(ITEMS.map(function(it) { return [it.id, it]; }));
let mapEpoch = 0;
let pendingRewards = [];
let potionBag = {};
let partyCommand = 'assist';
let partyHold = null;
let guildProgress = { contracts:0, reputation:0, bossKills:0 };
let playerGuild = {name:'Dawnwatch',members:[]};
let gameSettings = { quality:'medium', sound:true, volume:0.15, autoAttack:false };
let _scheduledActions = [];
let _saveDirty = false;

function clampNumber(n, min, max, fallback) {
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}
function xpRequired(lv) {
  return Math.round(140 + 35 * lv + 8 * lv * lv);
}
function upgradeScale(it) {
  return (isAccessory(it)?ACCESSORY_RANK_SCALE:EQUIPMENT_RANK_SCALE)[itemRank(it)];
}
function itemStat(it, key) { return it ? getScaledStat(it, key) * upgradeScale(it) : 0; }
function actorClass(a) { return a === P ? PCLS : a.cd; }
function actorClassKey(a) { return a === P ? window.selectedClass : a.cls; }
function actorCombatLevel(a) { return a!==P&&P.map==='warfront'&&a.map==='warfront'&&(a._warOrc||companions.includes(a))?Math.max(20,P.lv):(a.lv||a.def?.level||1); }
function actorEquipment(a) { return a === P ? equip : a.equip; }
function actorAlive(a) { return a === P ? !P.dead && P.hp > 0 : a.alive !== false && a.hp > 0; }
function planarDistance(a,b) { return Math.hypot(a.x-b.x, a.z-b.z); }
function actorDistance(a,b) { return planarDistance(a.go.position,b.go.position); }
function monsterReach(a) { return a&&a.go?Math.min(2.5,(a.go.userData.bodyRadius||0)*a.go.scale.x):0; }
function combatDistance(a,b) { return Math.max(0,actorDistance(a,b)-monsterReach(a)-monsterReach(b)); }
function itemSlots(it, cls) {
  if (!it) return [];
  if (it.t === 'weapon') return cls === 'assassin' ? ['weapon1','weapon2'] : ['weapon1'];
  if (it.t === 'shield') return cls === 'priest' || cls === 'warrior' ? ['weapon2'] : [];
  return ({armor:['gauntlet'], ring:['ring1','ring2'], acc:['ring1','ring2'],
    earring:['earring1','earring2'], helmet:['helmet'], gauntlet:['gauntlet'],
    pauldron:['pauldron'], boots:['boots'], gloves:['gloves'], pendant:['pendant'], belt:['belt']})[it.t] || [];
}
function canEquip(a,it,slot) {
  return !!it && (it.cls === 'all' || it.cls === actorClassKey(a)) &&
    a.lv >= (it.reqLv || 1) && (!it.reqStat || a[it.reqStat] >= (it.reqVal || 0)) &&
    itemSlots(it,actorClassKey(a)).includes(slot);
}
function bestSlotFor(a,it) {
  var slots = itemSlots(it,actorClassKey(a)), eq = actorEquipment(a);
  return slots.find(function(s) { return !eq[s]; }) || slots[0] || null;
}
function gearValue(a,it,slot) {
  if (!canEquip(a,it,slot)) return -Infinity;
  var primary = actorClass(a).statScale + 'B';
  return itemStat(it,'atk') * (slot === 'weapon2' && it.t === 'weapon' ? 0.6 : 1) +
    itemStat(it,'def') * (actorClassKey(a)==='warrior'?1.2:0.7) +
    itemStat(it,'hpB') * 0.06 + itemStat(it,primary) * 2 + itemStat(it,'mana') * 0.05 +
    (it.atkSpdB||0)*80 + (it.proc?8:0);
}
function deriveActorStats(a) {
  if(typeof usesWarCombatProfile==='function'&&usesWarCombatProfile(a)) { deriveWarCombatStats(a);return; }
  var cd = actorClass(a), eq = actorEquipment(a), cls = actorClassKey(a);
  if (!cd || !eq) return;
  var bonuses = {atk:0,def:0,hpB:0,mana:0,strB:0,dexB:0,intB:0,spdB:0};
  var weapon = 0, res = {fireRes:0,iceRes:0,lightningRes:0,poisonRes:0};
  a.atkSpeed=1; a.atkRange=0; a.dmgTaken=0; a.procRate=1;
  var traits={healthPctB:0,manaPctB:0,guardB:0,critB:0,critDamageB:0,skillPowerB:0,healPowerB:0,atkSpdB:0,rangeB:0,spdB:0};
  Object.keys(eq).forEach(function(slot) {
    var it=eq[slot]; if (!it) return;
    Object.keys(bonuses).forEach(function(key) {
      if (key==='atk' && it.t==='weapon') return;
      bonuses[key] += itemStat(it,key);
    });
    if (it.t==='weapon') weapon += itemStat(it,'atk') * (slot==='weapon2'?0.6:1);
    Object.keys(res).forEach(function(key) { res[key] += (it[key]||0)*itemTraitScale(it); });
    var passive=itemTraits(it,cls);Object.keys(passive).forEach(key=>traits[key]+=passive[key]);
    a.atkSpeed += it.atkSpdB||0; a.atkRange += it.rangeB||0;
    a.dmgTaken += it.dmgTakenB||0; a.procRate += it.procRateB||0;
  });
  var stat = a[cd.statScale] + bonuses[cd.statScale+'B'];
  a.atk = cd.atk*0.65 + weapon*(1+stat*0.006) + stat*1.3 + (a.lv-1)*3 + bonuses.atk;
  var vitality={warrior:[18,22],assassin:[14,17],archer:[14,16],mage:[12,14],priest:[16,19]}[cls];
  a.effectiveStats={str:a.str+bonuses.strB,dex:a.dex+bonuses.dexB,int:a.int+bonuses.intB,hpStat:a.hpStat};
  a.def = cd.def + (a.lv-1)*1.2 + bonuses.def + a.effectiveStats.str*.15;
  a.mhp = cd.mhp + a.hpStat*vitality[0] + (a.lv-1)*vitality[1] + bonuses.hpB;
  a.mmana = cd.mmana + (a.int+bonuses.intB)*4 + (a.lv-1)*5 + bonuses.mana;
  a.spd = cd.spd + bonuses.spdB;
  var set = getActiveSetBonus(eq);
  if (set) {
    var b=set.set.bonus;
    a.atk+=b.atk||0; a.def+=b.def||0; a.mhp+=b.hpB||0;
    Object.keys(res).forEach(function(key) { res[key]+=b[key]||0; });
  }
  a.critChance=0.05+(cls==='assassin'?0.15:cls==='archer'?0.10:0); a.critMult=1.75;
  a.critChance+=Math.min(.08,a.effectiveStats.dex*.0003);
  a.mhp*=1+Math.min(.6,traits.healthPctB);a.mmana*=1+Math.min(.8,traits.manaPctB);
  a.gearGuard=Math.min(.25,traits.guardB);a.healPower=1+Math.min(.8,traits.healPowerB);a.skillPower=1+Math.min(.6,traits.skillPowerB);
  a.atkSpeed+=traits.atkSpdB;a.atkRange+=traits.rangeB;a.spd+=traits.spdB;
  a.critChance+=traits.critB;a.critMult+=Math.min(.8,traits.critDamageB);
  a.combatManaRegen=Math.min(5,1.5+a.effectiveStats.int*.012);
  a.statBreakdown={classAttack:cd.atk*.65,setAttack:set?.set.bonus.atk||0,weapon:weapon,weaponAttack:weapon*(1+stat*.006),primaryAttack:stat*1.3,levelAttack:(a.lv-1)*3,gearAttack:bonuses.atk};
  var base={atk:a.atk,def:a.def,spd:a.spd,mhp:a.mhp,crit:1};
  (a.buffs||[]).forEach(function(b) {
    if (b.t<=0) return;
    var key=b.stat==='crit'?'critChance':b.stat;
    if (base[b.stat]!==undefined) a[key]+=(b.pct!==undefined ? base[b.stat]*b.pct : b.val||0);
  });
  a.atkSpeed=clampNumber(a.atkSpeed,0.5,1.8,1);
  a.spd=clampNumber(a.spd,3,11,cd.spd);
  a.critChance=clampNumber(a.critChance,0,0.65,0.05);
  a.mhp=Math.round(a.mhp); a.mmana=Math.round(a.mmana);
  a.hp=clampNumber(a.hp,0,a.mhp,a.mhp); a.mana=clampNumber(a.mana,0,a.mmana,a.mmana);
  a.resistances=res;
  if (a===P) { elemStats=res;if(typeof resetWarBalance==='function')resetWarBalance(); }
}
function armorMultiplier(def) { return .10+.90*GAME_RULES.armorConstant/(GAME_RULES.armorConstant+Math.max(0,def)); }
function savedPartyBlessings(a){return (a.buffs||[]).filter(b=>['priest-vigor','priest-aegis'].includes(b.group)&&b.timer>0).map(b=>({group:b.group,remaining:b.timer}));}
function restorePartyBlessings(saved,savedAt) {
  var elapsed=Number.isFinite(savedAt)?Math.max(0,(Date.now()-savedAt)/1000):0,out=[];
  if(!Array.isArray(saved))return out;
  for(var s of CLASSES.priest.skills.filter(s=>s.partyBuff)){
    var entry=saved.find(b=>b&&b.group===s.buffGroup),left=entry?Math.max(0,clampNumber(entry.remaining,0,720,0)-elapsed):0;
    if(left>0)s.buffs.forEach(b=>out.push({...b,group:s.buffGroup,source:s.name,name:s.name,icon:s.icon,clr:s.clr,timer:left,t:left}));
  }return out;
}
function incomingDamage(a,raw,element) {
  var res=(a.resistances||{})[(element||'none')+'Res']||0;
  return Math.max(1,Math.round(raw*armorMultiplier(a.def)*(1-Math.max(0,Math.min(GAME_RULES.resistanceCap,res/100)))*(1+(a.dmgTaken||0))*(1-(a.gearGuard||0))));
}
function grantXP(a,amount) {
  if (a.lv>=GAME_RULES.levelCap) { a.exp=0; return 0; }
  var gained=Math.max(0,Math.round(amount));
  a.exp+=gained;
  while(a.exp>=xpRequired(a.lv) && a.lv<GAME_RULES.levelCap) {
    if (a===P) lvUp();
    else {
      a.exp-=xpRequired(a.lv); a.lv++;
      allocateCompanionStats(a,5);
      refreshCompanionSkills(a); deriveActorStats(a);
      a.hp=Math.min(a.mhp,a.hp+a.mhp*0.25); a.mana=Math.min(a.mmana,a.mana+a.mmana*0.25);
    }
  }
  if (a.lv>=GAME_RULES.levelCap) { gained-=a.exp; a.exp=0; }
  if (a===P) { P.reqExp=xpRequired(P.lv); markSaveDirty(); }
  return gained;
}
function monsterLevel(def,map) {
  var band=REGION_LEVELS[map]||[1,10], entries=(MAPS[map]||{}).mobs||[];
  var ds=entries.map(function(d) { return d.diff; });
  var low=Math.min.apply(null,ds), high=Math.max.apply(null,ds);
  var t=high>low?((def.diff||low)-low)/(high-low):0.5;
  return Math.round(band[0]+Math.max(0,Math.min(1,t))*(band[1]-band[0]));
}
function balancedMonster(def,map,boss) {
  var lv=monsterLevel(def,map), d=Object.assign({},def), elite=boss?30:1;
  d.level=lv; d.region=map; d.species=def.species||def.n;
  // Ordinary fights take roughly 5–9 seconds with contemporary unupgraded gear.
  d.hp=Math.round((105+21*lv+1.3*lv*lv)*1.6*elite);
  // Bosses must threaten trained, armored characters, not just naked level-one heroes.
  d.atk=Math.round(boss?(90+12*lv+.38*lv*lv)*(1+Math.max(0,lv-35)*.04):10+lv*3.2);
  d.def=Math.round(4+lv*0.65);
  d.exp=Math.round((24+7*lv)*(boss?8:1));
  d.role=def.role||(/archer|ranger|bow/i.test(d.n)?'ranged':/mage|shaman|witch|sorcer|priest/i.test(d.n)?'caster':'melee');
  d.element=def.element||(/fire|flame|lava|inferno/i.test(d.n)?'fire':/ice|frost|frozen/i.test(d.n)?'ice':/storm|lightning/i.test(d.n)?'lightning':'none');
  return d;
}
function scheduleAction(delay,actor,fn) {
  _scheduledActions.push({at:gameTime+delay,epoch:mapEpoch,actor:actor,fn:fn});
}
function tickScheduledActions() {
  var ready=_scheduledActions.filter(function(s) { return s.at<=gameTime; });
  _scheduledActions=_scheduledActions.filter(function(s) { return s.at>gameTime && s.epoch===mapEpoch; });
  ready.forEach(function(s) { if(s.epoch===mapEpoch && (!s.actor || (s.actor.def && typeof s.actor.def==='object'?s.actor.alive:actorAlive(s.actor)))) s.fn(); });
}
function disposeObject(go) {
  if(!go) return;
  if(typeof _anims!=='undefined' && _anims[go.uuid]) { _restoreLimbs(_anims[go.uuid]); delete _anims[go.uuid]; }
  if(go.userData && go.userData.barTxt) go.userData.barTxt.remove();
  if(go.parent) go.parent.remove(go);
  go.traverse(function(o) {
    if(o.geometry) o.geometry.dispose();
    var mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
    mats.forEach(function(m) { if(m.map) m.map.dispose(); m.dispose(); });
  });
}
function queueReward(it) {
  if(!addInv(it)) { pendingRewards.push(ensureUid(Object.assign({},it))); addLog('Reward held safely. Claim it from your pack when there is room.'); }
  markSaveDirty();
}
function claimRewards() {
  pendingRewards=pendingRewards.filter(function(it) { return !addInv(it); });
  updateHUD(); markSaveDirty();
}
function addPotion(a,it,count) {
  var bag=a===P?potionBag:(a.potionBag||(a.potionBag={}));
  bag[it.id]=(bag[it.id]||0)+(count||1);
  syncPotionCounts(a);
}
function syncPotionCounts(a) {
  var bag=a===P?potionBag:(a.potionBag||{}), hp=0,mp=0;
  Object.keys(bag).forEach(function(id) { var it=ITEM_BY_ID[id]; if(it && bag[id]>0) { if(it.t==='hp_potion')hp+=bag[id]; if(it.t==='mp_potion')mp+=bag[id]; } });
  if(a===P) { hpPotions=hp; mpPotions=mp; } else { a.hpPotions=hp; a.mpPotions=mp; }
}
function useActorPotion(a,type) {
  if(!actorAlive(a) || (a._potionCD||0)>0) return false;
  var key=type==='hp'?'hp':'mana', max=type==='hp'?'mhp':'mmana', missing=a[max]-a[key];
  if(missing<=0) return false;
  var bag=a===P?potionBag:(a.potionBag||{});
  var options=Object.keys(bag).filter(function(id) { return bag[id]>0 && ITEM_BY_ID[id] && ITEM_BY_ID[id].t===type+'_potion'; }).map(function(id) {
    var it=ITEM_BY_ID[id]; return {id:id,amount:(type==='hp'?it.heal:it.mana)||Math.round(a[max]*((type==='hp'?it.healPct:it.manaPct)||0))};
  }).map(p=>({...p,amount:type==='hp'&&isWarActor(a)?Math.min(p.amount,a.mhp*WAR_POTION_FRACTION):p.amount})).sort(function(a,b) { return a.amount-b.amount||(ITEM_BY_ID[a.id].cost||0)-(ITEM_BY_ID[b.id].cost||0); });
  var pick=options.find(function(p) { return p.amount>=missing; })||options.find(p=>p.amount===options[options.length-1].amount);
  if(!pick)return false;
  var restored=type==='hp'?restoreCombatHealth(a,pick.amount,'potion'):Math.min(missing,pick.amount);
  if(type!=='hp')a[key]+=restored;
  bag[pick.id]--; a._potionCD=isWarActor(a)?WAR_POTION_COOLDOWN:GAME_RULES.potionCooldown; syncPotionCounts(a);
  if(a===P) {
    addLog(ITEM_BY_ID[pick.id].n+' used: +'+restored.toFixed(0)+' '+(type==='hp'?'HP':'mana')+(type==='hp'&&isWarActor(a)?' over 4 seconds.':'.'));
    updateHUD(); markSaveDirty();
  }
  return true;
}

QUESTS.forEach(function(q) { var lv=(REGION_LEVELS[q.map]||[1])[0]; q.reward.exp=Math.round(xpRequired(lv)*0.45); });

// Normalize legacy gear that predates level requirements. Data IDs remain stable.
ITEMS.forEach(function(it) {
  if(!it.reqLv && ['c','r','e','l','u'].includes(it.tier))it.reqLv={c:1,r:5,e:15,l:35,u:60}[it.tier];
});
ITEM_BY_ID[50].reqLv=1;
