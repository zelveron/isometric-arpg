// Persistent adventurers: perception -> intention -> legal shared actions.
const MAX_COMPANIONS=84; // 60 ordinary adventurers, plus room for 24 frontier regulars.
let companions=[];
let partyMembers=[];
var _companionSerial=0;
function getLevelMap(lv) { return lv<11?'forest':lv<21?'dungeon':lv<31?'ice_cavern':lv<40?'volcano':lv<50?'eslant':'chaos'; }
function aiSpawnPos(map) { var p=(MAPS[map]||{}).spawn||[0,0.05,-15]; return [p[0]+3,0.05,p[2]]; }
function companionRecalc(c) { deriveActorStats(c); }
function compReqExp(c) { return xpRequired(c.lv); }
function refreshCompanionSkills(c) {
  var unlocked=c.cd.skills.filter(function(s) { return s.lvlReq<=actorCombatLevel(c); });
  var byId=function(id) { return unlocked.find(function(s) { return s.id===id; }); };
  var best=function(test) { return unlocked.filter(function(s) { return !s.ultimate&&test(s); }).sort(function(a,b) { return b.lvlReq-a.lvlReq; })[0]; };
  var slots;
  if(c.cls==='warrior')slots=[byId(0),byId(1),best(s=>s.buffs&&s.buffs.some(b=>b.stat==='def'))||best(s=>s.type==='aoe'&&s.id!==1)||byId(2)];
  if(c.cls==='assassin')slots=[byId(5)||byId(3)||byId(0),byId(2),byId(4)];
  if(c.cls==='archer')slots=[best(s=>s.type==='projectile'&&!s.status&&!s.multi),byId(1),best(s=>s.multi)||byId(2)];
  if(c.cls==='mage')slots=[best(s=>s.type==='projectile'),best(s=>s.type==='nova'||s.type==='aoe'),c.personality.caution>.5&&(byId(12)||byId(5))||byId(2)];
  if(c.cls==='priest')slots=[byId(0),byId(8)||byId(1),byId(5)||byId(2)];
  c.skills=slots.filter(Boolean); c.ultimateSkill=unlocked.find(s=>s.ultimate)||null;
  c.cooldowns=c.cooldowns||{}; c.cds=c.skills.map(s=>c.cooldowns[s.id]||0);
}
function spawnCompanion(cls,pos,map) {
  if(companions.length>=MAX_COMPANIONS || !CLASSES[cls])return;
  var cd=CLASSES[cls], names=['Aric','Lyra','Thorn','Kael','Sera','Durn','Mira','Vex','Nyla','Gorn','Zara','Fenris','Rook','Ivy','Bram','Cassia','Draven','Elara','Flint','Gwen','Oren','Tess','Ash','Vale','Rune'];
  var serial=++_companionSerial, go=mkCompanion(cd), level=Math.max(1,P.lv);
  go.position.set(pos[0],0.05,pos[2]); go.userData._baseY=0.05;
  var c={id:'adventurer-'+serial,go:go,cls:cls,cd:cd,name:names[(serial-1)%names.length]+(serial>names.length?' '+Math.ceil(serial/names.length):''),map:map||getLevelMap(level),
    alive:true,hp:cd.mhp,mana:cd.mmana,lv:level,exp:0,str:cd.str,dex:cd.dex,int:cd.int,hpStat:cd.hpStat,
    equip:Object.fromEntries(Object.keys(equip).map(k=>[k,null])),stash:[],gold:200,hpPotions:0,mpPotions:0,potionBag:{},scrolls:0,
    buffs:[],debuffs:[],cooldowns:{},spawn:pos.slice(),wanderPt:pos.slice(),target:null,state:'patrol',goal:'hunt',intent:'Looking for work',
    relationship:0,personality:{caution:0.2+(serial%5)*0.09,loyalty:0.65+(serial%3)*0.1,reaction:0.2+(serial%6)*0.045,flank:serial%2?1:-1},
    _think:serial%7*0.06,_economy:0,_memory:{mobKills:{},mobDeaths:{},skillUses:{},safeHP:{},mapXP:{}}};
  c[cd.statScale]+=(level-1)*3; c.hpStat+=(level-1)*2;
  var weapons=ITEMS.filter(it=>!it.region && it.t==='weapon' && it.cls===cls && canEquip(c,it,'weapon1') && ['c','r'].includes(it.tier));
  weapons.sort((a,b)=>gearValue(c,b,'weapon1')-gearValue(c,a,'weapon1'));
  if(weapons[0])c.equip.weapon1=ensureUid({...weapons[0],upg:0});
  if(cls==='assassin'&&weapons[0])c.equip.weapon2=ensureUid({...weapons[0],upg:0});
  refreshCompanionSkills(c); companionRecalc(c); c.hp=c.mhp; c.mana=c.mmana;
  addPotion(c,ITEM_BY_ID[29],3); addPotion(c,ITEM_BY_ID[30],3);
  applyGearVisuals(go,c.equip,cd.color); companions.push(c);
  if(c.map===P.map)scene.add(go); else go.userData.barTxt.style.display='none';
  return c;
}
function ensureTownRecruits() {
  if(companions.length===0)Object.keys(CLASSES).forEach(function(cls,i) {
    var starts=[[-5,0,9],[6,0,-1],[2,0,6],[-3,0,-4],[4,0,11]];
    var c=spawnCompanion(cls,starts[i],'town'); c.goal='resupply'; tickTownRoutine(c,0);
  });
}

function returnCompanionToTown(c) {
  c.map='town'; c.goal='resupply'; c.target=null; c.destination=null; c.contract=null; c._casting=null; c._think=0;
  c.townRoutine={step:0,wait:0,visit:((c.townRoutine||{}).visit||0)+1}; c.huntTime=0;
  var i=companions.indexOf(c),gate=MAPS.town.portals[0].p; c.go.position.set(gate[0]+(i%5-2)*1.1,0.05,gate[2]-2+(i%3)); c.spawn=c.go.position.toArray();
}
function townStops(c) {
  var i=Math.max(0,companions.indexOf(c)), visit=(c.townRoutine||{}).visit||0;
  function service(type,label,wait) {
    var face=MAPS.town.npcs.find(n=>n.t===type).p,approach=new THREE.Vector3(-face[0],0,2-face[2]).normalize().multiplyScalar(type==='auction'?3.5:2.1);
    return {pos:[face[0]+approach.x,0,face[2]+approach.z],face:face,label:label,wait:wait,service:type};
  }
  var dummy=MAPS.town.dummy.pos;
  var tasks=[service('quest','Reading the contract board',4),service('potion','Buying supplies',5),service('blacksmith','Checking equipment',4),service('auction','Trading spare equipment',5),service('upgrade','Upgrading equipment',5),
    {pos:[dummy[0],0,dummy[2]+2.4],face:dummy,label:'Practicing attacks',wait:6,practice:true}];
  var route=tasks.map((_,n)=>tasks[(n+i+visit)%tasks.length]).map(function(stop) {
    // Different approach positions avoid a synchronized queue at every vendor.
    return {...stop,pos:[stop.pos[0]+(i%3-1)*0.7,0.05,stop.pos[2]+(i%2)*0.6],wait:stop.wait+i%3};
  });
  var gate=MAPS.town.portals[0].p;
  route.push({pos:[gate[0]+(i%3-1)*0.8,0.05,gate[2]-1.5],face:gate,label:'Preparing to leave for a hunt',wait:2});
  return route;
}
function tickTownRoutine(c,dt) {
  if(c.map!=='town')return;
  var member=partyMembers.includes(companions.indexOf(c));
  if(member&&(partyCommand!=='assist'||(c._townRestockUntil||0)>gameTime||c.target||(c._combatUntil||0)>gameTime))return;
  c.goal='resupply'; c.target=null;
  var routine=c.townRoutine||(c.townRoutine={step:0,wait:0,visit:0}), route=townStops(c), stop=route[Math.min(routine.step,route.length-1)];
  c.destination=new THREE.Vector3().fromArray(stop.pos); c.intent=stop.label;
  if(planarDistance(c.go.position,c.destination)>0.9) { routine.wait=0; routine.served=false; return; }
  c.destination=null; routine.wait+=dt;
  if(stop.service&&!routine.served&&routine.wait>=1.5&&aiAtService(c,stop.service)) { aiVisitService(c,stop.service); routine.served=true; }
  c.go.rotation.y=Math.atan2(stop.face[0]-c.go.position.x,stop.face[2]-c.go.position.z);
  if(stop.practice&&P.map==='town'&&Math.floor(routine.wait/1.5)!==Math.floor((routine.wait-dt)/1.5))playAnim(c.go,'attack',{dur:0.45});
  if(routine.wait<stop.wait)return;
  if(stop.service&&!routine.served)return; // Finish recovering before completing the service visit.
  if(routine.step<route.length-1) { routine.step++; routine.wait=0; routine.served=false; return; }
  if(member) { c.goal="party"; c._townRestockUntil=gameTime+60; c.destination=null; routine.step=0; routine.wait=0; routine.served=false; routine.visit++; return; }
  // Recover first; a recruit with empty pockets can still rest and resume play.
  if(c.hp<c.mhp*0.85||c.mana<c.mmana*0.6) { c.intent='Resting before the next hunt'; return; }
  c.goal='hunt'; c.map=c.lv>=15&&c.lv<=24&&(routine.visit+companions.indexOf(c))%3===1?'moonfen':getLevelMap(c.lv); c.go.position.fromArray(aiSpawnPos(c.map)); c.spawn=c.go.position.toArray();
  c.destination=null; c.contract=null; c.huntTime=0; routine.step=0; routine.wait=0;
  c.intent='Heading to '+MAPS[c.map].name+' for a contract'; markSaveDirty();
}
function restoreCompanions(saved,party,saveVersion,savedAt) {
  companions.forEach(c=>disposeObject(c.go)); companions=[]; partyMembers=[]; _companionSerial=0;
  (saved||[]).slice(0,MAX_COMPANIONS).forEach(function(s) {
    if(!CLASSES[s.cls])return;
    var c=spawnCompanion(s.cls,s.pos||[0,0,-15],MAPS[s.map]?s.map:'town');
    c.expedition=typeof s.expedition==='string'?s.expedition.slice(0,60):null;
    c.nationalPoints=Math.floor(clampNumber(s.nationalPoints,0,1e9,0));c.nationalClaims=restoreNationalClaims(s.nationalClaims);
    c.id=s.id||c.id; c.name=String(s.name||c.name).replace(/[<>]/g,'').slice(0,24);
    c.lv=Math.floor(clampNumber(s.lv,1,GAME_RULES.levelCap,1)); c.exp=clampNumber(s.exp,0,xpRequired(c.lv)-1,0);
    if((saveVersion||1)<3)c.exp=Math.floor(clampNumber((s.exp||0)/Math.min(5000000,80*Math.pow(1.4,c.lv-1)),0,0.999,0)*xpRequired(c.lv));
    for(var stat of ['str','dex','int','hpStat'])c[stat]=clampNumber(s[stat],0,500,c.cd[stat]);
    // Legacy companions allocated only four points a level. Rebuild to the five-point class profile.
    if(!s.personality) { c.str=c.cd.str; c.dex=c.cd.dex; c.int=c.cd.int; c.hpStat=c.cd.hpStat+(c.lv-1)*2; c[c.cd.statScale]+=(c.lv-1)*3; }
    c.personality=Object.assign(c.personality,s.personality||{});
    reconcileCompanionStats(c);
    c.stash=[];
    function item(it) { return it&&Object.hasOwn(ITEM_BY_ID,it.id)?ensureUid({...ITEM_BY_ID[it.id],upg:itemRank({...ITEM_BY_ID[it.id],upg:it.upg}),failures:clampNumber(it.failures,0,10,0),locked:!!it.locked,_listed:!!it._listed,_price:it._listed?clampNumber(it._price,1,1e9,auctionItemPrice(it)):undefined}):null; }
    Object.keys(c.equip).forEach(function(slot) { var it=item((s.equip||{})[slot]); c.equip[slot]=canEquip(c,it,slot)?it:null; if(it&&!c.equip[slot])c.stash.push(it); });
    c.stash=c.stash.concat((s.stash||[]).map(item).filter(Boolean)).slice(0,100);
    c.personality=Object.assign(c.personality,s.personality||{});
    c.personality.caution=clampNumber(c.personality.caution,0.1,0.7,0.35);
    c.personality.loyalty=clampNumber(c.personality.loyalty,0.3,1,0.75);
    c.personality.reaction=clampNumber(c.personality.reaction,0.2,0.45,0.3);
    c.relationship=clampNumber(s.relationship,0,100,0);
    c.scrolls=Math.floor(clampNumber(s.scrolls,0,9999,0));
    c.economyHistory=Array.isArray(s.economyHistory)?s.economyHistory.filter(t=>typeof t==='string').slice(-12).map(t=>t.slice(0,150)):[];
    c._memory=Object.assign(c._memory,s.memory||{}); c.gold=clampNumber(s.gold,0,1e12,0); c.cooldowns=restoreCooldowns(s.cooldowns);
    c.goal=s.goal==='recruit'?'resupply':s.goal||'hunt'; c.contract=s.contract||null; c.potionBag=restorePotionBag(s.potionBag||{29:s.hpPotions||0,30:s.mpPotions||0}); syncPotionCounts(c);
    var routine=s.townRoutine||{};
    c.townRoutine={step:Math.floor(clampNumber(routine.step,0,6,0)),wait:clampNumber(routine.wait,0,120,0),visit:Math.floor(clampNumber(routine.visit,0,100000,0))};
    c.huntTime=clampNumber(s.huntTime,0,240,0);
    c.buffs=restorePartyBlessings(s.partyBlessings,savedAt); refreshCompanionSkills(c); companionRecalc(c); c.hp=clampNumber(s.hp,1,c.mhp,c.mhp); c.mana=clampNumber(s.mana,0,c.mmana,0);
    if(c.map==='warfront'&&s.mhp>0)c.hp=Math.max(1,Math.round(clampNumber(s.hp/s.mhp,0,1,1)*c.mhp));
    c.alive=s.alive!==false; if(!c.alive) { c.hp=0; c.respawnAt=gameTime+12; scene.remove(c.go); }
    applyGearVisuals(c.go,c.equip,c.cd.color);
  });
  partyMembers=(party||[]).filter((i,n,arr)=>Number.isInteger(i)&&companions[i]&&arr.indexOf(i)===n).slice(0,GAME_RULES.partySize-1);
  rallyParty(true); updatePartyUI();
}
function aiLearn(c,event,data) {
  var m=c._memory;
  if(event==='kill') { var species=data.mobName||'unknown'; m.mobKills[species]=(m.mobKills[species]||0)+1; m.safeHP[species]=Math.max(0.18,(m.safeHP[species]||0.25)-0.005); }
  if(event==='death') { var species=data.mobName||m.lastMobHit||'unknown'; m.mobDeaths[species]=(m.mobDeaths[species]||0)+1; m.safeHP[species]=Math.min(0.65,(m.safeHP[species]||0.25)+0.1); }
  if(event==='skill')m.skillUses[data.skill]=(m.skillUses[data.skill]||0)+1;
  if(event==='hit') { m.lastMobHit=data.mobName; m.lastMobDmg=data.dmg; }
}
function aiSafeHP(c,mob) { return Math.max(0.2+c.personality.caution*0.2,c._memory.safeHP[mob]||0); }
function companionSay(c,message) { if(c.map===P.map && gameTime>(c._speechAt||0)) { addLog(c.name+': '+message); c._speechAt=gameTime+12; } }
function aiStashItem(c,it) {
  if(!it||c.stash.includes(it)||Object.values(c.equip).includes(it))return;
  if(c.stash.length>=100) {
    var surplus=c.stash.filter(it=>!it.locked&&!aiKeepItem(c,it)).sort((a,b)=>auctionFullValue(a)-auctionFullValue(b))[0];
    if(surplus) { c.stash.splice(c.stash.indexOf(surplus),1); c.gold+=Math.floor(auctionFullValue(surplus)*.45); }
    else { if(!it.locked)c.gold+=Math.floor(auctionFullValue(it)*.45); return; }
  }
  c.stash.push(ensureUid(it));
}
function aiConsiderItem(c,it) { aiStashItem(c,it); aiEquipStash(c); }
function tickCompanionEconomy(c,dt) {
  c._economy=(c._economy||0)+dt; if(c._economy<3)return; c._economy=0;
  aiEquipStash(c);
  if(c.map!=='town'&&c.map!=='warfront'&&!partyMembers.includes(companions.indexOf(c))&&
      ((c.hpPotions===0&&c.hp<c.mhp*.6)||(c.mpPotions===0&&c.mana<c.mmana*.15&&isRangedActor(c))))returnCompanionToTown(c);
}
function simulateAIHunt(c,dt) {
  if(c.map==='warfront')return; // Battles resolve only while this map is loaded.
  if(c.map==='town'||!c.alive)return;
  c._huntTimer=(c._huntTimer||0)+dt; if(c._huntTimer<10)return; c._huntTimer-=10; c._combatUntil=gameTime+6;
  if(c.hp<c.mhp*0.5)useActorPotion(c,'hp'); if(c.mana<c.mmana*0.3)useActorPotion(c,'mp');
  var defs=MAPS[c.map].mobs||[]; if(!defs.length)return;
  var options=defs.filter(d=>monsterLevel(d,c.map)<=c.lv+2); if(!options.length)options=defs.slice(0,1);
  var d=balancedMonster(options[Math.floor(Math.random()*options.length)],c.map,false);
  var dps=c.atk*armorMultiplier(d.def)*1.5, duration=d.hp/Math.max(1,dps);
  c._encounterProgress=(c._encounterProgress||0)+10/Math.max(3,duration+4);
  c.hp-=incomingDamage(c,d.atk,d.element)*Math.min(6,Math.min(10,duration)/1.6);
  c.mana=Math.max(0,c.mana-15);
  if(c.hp<=0) { aiLearn(c,'hit',{mobName:d.species,dmg:d.atk}); aiDied(c); return; }
  if(c._encounterProgress>=1) { c._encounterProgress%=1; grantXP(c,d.exp); c.gold+=8+d.level*2; aiLearn(c,'kill',{mobName:d.species,xp:d.exp}); if(Math.random()<monsterLootProfile(d,false).gearChance) { var loot=rollMonsterLoot(d,c.cls); if(loot)aiConsiderItem(c,loot); } }
  if(c.hp<c.mhp*aiSafeHP(c,d.species))returnCompanionToTown(c);
}
function formationPoint(c,origin) {
  var i=Math.max(0,partyMembers.indexOf(companions.indexOf(c))), count=Math.max(1,partyMembers.length);
  var angle=(count===1?0:(i/(count-1)-0.5)*Math.PI*1.2)+P.go.rotation.y+Math.PI;
  var range=c.cls==='warrior'?2.3:3.7;
  return (origin||P.go.position).clone().add(new THREE.Vector3(Math.sin(angle)*range,0,Math.cos(angle)*range));
}
function rallyParty(travel) {
  partyMembers.forEach(function(i) {
    var c=companions[i]; if(!c)return;
    c.map=P.map; c.target=null; c.destination=null; c._casting=null; c._think=0;
    if(travel) { c.go.position.copy(safeWorldPoint(formationPoint(c),c,.5)); c.spawn=c.go.position.toArray(); }
    if(c.alive && !c.go.parent)scene.add(c.go);
  });
  if(travel&&partyCommand==='hold')partyHold=P.go.position.toArray();
}
function setPartyCommand(command) {
  if(!['assist','follow','hold','retreat'].includes(command))return;
  partyCommand=command; partyHold=command==='hold'?P.go.position.toArray():null;
  partyMembers.forEach(function(i) { companions[i].target=null; companions[i]._think=0; });
  addLog('Party: '+command+'.'); updatePartyUI(); markSaveDirty();
}
function evadePoint(c) {
  var threatening=hazards.filter(h=>!h.cancelled && h.owner.alive && hazardContains(h,c.go.position,0.6));
  if(!threatening.length)return null;
  var best=null,score=Infinity;
  for(var radius of [2,4,6,8])for(var i=0;i<16;i++) {
    var p=c.go.position.clone().add(new THREE.Vector3(Math.cos(i*Math.PI/8)*radius,0,Math.sin(i*Math.PI/8)*radius));
    if(!validWalkPoint(p)||!hasLineOfSight(c.go.position,p))continue;
    var danger=hazards.filter(h=>!h.cancelled&&hazardContains(h,p,0.8)).length;
    var value=danger*100+radius+(partyMembers.includes(companions.indexOf(c))?planarDistance(p,P.go.position)*0.08:0);
    if(value<score) { best=p; score=value; }
  }
  return best;
}
function decideCompanion(c) {
  var member=partyMembers.includes(companions.indexOf(c)), allies=alliesOf(c), pos=c.go.position;
  if(c.map==='town'&&(!member||(partyCommand==='assist'&&(c._townRestockUntil||0)<=gameTime&&!c.target&&(c._combatUntil||0)<gameTime)))return; // Town service visits own movement.
  c.destination=null;
  if(c.cls==='assassin'&&c._stealthUntil>gameTime&&c._escapeUntil>gameTime){c.destination=c._escapePoint||formationPoint(c);c.intent='Escaping under cover';return;}
  var escape=evadePoint(c);
  if(escape) {
    c.intent='Evading a telegraph'; c.destination=escape;c._channel=null;
    if(c._casting && c._casting.aimPoint)return;
    c._casting=null;
    var blink=c.skills.find(s=>s.type==='dash'&&s.dmgMult===0);
    if(blink&&c.mana>blink.mana*2)actorCastSkill(c,blink,null,escape);
    return;
  }
  if(c.hp/c.mhp<0.6)useActorPotion(c,'hp'); if(c.mana/c.mmana<0.3)useActorPotion(c,'mp');
  var resurrection=c.skills.find(s=>s.revive),fallen=resurrection&&partyActors(c).filter(a=>a!==c&&!actorAlive(a)&&(_healingReservations.get(a)||0)<=gameTime&&skillReady(c,resurrection,a))[0];
  if(fallen&&actorCastSkill(c,resurrection,fallen)) { _healingReservations.set(fallen,gameTime+2); c.destination=null;c.intent='Reviving '+(fallen===P?'you':fallen.name);return; }
  if(c.ultimateSkill?.friendlyUltimate&&allies.filter(a=>a.hp/a.mhp<.45).length>=2&&actorCastSkill(c,c.ultimateSkill,null)) { c.intent='Protecting the party';return; }
  if(member && (partyCommand==='retreat'||P.dead)) { c.target=null; c.intent='Regrouping'; c.destination=P.dead?new THREE.Vector3().fromArray(MAPS[P.map].spawn||[0,0,-15]):formationPoint(c); return; }
  if(member && ((partyCommand!=='hold' && actorDistance(c,P)>12+3*(1-c.personality.loyalty)) || (partyCommand==='follow'&&actorDistance(c,P)>5))) { c.target=null; c.intent='Following you'; c.destination=formationPoint(c); return; }
  var expeditionLeader=!member&&expeditionMembers(c).find(a=>a.alive);
  if(expeditionLeader&&expeditionLeader!==c&&actorDistance(c,expeditionLeader)>12){c.target=null;c.destination=expeditionFormation(c,expeditionLeader);c.intent='Regrouping with expedition';return;}
  if(!member&&c.map==='warfront'&&!c.target&&(c.hp<c.mhp*.3||c.hpPotions<2||c.mpPotions<2)&&c.gold>50){c.destination=new THREE.Vector3().fromArray(MAPS.warfront.npcs.find(n=>n.t==='potion').p);c.intent='Restocking at the citadel';return;}
  if(!member&&c.map==='warfront'&&(c.nationalPoints||0)>=2200&&!c.target&&(c._combatUntil||0)<gameTime){var offer=nationalOffers(c).find(o=>o.level<=c.lv&&(c.nationalPoints||0)>=o.cost&&(aiGearChoice(c,o.item)?.gain||0)>.012);if(offer){c.destination=new THREE.Vector3().fromArray(MAPS.warfront.npcs.find(n=>n.t==='national').p);c.intent='Visiting the national exchange';return;}}
  var anchor=member?(partyCommand==='hold'?new THREE.Vector3().fromArray(partyHold||P.go.position.toArray()):P.go.position):pos;
  var visible=mobs.filter(m=>m.alive&&!m._isDummy&&warDamageAllowed(c,m)&&actorDistance(c,m)<22&&planarDistance(m.go.position,anchor)<(member?22:26)&&hasLineOfSight(pos,m.go.position));
  var target=member&&targetMob&&visible.includes(targetMob)&&partyCommand==='assist'?targetMob:null;
  if(!target&&c.target&&visible.includes(c.target))target=c.target;
  if(!member&&!target){var assist=allies.find(a=>a!==c&&a.target&&visible.includes(a.target));if(assist)target=assist.target;}
  if(!target) {
    var priority=function(m) { var danger=m.targetActor&&allies.includes(m.targetActor)?-12:0; var losses=c._memory.mobDeaths[m.def.species]||0; return actorDistance(c,m)+losses*3+danger+(m._isBoss&&!member?40:0); };
    visible.sort((a,b)=>priority(a)-priority(b));
    target=visible.find(m=>member?allies.includes(m.targetActor):m.def.level<=actorCombatLevel(c)+3&&!m._isBoss)||null;
    if(!member&&!target)target=visible.find(m=>m.def.level<=actorCombatLevel(c)+1&&!m._isBoss)||null;
  }
  c.target=target;
  if(c.cls==='assassin'&&target&&!(c._stealthUntil>gameTime)&&(c.hp/c.mhp<.55||(c.cooldowns[5]||c.cooldowns[3]||c.cooldowns[0]||0)>2)){
    var vanish=c.skills.find(s=>s.type==='stealth'),away=pos.clone().sub(target.go.position);away.y=0;if(away.length()<.1)away.set(-1,0,0);
    if(vanish&&actorCastSkill(c,vanish,c)){c._escapeUntil=gameTime+3.5;c._escapePoint=safeWorldPoint(pos.clone().addScaledVector(away.normalize(),9),c,1);c.intent='Vanishing to recover';return;}
  }
  if(target && c.hp/c.mhp<aiSafeHP(c,target.def.species) && !allies.some(a=>a!==c&&actorClassKey(a)==='priest'&&a.mana>30)) {
    c.intent='Falling back to recover'; c.destination=member?formationPoint(c):new THREE.Vector3().fromArray(c.spawn); companionSay(c,'I need a moment to recover.'); return;
  }
  if(target && isRangedActor(c) && actorDistance(c,target)<4 && !target._frozen &&
      !(c.cls==='priest'&&allies.some(a=>a.hp/a.mhp<0.5))) {
    var away=pos.clone().sub(target.go.position); away.y=0; if(away.length()<0.1)away.set(c.personality.flank,0,0);
    c.destination=pos.clone().add(away.normalize().multiplyScalar(4)); c.intent='Kiting away from melee';
    var blink=c.skills.find(s=>s.type==='dash'&&s.dmgMult===0);
    if(blink&&c.mana>blink.mana*2)actorCastSkill(c,blink,null,c.destination); else actorBasicAttack(c,target);
    return;
  }
  if(c.cls==='assassin'&&c._stealthUntil>gameTime&&c._escapeUntil>gameTime){c.destination=member?formationPoint(c):c.go.position.clone().add(new THREE.Vector3(c.map==='warfront'?-6:c.personality.flank*6,0,3));c.intent='Escaping under cover';return;}
  var actions=[];
  var skills=c.skills.concat(c.ultimateSkill?[c.ultimateSkill]:[],c.cls==='priest'?c.cd.skills.filter(s=>s.partyBuff&&s.lvlReq<=actorCombatLevel(c)):[]);
  skills.forEach(function(s) {
    if(s.partyBuff){if(allies.some(a=>!(a.buffs||[]).some(b=>b.group===s.buffGroup&&b.timer>45))&&skillReady(c,s,c))actions.push({skill:s,target:c,score:22});return;}
    if(s.type==='stealth'){if(target&&!(c._stealthUntil>gameTime)&&skillReady(c,s,c))actions.push({skill:s,target:c,score:5});return;}
    if(s.dmgMult<0) {
      var injured=allies.filter(a=>a.hp/a.mhp<0.85&&actorDistance(c,a)<=12&&((_healingReservations.get(a)||0)<=gameTime));
      injured.sort((a,b)=>(a.hp/a.mhp)-(b.hp/b.mhp)); var ally=injured[0];
      if(ally&&skillReady(c,s,ally)) {
        var recipients=healingRecipients(c,s,ally);
        var effective=recipients.reduce((sum,a,i)=>sum+Math.min(a.mhp-a.hp,c.atk*Math.abs(s.dmgMult)*(s.healChain?Math.pow(s.chainFalloff,i):1)),0);
        if(effective<c.atk*.4&&ally.hp/ally.mhp>.5)return;
        actions.push({skill:s,target:ally,score:55+(1-ally.hp/ally.mhp)*100+effective/Math.max(1,c.atk)*12-s.mana*0.3,heal:true,recipients:recipients});
      }
    } else if(!s.revive&&target && skillReady(c,s,s.allyTarget?c:target)) {
      var score=10+s.dmgMult*5-s.mana/Math.max(20,c.mana)*10;
      if(s.type==='buff')score=(c.buffs||[]).some(b=>b.source===s.name||s.buffGroup&&b.group===s.buffGroup)?-1:35;
      if(s.type==='stealth')score=c._stealthUntil>gameTime?-1:30;
      if(s.type==='dash')score=!isRangedActor(c)&&actorDistance(c,target)>5&&!hazards.some(h=>hazardContains(h,target.go.position,1))?22:-1;
      if(s.shadowStep)score=combatDistance(c,target)>3||new THREE.Vector3(Math.sin(target.go.rotation.y),0,Math.cos(target.go.rotation.y)).dot(pos.clone().sub(target.go.position))>0?28:-1;
      if(s.type==='aoe'||s.type==='nova'||s.ultimate&&!s.singleTarget) { var center=skillCenter(c,s,target),count=visible.filter(m=>planarDistance(center,m.go.position)-monsterReach(m)<s.range).length; score+=count*5; if(s.ultimate&&count<3&&!target._isBoss&&target.hp/target.mhp>.3)score=-1; }
      if(s.status && (target._status||[]).some(e=>e.type===s.status))score-=15;
      if(c.cls==='warrior'&&s.id===0 && target._castUntil>gameTime && (_interruptReservations.get(target)||0)<=gameTime)score=160;
      if(c.cls==='warrior'&&s.id===1)score=visible.some(m=>m.targetActor&&m.targetActor!==c&&allies.includes(m.targetActor))?90:-1;
      if(c.cls==='priest'&&c.mana<Math.max(30,c.mmana*0.25)&&s.dmgMult>0)score=-1;
      if(score>0)actions.push({skill:s,target:s.allyTarget?c:target,score:score});
    }
  });
  actions.sort((a,b)=>b.score-a.score);
  if(target&&c.map==='warfront'&&isRangedActor(c)&&!(actions[0]?.heal&&actions[0].target.hp/actions[0].target.mhp<.4)){
    var lane=warRangedPosition(c,target,c.cls==='archer'?12:c.cls==='priest'?11.5:10.5);
    if(lane){c.destination=lane;c.intent='Spreading the firing line';return;}
  }
  if(actions[0]&&actorCastSkill(c,actions[0].skill,actions[0].target)) {
    var action=actions[0];if(action.escape)c._escapeUntil=gameTime+3.5;c.intent=action.heal?'Healing '+(action.target===P?'you':action.target.name):'Using '+action.skill.name;
    if(action.heal) { action.recipients.forEach(a=>_healingReservations.set(a,gameTime+(action.skill.windup||.8)+.3)); companionSay(c,'Healing '+(action.target===P?'you':action.target.name)+'.'); }
    if(c.cls==='warrior'&&action.skill.id===0)_interruptReservations.set(target,gameTime+1);
    return;
  }
  if(target) {
    var dist=combatDistance(c,target), ranged=isRangedActor(c), preferred=ranged?10.5:3.2;
    if(ranged&&dist<5.5) { var away=pos.clone().sub(target.go.position); away.y=0; if(away.length()<0.1)away.set(1,0,0); c.destination=pos.clone().add(away.normalize().multiplyScalar(3)); c.intent='Keeping distance'; }
    else if(dist>preferred+0.8) { c.destination=target.go.position.clone(); c.intent='Taking position'; }
    else { c.intent='Assisting '+target.def.species; actorBasicAttack(c,target); }
    // Assassin circles toward a flank instead of stacking on the tank.
    if(!ranged&&c.cls==='assassin'&&dist<4) { var angle=target.go.rotation.y+Math.PI+c.personality.flank*0.45; c.destination=target.go.position.clone().add(new THREE.Vector3(Math.sin(angle)*(1.8+monsterReach(target)),0,Math.cos(angle)*(1.8+monsterReach(target)))); }
    return;
  }
  if(member) { c.destination=formationPoint(c,anchor); c.intent=partyCommand==='hold'?'Holding position':'Following you'; }
  else {
    var leader=expeditionMembers(c).find(a=>a.alive);
    if(leader&&leader!==c){c.destination=expeditionFormation(c,leader);c.intent='Following '+leader.name+' — '+c.expedition;return;}
    if(c.map==='warfront'){c.destination=warPatrolPoint(c);c.intent='Patrolling the frontier';return;}
    var slots=MAPS[c.map].slots||[];
    if(!c.contract || c.contract.until<gameTime) { var available=slots.filter(sl=>sl.mobs.some(n=>{var d=MAPS[c.map].mobs.find(d=>d.n===n);return d&&monsterLevel(d,c.map)<=c.lv+2;})); var slot=available[Math.floor(Math.random()*available.length)]; if(slot)c.contract={pos:slot.p,until:gameTime+45}; }
    if(c.contract)c.destination=new THREE.Vector3().fromArray(c.contract.pos);
    c.intent='Hunting a local contract';
  }
}
function tickCompanions(dt) {
  companions.forEach(function(c) {
    tickActorState(c,dt);
    if(!c.alive) {
      if(gameTime>=(c.respawnAt||Infinity)) { c.alive=true; c.hp=c.mhp; c.mana=c.mmana*0.5; c.go.scale.setScalar(c.go.userData.actorScale||1); c.go.rotation.x=0; if(partyMembers.includes(companions.indexOf(c))) { c.map=P.map; c.go.position.copy(formationPoint(c)); } else if(c.map==='warfront'){c.go.position.fromArray(MAPS.warfront.spawn);c._combatUntil=0;}else returnCompanionToTown(c); c.goal='resupply'; c.target=null; }
      else return;
    }
    tickCompanionEconomy(c,dt);
    if(c.map==='warfront')tickHumanWarServices(c,dt);
    var member=partyMembers.includes(companions.indexOf(c));
    if(!member&&c.map!=='town'&&c.map!=='warfront') {
      c.huntTime=(c.huntTime||0)+dt;
      if(c.huntTime>120+companions.indexOf(c)%5*18 && !c.target && (c._combatUntil||0)<gameTime)returnCompanionToTown(c);
    }
    tickTownRoutine(c,dt);
    if(c.map!==P.map) {
      if(c.go.parent)scene.remove(c.go); c.go.userData.barTxt.style.display='none';
      if(!member&&c.map==='town'&&c.destination) {
        // Unloaded town has no active collision scene. Advance only along its
        // known plaza route, never against the player's current map obstacles.
        var offset=c.destination.clone().sub(c.go.position); offset.y=0;
        c.go.position.addScaledVector(offset.normalize(),Math.min(planarDistance(c.go.position,c.destination),c.spd*dt));
      } else if(!member) { c.target=null; simulateAIHunt(c,dt); }
      return;
    }
    if(!c.go.parent)scene.add(c.go);
    c._think-=dt;
    if(c._think<=0) { c._think=c.personality.reaction*(1-Math.min(0.15,(c.relationship||0)*0.0015)); decideCompanion(c); }
    if(c.destination && !c._casting && !c._channel) {
      var delta=c.destination.clone().sub(c.go.position); delta.y=0;
      // Keep personal space without a second movement step or extra speed.
      companions.forEach(function(other) { if(other===c||!other.alive||other.map!==c.map)return; var d=actorDistance(c,other); if(d>0.01&&d<1.2)delta.add(c.go.position.clone().sub(other.go.position).multiplyScalar((1.2-d)*1.6/d)); });
      if(delta.length()>0.6) {
        var before=c.go.position.clone(); moveActor(c,c.go.position.clone().add(delta),dt,c.spd);
        c._stuck=planarDistance(before,c.go.position)<0.005?(c._stuck||0)+dt:0;
        if(c._stuck>2) { c.destination=c.go.position.clone().add(new THREE.Vector3(c.personality.flank*3,0,3)); c._stuck=0; c._think=1; }
      }
    }
    updateActorLabel(c,false);
  });
}
// Independent expeditions are managed in expeditions.js; player membership remains explicit.
function aiDmgMob(c,m,damage) { dmgMob(m,damage,'none',{source:c,proc:true}); }
function aiKillMob(c,m) { killMob(m,c); }
function shareXP(amount,pos) { partyMembers.forEach(function(i) { var c=companions[i]; if(c&&actorAlive(c)&&c.map===P.map&&planarDistance(c.go.position,pos)<24)grantXP(c,amount); }); }
function aiDied(c,source) {
  if(!c.alive)return;
  addWarKill(source,c);
  c.alive=false; c.hp=0; c._casting=null;c._channel=null;endActorStealth(c); c.target=null; c.destination=null;
  aiLearn(c,'death',{mobName:c._memory.lastMobHit}); if(c.map!=='warfront')c.exp=Math.max(0,c.exp-Math.floor(xpRequired(c.lv)*0.03));
  c.respawnAt=gameTime+12; c.intent='Recovering (12s)'; c.buffs=[]; c.debuffs=[];
  c._frozen=false; c._stunned=false; c._stealthUntil=0; companionRecalc(c);
  if(c.go.parent)scene.remove(c.go); c.go.userData.barTxt.style.display='none';
  companionSay(c,'I fell. I will regroup shortly.'); markSaveDirty();
}

function mkCompanion(cd,opts) {
  var g = buildHero(cd, opts||{});
  var fill=attachActorHealthBar(g,1.2,2.6,0x71c6c6);
  var txt = document.createElement('div');
  txt.style.cssText = 'position:fixed;z-index:11;pointer-events:none;background:rgba(9,22,29,.72);color:#c7e7e5;font-size:10px;padding:2px 5px;border-radius:3px;white-space:nowrap;transform:translate(-50%,-100%)';
  document.body.appendChild(txt);
  Object.assign(g.userData,{ bar: fill, barTxt: txt });
  return g;
}

// ── Party UI ──
function toggleParty(idx) {
  if(!companions[idx])return;
  var pi = partyMembers.indexOf(idx);
  if (pi >= 0) {
    partyMembers.splice(pi, 1);
    companions[idx].goal=companions[idx].map==='town'?'resupply':'hunt'; companions[idx].destination=null; companions[idx].target=null; companions[idx]._think=0;
    addLog(companions[idx].name + ' left the party.');
  } else {
    if(partyMembers.length>=GAME_RULES.partySize-1) { addLog('Party is full: '+GAME_RULES.partySize+' members including you.'); return; }
    if(companions[idx].map!==P.map && P.map!=='town') { addLog('Meet this adventurer or recruit from town.'); return; }
    companions[idx].expedition=null;
    partyMembers.push(idx); companions[idx].goal='party'; companions[idx].relationship+=1; rallyParty(true);
    addLog(companions[idx].name + ' joined your party! 🤝');
  }
  updatePartyUI(); markSaveDirty();
}

function updatePartyUI() {
  companions.forEach(function(c) { if(c.go.userData.barTxt)c.go.userData.barTxt.style.color=partyMembers.includes(companions.indexOf(c))?'#ffe16a':'#c7e7e5'; });
  var el = document.getElementById('party-panel');
  if (!el) return;
  var scroll=el.scrollTop;
  el.innerHTML = '';
  if (partyMembers.length === 0) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.innerHTML = '<div style="color:#ffe16a;font-size:10px;font-weight:bold;margin-bottom:3px">🤝 Party (' + (partyMembers.length+1) + '/'+GAME_RULES.partySize+')</div>';
  var controls=document.createElement('div'); controls.className='party-controls'; el.appendChild(controls);
  ['assist','follow','hold','retreat'].forEach(function(command) {
    var b=document.createElement('button'); b.textContent=command===partyCommand?'✓ '+command:command;
    b.onclick=function() { setPartyCommand(command); }; controls.appendChild(b);
  });

  // Player (self) row
  var pHpPct = Math.max(0, Math.floor(P.hp / P.mhp * 100));
  var pHpColor = pHpPct > 60 ? '#44ff44' : pHpPct > 30 ? '#ffaa00' : '#ff4444';
  var pr = document.createElement('div');
  pr.style.cssText = 'color:#8fd8c8;font-size:9px;margin-bottom:3px';
  pr.innerHTML = '<span style="font-size:11px">' + (PCLS ? PCLS.icon : '🧑') + '</span> Lv.' + P.lv + ' ' + (PCLS ? PCLS.name : 'You') + ' <span style="color:#8fd8c8">(You)</span>' +
    '<div style="background:rgba(255,255,255,0.1);border-radius:3px;height:5px;margin-top:2px;overflow:hidden">' +
    '<div style="width:' + pHpPct + '%;height:100%;background:' + pHpColor + ';border-radius:3px"></div></div>' +
    '<span style="font-size:7px;color:' + pHpColor + '">❤️' + Math.ceil(P.hp) + '/' + P.mhp + '</span>';
  el.appendChild(pr);

  // AI members
  for (var i = 0; i < partyMembers.length; i++) {
    var c = companions[partyMembers[i]];
    if (!c) continue;
    var hpPct = Math.max(0, Math.floor(c.hp / c.mhp * 100));
    var hpColor = hpPct > 60 ? '#44ff44' : hpPct > 30 ? '#ffaa00' : '#ff4444';
    var d = document.createElement('div');
    d.className='party-member'; d.style.cssText = 'color:#ffe16a;font-size:9px;margin-bottom:3px';
    d.innerHTML = '<span style="font-size:11px">' + c.cd.icon + '</span> Lv.' + actorCombatLevel(c) + ' ' + c.name +
      '<div style="background:rgba(255,255,255,0.1);border-radius:3px;height:5px;margin-top:2px;overflow:hidden">' +
      '<div style="width:' + hpPct + '%;height:100%;background:' + hpColor + ';border-radius:3px"></div></div>' +
      '<span style="font-size:7px;color:' + hpColor + '">❤️' + Math.ceil(c.hp) + '/' + c.mhp + '</span>';
    el.appendChild(d);
  }
  var db = document.createElement('button');
  db.textContent = 'Disband';
  db.style.cssText = 'margin-top:4px;padding:2px 8px;font-size:8px;background:rgba(200,50,50,0.4);color:#f88;border:1px solid #c0392b;border-radius:4px;cursor:pointer;width:100%';
  db.addEventListener('click', function() { partyMembers.forEach(function(i) { var c=companions[i]; c.goal=c.map==='town'?'resupply':'hunt'; c.target=null; c.destination=null; c._think=0; }); partyMembers = []; updatePartyUI(); markSaveDirty(); addLog('Party disbanded.'); });
  el.appendChild(db);
  el.scrollTop=scroll;
}

// ── Show AI interaction window ──
function showAIWindow(idx) {
  var c = companions[idx];
  if (!c) return;
  var npcWin = $('npc-window'), title = $('npc-title'),
      desc = $('npc-desc'), actions = $('npc-actions');
  npcWin.dataset.service='adventurer';actions.scrollTop=0;
  title.textContent = c.cd.icon + ' ' + c.name;
  $('npc-gold').textContent = 'Lv.' + c.lv + ' ' + c.cd.name + ' | ATK:' + Math.floor(c.atk) + ' DEF:' + Math.floor(c.def);
  desc.textContent=c.intent+' · '+(MAPS[c.map]?MAPS[c.map].name:c.map)+' · Trust '+Math.floor(c.relationship||0)+'/100 · '+(c.personality.caution>0.4?'Cautious':'Bold');
  actions.innerHTML = '';
  var details=document.createElement('div'); details.style.cssText='font-size:11px;white-space:pre-line;color:#d7d0b5';
  details.textContent=c.gold+' coins · '+c.hpPotions+' HP / '+c.mpPotions+' MP potions\n'+(c.economyHistory||[]).slice(-4).join('\n'); actions.appendChild(details);

  var addBtn = function(txt, fn, keepOpen) {
    var b = document.createElement('button');
    b.textContent = txt;
    b.addEventListener('click', function() { fn(); if (!keepOpen) npcWin.style.display = 'none'; });
    actions.appendChild(b);
  };

  if (partyMembers.indexOf(idx) >= 0) {
    addBtn('❌ Remove from Party', function() { toggleParty(idx); }, true);
  } else {
    addBtn('🤝 Invite to Party', function() { toggleParty(idx); }, true);
  }
  addBtn('Inspect stats & equipment',function(){showCompanionEquipment(idx);},true);
  addBtn('🎁 Give Item', function() { showGiveItemMenu(idx); }, true);
  npcWin.style.display = 'block';
}

// ── Give an item to a companion ──
function showGiveItemMenu(idx) {
  var c = companions[idx];
  if (!c) return;
  var npcWin = $('npc-window'), actions = $('npc-actions');
  actions.innerHTML = '<div style="color:#f0c040;font-size:11px;margin-bottom:6px">Give something to ' + c.name + '</div>';

  var addBtn = function(txt, fn) {
    var b = document.createElement('button');
    b.textContent = txt;
    b.addEventListener('click', function() { fn(); });
    actions.appendChild(b);
  };

  // Gold
  addBtn('💰 Give 25 gold', function() {
    if (gold >= 25) { gold -= 25; c.gold += 25; addLog('Gave 25g to ' + c.name + '.'); updInv(); updateHUD(); markSaveDirty(); }
    else addLog('Not enough gold!');
  });
  // Potions
  if (hpPotions > 0) addBtn('🧪 Give 1 HP potion', function() {
    if(!giveCompanionPotion(c,'hp'))return;
    addLog('Gave 1 HP potion to ' + c.name + '.'); updateHUD(); markSaveDirty();
  });
  if (mpPotions > 0) addBtn('💧 Give 1 MP potion', function() {
    if(!giveCompanionPotion(c,'mp'))return;
    addLog('Gave 1 MP potion to ' + c.name + '.'); updateHUD(); markSaveDirty();
  });

  // Gear from player inventory
  var gearTypes = ['weapon','shield','helmet','gauntlet','pauldron','boots','gloves','ring','earring','pendant','belt','acc','armor'];
  var anyGear = false;
  for (var i = 0; i < 24; i++) {
    var it = inv[i];
    if (!it || !gearTypes.includes(it.t)) continue;
    if (it.cls !== 'all' && it.cls !== c.cls) continue;
    if (it.reqLv && c.lv < it.reqLv) continue;
    if (it.reqStat && (c[it.reqStat] || 0) < it.reqVal) continue;
    anyGear = true;
    (function(item, slot) {
      addBtn(item.icon + ' ' + item.n + (item.upg ? ' +' + item.upg : ''), function() {
        companionEquipItem(idx, slot, item);
      });
    })(it, i);
  }
  if (!anyGear) addBtn('(No compatible gear)', function() {});

  addBtn('← Back', function() { showAIWindow(idx); });
  npcWin.style.display = 'block';
}

function companionEquipItem(idx, invIdx, it) {
  var c = companions[idx];
  if (!c || inv[invIdx]!==it || it.locked) return;
  var slot=bestSlotFor(c,it);
  if(!canEquip(c,it,slot)) { addLog('Companion does not meet the item requirements.'); return; }

  var old = c.equip[slot] || null;
  c.equip[slot] = { ...it, upg: it.upg || 0 };
  inv[invIdx] = old;
  companionRecalc(c);
  c.hp = Math.min(c.hp, c.mhp);
  c.mana = Math.min(c.mana, c.mmana);
  applyGearVisuals(c.go, c.equip, c.cd.color);
  addLog(c.name + ' equipped ' + it.icon + ' ' + it.n + '.');
  updInv(); updateHUD(); markSaveDirty();
  showGiveItemMenu(idx);
}

function giveCompanionPotion(c,type) {
  var id=Object.keys(potionBag).find(id=>potionBag[id]>0&&ITEM_BY_ID[id]&&ITEM_BY_ID[id].t===type+'_potion');
  if(!id)return false; potionBag[id]--; addPotion(c,ITEM_BY_ID[id],1); syncPotionCounts(P); c.relationship=Math.min(100,c.relationship+1); return true;
}

function showCompanionEquipment(idx) {
  var c=companions[idx];if(!c)return;
  var root=$('npc-actions');root.innerHTML='';root.scrollTop=0;
  var budget=companionStatBudget(c),summary=document.createElement('p');summary.className='ai-stat-budget';
  summary.textContent='Level '+c.lv+' · '+budget.spent+' / '+budget.earned+' level-up points allocated · '+budget.unspent+' unspent';root.appendChild(summary);
  var stats=document.createElement('div');stats.className='ai-stat-grid';root.appendChild(stats);
  ['str','dex','int','hpStat'].forEach(function(key) {
    var cell=document.createElement('div');var value=c.effectiveStats?.[key]||c[key];
    cell.textContent=(key==='hpStat'?'HEALTH':key.toUpperCase())+' '+Math.round(value)+' · base '+c.cd[key]+' + allocated '+(c[key]-c.cd[key])+' + gear '+Math.round(value-c[key]);stats.appendChild(cell);
  });
  var note=document.createElement('p');note.textContent='Equipped now · '+Math.round(c.atk)+' ATK · '+Math.round(c.def)+' DEF · '+Math.round(c.mhp)+' HP · '+Math.round(c.mmana)+' mana';root.appendChild(note);
  var preference=document.createElement('p');preference.className='ai-gear-preference';preference.textContent='Equipment preference: '+AI_GEAR_LABELS[aiGearPreference(c)]+'. Compares full character stats, including attack speed, critical hits, armor and class passives.';root.appendChild(preference);
  if(usesWarCombatProfile(c)){var scaling=document.createElement('p');scaling.textContent='Battlefield level '+actorCombatLevel(c)+' · same combat profile as an orc of this class. Your solo hero advantage targets 1.75×. Earned level '+c.lv+' and owned equipment are preserved outside PvP.';root.appendChild(scaling);}
  var gear=document.createElement('div');gear.className='ai-gear-grid';root.appendChild(gear);
  Object.entries(c.equip).forEach(function([slot,it]) {
    var row=document.createElement('div');row.className='ai-gear-slot';
    if(it)row.innerHTML=itemIconHTML(it,40);
    var text=document.createElement('span');text.textContent=EQUIPMENT_LABELS[slot]+' · '+(it?it.n+' +'+(it.upg||0)+' · '+TIERS[it.tier].n:'Empty');row.appendChild(text);gear.appendChild(row);
  });
  var note=document.createElement('p');note.textContent='Bag: '+c.stash.length+' items · Upgrade scrolls: '+c.scrolls+'. Better eligible gear is equipped between fights; supplies and trading happen at town services.';root.appendChild(note);
  var back=document.createElement('button');back.textContent='Back to '+c.name;back.onclick=()=>showAIWindow(idx);root.appendChild(back);
}
