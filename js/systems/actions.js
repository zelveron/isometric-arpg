// One action resolver for the hero and every companion. All gameplay time is simulation time.
let hazards=[];
let transientEffects=[];
let _healingReservations=new Map();
let _interruptReservations=new Map();

function isRangedActor(a) { return ['archer','mage','priest'].includes(actorClassKey(a)); }
function basicRange(a) { return (isRangedActor(a)?13:4.2)+(a.atkRange||0); }
function actionReady(a) { return a.go && actorAlive(a) && !a._stunned && !a._frozen && !a._casting && !a._channel && (a._actionLock||0)<=0 && a.map===P.map; }
function alliesOf(a) {
  if(a===P || partyMembers.includes(companions.indexOf(a))) {
    return [P].concat(partyMembers.map(function(i) { return companions[i]; })).filter(function(c) { return c && c.go && c.map===a.map && actorAlive(c); });
  }
  return expeditionMembers(a).filter(actorAlive);
}
function effectRing(pos,radius,color,life) {
  var ring=new THREE.Mesh(new THREE.RingGeometry(Math.max(0.1,radius-0.12),radius,32),new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:0.7,side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2; ring.position.set(pos.x,0.12,pos.z); scene.add(ring);
  transientEffects.push({go:ring,life:life||0.5}); return ring;
}
function applyActorBuff(a,s,defs) {
  a.buffs=(a.buffs||[]).filter(function(b) { return b.source!==s.name && b.name!==s.name && (!s.buffGroup||b.group!==s.buffGroup); });
  defs.forEach(function(b) { var duration=b.dur||14; a.buffs.push({...b,group:s.buffGroup,name:s.name,source:s.name,icon:s.icon||'✨',clr:s.clr||0xffffff,dur:duration,timer:duration,t:duration}); });
  deriveActorStats(a);
}
function healActor(source,target,amount,cleanse) {
  if(!actorAlive(target) || target.map!==source.map)return 0;
  var restored=restoreCombatHealth(target,amount*(source.healPower||1),'spell',source);
  if(cleanse) { target.debuffs=[]; target._stunned=false; target._frozen=false; }
  if(restored>0) {
    mobs.forEach(function(m) { if(m.alive && m.targetActor && actorDistance(source,m)<16)addThreat(m,source,restored*0.25); });
    if(source!==P && target===P)source.relationship=Math.min(100,(source.relationship||0)+0.02);
  }
  return restored;
}
function addThreat(m,a,amount) {
  m.threat=m.threat||new Map(); m.threat.set(a,(m.threat.get(a)||0)+amount);
  a._combatUntil=gameTime+6; m._lastCombat=gameTime;
}
function damageActor(a,raw,element,source) {
  if(!actorAlive(a) || a.map!==P.map || !warDamageAllowed(source,a))return 0;
  if(source&&source._warOrc)raw*=WAR_DAMAGE;
  var damage=incomingDamage(a,raw,element);
  var buffs=(a.buffs||[]).filter(b=>b.timer>0);
  damage*=1-Math.min(.4,buffs.reduce((n,b)=>Math.max(n,b.reduction||0),0));
  for(var buff of buffs) {
    if(buff.absorb>0) { var absorbed=Math.min(damage,buff.absorb);buff.absorb-=absorbed;damage-=absorbed; }
    if(buff.manaBarrier>0) { var blocked=Math.min(a.mana,damage*buff.manaBarrier);a.mana-=blocked;damage-=blocked; }
  }
  damage=Math.max(0,Math.round(damage));a.hp=Math.max(0,a.hp-damage); a._combatUntil=gameTime+6;
  if(damage>0){endActorStealth(a);combatImpact(source,a,element,false);}
  if(a===P) { _lastHitBy=source&&source.def?source.def.n:'Damage over time'; _lastHitDmg=damage; addDmgTaken(damage+' ← '+_lastHitBy); if(P.hp<=0)playerDied(source); }
  else { aiLearn(a,'hit',{mobName:source&&source.def?source.def.species:'hazard',dmg:damage}); if(a.hp<=0)aiDied(a,source); }
  return damage;
}
function applyMonsterDebuff(a,m) {
  if(!actorAlive(a) || Math.random()>0.2)return;
  var elem=m.def.element, type=elem==='fire'?'burn':elem==='ice'?'freeze':elem==='lightning'?'stun':elem==='dark'||/spider|snake|serpent/i.test(m.def.species||'')?'poison':null;
  if(!type)return;
  var control=type==='freeze'||type==='stun';
  if(control&&(a._controlImmuneUntil||0)>gameTime)return;
  var resist=Math.min(0.65,((a.resistances||{})[elem+'Res']||0)/100),duration=(control?1:4)*(1-resist);
  a.debuffs=(a.debuffs||[]).filter(s=>s.type!==type);
  a.debuffs.push({type:type,timer:duration,ticker:1,interval:1,dmg:control?0:m.def.atk*0.12,source:m});
  if(control) { a._controlImmuneUntil=gameTime+duration+4; a._casting=null; a._meleeToken=(a._meleeToken||0)+1; a[type==='freeze'?'_frozen':'_stunned']=true; }
}
function tickActorState(a,dt) {
  if(a._casting?.start&&actorClassKey(a)==='priest'&&planarDistance(a.go.position,a._casting.start)>.4)a._casting=null;
  if(a._channel&&(a._stunned||a._frozen||!actorAlive(a)||planarDistance(a.go.position,a._channel.start)>.6))a._channel=null;
  tickWarRecovery(a,dt);
  a.cooldowns=a.cooldowns||{};
  Object.keys(a.cooldowns).forEach(function(id) { a.cooldowns[id]=Math.max(0,a.cooldowns[id]-dt); });
  a.cds=(a.skills||[]).map(function(s) { return a.cooldowns[s.id]||0; });
  a._basicCD=Math.max(0,(a._basicCD||0)-dt); a._actionLock=Math.max(0,(a._actionLock||0)-dt);
  a._potionCD=Math.max(0,(a._potionCD||0)-dt);
  if(a===P)P.ultimateCd=a.cooldowns[6]||0;
  var changed=false;
  a.buffs=(a.buffs||[]).filter(function(b) { b.timer=(b.timer??b.t??0)-dt; b.t=b.timer; if(b.timer<=0)changed=true; return b.timer>0; });
  if(changed)deriveActorStats(a);
  a.debuffs=(a.debuffs||[]).filter(function(b) {
    var activeTime=Math.min(dt,Math.max(0,b.timer)); b.timer-=dt;
    if(b.type==='burn'||b.type==='poison') { b.ticker=(b.ticker??1)-activeTime; if(b.ticker<=0) { b.ticker+=b.interval||1; if(actorAlive(a)&&a.map===P.map)damageActor(a,b.dmg,b.type==='burn'?'fire':'poison',b.source); } }
    return b.timer>0;
  });
  a._frozen=a.debuffs.some(function(b) { return b.type==='freeze'; }); a._stunned=a.debuffs.some(function(b) { return b.type==='stun'; });
  if(actorAlive(a)) {
    var resting=(a._combatUntil||0)<gameTime;
    a.hp=Math.min(a.mhp,a.hp+(resting?a.mhp*0.025:0)*dt);
    a.mana=Math.min(a.mmana,a.mana+(resting?Math.max(3,a.mmana*0.035):a.combatManaRegen)*dt);
  }
  if(a._stealthUntil && gameTime>=a._stealthUntil)endActorStealth(a);
}
function actorBasicAttack(a,target) {
  if(!actionReady(a) || (a._basicCD||0)>0 || !target || !target.alive || !warDamageAllowed(a,target) || !mobs.includes(target) || combatDistance(a,target)>basicRange(a) || !hasLineOfSight(a.go.position,target.go.position))return false;
  a._basicCD=0.85/(a.atkSpeed||1); a._actionLock=0.18;
  var crit=Math.random()<a.critChance, damage=a.atk*(isRangedActor(a)?0.85:1)*(crit?a.critMult:1);
  if(a._stealthUntil>gameTime) { damage*=a._ambushMult||1.5;endActorStealth(a); }
  var eq=actorEquipment(a), enc=eq.weapon1&&(eq.weapon1.upg||0)>=7?ENCHANTS[itemEnchant(eq.weapon1)]:null;
  var elem=enc?enc.elem:'none';
  a.go.rotation.y=Math.atan2(target.go.position.x-a.go.position.x,target.go.position.z-a.go.position.z);
  var melee=!isRangedActor(a),contact=actorClassKey(a)==='assassin'?.12:.16;
  playAnim(a.go,'attack',{dur:melee?.38:.32});
  if(isRangedActor(a)) launchActorProjectile(a,target,{clr:enc?enc.clr:actorClass(a).color,elem:elem,range:basicRange(a)},damage,crit);
  else {
    var token=a._meleeToken=(a._meleeToken||0)+1;
    scheduleAction(contact,a,function(){
      if(a._meleeToken!==token||a._stunned||a._frozen||!actorAlive(target)||!mobs.includes(target)||!warDamageAllowed(a,target)||combatDistance(a,target)>basicRange(a)+.25||!hasLineOfSight(a.go.position,target.go.position))return;
      meleeContactVisual(a,target,enc?enc.clr:actorClass(a).color,false);
      dmgMob(target,damage,elem,{source:a,crit:crit,proc:true});
    });
  }
  if(a===P)playGameSound(melee?'swing':'attack');
  return true;
}
function skillReady(a,s,target) {
  if(!s||!actionReady(a)||actorCombatLevel(a)<s.lvlReq||(a.cooldowns&&a.cooldowns[s.id]||0)>0||a.mana<s.mana)return false;
  if(s.revive)return !!target&&target!==a&&!actorAlive(target)&&partyActors(a).includes(target)&&actorDistance(a,target)<=(s.castRange||10)&&hasLineOfSight(a.go.position,target.go.position);
  if(s.dmgMult>0&&s.type!=='dash'&&!s.friendlyUltimate) {
    if(!target||!target.alive||!warDamageAllowed(a,target)||!mobs.includes(target))return false;
    if(combatDistance(a,target)>skillCastRange(a,s)+(a.atkRange||0)||!hasLineOfSight(a.go.position,target.go.position))return false;
  }
  if(s.shadowStep&&(!target||!target.alive||!mobs.includes(target)||combatDistance(a,target)>s.range||!hasLineOfSight(a.go.position,target.go.position)))return false;
  if((s.dmgMult<0||s.allyTarget)&&target&&(!alliesOf(a).includes(target)||actorDistance(a,target)>12||!hasLineOfSight(a.go.position,target.go.position)))return false;
  return true;
}
function actorCastSkill(a,s,target,aimPoint) {
  if(!skillReady(a,s,target))return false;
  a.cooldowns=a.cooldowns||{}; a.cooldowns[s.id]=s.cd; a.mana-=s.mana;
  a.cds=(a.skills||[]).map(function(sk) { return a.cooldowns[sk.id]||0; });
  if(a===P) { P.ultimateCd=a.cooldowns[6]||0; updateHUD(); }
  var windup=s.windup??(s.type==='melee'||s.type==='dash'?0.16:0.38);
  var castToken=a._castToken=(a._castToken||0)+1;
  a._casting={token:castToken,start:a.go.position.clone(),skill:s,target:target,epoch:mapEpoch,aimPoint:aimPoint&&aimPoint.clone(),center:target&&s.dmgMult>0?skillCenter(a,s,target):null}; a._actionLock=windup+0.15;
  if(target&&target.go&&s.dmgMult>0)a.go.rotation.y=Math.atan2(target.go.position.x-a.go.position.x,target.go.position.z-a.go.position.z);
  playAnim(a.go,s.type==='melee'?'attack':'cast',{dur:s.type==='melee'?Math.max(.38,windup+.2):windup,clr:s.clr,skill:s});
  castVisual(a,s,windup);
  if(actorClassKey(a)==='priest')priestCastVisual(a,s,windup,()=>a._casting?.token===castToken);
  if(s.type!=='melee')showCastCharge(a.go.position,s.clr,windup);
  scheduleAction(windup,a,function() {
    var cast=a._casting;if(cast?.token!==castToken)return;a._casting=null;
    if(!cast || cast.epoch!==mapEpoch || a._stunned || a._frozen)return;
    if(actorClassKey(a)==='priest'&&planarDistance(a.go.position,cast.start)>.4)return;
    resolveActorSkill(a,s,target,cast.aimPoint,cast.center);
  });
  if(a!==P)aiLearn(a,'skill',{skill:s.id});
  else playGameSound(s.dmgMult<0?'heal':'cast');
  return true;
}
function resolveActorSkill(a,s,target,aimPoint,lockedCenter) {
  var pos=a.go.position.clone(),healing=s.dmgMult<0;
  if(s.revive) { reviveAlly(a,target,s);return; }
  var crit=!healing&&!s.ultimate&&Math.random()<a.critChance;
  var damage=a.atk*Math.abs(s.dmgMult||0)*(crit?a.critMult:1)*(s.dmgMult>0?(a.skillPower||1):1);
  if(!healing&&damage>0&&a._stealthUntil>gameTime) { damage*=a._ambushMult||1.5;endActorStealth(a); }
  if(healing) {
    if(target&&(!alliesOf(a).includes(target)||actorDistance(a,target)>12||!hasLineOfSight(pos,target.go.position)))return;
    var recipients=healingRecipients(a,s,target),center=(target||a).go.position.clone(),pulses=s.pulses||1;
    function pulse() {
      var targets=pulses>1?alliesOf(a).filter(c=>planarDistance(c.go.position,center)<=s.range&&hasLineOfSight(center,c.go.position)):recipients;
      targets.forEach(function(c,i) {
        healActor(a,c,damage/pulses*(s.healChain?Math.pow(s.chainFalloff||.85,i):1),s.cleanse);
        if(s.healChain&&i)skillBeam(targets[i-1].go.position,c.go.position,s.clr);
        if(s.name==='Blessing')applyActorBuff(c,s,[{stat:'def',pct:.3,dur:8}]);
      }); skillVisual(a,s,center);
    }
    pulse();for(var i=1;i<pulses;i++)scheduleAction(i,a,pulse);return;
  }
  if(s.type==='buff') {
    if(s.partyBuff){alliesOf(a).filter(c=>actorDistance(a,c)<=18&&hasLineOfSight(pos,c.go.position)).forEach(c=>{applyActorBuff(c,s,s.buffs.map(b=>({...b})));blessingVisual(c,s);});return;}
    var recipient=s.allyTarget&&alliesOf(a).includes(target)?target:a;
    if(actorDistance(a,recipient)>12||!hasLineOfSight(pos,recipient.go.position))return;
    var legacy={Sprint:[{stat:'spd',val:3,dur:12}], 'Eagle Eye':[{stat:'atk',pct:.25,dur:15},{stat:'crit',val:.2,dur:15}], 'Divine Shield':[{stat:'def',pct:.5,dur:14}]};
    var defs=(s.buffs||legacy[s.name]||[{stat:'def',pct:.3,dur:12}]).map(b=>({...b}));
    if(s.shield)defs[0].absorb=a.atk*s.shield;
    if(s.cleanse) { recipient.debuffs=[];recipient._frozen=false;recipient._stunned=false; }
    applyActorBuff(recipient,s,defs);skillVisual(a,s,recipient.go.position);return;
  }
  if(s.type==='stealth') { a.debuffs=[];a._stunned=false;a._frozen=false;applyActorBuff(a,{name:'Vanish escape',buffGroup:'vanish-speed'},[{stat:'spd',val:3,dur:3}]);beginActorStealth(a,s.stealthDuration||5,s.ambushMult||1.5);skillVisual(a,s,pos);return; }
  if(s.type==='projectile') {
    if(!target||!target.alive||combatDistance(a,target)>s.range+1||!hasLineOfSight(pos,target.go.position))return;
    var targets=[target];
    if(s.multi)targets=targets.concat(mobs.filter(m=>m!==target&&m.alive&&!m._isDummy&&combatDistance(a,m)<=s.range&&actorDistance(m,target)<5&&hasLineOfSight(pos,m.go.position)).sort((x,y)=>actorDistance(a,x)-actorDistance(a,y)).slice(0,s.multi-1));
    targets.forEach(t=>launchActorProjectile(a,t,s,damage,crit));return;
  }
  if(s.type==='dash') {
    if(s.shadowStep) {
      if(!target||!target.alive||combatDistance(a,target)>s.range+1)return;
      var behind=target.go.position.clone().add(new THREE.Vector3(-Math.sin(target.go.rotation.y),0,-Math.cos(target.go.rotation.y)).multiplyScalar(1.5+monsterReach(target)));
      if(validWalkPoint(behind,.35,a)&&warSegmentAllowed(a,pos,behind)&&hasLineOfSight(pos,behind)&&planarDistance(pos,behind)<=s.range+monsterReach(target)+3) {
        a.go.position.copy(behind);a.go.rotation.y=Math.atan2(target.go.position.x-behind.x,target.go.position.z-behind.z);dashVisual(pos,behind,s.clr);skillHit(a,target,s,damage,crit);
      }
      return;
    }
    var dir=aimPoint?aimPoint.clone().sub(pos):target&&target.alive?target.go.position.clone().sub(pos):new THREE.Vector3(Math.sin(a.go.rotation.y),0,Math.cos(a.go.rotation.y));dir.y=0;
    var travel=Math.min(s.range,aimPoint?dir.length():target&&target.alive?Math.max(0,dir.length()-1.6-monsterReach(target)):s.range);
    moveSkillActor(a,pos.clone().addScaledVector(dir.normalize(),travel),s.range);
    if(damage>0)mobs.filter(m=>m.alive&&plDist(m.go.position,pos,a.go.position)<1.8+monsterReach(m)).forEach(m=>skillHit(a,m,s,damage,crit));return;
  }
  var center=lockedCenter||skillCenter(a,s,target),radius=s.range||3;
  if(s.leap) { moveSkillActor(a,center,s.castRange);center=a.go.position.clone(); }
  if(s.type==='melee'&&(!target||!target.alive||combatDistance(a,target)>radius+.3))return;
  if(s.channelHits){startAssassinFlurry(a,s,target,damage,crit);return;}
  if(s.type==='melee')meleeContactVisual(a,target,s.clr,true);
  var pulses=s.pulses||1;
  function strike() {
    skillVisual(a,s,center);
    var targets=s.type==='melee'?[target]:mobs.filter(m=>m.alive&&planarDistance(m.go.position,center)-monsterReach(m)<=radius&&hasLineOfSight(center,m.go.position));
    targets.forEach(m=>skillHit(a,m,s,damage/pulses,crit));
  }
  strike();for(var i=1;i<pulses;i++)scheduleAction(i,a,strike);
  if(s.afterStealth){var away=a.go.position.clone().sub(target.go.position);away.y=0;if(away.length()<.01)away.set(0,0,-1);moveSkillActor(a,a.go.position.clone().addScaledVector(away.normalize(),s.retreat||4),s.retreat||4);beginActorStealth(a,s.afterStealth,1);}
  if(s.healSplash||s.ult==='divinewrath')alliesOf(a).filter(c=>planarDistance(c.go.position,center)<=radius&&hasLineOfSight(center,c.go.position)).forEach(function(c) {
    healActor(a,c,s.healSplash?a.atk*s.healSplash:c.mhp*.5,s.ult==='divinewrath');
    if(s.ult==='divinewrath')applyActorBuff(c,{...s,buffGroup:'guard'},[{stat:'def',pct:.5,dur:8}]);
  });
}
function launchActorProjectile(a,target,s,damage,crit) {
  var go=actorClassKey(a)==='archer'?mkArrowProj(s.clr):mkSpellProj(actorClassKey(a)==='priest'?'holy':s.elem,s.clr);
  go.position.copy(a.go.position).add(new THREE.Vector3(0,1.1,0)); scene.add(go);
  projectiles.push({war:!!a._warOrc,skill:s,origin:a.go.position.clone(),go:go,source:a,target:target,dmg:damage,elem:s.elem,status:s.status,crit:crit,spd:actorClassKey(a)==='archer'?24:18,sp:gameTime,epoch:mapEpoch,maxRange:(s.range||10)+2+monsterReach(target),traveled:0});
}
function tickProjectiles(dt) {
  for(var i=projectiles.length-1;i>=0;i--) {
    var p=projectiles[i], t=p.target;
    if(p.epoch!==mapEpoch || !t || !actorAlive(t) || t._stealthUntil>gameTime || !actorAlive(p.source) || (p.war&&t.map!=='warfront') || gameTime-p.sp>3) { disposeObject(p.go); projectiles.splice(i,1); continue; }
    projectileVisual(p,dt);
    var from=p.go.position.clone(), to=t.go.position.clone(); to.y+=Math.max(.45,Math.min(3,(t.go.userData.visualHeight||2.2)*t.go.scale.y*.5));
    var dir=to.clone().sub(from), step=Math.min(dir.length(),p.spd*dt); dir.normalize();
    p.go.position.addScaledVector(dir,step); p.go.lookAt(to); p.traveled+=step;
    var hit=plDist(to,from,p.go.position)<=0.65;
    if(hit)projectileImpact(p,t);
    if(hit||p.traveled>=p.maxRange) { disposeObject(p.go); projectiles.splice(i,1); }
  }
}
function tickMobStatuses(m,dt) {
  m._status=(m._status||[]).filter(function(s) {
    var active=Math.min(dt,Math.max(0,s.timer)); s.timer-=dt;
    if(s.dmg) { s.ticker-=active; if(s.ticker<=0) { s.ticker+=s.interval; dmgMob(m,s.dmg,s.type==='burn'?'fire':'poison',{source:s.source||P}); } }
    return s.timer>0;
  });
  m._frozen=m._status.some(function(s) { return s.type==='freeze'; }); m._stunned=m._status.some(function(s) { return s.type==='stun'; });
}
function hasLineOfSight(from,to) {
  return !(mapObs.trees||[]).some(function(o) { return o.userData.solidRadius && plDist(o.position,from,to)<o.userData.solidRadius; });
}
function validWalkPoint(point,radius,actor) {
  if(actor&&!factionCanOccupy(actor,point))return false;
  var bound=(mapData?mapData.size||90:90)/2-3;
  if(Math.abs(point.x)>bound || Math.abs(point.z)>bound)return false;
  return !(mapObs.trees||[]).some(function(o) { return o.userData.solidRadius && planarDistance(point,o.position)<o.userData.solidRadius+(radius||0.35); });
}
function moveActor(a,destination,dt,speed) {
  if(a._frozen||a._stunned)return false;
  var pos=a.go.position, dir=destination.clone().sub(pos); dir.y=0;
  var len=dir.length(); if(len<0.05)return false; dir.normalize();
  var step=Math.min(len,(speed??a.spd??a.def.spd??4)*dt);
  var angles=[0,0.55,-0.55,1.1,-1.1];
  for(var angle of angles) {
    var d=dir.clone().applyAxisAngle(new THREE.Vector3(0,1,0),angle), next=pos.clone().addScaledVector(d,step);
    if(validWalkPoint(next,Math.max(.35,monsterReach(a)),a)&&warSegmentAllowed(a,pos,next)) { pos.copy(next); a.go.rotation.y=Math.atan2(d.x,d.z); return true; }
  }
  return false;
}
function interruptMonster(m,source) {
  if((m._interruptImmuneUntil||0)>gameTime)return false;
  if(m._warOrc&&m._castUntil>gameTime){m._warCastToken=(m._warCastToken||0)+1;m._castUntil=0;m.at=1.2;m._interruptImmuneUntil=gameTime+6;return true;}
  var h=hazards.find(function(h) { return h.owner===m && !h.cancelled; });
  if(!h)return false;
  h.cancelled=true; m._castUntil=0; m.at=1.8; m._interruptImmuneUntil=gameTime+6;
  if(source!==P)companionSay(source,'Interrupted '+m.def.species+'.');
  return true;
}
function hazardContains(h,pos,margin) {
  var distance=planarDistance(h.pos,pos), pad=margin||0;
  if(h.shape==='donut')return distance<h.radius+pad && distance>h.inner-pad;
  if(h.shape==='cone') {
    if(distance>h.radius+pad)return false;
    var angle=Math.atan2(pos.x-h.pos.x,pos.z-h.pos.z)-h.angle;
    return Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))<Math.PI/4+pad/Math.max(1,distance);
  }
  return distance<h.radius+pad;
}
function startMonsterHazard(m,target) {
  if(!m.alive||m._castUntil>gameTime)return;
  var phase=m._isBoss&&m.hp<m.mhp*0.5;
  var sequence=m._castCount||0; m._castCount=sequence+1;
  var shape=m._isBoss?['circle','cone','donut'][sequence%3]:'circle';
  var pos=(shape==='circle'&&target)?target.go.position.clone():m.go.position.clone();
  var radius=shape==='donut'?6:shape==='cone'?6:3.2;
  var delay=m._isBoss?1.7:1.35;
  var angle=target?Math.atan2(target.go.position.x-pos.x,target.go.position.z-pos.z):0;
  var geometry=shape==='cone'?new THREE.CircleGeometry(radius,32,angle-3*Math.PI/4,Math.PI/2):new THREE.RingGeometry(shape==='donut'?2.6:0.05,radius,40);
  var go=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:0xff5522,transparent:true,opacity:0.32,side:THREE.DoubleSide,depthWrite:false}));
  go.rotation.x=-Math.PI/2; go.position.set(pos.x,0.09,pos.z); scene.add(go);
  hazards.push({owner:m,pos:pos,shape:shape,radius:radius,inner:2.6,angle:angle,at:gameTime+delay,epoch:mapEpoch,go:go,damage:m.def.atk*(m._isBoss?(phase?2.5:2.1):1.4),cancelled:false});
  decorateHazard(hazards[hazards.length-1]);
  m._castUntil=gameTime+delay; m.at=phase?4:6;
  playAnim(m.go,'cast',{dur:delay,clr:0xff5522});
}
function tickHazards(dt) {
  for(var i=hazards.length-1;i>=0;i--) {
    var h=hazards[i];
    if(h.cancelled || !h.owner.alive || h.epoch!==mapEpoch || gameTime>=h.at) {
      if(!h.cancelled && h.owner.alive && h.epoch===mapEpoch && gameTime>=h.at) {
        [P].concat(companions).filter(function(a) { return a.go&&actorAlive(a)&&a.map===P.map; }).forEach(function(a) { if(hazardContains(h,a.go.position))damageActor(a,h.damage,h.owner.def.element,h.owner); });
        playGameSound('impact');
      }
      disposeObject(h.go); hazards.splice(i,1);
    } else h.go.material.opacity=0.3+0.2*(1-Math.min(1,h.at-gameTime));
  }
  for(var j=transientEffects.length-1;j>=0;j--) { var fx=transientEffects[j]; fx.life-=dt; if(fx.life<=0) { disposeObject(fx.go); transientEffects.splice(j,1); } }
}
function tickMonsters(dt) {
  var actors=[P].concat(companions).filter(function(a) { return a.go && actorAlive(a) && a.map===P.map && !(a._stealthUntil>gameTime); });
  mobs.forEach(function(m) {
    if(!m.alive)return; tickMobStatuses(m,dt); if(!m.alive)return;
    updateActorLabel(m,true);
    if(m._warOrc){tickWarOrc(m,dt,actors);return;}
    if(m._isDummy || m._frozen || m._stunned || m._castUntil>gameTime)return;
    m.threat=m.threat||new Map();
    var leash=m._isBoss?30:20;
    if(planarDistance(m.go.position,m.spawn)>leash || m.state==='return') {
      m.state='return'; m.targetActor=null; m.threat.clear(); moveActor(m,m.spawn,dt,m.def.spd);
      if(planarDistance(m.go.position,m.spawn)<1) { m.state='patrol'; m.hp=m.mhp; }
      return;
    }
    var candidates=actors.filter(function(a) { return warDamageAllowed(m,a)&&actorDistance(a,m)<(m.threat.has(a)?24:10)&&hasLineOfSight(m.go.position,a.go.position); });
    var score=function(a) { return (m.threat.get(a)||0)+50/(1+actorDistance(a,m))+(a===m.targetActor?15:0); };
    candidates.sort(function(a,b) { return score(b)-score(a); });
    var target=m.tauntUntil>gameTime&&candidates.includes(m.tauntedBy)?m.tauntedBy:candidates[0];
    m.targetActor=target||null;
    if(!target) { m.state='patrol'; if(gameTime-(m._lastCombat||0)>6)m.hp=Math.min(m.mhp,m.hp+m.mhp*0.05*dt); moveActor(m,m.spawn,dt,m.def.spd*0.5); return; }
    m.state='attack'; var dist=combatDistance(target,m), range=m.def.role==='melee'?2.5:8;
    if(dist>range)moveActor(m,target.go.position,dt,m.def.spd);
    else if(range>3 && dist<4)moveActor(m,m.go.position.clone().add(m.go.position.clone().sub(target.go.position)),dt,m.def.spd*0.7);
    m.at-=dt;
    if(m.at<=0 && dist<=range+0.3) {
      if((m._isBoss && (m._attacks||0)%3===2) || (!m._isBoss && m.def.level>=8 && (m._attacks||0)%4===3)) { startMonsterHazard(m,target); m._attacks=(m._attacks||0)+1; }
      else {
        m.at=m._isBoss?1.8:1.6; m._attacks=(m._attacks||0)+1;
        playAnim(m.go,'attack',{dur:0.4});
        scheduleAction(0.4,m,function() { if(!m._frozen&&!m._stunned&&actorAlive(target)&&!(target._stealthUntil>gameTime)&&target.map===P.map&&combatDistance(target,m)<=range+0.5&&hasLineOfSight(m.go.position,target.go.position)) { damageActor(target,m.def.atk*(m._isBoss&&m.hp<m.mhp*.5?1.15:1),m.def.element,m); applyMonsterDebuff(target,m); } });
      }
    }
  });
}
function updateActorLabel(a,mob) {
  var u=a.go.userData;
  var distance=actorDistance(P,a),nearby=distance<20,active=targetMob===a||a.hp<a.mhp;
  // Distant camps still simulate and appear on the minimap. Their individual
  // meshes and idle poses need no rendering beyond the camera's useful range.
  a.go.visible=distance<75||targetMob===a;
  if(u.bar) { u.bar.scale.x=Math.max(0,a.hp/a.mhp); (u.healthBillboard||u.bar).lookAt(camera.position); }
  if(u.healthBillboard)u.healthBillboard.visible=nearby&&active;
  if(!u.barTxt)return;
  if(!mob)u.barTxt.style.color=partyMembers.includes(companions.indexOf(a))?'#ffe16a':'#c7e7e5';
  else if(a._warOrc)u.barTxt.style.color='#ffadad';
  var visible=a.go.parent && a.map!==undefined?a.map===P.map:true;
  var p=a.go.position.clone(); p.y+=(a.go.userData.barHeight||2.8)*a.go.scale.y; p.project(camera);
  u.barTxt.style.display=visible&&nearby&&(!mob||active||a._warOrc)&&p.z<1?'block':'none';
  u.barTxt.style.left=((p.x*.5+.5)*innerWidth)+'px'; u.barTxt.style.top=((-p.y*.5+.5)*innerHeight)+'px';
  u.barTxt.textContent=mob?a.def.n+(a._warOrc?' · Lv.'+a.def.level:''):a.name+' · Lv.'+actorCombatLevel(a)+(a.expedition?' · '+a.expedition:'');
}
