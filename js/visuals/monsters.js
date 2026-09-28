// Authored species profiles. Variants retain their species' anatomy and animation.
// Size is visual; combat distances below use a bounded body radius, never wing span.
const MONSTER_LOOKS={
 'Marchland Direhound':['wolf',1.3,'mane spines scars'],
 'Ironhide Basilisk':['lizard',1.5,'spines armor tail horns'],
 'Battlefield Revenant':['humanoid',1.3,'mask sword armor crown'],
 'Siege Colossus':['golem',1.9,'armor crystals fists'],
 'Crownscar Ravager':['wolf',2.1,'horns mane spines scars'],
 'Relicbound Sentinel':['golem',2.3,'armor crystals fists crown'],
 'Duskroot Stalker':['lizard',1.25,'spines tail horns'],
 'Ashwing Harrier':['bird',1.6,'wings crest feathers'],
 'The Oathbreaker':['humanoid',2.6,'sword armor crown cape',true],
 'Orc Iron Vanguard':['humanoid',1.28,'tusks armor axe scars'],
 'Orc Spiritbinder':['humanoid',1.17,'tusks staff robe horns'],
 'Orc Blood Hunter':['humanoid',1.14,'tusks bow hood'],
 'Orc Embercaller':['humanoid',1.2,'tusks staff robe crystals'],
 'Rat':['rat',.68,'ears tail teeth'],
 'Goblin':['humanoid',.78,'ears dagger ragged'],
 'Snake':['serpent',.72,'hood tongue'],
 'Wolf':['wolf',1,'ears mane'],
 'Bandit':['humanoid',1,'mask sword buckler'],
 'Boar':['boar',1.05,'tusks bristles'],
 'Spider':['spider',.95,'fangs spots'],
 'Treant':['treant',1.2,'leaves roots'],
 'Marauder':['humanoid',1.18,'axe armor scars'],
 'Bear':['bear',1.2,'ears claws'],
 'Harpy':['bird',1,'human feathers claws'],
 'Dire Wolf':['wolf',1.35,'mane spines scars'],
 'Ogre':['humanoid',1.65,'club belly teeth'],
 'Thorn Beast':['boar',1.3,'thorns roots tusks'],
 'Ancient Treant':['treant',2.15,'ancient leaves roots lanterns crown',true],
 'Skeleton':['skeleton',1,'sword ribs'],
 'Wraith':['spirit',1.1,'hood chains'],
 'Zombie':['humanoid',1.08,'ragged wounds hunch'],
 'Golem':['golem',1.2,'core plates'],
 'Troll':['humanoid',1.5,'tusks club hunch'],
 'Apostle':['caster',1,'robe staff mask'],
 'Lich':['skeleton',1.25,'robe staff crown'],
 'Specter':['spirit',.95,'claws veil'],
 'Stone Golem':['golem',1.55,'plates moss columns'],
 'Death Knight':['skeleton',1.3,'armor sword horns shield'],
 'Demon':['demon',1.35,'horns wings claws'],
 'Vampire':['humanoid',1.1,'cape fangs collar'],
 'Dark Mage':['caster',1.15,'hood staff orbs'],
 'Necromancer':['skeleton',1.2,'hood staff skulls'],
 'Abomination':['humanoid',1.7,'belly wounds extraarms chains'],
 'Lich King':['skeleton',2.15,'robe crown staff skulls floating',true],
 'Fire Imp':['demon',.72,'horns wings tail'],
 'Lava Golem':['golem',1.45,'core cracks plates'],
 'Fire Drake':['dragon',1.05,'horns fins'],
 'Magma Serpent':['serpent',1.3,'cracks fins fangs'],
 'Hell Hound':['wolf',1.25,'horns chains cracks'],
 'Fire Elemental':['elemental',1.35,'flames orbit'],
 'Pyromancer':['caster',1.08,'robe staff flames'],
 'Magma Giant':['golem',1.85,'cracks fists horns'],
 'Phoenix':['bird',1.55,'feathers flames crest longtail'],
 'Demon Knight':['demon',1.6,'armor horns sword shield'],
 'Ash Wraith':['spirit',1.25,'veil chains embers'],
 'Efreet':['elemental',1.65,'crown arms flames'],
 'Balrog':['demon',1.95,'wings horns whip cracks'],
 'Hell Dragon':['dragon',1.65,'wings horns spines'],
 'Inferno Dragon':['dragon',2.35,'wings horns spines crown cracks',true],
 'Frost Wolf':['wolf',1.1,'mane crystals'],
 'Ice Golem':['golem',1.5,'crystals core'],
 'Frozen Wraith':['spirit',1.2,'veil crystals'],
 'Yeti':['bear',1.65,'upright fur fists'],
 'Crystal Spider':['spider',1.05,'crystals fangs'],
 'Ice Elemental':['elemental',1.45,'crystals orbit'],
 'Snow Beast':['bear',1.45,'fur horns claws'],
 'Frost Giant':['humanoid',1.9,'fur armor axe'],
 'Glacial Drake':['dragon',1.4,'crystals fins horns'],
 'Ice Witch':['caster',1.2,'hat staff crystals'],
 'Wendigo':['stag',1.6,'upright antlers ribs ragged'],
 'Frost Wyrm':['dragon',2.25,'wings antlers crystals longtail',true],
 'Crypt Warden':['skeleton',1.25,'armor shield spear'],
 'Abyss Stalker':['humanoid',1.05,'mask claws hood'],
 'Void Specter':['spirit',1.3,'orbit veil claws'],
 'Abyss Hound':['wolf',1.4,'eyes horns spines'],
 'Bone Colossus':['golem',1.9,'bones ribs skulls'],
 'Crypt Lord':['skeleton',1.6,'crown armor axe'],
 'Abyss Monarch':['demon',2.2,'crown wings robe orbit',true],
 'Eslant Treant':['treant',1.6,'bare lanterns roots'],
 'Wasteland Reaver':['humanoid',1.35,'armor mace scars'],
 'Eslant Troll':['humanoid',1.7,'hunch club moss tusks'],
 'Sand Wyrm':['serpent',1.85,'rings fins maw'],
 'Harpy Queen':['bird',1.5,'human feathers crown longtail'],
 'Ancient Golem':['golem',1.8,'columns core runes moss'],
 'Eslant Apostle':['caster',1.3,'robe staff halo mask'],
 'Desert Wraith':['spirit',1.25,'hood sand orbit'],
 'Stone Colossus':['golem',2.1,'columns plates crown'],
 'Eslant Executioner':['humanoid',1.5,'mask axe armor chains'],
 'Sand Titan':['golem',2.35,'sand fists rings'],
 'Eslant Warlord':['humanoid',1.7,'armor horns banner sword'],
 'Eslant Overlord':['humanoid',2.65,'armor crown axe banner cape',true],
 'Chaos Imp':['demon',.88,'horns wings eyes'],
 'Void Reaver':['demon',1.4,'claws hood scythe'],
 'Chaos Golem':['golem',1.8,'core floating crystals'],
 'Dread Weaver':['spider',1.75,'skulls eyes spines'],
 'Chaos Knight':['humanoid',1.5,'armor horns sword orbit'],
 'Void Dragon':['dragon',1.9,'wings crystals eyes'],
 'Chaos Wraith':['spirit',1.55,'veil orbit skulls'],
 'Abyss Colossus':['golem',2.4,'core horns extraarms chains'],
 'Chaos Titan':['golem',2.8,'core crown floating orbit spines',true],
 'Mossback Toad':['frog',1.1,'moss mushrooms'],
 'Lantern Wisp':['wisp',.85,'lanterns orbit'],
 'Bog Basilisk':['dragon',1.15,'fins eyes moss'],
 'Fen Stalker':['wolf',1.15,'moss antlers'],
 'Rootbound Guardian':['treant',1.45,'roots mushrooms lanterns'],
 'Spore Witch':['caster',1.15,'hat staff mushrooms'],
 'Moonwing Moth':['moth',1.2,'eyes antennae'],
 'Drowned Sentinel':['skeleton',1.25,'armor spear moss'],
 'Aurelith, the Moon Stag':['stag',2.2,'antlers lanterns halo leaves',true]
};
function monsterAppearance(def) {
 const species=(def.species||def.n).replace(/^(Golden|Albino) /,'');
 const row=MONSTER_LOOKS[species]||['humanoid',1,'armor'];
 return {species,family:row[0],size:row[1],traits:row[2].split(' '),boss:!!row[3]};
}
function monsterOrb(parent,material,x,y,z,sx,sy,sz,detail=0) {
 const m=vMesh(parent,new THREE.IcosahedronGeometry(1,detail),material,x,y,z);m.scale.set(sx,sy,sz);return m;
}
function monsterSpike(parent,material,from,to,radius=.1) {
 const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),d=b.clone().sub(a);
 const m=vMesh(parent,new THREE.ConeGeometry(radius,d.length(),5),material,...a.clone().add(b).multiplyScalar(.5).toArray());
 m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;
}
function monsterRibbon(parent,material,points,width=.12) {
 return vMesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),12,width,5,false),material);
}
function bakeMonsterPart(part) {
 const parent=part.parent,pos=part.position.clone(),rot=part.quaternion.clone(),scale=part.scale.clone();
 if(parent)parent.remove(part);part.position.set(0,0,0);part.quaternion.identity();part.scale.set(1,1,1);
 bakeScenery(part);part.position.copy(pos);part.quaternion.copy(rot);part.scale.copy(scale);if(parent)parent.add(part);
}
let monsterArtSerial=0;
function makeMonsterModel(def) {
 // Three.js allocates random UUIDs as well as geometry. Keep those allocations
 // independent of combat/drop rolls; construction is synchronous and always restores RNG.
 const gameplayRandom=Math.random;let seed=(++monsterArtSerial*2654435761)>>>0;
 Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 try{return constructMonsterModel(def);}finally{Math.random=gameplayRandom;}
}
function constructMonsterModel(def) {
 const look=monsterAppearance(def),has=t=>look.traits.includes(t),family=look.family;
 const root=new THREE.Group(),model=new THREE.Group();root.add(model);model.scale.setScalar(look.size);
 const seed=Array.from(look.species).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);
 const skinColor=new THREE.Color(def.c||0x6e8561),darkColor=skinColor.clone().multiplyScalar(.48),lightColor=skinColor.clone().lerp(new THREE.Color(0xd3d7be),.45);
 const element=def.element,glowColor=element==='fire'?0xffac52:element==='ice'?0x98eefa:element==='dark'?0xb696f7:family==='wisp'||/Moon|Lantern|Aurelith/.test(look.species)?0x9bf5d4:0xdde889;
 const skin=vMaterial(skinColor),dark=vMaterial(darkColor),light=vMaterial(lightColor),bone=vMaterial(0xd7cdb2),iron=vMaterial(0x516675,.48),goldM=vMaterial(0xc0a475,.4),glow=vMaterial(glowColor,.15,.75);
 if(family==='skeleton'){skin.color.copy(bone.color);dark.color.copy(bone.color).multiplyScalar(.7);}
 const green=vMaterial(0x42664d),wood=vMaterial(0x54483b),cloth=vMaterial(darkColor.clone().lerp(new THREE.Color(0x45354e),.3));
 const parts=[],legs=[],wings=[],tails=[],arms=[];
 function part(name,x=0,y=0,z=0) {const p=new THREE.Group();p.name=name;p.position.set(x,y,z);model.add(p);parts.push(p);return p;}
 const core=part('body'),head=part('head');let headY=1.8,headZ=.18,eyeWidth=.12,eyeY=.04,eyeZ=.26;
 function orb(p,m,x,y,z,a,b,c,detail=0){return monsterOrb(p,m,x,y,z,a,b,c,detail);}
 function leg(x,y,z,length,radius=.12,index=legs.length) {
   const p=part('leg',x,y,z);vRod(p,dark,[0,0,0],[0,-length*.52,.06],radius);vRod(p,skin,[0,-length*.52,.06],[0,-length,.12],radius*.8);
   orb(p,has('claws')?bone:dark,0,-length,.22,radius*1.4,.09,radius*2);legs.push({go:p,phase:index%2*Math.PI});return p;
 }
 function arm(side,y=1.4,long=.7) {
   const p=part('arm',side*.39,y,0);vRod(p,skin,[0,0,0],[side*.14,-long*.55,.05],.13);vRod(p,skin,[side*.14,-long*.55,.05],[side*.13,-long,.1],.105);
   orb(p,skin,side*.13,-long,.1,.14,.15,.13);arms.push(p);return p;
 }
 function eyes(p,width=eyeWidth,y=eyeY,z=eyeZ) {
   for(const side of [-1,1]) {orb(p,dark,side*width,y,z,.084,.066,.044);orb(p,glow,side*width,y+.01,z+.035,.034,.024,.018);}
 }
 function horns(p,y=.2,z=0,antlers=false) {
   for(const s of [-1,1]) {
     monsterRibbon(p,has('crystals')?glow:bone,[[s*.18,y,z],[s*.4,y+.3,z-.1],[s*.52,y+.66,z-.25]],.07);
     if(antlers)for(let i=0;i<3;i++)monsterSpike(p,bone,[s*(.26+i*.1),y+.16+i*.17,z-i*.07],[s*(.58+i*.17),y+.35+i*.19,z+.04-i*.06],.045);
   }
 }
 function wing(side,y,z,feathered=false,moth=false) {
   const p=part('wing',side*.28,y,z);wings.push({go:p,side});
   const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(side*.6,.63);shape.lineTo(side*1.65,.5);shape.lineTo(side*1.4,-.25);shape.lineTo(side*.85,-.1);shape.lineTo(side*.4,-.45);shape.closePath();
   const material=(moth?light:cloth).clone();material.side=THREE.DoubleSide;
   vMesh(p,new THREE.ShapeGeometry(shape),material,0,0,0);
   for(let i=0;i<4;i++){const x=side*(.4+i*.32);vRod(p,feathered?goldM:bone,[0,0,.03],[x,.5-i*.07,.025],.035);
     if(feathered) {const f=orb(p,i%2?light:skin,x,-.03-i*.035,.03,.13,.43,.06);f.rotation.z=side*.45;}
   }
   if(moth){orb(p,dark,side*1,.2,.04,.24,.22,.04);orb(p,glow,side*1,.2,.085,.11,.13,.025);}
   return p;
 }
 const quadruped=['rat','wolf','bear','boar','stag','dragon','lizard'].includes(family)&&!has('upright');
 if(quadruped) {
   const bear=family==='bear',dragon=family==='dragon',rat=family==='rat',stag=family==='stag';
   const height=stag?1.2:bear?.78:rat?.45:.75,width=bear?.53:rat?.28:.38,length=dragon?.95:bear?.7:.7;
   orb(core,skin,0,height,0,width,bear?.5:.36,length,1);orb(core,light,0,height-.16,.15,width*.72,.26,length*.75);
   for(const x of [-width*.75,width*.75])for(const z of [-length*.65,length*.65])leg(x,height-.1,z,height-.18,rat?.065:stag?.08:.12);
   headY=height+(stag?.62:dragon?.26:.22);headZ=length*.84;
   if(stag)vRod(core,skin,[0,height-.03,.32],[0,headY-.1,headZ],.19);
   orb(head,skin,0,0,0,rat?.23:.29,stag?.32:.27,.34,1);orb(head,light,0,-.09,.3,rat?.15:.21,.16,dragon?.4:.27);
   orb(head,dark,0,-.075,dragon?.65:.52,.13,.09,.055);eyeZ=.25;eyeWidth=.2;
   if(family==='boar') {orb(head,dark,0,-.05,.59,.23,.15,.08);for(const s of [-1,1])monsterRibbon(head,bone,[[s*.21,-.17,.33],[s*.38,-.06,.48],[s*.32,.14,.56]],.055);}
   const tail=part('tail',0,height,-length*.8);tails.push(tail);
   monsterRibbon(tail,rat?light:skin,[[0,0,0],[.12,.05,-.35],[.3,rat?-.12:.2,-.7],[.45,0,-(dragon?1.4:.95)]],rat?.045:dragon?.15:.085);
   if(dragon) {for(let i=0;i<7;i++)monsterSpike(core,has('crystals')?glow:bone,[0,height+.28,.6-i*.24],[0,height+.65,.55-i*.24],.08);}
   if(dragon&&has('wings')){wing(-1,height+.25,-.2);wing(1,height+.25,-.2);}
   if(stag||has('antlers'))horns(head,.2,-.1,true);
   if(bear) {for(const s of [-1,1])orb(head,dark,s*.25,.25,0,.13,.13,.08);}
 } else if(family==='spider') {
   orb(core,dark,0,.68,-.28,.6,.44,.68,1);orb(core,skin,0,.65,.35,.36,.27,.34,1);headY=.72;headZ=.62;
   orb(head,skin,0,0,0,.3,.22,.22);eyeWidth=.12;eyeZ=.21;
   for(const side of [-1,1])for(let i=0;i<4;i++) {
     const p=part('spider-leg',side*.24,.64,.36-i*.22);legs.push({go:p,phase:i%2*Math.PI+(side<0?Math.PI:0)});
     const spread=(i-1.5)*.4;vRod(p,skin,[0,0,0],[side*.64,.3,spread],.075);vRod(p,dark,[side*.64,.3,spread],[side*1.05,-.59,spread*1.7],.045);
   }
   for(const s of [-1,1])monsterSpike(head,bone,[s*.15,-.1,.15],[s*.12,-.35,.34],.065);
   for(let i=0;i<4;i++)orb(head,glow,(i-1.5)*.12,.16-Math.abs(i-1.5)*.02,.17,.038,.04,.03);
 } else if(family==='serpent') {
   const path=[[.45,.12,-.5],[-.5,.16,-.4],[-.55,.28,.24],[.3,.38,.4],[.15,.95,.1],[0,1.4,.25]];
   monsterRibbon(core,skin,path,.2);for(let i=0;i<5;i++)orb(core,light,path[i][0],path[i][1]+.11,path[i][2],.18,.055,.18);
   headY=1.47;headZ=.3;orb(head,skin,0,0,0,.28,.23,.37);eyeWidth=.2;eyeZ=.23;
   if(has('hood')){orb(head,skin,0,-.28,-.15,.48,.48,.13);for(const s of [-1,1])orb(head,light,s*.26,-.28,0,.09,.22,.03);}
   monsterSpike(head,bone,[-.1,-.1,.27],[-.1,-.28,.4],.035);monsterSpike(head,bone,[.1,-.1,.27],[.1,-.28,.4],.035);
   vRod(head,glow,[0,-.08,.34],[0,-.13,.65],.018);
   if(has('maw'))vMesh(head,new THREE.TorusGeometry(.27,.06,6,16),bone,0,0,.3);
 } else if(family==='frog') {
   orb(core,skin,0,.46,0,.65,.42,.6,1);orb(core,light,0,.35,.32,.49,.22,.29);headY=.57;headZ=.45;eyeWidth=.35;eyeY=.25;eyeZ=.21;
   orb(head,skin,0,0,0,.52,.3,.35);vBox(head,dark,0,-.08,.32,.72,.035,.035);
   for(const s of [-1,1]) {orb(core,skin,s*.52,.35,-.38,.32,.3,.43);leg(s*.43,.37,.35,.24,.09);leg(s*.68,.28,-.25,.15,.12);orb(head,skin,s*.35,.23,.07,.18,.18,.17);}
 } else if(family==='bird'||family==='moth') {
   const moth=family==='moth';orb(core,skin,0,1.2,0,moth?.18:.31,moth?.5:.47,.27,1);orb(core,light,0,1.23,.16,.2,.33,.12);
   headY=moth?1.62:1.93;headZ=.12;orb(head,has('human')?bone:skin,0,0,0,.22,.25,.22,1);eyeWidth=.11;eyeZ=.2;
   if(!has('human')&&!moth)monsterSpike(head,goldM,[0,-.02,.15],[0,-.04,.57],.13);
   wing(-1,1.5,0,!moth,moth);wing(1,1.5,0,!moth,moth);
   if(!moth)for(const s of [-1,1]) {const p=leg(s*.16,.93,.04,.65,.055);for(let j=0;j<3;j++)monsterSpike(p,bone,[(j-1)*.06,-.65,.08],[(j-1)*.1,-.67,.39],.025);}
   const tail=part('feather-tail',0,1,-.15);tails.push(tail);
   for(let i=0;i<3;i++){const feather=orb(tail,i%2?light:skin,(i-1)*.15,-.35,has('longtail')?-.8:-.35,.13,.1,has('longtail')?.85:.4);feather.rotation.x=-.35;}
   if(moth)for(const s of [-1,1])monsterRibbon(head,bone,[[s*.1,.1,0],[s*.25,.45,0],[s*.36,.5,0]],.025);
 } else if(family==='treant') {
   vMesh(core,new THREE.CylinderGeometry(.29,.49,1.6,7),wood,0,1.1,0);headY=1.9;headZ=.05;eyeWidth=.22;eyeZ=.37;
   orb(head,wood,0,0,0,.46,.53,.38,1);vBox(head,dark,0,-.2,.37,.27,.06,.02);
   for(const side of [-1,1]) {const p=part('branch-arm',side*.35,1.5,0);arms.push(p);monsterRibbon(p,wood,[[0,0,0],[side*.44,.25,0],[side*.76,.06,.2]],.15);
     for(let i=0;i<3;i++)monsterSpike(p,wood,[side*.68,.1,.15],[side*(.94+i*.12),.36-i*.18,.1],.07);
     const legPart=leg(side*.3,.65,0,.49,.19);for(let j=0;j<3;j++)monsterSpike(legPart,wood,[0,-.4,.06],[(j-1)*.28,-.62,.36],.07);
   }
   for(const s of [-1,1]){monsterRibbon(head,wood,[[s*.2,.26,0],[s*.45,.7,-.1],[s*.72,1.05,0]],.09);if(has('leaves'))for(let i=0;i<3;i++)orb(head,green,s*(.25+i*.2),.55+i*.15,0,.44,.28,.37);}
 } else if(family==='spirit'||family==='wisp'||family==='elemental') {
   const wisp=family==='wisp',elemental=family==='elemental';headY=wisp?1.25:1.9;headZ=.06;
   orb(core,elemental?dark:cloth,0,1.2,0,wisp?.3:.36,wisp?.35:.55,.29,1);
   for(let i=0;i<5;i++){const a=i*Math.PI*2/5;monsterRibbon(core,i%2?skin:light,[[Math.cos(a)*.21,.9,Math.sin(a)*.21],[Math.cos(a+.6)*.23,.5,Math.sin(a+.6)*.23],[Math.cos(a+1)*.12,.2,Math.sin(a+1)*.12]],.07);}
   if(wisp){orb(head,glow,0,0,0,.2,.23,.2,1);vMesh(core,new THREE.TorusGeometry(.44,.045,6,20),goldM,0,1.22,0);}
   else {orb(head,has('hood')?cloth:dark,0,0,0,.28,.35,.26);if(elemental)orb(core,glow,0,1.25,.28,.16,.28,.09);for(const s of [-1,1]) {const p=arm(s,1.55,.52);for(let i=0;i<3;i++)monsterSpike(p,bone,[s*.13,-.48,.1],[s*(.1+i*.1),-.8,.25],.035);}}
 } else {
   const skeletal=family==='skeleton'||has('ribs'),golem=family==='golem',demon=family==='demon',upright=has('upright'),bulk=golem||has('belly')||upright;
   const chest=bulk?.53:.34;
   if(skeletal){vRod(core,bone,[0,.7,0],[0,1.6,0],.08);for(let i=0;i<5;i++)for(const side of [-1,1])monsterRibbon(core,bone,[[side*.05,1.48-i*.12,-.02],[side*.31,1.42-i*.12,.12],[side*.17,1.38-i*.12,.24]],.035);orb(core,bone,0,.7,0,.28,.15,.17);}
   else {orb(core,golem?dark:skin,0,1.17,0,chest,bulk?.66:.51,.32,1);orb(core,light,0,1.24,.23,chest*.7,.35,.11);}
   headY=golem?2.05:upright?1.96:1.92;headZ=has('hunch')?.38:.05;
   if(golem){orb(head,skin,0,0,0,.33,.3,.28);vBox(head,dark,0,.02,.23,.48,.12,.1);eyeWidth=.13;eyeZ=.31;
     for(let i=0;i<3;i++)for(const s of [-1,1])orb(core,skin,s*.26,.88+i*.28,.08,.29,.2,.32);
   } else {orb(head,skeletal?bone:skin,0,0,0,.26,.31,.24,1);orb(head,skeletal?bone:light,0,-.19,.06,.2,.12,.22);if(skeletal){for(let i=0;i<5;i++)vBox(head,dark,(i-2)*.065,-.18,.25,.028,.09,.01);}}
   for(const s of [-1,1]) {
     const p=leg(s*(bulk?.3:.2),.72,0,.59,bulk?.19:skeletal?.07:.12);
     const a=arm(s,golem?1.55:1.5,golem?.95:.72);
     if(golem){orb(a,skin,s*.1,-.19,0,.27,.28,.27);orb(a,skin,s*.13,-.77,.1,.29,.31,.3);orb(p,skin,0,-.25,.07,.23,.28,.22);}
     if(has('extraarms'))arm(s,1.04,.64);
   }
   if(demon&&has('wings')){wing(-1,1.6,-.21);wing(1,1.6,-.21);}
   if(upright&&family==='stag'){horns(head,.2,-.1,true);orb(head,bone,0,-.1,.3,.15,.24,.32);}
   if(has('robe')||family==='caster'){const robe=vMesh(core,new THREE.CylinderGeometry(.24,.51,1.1,8),cloth,0,.81,0);robe.scale.z=.77;for(const s of [-1,1])vBox(core,goldM,s*.17,.89,.32,.055,.99,.035);}
 }
 head.position.set(0,headY,headZ);eyes(head);
 // Features are geometry, not just a palette swap between related species.
 if(has('ears')&&family!=='bear')for(const s of [-1,1]) {
   if(family==='rat') {orb(head,light,s*.22,.24,-.02,.18,.21,.07);orb(head,skin,s*.22,.24,.04,.1,.13,.025);}
   else monsterSpike(head,skin,[s*.19,.13,0],[s*(family==='humanoid'?.52:.26),.48,-.04],.12);
 }
 if(has('horns')&&!has('antlers'))horns(head,.15,-.05);
 if(has('tusks')&&family!=='boar')for(const s of [-1,1])monsterSpike(head,bone,[s*.16,-.21,.18],[s*.2,.01,.38],.065);
 if(has('fangs')||family==='dragon')for(const s of [-1,1])monsterSpike(head,bone,[s*.1,-.08,.25],[s*.1,-.25,.35],.032);
 if(has('mask'))vBox(head,iron,0,-.11,.24,.43,.22,.08);
 if(has('hood'))vMesh(head,new THREE.SphereGeometry(.32,8,6,Math.PI*.15,Math.PI*1.7,0,Math.PI*.73),cloth,0,.07,-.06);
 if(has('hat')){vMesh(head,new THREE.CylinderGeometry(.46,.46,.045,10),cloth,0,.23,0);vMesh(head,new THREE.ConeGeometry(.27,.61,7),skin,.07,.53,0,[0,0,-.23]);}
 if(has('crown'))for(let i=0;i<5;i++){const a=i/5*Math.PI*2;monsterSpike(head,goldM,[Math.sin(a)*.27,.18,Math.cos(a)*.27],[Math.sin(a)*.31,.55+(i%2)*.12,Math.cos(a)*.31],.075);}
 if(has('tail')&&family==='demon'){const tail=part('demon-tail',0,.8,-.25);tails.push(tail);monsterRibbon(tail,skin,[[0,0,0],[.3,-.2,-.35],[.55,.03,-.75],[.6,.3,-.9]],.045);monsterSpike(tail,bone,[.6,.25,-.86],[.6,.53,-.99],.1);}
 if(has('ragged'))for(let i=0;i<5;i++)monsterSpike(core,cloth,[(i-2)*.13,.85,.2],[(i-2)*.15,.28+(i%2)*.13,.23],.13);
 if(has('claws')&&arms.length)for(const a of arms)for(let i=0;i<3;i++)monsterSpike(a,bone,[.02+i*.075,-.66,.13],[.02+i*.085,-.94,.2],.025);
 if(has('columns'))for(const side of [-1,1])vMesh(core,new THREE.CylinderGeometry(.2,.24,.85,6),skin,side*.48,1.57,0);
 if(has('halo'))vMesh(head,new THREE.TorusGeometry(.53,.035,6,30),glow,0,.48,0,[Math.PI/2,0,0]);
 if(has('armor')) {
   vMesh(core,new THREE.CylinderGeometry(.41,.28,.7,7),iron,0,1.28,0);
   for(const s of [-1,1]) {orb(core,iron,s*.45,1.55,0,.26,.17,.25);vBox(core,goldM,s*.3,1.27,.3,.045,.52,.04);}
   vMesh(head,new THREE.SphereGeometry(.29,8,6,0,Math.PI*2,0,Math.PI*.56),iron,0,.1,0);vBox(head,iron,0,.05,.26,.06,.33,.06);
 }
 if(has('cape')||has('collar')){const cape=vMesh(core,new THREE.ConeGeometry(.58,1.5,7,1,true),cloth,0,1.03,-.2);cape.scale.z=.48;for(const s of [-1,1])monsterSpike(core,cloth,[s*.25,1.62,-.15],[s*.37,2,-.18],.15);}
 if(has('mane')||has('fur')||has('bristles'))for(let i=0;i<7;i++){const a=i/7*Math.PI*2;monsterSpike(core,has('fur')?light:dark,[Math.cos(a)*.31,.92+Math.sin(a)*.25,.37],[Math.cos(a)*.52,1.06+Math.sin(a)*.4,.2],.14);}
 if(has('spines')||has('thorns')||has('crystals')||has('fins'))for(let i=0;i<5;i++) {
   const x=(i%2?1:-1)*(.21+(i%3)*.1),y=quadruped?.96:family==='spider'?1:1.48;
   monsterSpike(core,has('crystals')?glow:bone,[x,y,.22-i*.19],[x*1.7,y+.35+(i%2)*.18,.1-i*.19],has('fins')?.18:.09);
 }
 if(has('core'))orb(core,glow,0,1.32,.38,.18,.25,.1,1);
 if(has('cracks')||has('runes')||has('scars')||has('wounds'))for(let i=0;i<4;i++) {
   const y=quadruped?.85:1.1+i*.13,z=quadruped?.5-i*.28:.36;
   vRod(core,has('scars')?bone:has('wounds')?vMaterial(0x733c45):glow,[-.18,y,z],[.19,y+.11,z+.03],.022);
 }
 if(has('moss')||has('leaves'))for(let i=0;i<5;i++)orb(core,green,Math.sin(i*2)*.36,quadruped?.97:family==='frog'?.8:1.5,Math.cos(i*2)*.3,.18,.1,.17);
 if(has('mushrooms'))for(let i=0;i<(has('hat')?2:3);i++){const x=has('hat')?(i?1:-1)*.39:(i-1)*.24,y=family==='frog'?.79:has('hat')?1.6:.42,z=has('hat')?0:-.13-i*.09,p=family==='frog'||has('hat')?core:head;vRod(p,bone,[x,y,z],[x,y+.22,z],.035);vMesh(p,new THREE.SphereGeometry(.17,8,4,0,Math.PI*2,0,Math.PI/2),glow,x,y+.22,z);}
 if(has('skulls')||has('bones'))for(let i=0;i<3;i++){const x=(i-1)*.3;orb(core,bone,x,.87,.4,.11,.15,.09);vBox(core,dark,x,.9,.48,.12,.045,.015);}
 if(has('chains'))for(let i=0;i<7;i++)vMesh(core,new THREE.TorusGeometry(.06,.018,4,8),iron,Math.sin(i*.55)*.3,(quadruped?.87:1.4)-i*.1,quadruped?.3:.35,[0,i%2*Math.PI/2,0]);
 if(has('lanterns'))for(const s of [-1,1]){vRod(core,goldM,[s*.4,1.3,0],[s*.6,1,0],.018);orb(core,glow,s*.6,.9,0,.085,.14,.085);}
 if(has('orbit')||has('rings')||has('orbs')){const orbit=part('orbit',0,1.3,0);tails.push(orbit);vMesh(orbit,new THREE.TorusGeometry(.69,.025,5,24),glow,0,0,0,[.8,0,.4]);for(let i=0;i<3;i++)orb(orbit,light,Math.sin(i*2.1)*.69,0,Math.cos(i*2.1)*.69,.08,.1,.08);}
 if(has('flames')||has('embers'))for(let i=0;i<5;i++)monsterSpike(core,glow,[(i-2)*.14,1.4,-.1],[(i-2)*.2,2.05+(i%2)*.2,-.18],.12);
 if(has('crest'))for(let i=0;i<3;i++)monsterSpike(head,goldM,[(i-1)*.07,.14,-.05],[(i-1)*.15,.6,-.2],.05);
 if(has('eyes'))for(let i=0;i<4;i++)orb(core,glow,(i%2?1:-1)*.25,.92+Math.floor(i/2)*.28,.32,.055,.055,.04);
 if(has('spots'))for(let i=0;i<5;i++)orb(core,light,Math.sin(i*2)*.38,.94,-.2+Math.cos(i*2)*.3,.085,.035,.1);
 if(has('banner')){vRod(core,wood,[-.45,1,-.2],[-.45,2.8,-.2],.045);vBox(core,cloth,-.08,2.5,-.2,.65,.6,.04);vBox(core,goldM,-.08,2.5,-.16,.09,.4,.02);}
 // Held weapons and tools distinguish humanoid professions and leaders.
 const weapon=['bow','staff','axe','sword','spear','mace','club','dagger','scythe','whip'].find(has);
 if(weapon&&arms.length) {
   const hand=arms[1],x=.13,y=-.7;
   if(weapon==='bow'){monsterRibbon(hand,wood,[[x,y-.6,.15],[x+.27,y-.3,.15],[x+.37,y+.2,.15],[x+.27,y+.7,.15],[x,y+1,.15]],.047);vRod(hand,bone,[x,y-.6,.15],[x,y+1,.15],.009);vRod(hand,iron,[x-.3,y+.2,.15],[x+.65,y+.2,.15],.014);}
   else if(weapon==='staff'||weapon==='spear'||weapon==='scythe') {
     vRod(hand,wood,[x,y-.32,.16],[x,y+1.55,.16],.043);
     if(weapon==='staff'){orb(hand,glow,x,y+1.65,.16,.16,.2,.16);vMesh(hand,new THREE.TorusGeometry(.22,.035,5,16),goldM,x,y+1.61,.16);}
     else monsterSpike(hand,bone,[x,y+1.3,.16],[x+(weapon==='scythe'?.65:0),y+1.85,.16],.13);
   } else if(weapon==='whip')monsterRibbon(hand,glow,[[x,y,.1],[.5,y-.2,.5],[.9,y+.1,.8],[1.4,y+.5,.8]],.045);
   else {
     vRod(hand,wood,[x,y-.12,.15],[x,y+.8,.15],.05);
     if(weapon==='axe')vBox(hand,iron,x+.11,y+.74,.15,.55,.32,.12,[0,0,-.2]);
     else if(weapon==='club'||weapon==='mace')orb(hand,weapon==='club'?wood:iron,x,y+.78,.15,.23,.35,.22);
     else {monsterSpike(hand,iron,[x,y+.1,.15],[x,y+(weapon==='dagger'?.65:1.32),.15],.13);vBox(hand,goldM,x,y+.08,.15,.35,.06,.09);}
   }
 }
 if((has('shield')||has('buckler'))&&arms[0])vMesh(arms[0],new THREE.CylinderGeometry(has('shield')?.38:.26,.3,.1,8),iron,-.16,-.52,.24,[Math.PI/2,0,0]);
 // Small etched markings vary by authored species without consuming gameplay RNG.
 if(has('armor')||has('runes')||has('robe'))for(let i=0;i<2+(seed%3);i++)vBox(core,goldM,(i-1)*.08,quadruped?.93:1.5,.32,.035,.08,.02);
 parts.forEach(bakeMonsterPart);root.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model),height=bounds.max.y;
 const bodyRadius=Math.min(2.5,Math.max(.25,(quadruped?.55:family==='spider'?.45:family==='serpent'?.38:.35)*look.size));
 root.userData={monsterRig:{model,core,head,legs,wings,tails,arms,headY,family,parts},appearance:look,bodyRadius,visualHeight:height,barHeight:height+.35,_baseY:.05};
 attachActorHealthBar(root,Math.min(3.2,1+look.size*.55),height+.25,look.boss?0xecc077:0xdc7869);
 const txt=document.createElement('div');txt.style.cssText='position:fixed;color:#f3ded4;font-size:10px;text-shadow:0 1px 3px #000;pointer-events:none;z-index:11;transform:translate(-50%,-100%)';txt.textContent=def.n;document.body.appendChild(txt);
 Object.assign(root.userData,{barTxt:txt,defName:def.n});rememberActorMaterials(root);return root;
}
function poseMonster(go,dt) {
 const rig=go.userData.monsterRig;if(!rig)return;
 const last=go.userData.lastVisualPosition||go.position,dist=planarDistance(last,go.position);go.userData.lastVisualPosition=go.position.clone();
 const moving=dist>.002&&dist<3,blend=go.userData.monsterStride=_lerp(go.userData.monsterStride||0,moving?1:0,Math.min(1,dt*10));
 const phase=go.userData.monsterPhase=(go.userData.monsterPhase||0)+dt*(moving?7:2);
 rig.model.position.y=Math.sin(phase*1.1)*(['spirit','wisp','elemental','moth','bird'].includes(rig.family)?.09:.018);
 rig.model.position.x=0;rig.model.position.z=0;rig.core.rotation.x=0;rig.arms.forEach(a=>a.rotation.z=0);
 rig.head.rotation.x=Math.sin(phase*.65)*.045;rig.core.rotation.z=Math.sin(phase)*.025*blend;
 rig.legs.forEach((l,i)=>{l.go.rotation.x=Math.sin(phase+l.phase)*.43*blend;l.go.rotation.z=rig.family==='spider'?Math.sin(phase+l.phase)*.12*blend:0;});
 rig.wings.forEach(w=>{w.go.rotation.y=w.side*(.22+Math.sin(phase*1.4)*.25);w.go.rotation.z=w.side*Math.sin(phase*1.4)*.12;});
 rig.tails.forEach(t=>t.rotation.y=Math.sin(phase*.8)*.18);rig.arms.forEach((a,i)=>a.rotation.x=Math.sin(phase+i*Math.PI)*.22*blend);
}
function poseMonsterAction(animation,t) {
 const rig=animation.obj.userData.monsterRig,s=Math.sin(t*Math.PI);if(!rig)return;
 if(animation.type==='attack'){rig.core.rotation.x=-s*.2;rig.head.rotation.x=-s*.24;rig.arms.forEach((a,i)=>a.rotation.x=-s*(i?1.15:.65));rig.model.position.z=s*.2;}
 if(animation.type==='attack'&&animation.obj.userData.warClass==='archer'){
   rig.arms.forEach((a,i)=>{a.rotation.x=i?-.9:-1.35;a.rotation.z=(i?-.6:.15)*s;});rig.core.rotation.z=-s*.12;rig.model.position.z=0;
 }
 if(animation.type==='cast'){rig.head.rotation.x=-s*.25;rig.arms.forEach((a,i)=>{a.rotation.x=-s; a.rotation.z=(i?1:-1)*s*.2;});}
}
