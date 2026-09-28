// Faction rules are checked at movement and damage resolution, including delayed hits.
const WAR_DAMAGE=.75, WAR_BASE_RADIUS=19, WAR_REWARD=20,WAR_BASE_X=140,WAR_ORC_COUNT=24;
const WAR_HEALING=.60,WAR_POTION_FRACTION=.15,WAR_POTION_COOLDOWN=12;
const WAR_HERO_ADVANTAGE=1.75;
var _warBalance=null,_warBalanceRevision=0;
function resetWarBalance(){_warBalance=null;_warBalanceRevision++;}
function warCombatMetrics(a) {
  var dps=a.atk*(isRangedActor(a)?.85:1)*a.atkSpeed/.85*(1+a.critChance*(a.critMult-1));
  var mitigation=armorMultiplier(a.def)*(1+(a.dmgTaken||0))*(1-(a.gearGuard||0));
  return {dps:dps,ehp:a.mhp/mitigation,mitigation:mitigation,power:Math.sqrt(dps*a.mhp/mitigation)};
}
function warCombatProfile(cls) {
  if(!_warBalance) {
    // Ignore temporary hero buffs when setting the encounter baseline. Gear
    // and allocated stats remain real, and only recalculation invalidates it.
    var hero={cls:window.selectedClass,cd:PCLS,lv:P.lv,str:P.str,dex:P.dex,int:P.int,hpStat:P.hpStat,equip:equip,buffs:[]};
    deriveActorStats(hero);_warBalance={hero:hero,metrics:warCombatMetrics(hero),profiles:{}};
  }
  if(_warBalance.profiles[cls])return _warBalance.profiles[cls];
  var hero=_warBalance.hero,baseline=_warBalance.metrics,a=buildWarLoadout(cls,Math.max(20,P.lv));
  // Tanks trade a little damage for health; damage classes trade the reverse.
  // Both ratings still keep the hero between 1.5x and 2x ahead in every class.
  var role={warrior:.90,assassin:1.10,archer:1.06,mage:1.06,priest:.94}[cls];
  a.def=Math.min(a.def,hero.def);a.gearGuard=Math.min(a.gearGuard,hero.gearGuard);
  a.dmgTaken=Math.max(a.dmgTaken,hero.dmgTaken);
  // Stacked legendary resistances must not erase an enchanted weapon's
  // damage or let an AI priest heal indefinitely through incoming attacks.
  for(var key of Object.keys(a.resistances))a.resistances[key]=Math.min(25,a.resistances[key],hero.resistances[key]||0);
  a.skillPower=Math.min(a.skillPower,hero.skillPower);a.healPower=Math.min(a.healPower,hero.healPower);
  var rating=warCombatMetrics(a);
  a.atk*=baseline.dps/WAR_HERO_ADVANTAGE*role/rating.dps;
  a.mhp=Math.max(1,Math.round(baseline.ehp/WAR_HERO_ADVANTAGE/role*rating.mitigation));
  a.hp=a.mhp;a.mana=a.mmana;
  _warBalance.profiles[cls]=a;return a;
}
function usesWarCombatProfile(a) {
  return P.map==='warfront'&&(!!a._warProfileClass||(a!==P&&a.map==='warfront'&&companions.includes(a)));
}
function deriveWarCombatStats(a) {
  var profile=warCombatProfile(a._warProfileClass||a.cls),oldHP=a.hp,oldMana=a.mana;
  for(var key of ['atk','def','mhp','mmana','spd','atkSpeed','atkRange','dmgTaken','procRate','critChance','critMult','gearGuard','healPower','skillPower','combatManaRegen'])a[key]=profile[key];
  a.resistances={...profile.resistances};a.effectiveStats={...profile.effectiveStats};a.statBreakdown={...profile.statBreakdown,frontier:true};
  var base={atk:a.atk,def:a.def,spd:a.spd,mhp:a.mhp,crit:1};
  (a.buffs||[]).forEach(b=>{if((b.timer??b.t??0)<=0)return;var key=b.stat==='crit'?'critChance':b.stat;if(base[b.stat]!==undefined)a[key]+=(b.pct!==undefined?base[b.stat]*b.pct:b.val||0);});
  a.critChance=Math.max(0,Math.min(.65,a.critChance));a.spd=Math.max(3,Math.min(11,a.spd));
  // Defensive/offensive blessings work, but cannot let either AI faction
  // overtake the solo hero's minimum 1.5x baseline combat advantage.
  var rating=warCombatMetrics(a),hero=_warBalance.metrics;
  a.atk*=Math.min(1,hero.dps/1.5/Math.max(1,rating.dps));
  a.mhp=Math.max(1,Math.round(Math.min(a.mhp,hero.ehp/1.5*rating.mitigation)));
  a.hp=clampNumber(oldHP,0,a.mhp,a.mhp);a.mana=clampNumber(oldMana,0,a.mmana,a.mmana);
  a._warSyncRevision=_warBalanceRevision;
}
function syncWarOrcStats(m,preserveFraction=false) {
  var hp=m.mhp?m.hp/m.mhp:1,mana=m.mmana?m.mana/m.mmana:1;
  deriveActorStats(m.warStats);var a=m.warStats;
  m.mhp=a.mhp;m.mmana=a.mmana;m.def.hp=a.mhp;m.def.atk=a.atk;m.def.def=a.def;m.def.spd=a.spd;m.def.level=Math.max(20,P.lv);
  m.hp=preserveFraction?Math.round(hp*m.mhp):Math.min(m.hp,m.mhp);m.mana=preserveFraction?Math.round(mana*m.mmana):Math.min(m.mana,m.mmana);
  m._warSyncRevision=_warBalanceRevision;
}
function syncWarCombatants() {
  for(var c of companions) {
    var active=P.map==='warfront'&&c.map==='warfront';
    if(active&&c._warSyncRevision===_warBalanceRevision||!active&&c._warSyncRevision===undefined)continue;
    var hp=c.mhp?c.hp/c.mhp:1,mana=c.mmana?c.mana/c.mmana:1;
    deriveActorStats(c);refreshCompanionSkills(c);
    c.hp=Math.round(hp*c.mhp);c.mana=Math.round(mana*c.mmana);
    if(!active)delete c._warSyncRevision;
  }
  if(P.map==='warfront')for(var m of mobs)if(m._warOrc&&m._warSyncRevision!==_warBalanceRevision)syncWarOrcStats(m,true);
}
function isWarActor(a){return P.map==='warfront'&&a?.map==='warfront'&&(a===P||companions.includes(a)||a._warOrc);}

function restoreCombatHealth(target,amount,kind,source) {
  if(!actorAlive(target)||amount<=0)return 0;
  var missing=target.mhp-target.hp;if(missing<=0)return 0;
  if(!isWarActor(target)){var restored=Math.min(missing,amount);target.hp+=restored;healVisual(target,restored);return restored;}
  var potion=kind==='potion',requested=Math.min(missing,potion?Math.min(amount,target.mhp*WAR_POTION_FRACTION):amount*WAR_HEALING);
  var aiBudget=null;
  if(!potion&&source&&source!==P&&isWarActor(source)) {
    aiBudget=target._warAIHealing;
    if(!aiBudget||gameTime>=aiBudget.until)aiBudget=target._warAIHealing={until:gameTime+3,used:0};
    requested=Math.min(requested,Math.max(0,target.mhp*.18-aiBudget.used));
  }
  var burst=target._warHealBurst;
  if(!burst||gameTime>=burst.until)burst=target._warHealBurst={until:gameTime+1,used:0};
  var instant=potion?0:Math.min(requested,Math.max(0,target.mhp*.12-burst.used));
  target.hp+=instant;burst.used+=instant;
  var queue=target._warRecovery||(target._warRecovery=[]),pending=queue.reduce((n,h)=>n+h.remaining,0);
  var later=Math.min(requested-instant,Math.max(0,target.mhp*.30-pending));
  if(later>0)queue.push({remaining:later,rate:later/(potion?4:2),life:4.2,kind:potion?'potion':'spell'});
  if(aiBudget)aiBudget.used+=instant+later;
  if(instant+later>0){healVisual(target,instant+later);target._lastRecovery={kind:potion?'potion':'spell',instant,overTime:later,at:gameTime};}
  return instant+later;
}
function tickWarRecovery(a,dt) {
  if(!isWarActor(a)||!actorAlive(a)){a._warRecovery=[];a._warHealBurst=null;a._warAIHealing=null;return;}
  var queue=a._warRecovery||[],desired=queue.reduce((n,h)=>n+Math.min(h.remaining,h.rate*Math.min(dt,h.life)),0);
  var scale=desired?Math.min(1,a.mhp*.10*dt/desired):0,restored=0;
  queue.forEach(h=>{var tick=Math.min(h.remaining,h.rate*Math.min(dt,h.life))*scale;h.remaining-=tick;h.life-=dt;restored+=tick;});
  a._warRecovery=queue.filter(h=>h.life>0&&h.remaining>.01);
  var actual=Math.min(a.mhp-a.hp,restored);a.hp+=actual;
  if(actual>0)healVisual(a,actual);
}
var warRespawns=[], warLevel=20;
const WAR_PLAYER_NAMES=['Darius','Seren','Kaelen','Lyra','Lucan','Elara','Riven','Mira','Thorne','Selene','Rowan','Althea','Caspian','Freya','Alden','Isolde','Kieran','Nessa','Ronan','Maeve','Cedric','Iris','Eamon','Talia'];
function updateAutobotAvailability() {
  var blocked=P.map==='warfront';
  if(blocked) {
    botActive=false;
    _botNavigation.target=null;_botNavigation.paths=[];_botNavigation.blocked.clear();
    $('bot-settings-popup').style.display='none';
  }
  var btn=$('bot-btn');btn.disabled=blocked;$('bot-settings-btn').disabled=blocked;
  btn.title=blocked?'Autobot is disabled in the PvP frontier':'Toggle autobot';
  btn.setAttribute('aria-label',btn.title);
  btn.textContent=blocked?'PvP':botActive?'⏸️':'🤖';
  btn.style.background=botActive?'rgba(100,200,100,0.4)':'rgba(200,150,50,0.3)';
}
function buildWarLoadout(cls,lv) {
  var cd=CLASSES[cls],a={cls:cls,cd:cd,lv:lv,str:cd.str,dex:cd.dex,int:cd.int,hpStat:cd.hpStat+(lv-1)*2,equip:Object.fromEntries(Object.keys(equip).map(k=>[k,null])),buffs:[]};
  a[cd.statScale]+=(lv-1)*3;
  var rank=lv<30?2:lv<50?3:4;
  for(var slot of Object.keys(a.equip)) {
    var item=ITEMS.filter(it=>!it.region&&it.tier!=='u'&&isAuctionGear(it)&&canEquip(a,it,slot)&&!(it.dmgTakenB>0)).sort((x,y)=>gearValue(a,y,slot)-gearValue(a,x,slot))[0];
    if(item)a.equip[slot]={...item,upg:isAccessory(item)?Math.min(2,Math.floor(rank/2)):rank};
  }
  deriveActorStats(a);return a;
}
function warFaction(a){return a==='human'||a===P||companions.includes(a)?'human':a==='orc'||a?._warOrc?'orc':'neutral';}
function warBaseAt(p){if(Math.hypot(p.x+WAR_BASE_X,p.z)<WAR_BASE_RADIUS)return 'human';if(Math.hypot(p.x-WAR_BASE_X,p.z)<WAR_BASE_RADIUS)return 'orc';return null;}
function factionCanOccupy(a,p){if(P.map!=='warfront')return true;var base=warBaseAt(p);return !base||base===warFaction(a);}
function warSegmentAllowed(a,from,to){if(P.map!=='warfront')return true;return [-WAR_BASE_X,WAR_BASE_X].every(x=>{var faction=x<0?'human':'orc';return warFaction(a)===faction||plDist(new THREE.Vector3(x,0,0),from,to)>=WAR_BASE_RADIUS;});}
function warDamageAllowed(source,target) {
  if(P.map!=='warfront')return true;
  if(!target?.go||warBaseAt(target.go.position))return false;
  if(source?.go&&warBaseAt(source.go.position))return false;
  return !source||warFaction(source)==='neutral'||warFaction(source)!==warFaction(target);
}
function safeWorldPoint(point,actor,radius) {
  var bound=(mapData?.size||90)/2-4-Math.min(3,radius||1),p=point.clone();p.y=.05;
  p.x=Math.max(-bound,Math.min(bound,p.x));p.z=Math.max(-bound,Math.min(bound,p.z));
  if(validWalkPoint(p,radius||1,actor))return p;
  for(var ring=1;ring<=12;ring++)for(var i=0;i<16;i++){
    var test=p.clone().add(new THREE.Vector3(Math.sin(i*Math.PI/8)*ring,0,Math.cos(i*Math.PI/8)*ring));
    if(Math.abs(test.x)<=bound&&Math.abs(test.z)<=bound&&validWalkPoint(test,radius||1,actor))return test;
  }
  return new THREE.Vector3(0,.05,0);
}
function restoreNationalClaims(data) {
  var out={};if(!data||typeof data!=='object')return out;
  for(var i=0;i<WAR_ORC_COUNT;i++){var key='orc-'+i,value=data[key];if(Number.isFinite(value)&&value>Date.now())out[key]=Math.min(value,Date.now()+300000);}
  return out;
}
function warPatrolPoint(c){
  var index=c._warOrc?c.warIndex:Math.max(0,companions.indexOf(c)),group=Math.floor((c._warOrc?index:c._frontierSquad??index)/4),side=c._warOrc?1:-1;
  var routes=group%6<3?[[side*16,-24],[0,-15],[-side*16,12],[0,24]]:[[side*160,65],[side*80,90],[0,90],[-side*100,85],[-side*165,60],[-side*177,0],[-side*165,-60],[-side*100,-90],[0,-90],[side*80,-90],[side*160,-65],[side*177,0]];
  c._warWaypoint=c._warWaypoint??(group%6<3?group%4:0);
  var p=routes[c._warWaypoint%routes.length],point=new THREE.Vector3(p[0]+(index%4-1.5)*2,0,p[1]);
  if(planarDistance(c.go.position,point)<5){c._warWaypoint=(c._warWaypoint+1)%routes.length;p=routes[c._warWaypoint];point.set(p[0]+(index%4-1.5)*2,0,p[1]);}
  return point;
}
function initializeWarfront() {
  resetWarBalance();
  warRespawns=[];
  var lv=Math.max(20,Math.min(70,P.lv));warLevel=lv;REGION_LEVELS.warfront=[lv,Math.min(70,lv+3)];
  for(var i=0;i<WAR_ORC_COUNT;i++){var m=spawnWarOrc(i),g=Math.floor(i/4),starts=[[20,0],[20,26],[75,-75],[-165,-65],[-165,65],[135,70]],start=starts[g];m.go.position.copy(safeWorldPoint(new THREE.Vector3(start[0]+i%4*2,.05,start[1]),m,1));}
  syncWarCombatants();
}
function spawnWarOrc(index) {
  if(P.map!=='warfront')return;
  var cls=['warrior','priest','archer','mage'][index%4],lv=Math.max(20,P.lv),a={...warCombatProfile(cls),buffs:[],_warProfileClass:cls};
  var names={warrior:'Orc Iron Vanguard',priest:'Orc Spiritbinder',archer:'Orc Blood Hunter',mage:'Orc Embercaller'},species=names[cls];
  var def={n:WAR_PLAYER_NAMES[index],species:species,faction:'orc',shape:'humanoid',level:lv,hp:a.mhp,atk:a.atk,def:a.def,spd:a.spd,role:cls==='warrior'?'melee':'caster',c:cls==='mage'?0x819556:0x697e48,exp:0,element:cls==='mage'?'fire':'none'};
  var go=mkCompanion(CLASSES[cls],{faction:'orc',variant:index});
  equipHeroArt(go,a.equip);go.userData.bar.material.color.setHex(0xdb786b);
  go.userData.barTxt.style.color='#ffd1b7';go.userData.defName=def.n;
  go.position.set(WAR_BASE_X-3,.05,(Math.floor(index/4)%3-1)*9+(index%4-1.5)*1.6);scene.add(go);
  var m={go:go,def:def,map:'warfront',cls:cls,cd:CLASSES[cls],hp:a.mhp,mhp:a.mhp,mana:a.mmana,mmana:a.mmana,_warOrc:true,warId:'orc-'+index,warIndex:index,warClass:cls,warStats:a,_slotIdx:-1,alive:true,spawn:go.position.clone(),at:.6+index*.04,skillCD:4+index%4,healCD:0,potions:5,manaPotions:3,respawnProtection:gameTime+4};
  go.userData.warClass=cls;m._warSyncRevision=_warBalanceRevision;mobs.push(m);return m;
}
// Pick a firing lane, then separate nearby allies without changing collision or teleporting.
function warRangedPosition(a,target,range) {
  if(!isWarActor(a)||!target||warFaction(target)===warFaction(a))return null;
  var pos=a.go.position,team=a._warOrc?mobs.filter(m=>m._warOrc):[P].concat(companions),index=a._warOrc?a.warIndex:companions.indexOf(a)+1;
  var separation=new THREE.Vector3(),crowded=false;
  team.forEach(other=>{
    if(other===a||!actorAlive(other)||other.map!=='warfront')return;
    var offset=pos.clone().sub(other.go.position);offset.y=0;var d=offset.length();
    if(d>=2.8)return;crowded=true;
    if(d<.05){var oi=other._warOrc?other.warIndex:companions.indexOf(other)+1;offset.set(index>oi?1:-1,0,(index%3-1)*.5);}
    separation.add(offset.normalize().multiplyScalar(2.8-d));
  });
  var d=combatDistance(a,target),point;
  if(d<5){var away=pos.clone().sub(target.go.position);away.y=0;if(away.length()<.01)away.x=a._warOrc?1:-1;point=pos.clone().addScaledVector(away.normalize(),3);}
  else if(crowded&&separation.length()>.05)point=pos.clone().add(separation.clampLength(1,3));
  else if(d>range+.3){
    var lane=(index%5-2)*.22,dir=new THREE.Vector3(a._warOrc?1:-1,0,0).applyAxisAngle(new THREE.Vector3(0,1,0),lane);
    point=target.go.position.clone().addScaledVector(dir,range-.7+monsterReach(target));
  }
  if(!point)return null;point.y=pos.y;
  if(validWalkPoint(point,.6,a)&&warSegmentAllowed(a,pos,point)&&hasLineOfSight(point,target.go.position))return point;
  // An obstacle must not leave a ranged fighter stuck at its preferred position.
  for(var angle of [.7,-.7,1.4,-1.4]){
    var alternate=pos.clone().add(point.clone().sub(pos).clampLength(0,3).applyAxisAngle(new THREE.Vector3(0,1,0),angle));
    if(validWalkPoint(alternate,.6,a)&&warSegmentAllowed(a,pos,alternate)&&hasLineOfSight(alternate,target.go.position))return alternate;
  }
  return null;
}
function castWarAction(m,name,delay,cast,resolve) {
  var token=m._warCastToken=(m._warCastToken||0)+1;
  m._castUntil=gameTime+delay;m._warAction=name;
  playAnim(m.go,cast?'cast':'attack',{dur:Math.max(.4,delay+.13),clr:0xaedaff});
  scheduleAction(delay,m,()=>{if(m._warCastToken===token&&!m._frozen&&!m._stunned)resolve();});
}
function resolveWarProjectile(p,target) {
  var a=p.source,s=p.skill;
  if(!actorAlive(a)||!actorAlive(target)||!warDamageAllowed(a,target)||!hasLineOfSight(a.go.position,target.go.position))return;
  damageActor(target,p.dmg,p.elem,a);
  if(s.warSlow&&actorAlive(target))applyActorBuff(target,{name:'Frostbite',buffGroup:'war-frost'},[{stat:'spd',pct:-.18,dur:2}]);
  var others=[P].concat(companions).filter(x=>x!==target&&actorAlive(x)&&x.map==='warfront'&&warDamageAllowed(a,x)&&hasLineOfSight(a.go.position,x.go.position));
  if(s.splash){effectRing(target.go.position,s.splash,s.clr,.45);others.filter(x=>actorDistance(x,target)<=s.splash&&hasLineOfSight(target.go.position,x.go.position)).slice(0,2).forEach(x=>damageActor(x,p.dmg*.45,p.elem,a));}
  if(s.chain){
    var previous=target,hits=[target];
    for(var i=1;i<s.chain;i++){
      var next=others.filter(x=>!hits.includes(x)&&actorDistance(previous,x)<5&&hasLineOfSight(previous.go.position,x.go.position)).sort((x,y)=>actorDistance(previous,x)-actorDistance(previous,y))[0];
      if(!next)break;lightningVisual(previous.go.position.clone().add(new THREE.Vector3(0,1,0)),next.go.position.clone().add(new THREE.Vector3(0,1,0)),s.clr);damageActor(next,p.dmg*Math.pow(.6,i),p.elem,a);hits.push(next);previous=next;
    }
  }
}
function tickWarOrc(m,dt,actors) {
  tickWarRecovery(m,dt);
  var expired=false;m.warStats.buffs=(m.warStats.buffs||[]).filter(b=>{b.t=b.timer=(b.timer||0)-dt;if(b.timer<=0)expired=true;return b.timer>0;});
  if(expired)syncWarOrcStats(m);
  m.at=Math.max(0,m.at-dt);m.skillCD=Math.max(0,m.skillCD-dt);m.healCD=Math.max(0,m.healCD-dt);
  m.mana=Math.min(m.mmana,m.mana+m.warStats.combatManaRegen*dt);
  if(m._frozen||m._stunned||m._castUntil>gameTime)return;
  var group=mobs.filter(x=>x.alive&&x._warOrc&&Math.floor(x.warIndex/4)===Math.floor(m.warIndex/4));
  if(m.hp/m.mhp<.35&&m.potions&&m.healCD<=0){restoreCombatHealth(m,m.mhp*WAR_POTION_FRACTION,'potion');m.potions--;m.healCD=WAR_POTION_COOLDOWN;}
  if(m.mana<m.mmana*.25&&m.manaPotions&&m.healCD<=0){m.mana=Math.min(m.mmana,m.mana+m.mmana*.4);m.manaPotions--;m.healCD=WAR_POTION_COOLDOWN;effectRing(m.go.position,1,0x759ded,.4);}
  if(m.warClass==='priest'&&m.skillCD<=0&&m.mana>=35){
    var patient=group.filter(x=>x.hp/x.mhp<.7&&actorDistance(x,m)<12&&hasLineOfSight(x.go.position,m.go.position)).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0];
    if(patient){
      m.mana-=35;m.skillCD=7;castVisual(m,{dmgMult:-1,clr:0x69cfff},1.15);priestCastVisual(m,{dmgMult:-1},1.15,()=>m._castUntil>gameTime);
      castWarAction(m,'Mending Prayer',1.15,true,()=>{if(actorAlive(patient)&&actorDistance(patient,m)<12&&hasLineOfSight(patient.go.position,m.go.position)){restoreCombatHealth(patient,m.def.atk*2.4*(m.warStats.healPower||1),'spell',m);skillBeam(m.go.position,patient.go.position,0x7fceff);}});return;
    }
  }
  var candidates=actors.filter(a=>!(a._stealthUntil>gameTime)&&warDamageAllowed(m,a)&&actorDistance(m,a)<32&&hasLineOfSight(m.go.position,a.go.position));
  if(m.warClass==='priest'&&!candidates.length&&(m._blessCD||0)<=gameTime){
    var blessing=CLASSES.priest.skills.find(s=>s.partyBuff&&s.lvlReq<=m.def.level&&m.mana>=s.mana&&group.some(x=>actorDistance(m,x)<=18&&!(x.warStats.buffs||[]).some(b=>b.group===s.buffGroup&&b.timer>45)));
    if(blessing){m.mana-=blessing.mana;m._blessCD=gameTime+3;castVisual(m,blessing,blessing.windup);priestCastVisual(m,blessing,blessing.windup,()=>m._castUntil>gameTime);castWarAction(m,blessing.name,blessing.windup,true,()=>group.filter(x=>actorAlive(x)&&actorDistance(m,x)<=18&&hasLineOfSight(m.go.position,x.go.position)).forEach(x=>{applyActorBuff(x.warStats,blessing,blessing.buffs);syncWarOrcStats(x);blessingVisual(x,blessing);}));return;}
  }
  candidates.sort((a,b)=>actorDistance(m,a)-actorDistance(m,b)+(a===m.targetActor?-5:0)-(b===m.targetActor?-5:0));
  var target=m.tauntUntil>gameTime&&candidates.includes(m.tauntedBy)?m.tauntedBy:candidates[0];m.targetActor=target||null;
  if(m.hp/m.mhp<.2&&!m.potions){moveActor(m,new THREE.Vector3(WAR_BASE_X,0,0),dt,m.def.spd);if(warBaseAt(m.go.position)==='orc'){m.hp=Math.min(m.mhp,m.hp+m.mhp*.07*dt);m.mana=Math.min(m.mmana,m.mana+m.mmana*.08*dt);}return;}
  if(!target){
    if(warBaseAt(m.go.position)==='orc'){m.hp=Math.min(m.mhp,m.hp+m.mhp*.06*dt);if(m.hp<m.mhp*.8)return;}
    moveActor(m,warPatrolPoint(m),dt,m.def.spd*.85);return;
  }
  if(gameTime<m.respawnProtection)return;
  var range={warrior:4.2,archer:13,mage:11.5,priest:12}[m.warClass]+(m.warStats.atkRange||0),d=combatDistance(m,target);
  if(m.warClass!=='warrior'){var position=warRangedPosition(m,target,range);if(position){moveActor(m,position,dt,m.def.spd);return;}if(d>range)moveActor(m,target.go.position,dt,m.def.spd);}
  else if(d>range)moveActor(m,target.go.position,dt,m.def.spd);
  if(d>range+.4||m.at>0)return;
  var skill=m.skillCD<=0&&m.mana>=30;m.at=.85/m.warStats.atkSpeed;
  if(skill){m.skillCD=6;m.mana-=30;}
  m.go.rotation.y=Math.atan2(target.go.position.x-m.go.position.x,target.go.position.z-m.go.position.z);
  var sequence=m._warSequence||0;if(skill)m._warSequence=sequence+1;
  var spell=m.warClass==='mage'?[
    {name:'Ember Burst',elem:'fire',clr:0xff8545,splash:2.8},
    {name:'Frost Lance',elem:'ice',clr:0x8feaff,warSlow:true},
    {name:'Chain Lightning',elem:'lightning',clr:0xd7d2ff,chain:3}
  ][sequence%3]:{name:m.warClass==='archer'?'Aimed Shot':m.warClass==='priest'?'Judgment':'Cleave',elem:m.warClass==='priest'?'holy':'none',clr:m.warClass==='priest'?0xffecb0:0xffd08b};
  if(!skill)spell={name:m.warClass==='archer'?'Bow shot':m.warClass==='priest'?'Holy lance':m.warClass==='mage'?'Arcane dart':'Strike',elem:m.warClass==='priest'?'holy':m.warClass==='mage'?'arcane':'none',clr:m.warClass==='priest'?0xffecb0:0xbac8ff};
  spell.range=range;
  var delay=skill?(m.warClass==='archer'?.65:.75):m.warClass==='warrior'?.18:.32,damage=m.def.atk*(m.warClass!=='warrior'?.85:1)*(skill?1.8*(m.warStats.skillPower||1):1);
  var crit=Math.random()<m.warStats.critChance;if(crit)damage*=m.warStats.critMult;
  if(m.warClass!=='warrior'&&m.warClass!=='archer')castVisual(m,{...spell,dmgMult:1},delay);
  castWarAction(m,spell.name,delay,m.warClass!=='warrior'&&m.warClass!=='archer',function(){
    if(!actorAlive(target)||target._stealthUntil>gameTime||target.map!=='warfront'||combatDistance(m,target)>range+.5||!hasLineOfSight(m.go.position,target.go.position)||!warDamageAllowed(m,target))return;
    if(m.warClass!=='warrior')launchActorProjectile(m,target,spell,damage,crit);
    else {meleeContactVisual(m,target,spell.clr,skill);damageActor(target,damage,'none',m);}
  });
}
function awardNationalPoints(m,source) {
  var contributions=m.contributors||new Map([[source,m.mhp]]),eligible=new Set();
  contributions.forEach((damage,a)=>{if(a===P||companions.includes(a))alliesOf(a).forEach(x=>eligible.add(x));});
  eligible.forEach(a=>{
    var team=alliesOf(a),damage=team.reduce((sum,x)=>sum+(contributions.get(x)||0),0);
    if(!actorAlive(a)||a.map!=='warfront'||actorDistance(a,m)>26||damage<m.mhp*.05||actorCombatLevel(a)>m.def.level+10)return;
    a.nationalClaims=a.nationalClaims||{};if((a.nationalClaims[m.warId]||0)>Date.now())return;
    a.nationalClaims[m.warId]=Date.now()+300000;a.nationalPoints=(a.nationalPoints||0)+WAR_REWARD;
    if(a===P)logCombat('sys',m.def.n+' defeated: +'+WAR_REWARD+' National Points.');
  });
}
function killWarOrc(m,source) {
  if(!m.alive)return;addWarKill(source,m);m.alive=false;m.hp=0;awardNationalPoints(m,source);warRespawns.push({index:m.warIndex,at:gameTime+35});
  playAnim(m.go,'die',{dur:.4});scheduleAction(.5,null,()=>{disposeObject(m.go);disposeObject(m.selRing);disposeObject(m.tgtMarker);mobs=mobs.filter(x=>x!==m);});
  if(targetMob===m){targetMob=null;targetUI.style.display='none';}markSaveDirty();updateHUD();
}
function respawnWarHero(){P.go.position.fromArray(MAPS.warfront.spawn);P._combatUntil=0;rallyParty(true);markSaveDirty();}
function tickWarfront(dt) {
  if(P.map!=='warfront')return;
  var ready=warRespawns.filter(r=>r.at<=gameTime);warRespawns=warRespawns.filter(r=>r.at>gameTime);ready.forEach(r=>spawnWarOrc(r.index));
  [P].concat(companions.filter(c=>c.map==='warfront'),mobs).forEach(a=>{
    if(!a.go||!actorAlive(a))return;
    if(!factionCanOccupy(a,a.go.position))a.go.position.copy(a._warLegal||new THREE.Vector3(warFaction(a)==='orc'?WAR_BASE_X-22:-WAR_BASE_X+22,.05,0));
    else a._warLegal=a.go.position.clone();
  });
}
function nationalOffers(a) {
  var cls=actorClassKey(a),offers=[];
  for(var tier of ['e','l']){
    var pool=ITEMS.filter(it=>!it.region&&it.tier===tier&&(it.cls===cls||it.cls==='all')&&['weapon','armor','helmet','shield','ring'].includes(it.t));
    for(var type of ['weapon','armor','ring']){
      var item=pool.filter(it=>it.t===type).sort((x,y)=>(y.reqLv||1)-(x.reqLv||1))[0];
      if(item)offers.push({item:item,cost:{e:2200,l:6500,u:15000}[tier],level:Math.max(item.reqLv||1,{e:20,l:40,u:55}[tier])});
    }
  }
  offers.push({item:ITEM_BY_ID[158],cost:2500,level:20});
  return offers;
}
function atNationalVendor(a){return actorAlive(a)&&a.map==='warfront'&&a.go&&planarDistance(a.go.position,new THREE.Vector3().fromArray(MAPS.warfront.npcs.find(n=>n.t==='national').p))<7;}
function buyNationalItem(id) {
  var offer=nationalOffers(P).find(o=>o.item.id===id);
  if(!offer||!atNationalVendor(P)||P.lv<offer.level)return false;
  if((P.nationalPoints||0)<offer.cost){addLog('Not enough National Points.');return false;}
  if(!addInv({...offer.item,upg:0})){addLog('Make room in your inventory first.');return false;}
  P.nationalPoints-=offer.cost;markSaveDirty();updateCharTab();return true;
}
function showNationalShop() {
  var panel=openGuidePanel('Marshal Elowen · National Exchange');
  guideText(panel,'Human Citadel · '+(P.nationalPoints||0)+' National Points. Enemy kills award 20 points; the same opponent rewards you once per five minutes. No points for neutral monsters. Purchases require being at the marshal.');
  guideText(panel,'Trina’s Piece costs 2,500 NP. Select it with a Blessed Scroll at the Runesmith to add 30 percentage points to an upgrade (maximum 100%). One Trina is consumed whether that attempt succeeds or fails.');
  nationalOffers(P).forEach(o=>{var row=document.createElement('div');row.className='guide-row';row.innerHTML=itemIconHTML(o.item,44);panel.appendChild(row);guideButton(row,o.item.n+' · Lv.'+o.level+' · '+o.cost+' NP',()=>{buyNationalItem(o.item.id);showNationalShop();});});
}
function tickHumanWarServices(c,dt) {
  if(aiAtService(c,'potion')&&(c._warResupplyAt||0)<gameTime){c._warResupplyAt=gameTime+10;aiVisitService(c,'potion');}
  if(!atNationalVendor(c))return;
  c._nationalShop=(c._nationalShop||0)+dt;if(c._nationalShop<3)return;c._nationalShop=0;
  var offer=nationalOffers(c).find(o=>o.level<=c.lv&&(c.nationalPoints||0)>=o.cost&&itemSlots(o.item,c.cls).some(slot=>canEquip(c,o.item,slot)&&gearValue(c,o.item,slot)>gearValue(c,c.equip[slot],slot)));
  if(offer){c.nationalPoints-=offer.cost;aiConsiderItem(c,{...offer.item,upg:0});markSaveDirty();}
}

function showWarGuide(){
 var panel=openGuidePanel('Sundered March · Faction war');
 guideText(panel,'Travel from the Town gate at level 20. Humans muster in the west; orcs hold the east. Blue and red circles on the minimap are protected towns: opponents cannot enter, attack into them, or fire out of them. Orcs exist only on this map.');
 guideText(panel,'The frontier is 400 × 400: enter the open Crownscar Bowl from any direction for stronger monsters, triple XP and coins, and a 60% gear drop chance. Outer camps extend behind both citadels; those farms are unprotected and enemy patrols can hunt you. Only citadels are safe. Battlefield monsters drop exclusive Marchguard (Lv.20), Crownscar (Lv.35), and Sundered (Lv.55) equipment.');
 guideText(panel,'Your party and independent human expeditions fight 24 named orc adventurers in six squads. Human and orc AI use the same class profiles and match your battlefield level. Your unbuffed combat strength targets 1.75× an individual AI, with a 1.5–2× advantage in expected basic damage and effective health. Class roles remain distinct. This battlefield scaling leaves earned levels, equipment and progression intact outside PvP. Priests heal their squad and opponents carry health and mana supplies. Defeats award 20 National Points to nearby participating allies; each opponent can reward you once every five minutes. National Points persist in Character and your save backup.');
 guideText(panel,'Autobot and automatic basic attacks are disabled throughout this map. Use Attack / Space and your skills manually. Companion AI continues fighting with you.');
 guideText(panel,'There is no per-hit PvP damage cap. Both factions have 25% baseline PvP damage reduction plus normal armor and resistance. AI elemental resistance is limited to 25%. AI healing can restore up to 18% of a recipient’s maximum health every three seconds, shared across AI healers; your own healing skills retain their normal PvP strength. Assassin skills strike one target; Vanish breaks targeting, and moving interrupts priest casts. Priests can grant 12-minute health and defense blessings.');
 guideText(panel,'Battlefield recovery: health potions restore up to 15% of maximum HP over 4 seconds. All health and mana potions share a 12-second cooldown. Healing spells are 40% weaker here; large heals arrive gradually. A blue circle beneath a character shows active healing. These rules apply to both factions. Interrupt an enemy priest’s Mending Prayer to stop its heal.');
 guideText(panel,'Marshal Elowen sells Epic equipment for 2,200 NP (level 20+) and Legendary for 6,500 NP (40+); individual item requirements still apply. Unique items originate only from the Chaos Titan and level 60+ Oathbreaker boss encounters. Neutral monsters award normal loot and XP. Battlefield deaths cost no XP.');
 guideText(panel,'This is the persistent solo game’s faction battlefield with AI opponents. It uses your local save; it does not connect to other human players.');
}
