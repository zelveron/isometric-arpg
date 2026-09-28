// Explicit mechanics are shared by the player's skill bar and companion loadouts.
function partyActors(a) {
  return (a===P||partyMembers.includes(companions.indexOf(a))?[P].concat(partyMembers.map(i=>companions[i])):expeditionMembers(a)).filter(c=>c&&c.go&&c.map===a.map);
}
function skillCenter(a,s,target) {
  return target&&!s.selfArea&&(s.targeted||s.leap||s.type==='aoe'&&isRangedActor(a))?target.go.position.clone():a.go.position.clone();
}
function skillCastRange(a,s) { return s.castRange??(s.type==='aoe'&&isRangedActor(a)&&!s.selfArea?12:s.range); }
function skillPlayerTarget(s) {
  if(!s)return null;
  if(s.revive)return partyActors(P).filter(a=>a!==P&&!actorAlive(a)&&actorDistance(P,a)<=(s.castRange||10)).sort((a,b)=>actorDistance(P,a)-actorDistance(P,b))[0];
  if(s.dmgMult<0||s.allyTarget) {
    return alliesOf(P).filter(a=>actorDistance(P,a)<=12&&hasLineOfSight(P.go.position,a.go.position)).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0]||P;
  }
  if(s.dmgMult>0&&(!targetMob||!targetMob.alive))targetNearest();
  return targetMob;
}
function reviveAlly(source,target,s) {
  if(!target||actorAlive(target)||!partyActors(source).includes(target)||actorDistance(source,target)>(s.castRange||10)||!hasLineOfSight(source.go.position,target.go.position))return false;
  target.dead=false; target.alive=true; target.hp=Math.max(1,Math.round(target.mhp*.4)); target.mana=target.mmana*.25;
  target._casting=null; target._actionLock=.5; target._frozen=false; target._stunned=false; target.debuffs=[]; target.respawnAt=null;
  target.go.scale.setScalar(target.go.userData.actorScale||1); target.go.rotation.x=0; if(!target.go.parent)scene.add(target.go);
  if(target===P)$('death-popup').style.display='none';
  skillVisual(source,s,target.go.position); healVisual(target,target.hp);
  addLog((source===P?'You':source.name)+' revived '+(target===P?'you':target.name)+'.'); updateHUD(); markSaveDirty(); return true;
}
function healingRecipients(a,s,target) {
  var allies=alliesOf(a),first=target&&allies.includes(target)?target:a;
  if(!s.healChain)return s.range>0?allies.filter(c=>planarDistance(c.go.position,first.go.position)<=s.range&&hasLineOfSight(first.go.position,c.go.position)):[first];
  var out=[first];
  while(out.length<s.healChain) {
    var previous=out[out.length-1],next=allies.filter(c=>!out.includes(c)&&c.hp<c.mhp&&actorDistance(c,previous)<=(s.chainRange||7)&&hasLineOfSight(previous.go.position,c.go.position)).sort((x,y)=>x.hp/x.mhp-y.hp/y.mhp)[0];
    if(!next)break; out.push(next);
  }
  return out;
}
function skillBeam(from,to,color) {
  var geometry=new THREE.BufferGeometry().setFromPoints([from.clone().add(new THREE.Vector3(0,1,0)),to.clone().add(new THREE.Vector3(0,1,0))]);
  var line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:color,transparent:true,opacity:.95}));scene.add(line);transientEffects.push({go:line,life:.25});
}
function skillHit(a,m,s,damage,crit) {
  if(!m||!m.alive||!warDamageAllowed(a,m)||!hasLineOfSight(a.go.position,m.go.position))return 0;
  if(s.backstab) {
    var toward=a.go.position.clone().sub(m.go.position).normalize(),front=new THREE.Vector3(Math.sin(m.go.rotation.y),0,Math.cos(m.go.rotation.y));
    if(front.dot(toward)<-.35)damage*=1.5;
  }
  if(s.executeBonus&&m.hp/m.mhp<.3)damage*=1+s.executeBonus;
  if(s.poisonBonus&&(m._status||[]).some(e=>e.type==='poison'&&e.timer>0))damage*=1+s.poisonBonus;
  var effective=Math.min(m.hp,dmgMob(m,damage,s.elem,{source:a,proc:true,crit:crit}));
  if(s.status)applyStatus(m,s.status,s.statusDuration||3,a);
  if(s.mark&&m.alive&&!m._isDummy) { m._marks=m._marks||new Map();m._marks.set(a,gameTime+s.mark);effectRing(m.go.position,1.2,s.clr,.6); }
  if(s.lifesteal&&!m._isDummy&&effective>0)healActor(a,a,effective*s.lifesteal);
  if(s.ult==='meteorswarm')applyStatus(m,'burn',4,a);
  if(s.ult==='earthshaker') {
    applyStatus(m,'stun',2,a);
    if(!m._isBoss) { var away=m.go.position.clone().sub(a.go.position);away.y=0;if(away.length()>.01)moveActor(m,m.go.position.clone().add(away.normalize().multiplyScalar(2)),1,2); }
  }
  if(actorClassKey(a)==='warrior'&&s.id===0)interruptMonster(m,a);
  if(actorClassKey(a)==='warrior'&&s.id===1&&m.alive) { m.tauntedBy=a;m.tauntUntil=gameTime+4;addThreat(m,a,a.atk*5); }
  return effective;
}
function beginActorStealth(a,duration,bonus) {
  a._stealthUntil=gameTime+duration;a._ambushMult=bonus;
  if(a===P){stealthed=true;stealthBonus=true;}
  mobs.forEach(m=>{if(m.targetActor===a)m.targetActor=null;if(m.tauntedBy===a){m.tauntedBy=null;m.tauntUntil=0;}if(m.threat)m.threat.delete(a);});
  a._channel=null;
  emitVisualParticles(a.go.position,0x9b86d9,22,{spread:1.1,rise:1,life:.55});
}
function endActorStealth(a) {
  if(!a)return;a._stealthUntil=0;a._ambushMult=1;
  if(a===P)breakStealth();
}
function startAssassinFlurry(a,s,target,damage,crit) {
  var channel=a._channel={start:a.go.position.clone(),target,epoch:mapEpoch};
  var hits=s.channelHits,duration=s.channelDuration;
  function hit(i){
    if(a._channel!==channel)return;
    if(!actorAlive(a)||a._stunned||a._frozen||!target.alive||channel.epoch!==mapEpoch||planarDistance(a.go.position,channel.start)>.6||combatDistance(a,target)>s.range+.3||!hasLineOfSight(a.go.position,target.go.position)||!warDamageAllowed(a,target)){a._channel=null;return;}
    playAnim(a.go,'attack',{dur:duration/(hits-1)*.9});meleeContactVisual(a,target,s.clr,false);skillHit(a,target,s,damage/hits,crit);
    if(i===hits-1)a._channel=null;
  }
  hit(0);for(let i=1;i<hits;i++)scheduleAction(i*duration/(hits-1),a,()=>hit(i));
}
function projectileImpact(p,target) {
  if(p.war){resolveWarProjectile(p,target);return;}
  var s=p.skill||{},a=p.source,center=target.go.position.clone(); skillHit(a,target,s,p.dmg,p.crit);
  if(s.splash) {
    impactVisual(center,s.elem,s.clr,true);effectRing(center,s.splash,s.clr,.5);
    mobs.filter(m=>m!==target&&m.alive&&!m._isDummy&&planarDistance(center,m.go.position)-monsterReach(m)<=s.splash&&hasLineOfSight(center,m.go.position)).forEach(m=>skillHit(a,m,s,p.dmg*(s.splashMult||.6),false));
  }
  if(s.chain) {
    var hits=[target],previous=target;
    while(hits.length<s.chain) {
      var next=mobs.filter(m=>m.alive&&!m._isDummy&&!hits.includes(m)&&actorDistance(previous,m)<=(s.chainRange||5)&&hasLineOfSight(previous.go.position,m.go.position)&&hasLineOfSight(a.go.position,m.go.position)).sort((x,y)=>actorDistance(previous,x)-actorDistance(previous,y))[0];
      if(!next)break;
      skillBeam(previous.go.position,next.go.position,s.clr);skillHit(a,next,s,p.dmg*Math.pow(s.chainFalloff||.75,hits.length),false);hits.push(next);previous=next;
    }
  }
  if(s.pierce) {
    var origin=p.origin.clone(),dir=center.clone().sub(origin);dir.y=0;dir.normalize();var end=origin.clone().addScaledVector(dir,s.range);
    mobs.filter(m=>m!==target&&m.alive&&!m._isDummy&&m.go.position.clone().sub(origin).dot(dir)>0&&plDist(m.go.position,origin,end)<.8+monsterReach(m)&&hasLineOfSight(origin,m.go.position)).sort((x,y)=>planarDistance(origin,x.go.position)-planarDistance(origin,y.go.position)).slice(0,s.pierce-1).forEach((m,i)=>{skillBeam(center,m.go.position,s.clr);skillHit(a,m,s,p.dmg*Math.pow(.75,i+1),false);});
  }
}
function moveSkillActor(a,destination,range) {
  var start=a.go.position.clone(),dir=destination.clone().sub(start);dir.y=0;
  var distance=Math.min(range,dir.length());dir.normalize();
  for(var moved=0;moved<distance;moved+=.25)moveActor(a,a.go.position.clone().addScaledVector(dir,Math.min(.25,distance-moved)),1,1);
  dashVisual(start,a.go.position,actorClass(a).color);
}
