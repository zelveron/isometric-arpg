// Small jointed models, with equipment parented to the moving body part.
const HERO_PALETTES={
  warrior:{cloth:0x713e40,leather:0x473a31,metal:0x7d909c,trim:0xc6a76b},
  assassin:{cloth:0x263e43,leather:0x28303b,metal:0x718e96,trim:0x72bdad},
  archer:{cloth:0x526644,leather:0x514235,metal:0x859781,trim:0xcfb982},
  mage:{cloth:0x51456f,leather:0x363347,metal:0x7e88ad,trim:0xc4acd9},
  priest:{cloth:0xc7c4a9,leather:0x625247,metal:0xb4bebd,trim:0xd4af65}
};
function heroJoint(parent,name,x,y,z) { const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g; }
function attachActorHealthBar(g,width,height,color) {
  const billboard=new THREE.Group();billboard.position.y=height;g.add(billboard);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(width+.06,.12),new THREE.MeshBasicMaterial({color:0x18252b,side:THREE.DoubleSide}));billboard.add(back);
  const fill=new THREE.Mesh(new THREE.PlaneGeometry(width,.07),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));fill.position.z=.012;billboard.add(fill);
  g.userData.healthBillboard=billboard;g.userData.bar=fill;return fill;
}
function makeHeroModel(cd,opts={}) {
  const cls=cd.name.toLowerCase(),p=HERO_PALETTES[cls]||HERO_PALETTES.warrior;
  const g=new THREE.Group(),body=heroJoint(g,'body',0,0,0),torso=heroJoint(body,'torso',0,1.23,0);
  const orc=opts.faction==='orc';
  const cloth=vMaterial(p.cloth),leather=vMaterial(p.leather),steel=vMaterial(p.metal,.58),trim=vMaterial(p.trim,.55),skin=vMaterial(orc?[0x839577,0x72846e,0x98a083][(opts.variant||0)%3]:0xd0a285);
  const heavy=cls==='warrior',robe=cls==='mage'||cls==='priest';
  const chest=vMesh(torso,new THREE.CylinderGeometry(heavy?.34:.27,.24,.65,6),cloth,0,0,0);chest.scale.z=.68;
  vBox(torso,leather,0,-.29,0,.58,.13,.39);vBox(torso,trim,0,-.29,.21,.15,.14,.035);
  const head=heroJoint(torso,'head',0,.65,0);
  const face=vMesh(head,new THREE.IcosahedronGeometry(.245,1),skin,0,0,.025);face.scale.set(.86,1.13,.9);
  vBox(head,vMaterial(0x322d2a),0,.17,-.035,.4,.12,.33);
  for(const side of [-1,1]) {
    vBox(head,vMaterial(0x242d35),side*.087,.025,.226,.062,.032,.015);
    vBox(head,skin,side*.087,.07,.222,.085,.038,.03,[0,0,side*.1]);
  }
  vMesh(head,new THREE.ConeGeometry(.037,.075,4),skin,0,-.03,.242,[Math.PI/2,0,0]);
  if(orc){
    // Upright adventurers with readable faces, small tusks and tailored class gear.
    const ivory=vMaterial(0xe1d6b5),clan=vMaterial(0x933c40);
    for(const side of [-1,1]){
      vMesh(head,new THREE.ConeGeometry(.075,.23,4),skin,side*.26,.015,-.015,[0,0,-side*1.12]);
      vMesh(head,new THREE.ConeGeometry(.025,.085,5),ivory,side*.10,-.12,.234,[.18,0,-side*.15]);
    }
    vBox(torso,clan,0,-.05,.247,.24,.5,.025);
    vBox(torso,trim,0,.07,.266,.04,.16,.014,[0,0,.65]);
  }
  const arms=[],hands=[],legs=[],knees=[],defaults={helmet:[],chest:[],shoulders:[],boots:[],gloves:[]};
  for(const side of [-1,1]) {
    const arm=heroJoint(torso,side<0?'left-arm':'right-arm',side*(heavy?.39:.34),.24,0);arms.push(arm);
    vMesh(arm,new THREE.CylinderGeometry(.105,.09,.33,6),cloth,0,-.16,0);
    const elbow=heroJoint(arm,'elbow',0,-.33,0);elbow.rotation.x=-.13;
    vMesh(elbow,new THREE.CylinderGeometry(.084,.07,.3,6),leather,0,-.15,0);
    const hand=heroJoint(elbow,'hand',0,-.32,.015);hands.push(hand);vMesh(hand,new THREE.IcosahedronGeometry(.084,0),skin);
    const pauldron=vMesh(arm,new THREE.SphereGeometry(heavy?.2:.145,6,4,0,Math.PI*2,0,Math.PI*.65),heavy?steel:leather,0,.025,0);defaults.shoulders.push(pauldron);
    const leg=heroJoint(body,side<0?'left-leg':'right-leg',side*.145,.88,0);legs.push(leg);
    vMesh(leg,new THREE.CylinderGeometry(.115,.09,.36,6),leather,0,-.18,0);
    const knee=heroJoint(leg,'knee',0,-.36,0);knees.push(knee);
    vMesh(knee,new THREE.CylinderGeometry(.09,.075,.32,6),cloth,0,-.16,0);
    const boot=vBox(knee,leather,0,-.33,.065,.2,.2,.36);defaults.boots.push(boot);
    vMesh(knee,new THREE.IcosahedronGeometry(.12,0),heavy?steel:leather,0,-.02,.06);
  }
  if(robe) {
    const skirt=vMesh(body,new THREE.CylinderGeometry(.24,.39,.64,8,1,true),cloth,0,.74,0);skirt.scale.z=.76;
    for(const side of [-1,1])vBox(body,trim,side*.19,.76,.265,.045,.59,.035,[0,0,side*.15]);
  }
  const cape=heroJoint(torso,'cape',0,.29,-.23);
  const fabric=new THREE.PlaneGeometry(heavy?.69:.52,heavy?1.03:.78,4,5),positions=fabric.attributes.position;
  for(let i=0;i<positions.count;i++){const x=positions.getX(i),y=positions.getY(i);positions.setZ(i,Math.cos(x*14)*.025);positions.setY(i,y-(heavy?.5:.36));}
  fabric.computeVertexNormals();const capeMat=cloth.clone();capeMat.side=THREE.DoubleSide;
  vMesh(cape,fabric,capeMat,0,0,-.08);cape.rotation.x=.15;
  if(cls==='mage') {
    defaults.helmet.push(vMesh(head,new THREE.CylinderGeometry(.37,.37,.055,10),cloth,0,.15,0));
    defaults.helmet.push(vMesh(head,new THREE.ConeGeometry(.24,.55,7),cloth,.04,.42,0,[0,0,-.16]));
    vMesh(head,new THREE.TorusGeometry(.24,.025,5,12),trim,0,.21,0,[Math.PI/2,0,0]);
  } else if(cls==='assassin'||cls==='archer') {
    const hood=vMesh(head,new THREE.SphereGeometry(.29,8,6,Math.PI*.15,Math.PI*1.7,0,Math.PI*.7),cloth,0,.1,-.015);defaults.helmet.push(hood);
    if(cls==='assassin')vBox(head,leather,0,-.105,.22,.3,.15,.08);
    if(cls==='archer') {
      vMesh(torso,new THREE.CylinderGeometry(.12,.1,.65,7),leather,-.27,-.02,-.32,[0,0,-.22]);
      for(let i=0;i<4;i++){vRod(torso,trim,[-.38+i*.06,.18,-.31],[-.38+i*.06,.58,-.31],.015);vBox(torso,cloth,-.38+i*.06,.53,-.31,.06,.13,.03);}
    }
  } else if(heavy) {
    defaults.helmet.push(vMesh(head,new THREE.SphereGeometry(.28,8,6,0,Math.PI*2,0,Math.PI*.55),steel,0,.11,0));
    defaults.helmet.push(vBox(head,steel,0,.04,.247,.075,.29,.05));
  } else {
    vMesh(head,new THREE.TorusGeometry(.3,.025,6,24),vMaterial(p.trim,.4,.35),0,.38,0,[Math.PI/2,0,0]);
    vBox(torso,trim,0,.06,.25,.07,.31,.035);vBox(torso,trim,0,.13,.26,.24,.055,.035);
  }
  g.userData={cls,faction:opts.faction||'human',actorScale:1.2,barHeight:2.8,rig:{body,torso,head,arms,hands,legs,knees,cape,defaults},gearRoots:[],upgradeNodes:[],_baseY:.05};
  g.scale.setScalar(g.userData.actorScale);
  g.name=cd.name;return g;
}
function gearArt(item) {
  const tier=['c','r','e','l','u'].indexOf(item.tier),rank=item.upg||0;
  const metals=[0x88969c,0x759cac,0x8d92b6,0xb5aa87,0xb3bccb],trims=[0x5d5650,0xc0b286,0xc6abc9,0xe8c16f,0xe7c59c];
  const enchant=ENCHANTS[itemEnchant(item)]||ENCHANTS.flame;
  return {rank,tier:Math.max(0,tier),steel:vMaterial(item.region==='moonfen'?0xb7ced0:metals[Math.max(0,tier)],.62),trim:vMaterial(item.region==='moonfen'?0x83c5b4:trims[Math.max(0,tier)],.6),
    leather:vMaterial(0x3d3436),color:rank>=7?enchant.clr:item.region==='moonfen'?0xa3efcf:TIERS[item.tier].clr};
}
function gearGroup(g,parent,slot) {
  const group=new THREE.Group();group.userData._gear=slot;parent.add(group);g.userData.gearRoots.push(group);return group;
}
function addUpgradeArt(g,group,item,art,tip) {
  if(item.region==='moonfen') { const moon=vMesh(group,new THREE.TorusGeometry(.105,.022,5,18,Math.PI*1.55),vMaterial(0xa3efcf,.35,.45),0,.22,.1,[0,0,-.65]); moon.userData.moonfen=true; }
  if(art.rank<3)return;
  const glow=vMaterial(art.color,.2,art.rank>=7?1.3:.55);
  const gem=vMesh(group,new THREE.OctahedronGeometry(art.rank>=7?.08:.055,0),glow,0,.15,.09);gem.castShadow=false;
  if(art.rank>=5)for(let i=0;i<3;i++)vBox(group,glow,0,.28+i*.15,.066,.022,.072,.012);
  if(art.rank>=7) {
    const weapon=item.t==='weapon',strength=1+(art.rank-7)*.22;
    const aura=new THREE.Sprite(new THREE.SpriteMaterial({map:makeGlowTexture(),color:art.color,opacity:weapon?.5:.25,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
    aura.position.copy(tip).multiplyScalar(weapon?.66:1);aura.scale.set((weapon?1.05:.8)*strength,(weapon?1.7:1.3)*strength,1);group.add(aura);
    const node={group,tip:tip.clone(),rank:art.rank,color:art.color,aura,weapon,enchant:itemEnchant(item),strength,phase:g.userData.upgradeNodes.length*1.6,flames:[],bolts:[]};
    g.userData.upgradeNodes.push(node);
    if(weapon){
      const count=art.rank-2,texture=node.enchant==='flame'?makeFlameTexture():makeGlowTexture();
      for(let i=0;i<count;i++){
        const flame=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,color:node.enchant==='flame'?0xffffff:art.color,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));
        const f=.18+.8*i/(count-1);flame.position.copy(tip).multiplyScalar(f);flame.position.z+=.045;
        flame.scale.set(.22*strength,.48*strength,1);group.add(flame);node.flames.push({go:flame,base:flame.position.clone(),phase:i*1.9});
      }
      if(node.enchant==='lightning')for(let j=0;j<(art.rank>=9?3:2);j++){
        const points=[];for(let i=0;i<11;i++){const f=i/10;points.push(new THREE.Vector3((i%2?1:-1)*(.045+j*.025),tip.y*f,.08+Math.sin(f*15+j)*.06));}
        const bolt=vMesh(group,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),20,.012*strength,3,false),fxMaterial(j?art.color:0xe9faff,.95));bolt.castShadow=false;node.bolts.push(bolt);
      }
      if(node.enchant==='glacier')for(let j=0;j<4;j++){
        const shard=vMesh(group,new THREE.OctahedronGeometry(.055*strength,0),glow,(j%2?1:-1)*.13,.2+tip.y*j/4,.04);shard.scale.y=2;shard.castShadow=false;
      }
      if(art.rank===10){
        const crown=vMesh(group,new THREE.TorusGeometry(.25,.016,4,24),glow,tip.x,tip.y*.6,tip.z,[0,Math.PI/2,0]);crown.castShadow=false;node.crown=crown;
      }
    }
  }
  if(art.rank>=9) {
    const orbit=vMesh(group,new THREE.TorusGeometry(.17,.013,5,20),glow,tip.x,tip.y,tip.z,[Math.PI/3,0,.5]);
    orbit.userData.orbit=true;g.userData.upgradeNodes[g.userData.upgradeNodes.length-1].orbit=orbit;
  }
}
function buildWeaponArt(g,item,hand,slot) {
  const a=gearArt(item),w=gearGroup(g,hand,'weapon'),name=item.n.toLowerCase(),cls=item.cls;
  w.userData.slot=slot;w.rotation.z=slot==='weapon2'?.25:-.2;const detailed=a.tier>=2;
  let tip=new THREE.Vector3(0,1.1,0);
  if(cls==='archer') {
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.6,.1),new THREE.Vector3(0,-.35,-.3),new THREE.Vector3(0,0,-.38),new THREE.Vector3(0,.4,-.3),new THREE.Vector3(0,.7,.1)]);
    vMesh(w,new THREE.TubeGeometry(curve,20,.042,5,false),a.steel);
    vRod(w,a.trim,[0,-.6,.1],[0,.7,.1],.007);vBox(w,a.leather,0,0,-.35,.095,.24,.09);
    for(const s of [-1,1])vMesh(w,new THREE.ConeGeometry(.065,.27,4),a.trim,0,s*.56,-.03,[s<0?Math.PI:0,0,.1]);
    tip.set(0,.7,.1);
  } else if(cls==='mage') {
    vMesh(w,new THREE.CylinderGeometry(.045,.062,1.65,7),a.leather,0,.3,0);
    for(const y of [-.42,.35,.86])vMesh(w,new THREE.TorusGeometry(.069,.022,5,10),a.trim,0,y,0,[Math.PI/2,0,0]);
    const gem=vMesh(w,new THREE.OctahedronGeometry(detailed?.2:.14,0),vMaterial(a.color,.2,.85),0,1.18,0);gem.scale.y=1.3;
    for(const s of [-1,1])vRod(w,a.steel,[0,.88,0],[s*.2,1.25,0],.045);
    vMesh(w,new THREE.TorusGeometry(.27,.025,6,22),a.trim,0,1.18,0,[.3,0,0]);tip.set(0,1.25,0);
  } else if(cls==='priest'||/mace|impact|breaker|club/.test(name)) {
    vMesh(w,new THREE.CylinderGeometry(.048,.06,.94,7),a.leather,0,.22,0);
    vMesh(w,new THREE.SphereGeometry(.16,8,5),a.steel,0,.85,0);
    for(let i=0;i<(detailed?6:4);i++){const r=i*Math.PI*2/(detailed?6:4);vBox(w,a.trim,Math.cos(r)*.14,.86,Math.sin(r)*.14,.075,.35,.13,[0,-r,0]);}
    vMesh(w,new THREE.OctahedronGeometry(.09,0),vMaterial(a.color,.2,.4),0,1.05,0);tip.set(0,.95,0);
  } else if(/axe|cleaver|scythe|raptor/.test(name)) {
    vMesh(w,new THREE.CylinderGeometry(.047,.06,1.3,7),a.leather,0,.35,0);
    const shape=new THREE.Shape();shape.moveTo(.03,.5);shape.lineTo(.45,.92);shape.lineTo(.55,.45);shape.quadraticCurveTo(.23,.38,.03,.25);shape.closePath();
    vMesh(w,new THREE.ExtrudeGeometry(shape,{depth:.065,bevelEnabled:true,bevelSize:.015,bevelThickness:.015,bevelSegments:1,steps:1}),a.steel,0,.1,-.03);
    if(!/scythe|raptor/.test(name)){const blade=w.children[w.children.length-1].clone();blade.scale.x=-1;w.add(blade);}
    vMesh(w,new THREE.ConeGeometry(.07,.28,4),a.trim,0,1.14,0);tip.set(0,1.06,0);
  } else {
    const dagger=cls==='assassin',length=dagger?.54:/polearm|glave|greatsword|two.hand/.test(name)?1.85:/short/.test(name)?1.28:1.55,width=dagger?.085:detailed?.17:.12;
    if(dagger) {
      // Project both blades beyond the forearms instead of hiding them inside the sleeves.
      w.position.set(slot==='weapon2'?-.1:.1,0,.15);w.rotation.set(.8,slot==='weapon2'?-.25:.25,slot==='weapon2'?.4:-.4);
      a.steel.color.setHex(0xc5dde2);a.steel.roughness=.3;a.steel.emissive.setHex(0x29434a);a.steel.emissiveIntensity=.18;
    }
    const shape=new THREE.Shape();shape.moveTo(-width,0);shape.lineTo(-width*.8,length*.76);shape.lineTo(0,length);shape.lineTo(width*.8,length*.76);shape.lineTo(width,0);shape.closePath();
    vMesh(w,new THREE.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:true,bevelSize:.014,bevelThickness:.017,bevelSegments:1,steps:1}),a.steel,0,.17,-.027);
    vBox(w,a.trim,0,.16,0,dagger?.22:.46,.075,.13);
    for(const s of [-1,1])vMesh(w,new THREE.ConeGeometry(.045,.16,4),a.trim,s*(dagger?.095:.22),.19,0,[0,0,-s*.5]);
    vMesh(w,new THREE.CylinderGeometry(dagger?.038:.049,dagger?.043:.055,dagger?.22:.3,7),a.leather,0,dagger?.01:-.035,0);
    vMesh(w,new THREE.OctahedronGeometry(.075,0),a.trim,0,dagger?-.14:-.22,0);tip.set(0,length+.13,0);
    if(detailed||dagger)vBox(w,vMaterial(0xe3f3f2,.55),0,length*.45+.17,.057,dagger?.025:.025,length*.66,.015);
  }
  addUpgradeArt(g,w,item,a,tip);return w;
}
function equipHeroArt(g,equipment) {
  const rig=g.userData.rig;if(!rig)return;
  if(_anims[g.uuid]){_finishAnim(_anims[g.uuid]);delete _anims[g.uuid];}
  (g.userData.gearRoots||[]).forEach(disposeObject);g.userData.gearRoots=[];g.userData.upgradeNodes=[];
  Object.values(rig.defaults).flat().forEach(m=>m.visible=true);
  for(const slot of ['weapon1','weapon2']) {
    const item=equipment[slot];if(!item)continue;
    if(item.t==='shield') {
      const a=gearArt(item),group=gearGroup(g,rig.hands[0],'shield');group.rotation.y=-.25;
      const shield=vMesh(group,new THREE.CylinderGeometry(.38,.3,.11,6),a.steel,0,.1,.12,[Math.PI/2,0,0]);shield.scale.y=1.25;
      vMesh(group,new THREE.TorusGeometry(.31,.033,5,6),a.trim,0,.1,.2);
      vMesh(group,new THREE.OctahedronGeometry(.11,0),vMaterial(a.color,.4,.2),0,.1,.25);
      addUpgradeArt(g,group,item,a,new THREE.Vector3(0,.3,.2));
    } else buildWeaponArt(g,item,rig.hands[item.cls==='archer'||slot==='weapon2'?0:1],slot);
  }
  for(const slot of Object.keys(equipment)) {
    const item=equipment[slot];if(!item||slot.startsWith('weapon'))continue;
    const a=gearArt(item);let group;
    if(['armor','pauldron','gauntlet'].includes(item.t)) {
      group=gearGroup(g,rig.torso,'armor');
      const cuirass=vMesh(group,new THREE.CylinderGeometry(.335,.255,.6,6),a.steel,0,.01,0);cuirass.scale.z=.78;
      vBox(group,a.trim,0,-.25,.24,.52,.07,.06);
      const crest=vMesh(group,new THREE.OctahedronGeometry(.11,0),a.trim,0,.07,.28);crest.scale.y=1.4;
      for(const side of [-1,1]) {
        const shoulder=gearGroup(g,rig.arms[side<0?0:1],'pauldron');rig.defaults.shoulders[side<0?0:1].visible=false;
        vMesh(shoulder,new THREE.SphereGeometry(.22+a.tier*.012,7,4,0,Math.PI*2,0,Math.PI*.64),a.steel,0,.04,0);
        vBox(shoulder,a.trim,side*.09,.04,.13,.2,.08,.1);
        if(a.tier>=2)vMesh(shoulder,new THREE.ConeGeometry(.075,.22,4),a.trim,side*.12,.26,0,[0,0,-side*.28]);
      }
      addUpgradeArt(g,group,item,a,new THREE.Vector3(0,.1,.3));
    } else if(item.t==='helmet') {
      group=gearGroup(g,rig.head,'helmet');rig.defaults.helmet.forEach(m=>m.visible=false);
      vMesh(group,new THREE.SphereGeometry(.29,8,6,0,Math.PI*2,0,Math.PI*.6),a.steel,0,.095,0);
      vBox(group,a.trim,0,.04,.257,.07,.31,.04);
      for(const side of [-1,1])vBox(group,a.steel,side*.216,-.015,.04,.07,.27,.29,[0,0,-side*.14]);
      if(a.tier>=2)for(const side of [-1,1])vMesh(group,new THREE.ConeGeometry(.07,.31,5),a.trim,side*.21,.36,-.03,[0,0,-side*.45]);
      if(a.rank>=5)vMesh(group,new THREE.OctahedronGeometry(.055,0),vMaterial(a.color,.2,.7),0,.24,.235);
    } else if(item.t==='gloves') {
      rig.hands.forEach(hand=>{const glove=gearGroup(g,hand,'gloves');vBox(glove,a.steel,0,.08,0,.19,.24,.2);vBox(glove,a.trim,0,.19,0,.21,.055,.22);});
    } else if(item.t==='boots') {
      rig.knees.forEach((knee,i)=>{const boot=gearGroup(g,knee,'boots');rig.defaults.boots[i].visible=false;vBox(boot,a.steel,0,-.28,.07,.23,.31,.37);vBox(boot,a.trim,0,-.1,.1,.235,.08,.15);});
    } else if(item.t==='pendant') {
      group=gearGroup(g,rig.torso,'pendant');vMesh(group,new THREE.OctahedronGeometry(.065,0),vMaterial(a.color,.4,.5),0,.22,.28);
    }
  }
  // Capture fresh material state after every gear swap; disposed gear is never retained.
  rememberActorMaterials(g);
}
function tickEquipmentArt(go,dt) {
  if(!go.parent||!go.visible)return;
  const nodes=go.userData.upgradeNodes||[];
  for(const node of nodes) {
    const pulse=(node.weapon?.43:.23)+Math.sin(gameTime*5+node.phase)*.09;node.aura.material.opacity=pulse;
    for(const flame of node.flames||[]){
      const wave=gameTime*(node.enchant==='lightning'?14:6)+flame.phase;
      flame.go.position.copy(flame.base);flame.go.position.x+=Math.sin(wave)*.035*node.strength;
      flame.go.position.y+=Math.cos(wave*.7)*.045;
      flame.go.material.opacity=.62+.25*Math.sin(wave);
      flame.go.scale.set(.22*node.strength,(node.enchant==='poison'?.34:.48)*node.strength*(1+Math.sin(wave)*.22),1);
    }
    for(const [i,bolt] of (node.bolts||[]).entries()){bolt.material.opacity=.5+Math.abs(Math.sin(gameTime*17+i*2))*.5;bolt.rotation.y=Math.sin(gameTime*9+i)*.5;}
    if(node.crown){node.crown.rotation.x+=dt*1.8;node.crown.rotation.z-=dt;}
    if(node.orbit){node.orbit.rotation.y+=dt*1.2;node.orbit.rotation.z+=dt*.7;}
    node.timer=(node.timer||0)-dt;
    if(node.timer<=0&&planarDistance(go.position,P.go.position)<22) {
      node.timer=gameSettings.quality==='low'?.24:.07;
      const point=node.group.localToWorld(node.tip.clone().multiplyScalar(node.weapon?.3+vRandom()*.7:1));
      emitVisualParticles(point,node.color,node.weapon?2+node.rank-7:1,{speed:node.weapon?.6:.28,life:.65,size:node.weapon?.11*node.strength:.07,rise:node.enchant==='poison'?.35:1.1});
    }
  }
}
