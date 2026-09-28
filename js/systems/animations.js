// Joint animation is visual-only: collision positions remain on the ground.
var _anims={};
function _easeOut(t){return 1-Math.pow(1-t,3);}
function _easeInOut(t){return t<.5?2*t*t:-1+(4-2*t)*t;}
function _lerp(a,b,t){return a+(b-a)*t;}
function rememberActorMaterials(obj) {
  const seen=new Set(),states=[];
  obj.traverse(o=>{const m=o.material;if(!o.isMesh||!m||!m.color||seen.has(m))return;seen.add(m);
    states.push({material:m,color:m.color.clone(),emissive:m.emissive&&m.emissive.clone(),intensity:m.emissiveIntensity,opacity:m.opacity,transparent:m.transparent});});
  obj.userData.materialStates=states;return states;
}
function restoreActorMaterials(obj) {
  (obj.userData.materialStates||[]).forEach(s=>{s.material.color.copy(s.color);if(s.emissive){s.material.emissive.copy(s.emissive);s.material.emissiveIntensity=s.intensity;}s.material.opacity=s.opacity;s.material.transparent=s.transparent;});
}
function _restoreLimbs(a) {
  const rig=a.obj&&a.obj.userData.rig;if(!rig)return;
  rig.arms.forEach(arm=>arm.rotation.set(0,0,0));rig.torso.rotation.set(0,0,0);rig.body.rotation.set(0,0,0);
  rig.body.position.x=0;rig.body.position.z=0;
}
function playAnim(obj,type,opts={}) {
  if(!obj)return;
  if(!obj.userData.materialStates)rememberActorMaterials(obj);
  if(type==='hit'){
    obj.userData.hitFlash=.16;
    const direction=(opts.direction||new THREE.Vector3(0,0,-1)).clone().applyAxisAngle(new THREE.Vector3(0,1,0),-obj.rotation.y).normalize();
    obj.userData.hitReaction={left:.23,duration:.23,direction,strength:opts.strength||1};return;
  }
  const existing=_anims[obj.uuid];
  if(existing&&existing.type===type&&existing.t<existing.dur&&type!=='die')return;
  if(existing)_finishAnim(existing);
  _anims[obj.uuid]={obj,type,t:0,dur:opts.dur||.4,data:opts,origY:obj.position.y,
    origRx:obj.rotation.x,origScale:obj.scale.clone(),swing:(obj.userData.swingCounter=(obj.userData.swingCounter||0)+1)%2};
}
function poseHero(obj,dt,alive=true) {
  const rig=obj.userData.rig;if(!rig)return;
  const previous=obj.userData.lastVisualPosition||obj.position.clone();
  const distance=Math.hypot(obj.position.x-previous.x,obj.position.z-previous.z);
  obj.userData.lastVisualPosition=obj.position.clone();
  const moving=alive&&distance>.003&&distance<3,speed=Math.min(1,distance/Math.max(.001,dt)/5);
  obj.userData.gait=(obj.userData.gait||0)+(moving?dt*(8+speed*4):dt*2);
  const gait=obj.userData.gait,blend=obj.userData.runBlend=_lerp(obj.userData.runBlend||0,moving?1:0,Math.min(1,dt*12));
  rig.body.position.y=alive?(Math.abs(Math.sin(gait))*.055*blend+Math.sin(gameTime*2+obj.id)*.012*(1-blend)):0;
  rig.body.position.x=0;rig.body.position.z=0;rig.head.rotation.x=0;
  rig.body.rotation.x=.12*blend;rig.body.rotation.z=Math.cos(gait)*.025*blend;
  rig.torso.rotation.set(0,Math.cos(gait)*.07*blend,0);
  rig.legs.forEach((leg,i)=>{const stride=Math.sin(gait+i*Math.PI);leg.rotation.x=stride*.65*blend;rig.knees[i].rotation.x=Math.max(0,-stride)*.7*blend;});
  rig.arms.forEach((arm,i)=>arm.rotation.set(-Math.sin(gait+i*Math.PI)*.48*blend-.07,0,(i===0?.08:-.08)));
  rig.cape.rotation.x=.17+blend*.38+Math.sin(gait*.9)*.09;rig.cape.rotation.z=Math.sin(gait*.65)*.04;
  if(!alive){rig.body.rotation.x=-.65;rig.body.position.y=-.4;rig.arms.forEach(arm=>arm.rotation.x=-.5);}
  tickEquipmentArt(obj,dt);
}
function poseAction(a,t) {
  const obj=a.obj,rig=obj.userData.rig,s=Math.sin(t*Math.PI);
  if(a.type==='spawn'){obj.scale.copy(a.origScale).multiplyScalar(_easeOut(t));return;}
  if(a.type==='die'){obj.scale.copy(a.origScale).multiplyScalar(1-t);obj.rotation.x=a.origRx+t*Math.PI*.45;return;}
  if(obj.userData.monsterRig){poseMonsterAction(a,t);return;}
  if(!rig){obj.scale.copy(a.origScale).multiplyScalar(1+s*(a.type==='attack'?.07:.035));return;}
  if(a.type==='attack') {
    if(obj.userData.cls==='archer'){
      rig.arms[0].rotation.x=-1.25;rig.arms[0].rotation.y=.4;
      rig.arms[1].rotation.x=-.9;rig.arms[1].rotation.y=-.7*s;rig.torso.rotation.y=-.3;
    } else if(obj.userData.cls==='assassin') {
      const phase=t<.31?t/.31:1-_easeOut((t-.31)/.69),side=a.swing?1:-1,lead=a.swing?1:0,other=1-lead;
      rig.arms[lead].rotation.set(-.35-phase*1.65,side*(.3-phase*.95),side*(.18-phase*.85));
      rig.arms[other].rotation.set(-.4-phase*.6,-side*.35,-side*(.2+phase*.3));
      rig.torso.rotation.y=side*(phase*.55-.12);rig.body.rotation.x=.12+phase*.18;
      rig.body.position.z=phase*.42;rig.body.position.y-=phase*.08;
    } else {
      const swing=t<.28?-1.3*_easeOut(t/.28):t<.66?-1.3+2.5*_easeOut((t-.28)/.38):1.2*(1-_easeOut((t-.66)/.34));
      rig.arms[1].rotation.x=swing;rig.arms[1].rotation.z=-.2+s*(a.swing?-.65:.5);
      rig.arms[0].rotation.x=swing*(obj.userData.cls==='assassin'?.85:.25);
      rig.torso.rotation.y=s*(a.swing?-.22:.22);rig.body.rotation.x+=s*.12;
    }
  } else if(a.type==='cast'){
    rig.arms[0].rotation.x=-1.45*s-.12;rig.arms[1].rotation.x=-1.05*s-.12;
    rig.arms[0].rotation.z=.45*s;rig.arms[1].rotation.z=-.35*s;
    rig.head.rotation.x=-.08*s;rig.body.position.y+=s*.04;
  }
}
function _finishAnim(a) {
  if(a.type==='die')return;
  a.obj.scale.copy(a.origScale);a.obj.rotation.x=a.origRx;
  const rig=a.obj.userData.rig;if(rig)rig.head.rotation.x=0;
  const monster=a.obj.userData.monsterRig;if(monster){monster.model.position.z=0;monster.core.rotation.x=0;monster.head.rotation.x=0;monster.arms.forEach(arm=>arm.rotation.set(0,0,0));}
  _restoreLimbs(a);restoreActorMaterials(a.obj);
}
function tickAnims(dt) {
  // Keep distant battlefield actors simulating, but skip their render trees and
  // skeletal poses. The expanded frontier is much larger than the camera view.
  companions.concat(mobs).forEach(a=>{if(!a.go)return;var hidden=P.map==='warfront'&&P.go&&planarDistance(P.go.position,a.go.position)>70;if(hidden||a.go.userData.distanceHidden)a.go.visible=!hidden;a.go.userData.distanceHidden=hidden;});
  if(P.go)poseHero(P.go,dt,!P.dead);
  companions.forEach(c=>{if(c.go&&c.go.parent&&c.go.visible)poseHero(c.go,dt,c.alive);});
  mobs.forEach(m=>{if(m.alive&&m.go?.visible)(m.go.userData.rig?poseHero:poseMonster)(m.go,m._frozen||m._stunned?0:dt);});
  const objects=[];if(P.go)objects.push(P.go);companions.forEach(c=>{if(c.go&&c.go.parent&&c.go.visible)objects.push(c.go);});mobs.forEach(m=>{if(m.alive&&m.go?.visible)objects.push(m.go);});
  objects.forEach(obj=>{
    if(!obj.userData.materialStates)rememberActorMaterials(obj);
    restoreActorMaterials(obj);
    var actor=obj===P.go?P:companions.find(c=>c.go===obj);
    if(actor?._stealthUntil>gameTime)obj.userData.materialStates.forEach(s=>{s.material.transparent=true;s.material.opacity=s.opacity*(actor===P?.28:.18);});
    if(obj.userData.hitFlash>0){obj.userData.hitFlash=Math.max(0,obj.userData.hitFlash-dt);
      obj.userData.materialStates.forEach(s=>s.material.color.copy(s.color).lerp(new THREE.Color(0xffd2b6),obj.userData.hitFlash/.16*.48));}
  });
  for(const id of Object.keys(_anims)){const a=_anims[id];a.t+=dt;poseAction(a,Math.min(1,a.t/a.dur));if(a.t>=a.dur){_finishAnim(a);delete _anims[id];}}
  // Add a short visual recoil after the action pose; it never moves collision roots
  // or cancels an attack, so repeated hits cannot stun-lock an actor.
  objects.forEach(obj=>{
    const hit=obj.userData.hitReaction;if(!hit)return;
    hit.left=Math.max(0,hit.left-dt);const pulse=Math.sin((1-hit.left/hit.duration)*Math.PI)*hit.strength;
    const rig=obj.userData.rig,monster=obj.userData.monsterRig,body=rig?rig.body:monster?.model;
    if(body){body.position.x+=hit.direction.x*.16*pulse;body.position.z+=hit.direction.z*.16*pulse;const core=rig?rig.torso:monster.core;core.rotation.x+=hit.direction.z*.17*pulse;core.rotation.z-=hit.direction.x*.15*pulse;}
    if(!hit.left)delete obj.userData.hitReaction;
  });
  mobs.forEach(m=>{if(m.alive&&m.go&&!m.go.userData.monsterRig&&!_anims[m.go.uuid])m.go.position.y=(m.go.userData._baseY??.05)+Math.sin(gameTime*2+m.go.id)*.025;});
}
