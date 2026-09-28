// Bounded, simulation-clock VFX. These functions never apply damage or move actors.
let visualEffects=null;
const VFX_CAPACITY=960;
function makeGlowTexture() {
  const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.17,'rgba(255,255,255,.8)');g.addColorStop(.5,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  return worldCanvasTexture(c);
}
function makeFlameTexture() {
  const c=document.createElement('canvas');c.width=96;c.height=160;const ctx=c.getContext('2d');
  const glow=ctx.createRadialGradient(48,115,2,48,95,68);glow.addColorStop(0,'#ffb543bb');glow.addColorStop(.5,'#ff57213a');glow.addColorStop(1,'#ff572100');ctx.fillStyle=glow;ctx.fillRect(0,0,96,160);
  const gradient=ctx.createLinearGradient(0,145,0,12);gradient.addColorStop(0,'#ffe8a4');gradient.addColorStop(.3,'#ffc052');gradient.addColorStop(.65,'#ed6832');gradient.addColorStop(1,'#a9341300');
  ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(47,147);ctx.bezierCurveTo(6,150,19,87,32,65);ctx.bezierCurveTo(25,98,47,83,44,20);ctx.bezierCurveTo(65,52,49,77,72,67);ctx.bezierCurveTo(61,107,95,125,60,146);ctx.closePath();ctx.fill();
  ctx.fillStyle='#fff2b6';ctx.beginPath();ctx.moveTo(40,143);ctx.bezierCurveTo(26,123,48,104,50,83);ctx.bezierCurveTo(67,110,60,139,50,147);ctx.closePath();ctx.fill();return worldCanvasTexture(c);
}
function particleLimit() { return gameSettings.quality==='low'?180:gameSettings.quality==='high'?960:480; }
function ensureVisualEffects() {
  if(visualEffects)return visualEffects;
  const root=new THREE.Group();root.name='Bounded visual effects';scene.add(root);
  const geometry=new THREE.BufferGeometry(),position=new Float32Array(VFX_CAPACITY*3),color=new Float32Array(VFX_CAPACITY*3),size=new Float32Array(VFX_CAPACITY),alpha=new Float32Array(VFX_CAPACITY);
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color',new THREE.BufferAttribute(color,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('size',new THREE.BufferAttribute(size,1).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('alpha',new THREE.BufferAttribute(alpha,1).setUsage(THREE.DynamicDrawUsage));
  const material=new THREE.ShaderMaterial({uniforms:{pixelScale:{value:innerHeight*renderer.getPixelRatio()}},vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'attribute float size; attribute float alpha; uniform float pixelScale; varying vec3 vColor; varying float vAlpha; void main(){vColor=color;vAlpha=alpha;vec4 view=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*view;gl_PointSize=clamp(size*pixelScale/max(1.,-view.z),1.,72.);}',
    fragmentShader:'varying vec3 vColor;varying float vAlpha;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.||vAlpha<.005)discard;float glow=pow(1.-d,1.7);gl_FragColor=vec4(vColor,glow*vAlpha);#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
      .replace(';#include',';\n#include')});
  const points=new THREE.Points(geometry,material);points.frustumCulled=false;root.add(points);
  visualEffects={root,points,position,color,size,alpha,velocity:new Float32Array(VFX_CAPACITY*3),life:new Float32Array(VFX_CAPACITY),maxLife:new Float32Array(VFX_CAPACITY),gravity:new Float32Array(VFX_CAPACITY),cursor:0,shapes:[],ambient:null};
  return visualEffects;
}
function emitVisualParticles(pos,hex,count,options={}) {
  const fx=ensureVisualEffects(),color=new THREE.Color(hex),limit=particleLimit();
  count=Math.ceil(count*(gameSettings.quality==='low'?.4:gameSettings.quality==='high'?1:.7));
  for(let n=0;n<count;n++) {
    const i=fx.cursor++%limit,j=i*3,angle=vRandom()*Math.PI*2,speed=(options.speed||2)*(.3+vRandom()*.7);
    fx.position[j]=pos.x+(vRandom()-.5)*(options.spread||.15);fx.position[j+1]=pos.y;fx.position[j+2]=pos.z+(vRandom()-.5)*(options.spread||.15);
    fx.color[j]=color.r;fx.color[j+1]=color.g;fx.color[j+2]=color.b;
    fx.velocity[j]=Math.cos(angle)*speed;fx.velocity[j+1]=(options.rise??2)*( .4+vRandom());fx.velocity[j+2]=Math.sin(angle)*speed;
    fx.life[i]=fx.maxLife[i]=(options.life||.55)*(.65+vRandom()*.65);fx.size[i]=options.size||.12;fx.alpha[i]=1;fx.gravity[i]=options.gravity??3;
  }
}
function fxMaterial(color,opacity=.7) { return new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}); }
function addVisualShape(go,life,tick) {
  const fx=ensureVisualEffects(),max=gameSettings.quality==='low'?28:70;
  if(fx.shapes.length>=max){const index=fx.shapes.findIndex(s=>!s.go.userData.combatPriority),old=fx.shapes.splice(Math.max(0,index),1)[0];disposeObject(old.go);}
  fx.root.add(go);fx.shapes.push({go,life,max:life,tick});return go;
}
function spellRing(pos,radius,color,life=.5,expand=true) {
  const go=new THREE.Mesh(new THREE.RingGeometry(Math.max(.03,radius-.065),radius,48),fxMaterial(color,.6));
  go.rotation.x=-Math.PI/2;go.position.set(pos.x,.13,pos.z);
  addVisualShape(go,life,(go,t)=>{go.material.opacity=.6*(1-t);if(expand)go.scale.setScalar(.4+t*.8);});return go;
}
function runeSigil(pos,radius,color,life=.6) {
  const group=new THREE.Group();group.position.set(pos.x,.14,pos.z);const material=fxMaterial(color,.55);
  const ring=vMesh(group,new THREE.RingGeometry(radius*.9,radius,48),material,0,0,0,[-Math.PI/2,0,0]);ring.castShadow=false;
  for(let i=0;i<8;i++){const angle=i*Math.PI/4;const r=vMesh(group,new THREE.PlaneGeometry(.055,radius*.2),material,Math.cos(angle)*radius*.72,.006,Math.sin(angle)*radius*.72,[-Math.PI/2,0,-angle]);r.castShadow=false;}
  addVisualShape(group,life,(g,t)=>{g.rotation.y=t*.35;material.opacity=.55*(1-t);});return group;
}
function castVisual(actor,skill,duration) {
  const color=skill.dmgMult<0?0x80d9ff:skill.clr||0xc8baff;
  runeSigil(actor.go.position,.85,color,duration+.15);
  const pos=actor.go.position.clone();pos.y+=.25;emitVisualParticles(pos,color,12,{speed:.4,rise:2,gravity:-1,life:duration+.2,size:.075,spread:1});
}
function impactVisual(pos,element,color,strong) {
  color=element==='fire'?0xffa452:element==='ice'?0xa1eeff:element==='lightning'?0xfaf2be:element==='poison'?0x9bd77b:color||0xf2d9ae;
  const point=pos.clone();point.y+=1;emitVisualParticles(point,color,strong?24:9,{speed:strong?4:2.4,life:.4,size:strong?.17:.1,rise:1.7});
  if(strong)spellRing(pos,1.1,color,.35);
}
function slashVisual(from,to,color,large=false) {
  const group=new THREE.Group(),material=fxMaterial(color,.8),radius=large?2.4:1.3;
  group.position.copy(from);group.position.y+=1;group.rotation.y=Math.atan2(to.x-from.x,to.z-from.z);
  const arc=vMesh(group,new THREE.TorusGeometry(radius,large?.07:.045,4,28,Math.PI*1.15),material,0,0,.3,[Math.PI/2,0,-Math.PI*.57]);arc.castShadow=false;
  const inner=vMesh(group,new THREE.TorusGeometry(radius*.87,.015,3,24,Math.PI),fxMaterial(0xfff4d8,.7),0,.04,.3,[Math.PI/2,0,-Math.PI*.5]);inner.castShadow=false;
  addVisualShape(group,.27,(g,t)=>{g.rotation.z=Math.sin(t*Math.PI)*.18;arc.rotation.z+=.08;material.opacity=(1-t)*.8;inner.material.opacity=(1-t)*.7;});
}
function lightningVisual(from,to,color=0xd8ecff) {
  const points=[],dir=to.clone().sub(from);
  for(let i=0;i<=8;i++){const p=from.clone().addScaledVector(dir,i/8);if(i>0&&i<8){p.x+=(vRandom()-.5)*.65;p.z+=(vRandom()-.5)*.65;}points.push(p);}
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}));
  addVisualShape(line,.25,(l,t)=>l.material.opacity=1-t);emitVisualParticles(to,color,10,{speed:3,life:.3,rise:1,size:.11});
}
function healVisual(target,amount) {
  if(amount<=0||!target.go)return;
  const fx=ensureVisualEffects(),existing=fx.shapes.find(s=>s.go.userData.healedActor===target);
  if(existing){existing.life=existing.max=1.2;return;}
  const group=new THREE.Group(),blue=fxMaterial(0x479bff,.75),cyan=fxMaterial(0x8feaff,.85),fill=fxMaterial(0x2479ed,.17),pos=target.go.position;
  // Solid alpha blending preserves blue on sunlit terrain; additive rings wash out to white.
  [blue,cyan,fill].forEach(m=>{m.blending=THREE.NormalBlending;m.toneMapped=false;m.fog=false;});
  group.name='Healing circle';group.userData.combatPriority=true;group.userData.healedActor=target;group.position.set(pos.x,.15,pos.z);
  vMesh(group,new THREE.CircleGeometry(1.12,40),fill,0,0,0,[-Math.PI/2,0,0]);
  vMesh(group,new THREE.RingGeometry(1.04,1.12,48),blue,0,.008,0,[-Math.PI/2,0,0]);
  const inner=vMesh(group,new THREE.RingGeometry(.69,.72,40),cyan,0,.014,0,[-Math.PI/2,0,0]);
  vMesh(group,new THREE.PlaneGeometry(.12,.84),cyan,0,.02,0,[-Math.PI/2,0,0]);vMesh(group,new THREE.PlaneGeometry(.84,.12),cyan,0,.02,0,[-Math.PI/2,0,0]);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;vMesh(group,new THREE.PlaneGeometry(.07,.19),cyan,Math.cos(a)*.9,.02,Math.sin(a)*.9,[-Math.PI/2,0,-a]);}
  const motes=[];for(let i=0;i<6;i++){const a=i*Math.PI/3;const mote=vMesh(group,new THREE.OctahedronGeometry(.055,0),cyan,Math.cos(a)*.63,.1,Math.sin(a)*.63);motes.push(mote);}
  addVisualShape(group,1.2,(g,t)=>{g.position.set(target.go.position.x,.15,target.go.position.z);const fade=Math.min(1,(1-t)*5),phase=gameTime*1.5;blue.opacity=.8*fade;cyan.opacity=.9*fade;fill.opacity=.18*fade;inner.scale.setScalar(1+Math.sin(phase*4)*.06);motes.forEach((m,i)=>{m.position.y=.15+(phase+i/6)%1.2;m.rotation.y=phase*4;});});
  emitVisualParticles(pos.clone().add(new THREE.Vector3(0,.1,0)),0x80d9ff,16,{speed:.25,rise:1.7,gravity:0,life:.9,size:.09,spread:1.2});
}
function priestCastVisual(a,s,duration,active) {
  const group=new THREE.Group(),color=s.dmgMult<0?0x69cfff:0xf7d889,material=fxMaterial(color,.8);
  group.name='Priest casting';group.userData.combatPriority=true;
  const orb=vMesh(group,new THREE.OctahedronGeometry(.15,0),material,0,2.9,0);
  const ring=vMesh(group,new THREE.TorusGeometry(.5,.035,5,32),material,0,2.65,0,[-Math.PI/2,0,0]);
  addVisualShape(group,duration,(g,t)=>{g.visible=active()&&actorAlive(a);g.position.copy(a.go.position);ring.rotation.z=t*Math.PI*2;ring.scale.setScalar(.5+t);orb.scale.setScalar(.6+t*1.2);});group.position.copy(a.go.position);
}
function blessingVisual(a,s){runeSigil(a.go.position,1.4,s.clr||0xffdf8a,1);emitVisualParticles(a.go.position,s.clr||0xffdf8a,15,{rise:2,life:.8,spread:1});}

function meleeContactVisual(actor,target,color,strong) {
  const rogue=actorClassKey(actor)==='assassin',side=actor.go.userData.swingCounter%2?1:-1;
  slashVisual(actor.go.position,target.go.position,color,strong&&!rogue);
  const point=target.go.position.clone().add(new THREE.Vector3(0,1.05,0)),start=point.clone().add(new THREE.Vector3(-side*.55,.35,-.12)),end=point.clone().add(new THREE.Vector3(side*.55,-.35,.12));
  const cut=new THREE.Line(new THREE.BufferGeometry().setFromPoints([start,point,end]),new THREE.LineBasicMaterial({color:rogue?0xcde8ff:0xffe2ac,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));
  cut.name='Contact slash';addVisualShape(cut,.18,(g,t)=>g.material.opacity=.95*(1-t));
}
function combatImpact(source,target,element,crit) {
  const local=source===P,dir=source?.go?target.go.position.clone().sub(source.go.position):new THREE.Vector3(0,0,-1);
  if((target.go.userData.nextImpact||0)>gameTime)return;
  target.go.userData.nextImpact=gameTime+.07;
  impactVisual(target.go.position,element,local?0xddeeff:null,local&&crit);
  playAnim(target.go,'hit',{direction:dir,strength:target._isBoss?.35:crit?1.2:.8});
  if(local){playGameSound(crit?'critical':'impact');if(crit)addShake(.06);}
}
function dashVisual(from,to,color) {
  const delta=to.clone().sub(from),distance=delta.length();if(distance<.1)return;
  const curve=new THREE.LineCurve3(from.clone().add(new THREE.Vector3(0,.7,0)),to.clone().add(new THREE.Vector3(0,.7,0)));
  const trail=new THREE.Mesh(new THREE.TubeGeometry(curve,2,.045,5,false),fxMaterial(color,.7));
  addVisualShape(trail,.3,(g,t)=>g.material.opacity=.7*(1-t));spellRing(from,.65,color,.4);spellRing(to,1,color,.45);
  for(let i=0;i<Math.min(15,distance*2);i++)emitVisualParticles(from.clone().addScaledVector(delta,i/Math.max(1,distance*2)),color,1,{speed:.1,rise:1.6,life:.4,size:.1});
}
function skillVisual(actor,skill,center) {
  const color=skill.clr||0xbfc5ee,radius=Math.min(12,skill.range||2),ultimate=!!skill.ultimate;
  if(skill.dmgMult<0){runeSigil(center,Math.max(1,radius),0x80d9ff,.9);return;}
  if(skill.type==='buff'||skill.type==='stealth'){runeSigil(center,1.3,color,.8);emitVisualParticles(center.clone().add(new THREE.Vector3(0,.2,0)),color,24,{rise:3,speed:.5,gravity:0,life:1,size:.1});return;}
  if(skill.type==='melee')return;
  spellRing(center,radius,color,ultimate?.9:.6);
  if(skill.elem==='ice') {
    runeSigil(center,radius*.86,0xa2ebff,.9);
    const count=gameSettings.quality==='low'?7:15;
    for(let i=0;i<count;i++){
      const a=i/count*Math.PI*2,r=radius*(.35+vRandom()*.55),h=.6+vRandom()*1.4;
      const spike=new THREE.Mesh(new THREE.ConeGeometry(.16,h,5),fxMaterial(0xa3edff,.75));spike.position.set(center.x+Math.cos(a)*r,.05,center.z+Math.sin(a)*r);
      addVisualShape(spike,.8,(g,t)=>{g.scale.y=Math.min(1,t*7);g.position.y=h*g.scale.y*.5;g.material.opacity=.75*(1-t);});
    }
  } else if(skill.elem==='lightning') {
    for(let i=0;i<(ultimate?7:3);i++){const a=vRandom()*Math.PI*2,r=vRandom()*radius,p=center.clone().add(new THREE.Vector3(Math.cos(a)*r,.1,Math.sin(a)*r));lightningVisual(p.clone().add(new THREE.Vector3(1,8,-1)),p,color);}
    runeSigil(center,radius*.65,0xffedb8,.7);
  } else if(skill.elem==='fire') {
    for(let i=0;i<(ultimate?7:4);i++){
      const a=vRandom()*Math.PI*2,r=vRandom()*radius*.8,p=center.clone().add(new THREE.Vector3(Math.cos(a)*r,.2,Math.sin(a)*r));
      const pillar=new THREE.Sprite(new THREE.SpriteMaterial({map:makeFlameTexture(),transparent:true,opacity:.9,depthWrite:false}));pillar.position.copy(p).add(new THREE.Vector3(0,1.3,0));pillar.scale.set(2,3.4,1);
      addVisualShape(pillar,.72,(g,t)=>{g.scale.set((1.1+Math.sin(t*Math.PI))*1.3,(1+Math.sin(t*Math.PI))*2.1,1);g.material.opacity=.9*(1-t);});
      emitVisualParticles(p,0xffa757,16,{speed:2,rise:5,gravity:4,life:.7,size:.15});
    }
    const burst=new THREE.Sprite(new THREE.SpriteMaterial({map:makeGlowTexture(),color:0xff9b44,transparent:true,opacity:.48,depthWrite:false,blending:THREE.AdditiveBlending}));burst.position.copy(center).add(new THREE.Vector3(0,.7,0));burst.scale.set(radius*1.5,radius*.8,1);
    addVisualShape(burst,.3,(g,t)=>g.material.opacity=.48*(1-t));
  } else if(skill.ult==='earthshaker') {
    for(let i=0;i<3;i++)spellRing(center,radius*(.3+i*.3),0xf7cd8b,.6+i*.15);
    emitVisualParticles(center.clone().add(new THREE.Vector3(0,.1,0)),0xc9aa7e,70,{spread:radius,speed:6,rise:6,life:.85,size:.2,gravity:12});
  } else if(skill.ult==='arrowrain'||actorClassKey(actor)==='archer'&&skill.id===11) {
    for(let i=0;i<18;i++){
      const a=vRandom()*Math.PI*2,r=vRandom()*radius,p=center.clone().add(new THREE.Vector3(Math.cos(a)*r,.1,Math.sin(a)*r));
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([p.clone().add(new THREE.Vector3(-.7,3.5,-.7)),p]),new THREE.LineBasicMaterial({color:0xb9eac9,transparent:true,opacity:.75,depthWrite:false}));
      addVisualShape(line,.5,(g,t)=>g.material.opacity=.75*(1-t));emitVisualParticles(p,0xc5f4d6,2,{speed:1.7,life:.4,size:.1});
    }
  } else {
    runeSigil(center,radius*.8,color,.7);emitVisualParticles(center.clone().add(new THREE.Vector3(0,.5,0)),color,ultimate?60:25,{spread:radius,speed:3,life:.65,rise:1.5,size:.12});
  }
}
function decorateProjectile(go,element,color,arrow) {
  go.userData.visualColor=color;go.userData.visualElement=element;go.userData.visualArrow=arrow;
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:makeGlowTexture(),color,transparent:true,opacity:arrow?.16:.23,depthWrite:false,blending:THREE.AdditiveBlending}));glow.scale.setScalar(arrow?.45:.65);go.add(glow);
}
function projectileVisual(projectile,dt) {
  projectile._vfxClock=(projectile._vfxClock||0)-dt;
  if(projectile._vfxClock<=0){projectile._vfxClock=gameSettings.quality==='low'?.12:.045;emitVisualParticles(projectile.go.position,projectile.go.userData.visualColor||0xbddaff,2,{speed:.12,rise:.1,gravity:0,life:.24,size:.12});}
}
function decorateHazard(h) {
  const points=[];
  if(h.shape==='cone') {
    points.push(new THREE.Vector3(0,0,.008));
    // The parent is rotated onto the ground; use its original XY geometry angles.
    for(let i=0;i<=32;i++){const a=h.angle-3*Math.PI/4+i/32*Math.PI/2;points.push(new THREE.Vector3(Math.cos(a)*h.radius,Math.sin(a)*h.radius,.008));}
  } else for(let i=0;i<64;i++){const a=i*Math.PI/32;points.push(new THREE.Vector3(Math.cos(a)*h.radius,Math.sin(a)*h.radius,.008));}
  const edge=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xffce8b,transparent:true,opacity:1,depthTest:false}));edge.renderOrder=20;h.go.add(edge);
  if(h.shape==='donut') {
    const inner=new THREE.Mesh(new THREE.RingGeometry(h.inner-.055,h.inner,48),new THREE.MeshBasicMaterial({color:0xffce8b,side:THREE.DoubleSide,depthWrite:false}));inner.position.z=.009;h.go.add(inner);
  }
  h.go.renderOrder=12;
}
function createAmbientMotes(key,palette) {
  const fx=ensureVisualEffects();fx.ambient={key,color:key==='ice_cavern'?0xd4f3ff:palette.accent,timer:0};
}
function tickVisualEffects(dt) {
  const fx=visualEffects;if(!fx)return;
  const limit=particleLimit();fx.points.material.uniforms.pixelScale.value=innerHeight*renderer.getPixelRatio();
  for(let i=0;i<VFX_CAPACITY;i++) {
    if(i>=limit||fx.life[i]<=0){fx.alpha[i]=0;continue;}fx.life[i]-=dt;const j=i*3;
    fx.position[j]+=fx.velocity[j]*dt;fx.position[j+1]+=fx.velocity[j+1]*dt;fx.position[j+2]+=fx.velocity[j+2]*dt;fx.velocity[j+1]-=fx.gravity[i]*dt;
    fx.alpha[i]=Math.max(0,fx.life[i]/fx.maxLife[i])*.85;
  }
  Object.values(fx.points.geometry.attributes).forEach(a=>a.needsUpdate=true);
  for(let i=fx.shapes.length-1;i>=0;i--){const s=fx.shapes[i];s.life-=dt;if(s.life<=0){disposeObject(s.go);fx.shapes.splice(i,1);}else s.tick(s.go,1-s.life/s.max);}
  if(fx.ambient&&P.go&&gameSettings.quality!=='low') {
    fx.ambient.timer-=dt;
    if(fx.ambient.timer<=0){fx.ambient.timer=.18;const snowy=fx.ambient.key==='ice_cavern';
      emitVisualParticles(P.go.position.clone().add(new THREE.Vector3((vRandom()-.5)*26,snowy?8:1+vRandom()*3,(vRandom()-.5)*26)),fx.ambient.color,2,{size:snowy?.055:.035,life:4,speed:.12,rise:snowy?-1.4:.1,gravity:0});}
  }
}
function clearVisualEffects() { if(visualEffects){disposeObject(visualEffects.root);visualEffects=null;} }
