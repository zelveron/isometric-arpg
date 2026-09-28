// Procedural art assets stay local/offline. Scenery owns its resources per map.
const WORLD_PALETTES = {
  warfront:{ground:'#46584c',path:'#a29a80',stone:0x8f9fa0,rock:0x61716c,leaf:0x596449,sky:0x73868e,sun:0xf5d7af,ambient:0xa5c1cb,accent:0x88cce6},
  town:        {ground:'#65715a', path:'#a89a80', stone:0x777a73, rock:0x697165, leaf:0x4d6c42, sky:0x718b94, sun:0xffdda6, ambient:0xa1baca, accent:0xf8b85a},
  moonfen: {ground:'#294540',path:'#819291',stone:0x71918d,rock:0x405d60,leaf:0x617d83,sky:0x263c4c,sun:0xbcdbea,ambient:0x91b8bd,accent:0x99e6ce},
  forest:      {ground:'#253e34', path:'#756d52', stone:0x687a6c, rock:0x465b50, leaf:0x234f42, sky:0x233e40, sun:0xc7e8c9, ambient:0x93b8c0, accent:0x82e6c5},
  dungeon:     {ground:'#34313a', path:'#625866', stone:0x625a69, rock:0x47434e, leaf:0x3c4650, sky:0x202332, sun:0x9faddc, ambient:0x8695b1, accent:0xf9a053},
  ice_cavern:  {ground:'#709ba6', path:'#a6c5c9', stone:0x698d9c, rock:0x456b82, leaf:0x8ebac4, sky:0x3d657c, sun:0xd4f5ff, ambient:0x9dbedb, accent:0x72eaff},
  volcano:     {ground:'#302b2e', path:'#625046', stone:0x494147, rock:0x3b343e, leaf:0x49383b, sky:0x41272d, sun:0xffb086, ambient:0x9b8495, accent:0xff702f},
  abyss:       {ground:'#252c3c', path:'#515469', stone:0x545e75, rock:0x323c50, leaf:0x4f426d, sky:0x1b2338, sun:0xa9b9ef, ambient:0x8497bf, accent:0x8aa4ff},
  eslant:      {ground:'#a39469', path:'#c1ae7c', stone:0xaca184, rock:0x8b8068, leaf:0x827a42, sky:0x9b8b77, sun:0xffe0af, ambient:0xaeb7c7, accent:0x6ce1d0},
  chaos:       {ground:'#332e42', path:'#685769', stone:0x635671, rock:0x44374f, leaf:0x6b3e6e, sky:0x302339, sun:0xe0b2e9, ambient:0xa08dbb, accent:0xd894ff}
};
let visualWorld = null;
let _visualSeed = 7139;
function vRandom() { _visualSeed=(_visualSeed*1664525+1013904223)>>>0; return _visualSeed/4294967296; }
function vMaterial(color, metal, emissive) {
  return new THREE.MeshStandardMaterial({color,roughness:metal?0.36:0.86,metalness:metal||0,
    emissive:emissive?color:0,emissiveIntensity:emissive||0,flatShading:true});
}
function vMesh(parent,geometry,material,x=0,y=0,z=0,rotation) {
  const m=new THREE.Mesh(geometry,material); m.position.set(x,y,z);
  if(rotation)m.rotation.set(...rotation); m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function vBox(parent,material,x,y,z,w,h,d,rotation) { return vMesh(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z,rotation); }
function vRod(parent,material,from,to,radius=0.06) {
  const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),delta=b.clone().sub(a);
  const m=vMesh(parent,new THREE.CylinderGeometry(radius,radius,delta.length(),6),material);
  m.position.copy(a.add(b).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;
}
function worldCanvasTexture(canvas) {
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return texture;
}
function initializeArtLighting() {
  const faces=[];
  for(let i=0;i<6;i++){
    const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,64);
    gradient.addColorStop(0,i===3?'#424953':'#dee5e8');gradient.addColorStop(.45,i===2?'#e4e5dc':'#a5b4bf');gradient.addColorStop(1,'#4d5553');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);faces.push(c);
  }
  const cube=new THREE.CubeTexture(faces);cube.colorSpace=THREE.SRGBColorSpace;cube.needsUpdate=true;
  const generator=new THREE.PMREMGenerator(renderer),environment=generator.fromCubemap(cube);
  scene.environment=environment.texture;scene.userData.artEnvironment=environment;
  cube.dispose();generator.dispose();
}
function terrainTexture(key,mp,palette) {
  const c=document.createElement('canvas');c.width=c.height=1024;const ctx=c.getContext('2d'),size=mp.size||90;
  ctx.fillStyle=palette.ground;ctx.fillRect(0,0,1024,1024);
  const indoor=['dungeon','abyss','chaos'].includes(key);
  // Broad color variation under the small surface detail avoids a flat solid plane.
  for(let i=0;i<160;i++) {
    const x=vRandom()*1024,y=vRandom()*1024,r=40+vRandom()*140,g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,i%2?'#00000020':'#bbcda116');g.addColorStop(1,'#00000000');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  if(indoor||key==='town') {
    const cell=indoor?27:18;
    for(let y=0;y<1024;y+=cell)for(let x=-cell;x<1024;x+=cell) {
      const off=(Math.floor(y/cell)%2)*cell*.5;
      ctx.fillStyle=indoor?'#b6b4c0'+(22+Math.floor(vRandom()*30)).toString(16):'#e1d6b8'+(20+Math.floor(vRandom()*40)).toString(16);
      ctx.fillRect(x+off+1,y+1,cell-2,cell-2);
      ctx.strokeStyle='#121d2030';ctx.lineWidth=1;ctx.strokeRect(x+off+1,y+1,cell-2,cell-2);
    }
  }
  const pixel=(x,z)=>[(x/size+.5)*1024,(z/size+.5)*1024];
  const roads=(key==='warfront'?mp.slots.filter(s=>s.bowl):mp.slots||[]).map(s=>s.p).concat((mp.npcs||[]).map(n=>n.p),[[0,0,-size*.46],[0,0,size*.46]]);
  roads.forEach(p=>{
    const end=pixel(p[0],p[2]),start=pixel(0,key==='town'?2:-10);
    ctx.beginPath();ctx.moveTo(...start);ctx.quadraticCurveTo((start[0]+end[0])*.5+18,(start[1]+end[1])*.5,...end);
    ctx.strokeStyle=palette.path;ctx.globalAlpha=.22;ctx.lineWidth=1024/size*5.8;ctx.lineCap='round';ctx.stroke();
    ctx.globalAlpha=.44;ctx.lineWidth=1024/size*3.2;ctx.stroke();ctx.globalAlpha=1;
  });
  if(key==='warfront'){
    const px=1024/size;ctx.lineCap='round';ctx.lineJoin='round';
    for(const route of [[[-177,-65],[-100,-90],[0,-90],[100,-90],[177,-65],[177,65],[100,90],[0,90],[-100,90],[-177,65],[-177,-65]],[[-140,0],[140,0]],[[0,-180],[0,180]]]){
      ctx.beginPath();route.forEach((p,i)=>i?ctx.lineTo(...pixel(...p)):ctx.moveTo(...pixel(...p)));ctx.strokeStyle='#b5a98d55';ctx.lineWidth=px*6;ctx.stroke();ctx.strokeStyle='#d0bf9840';ctx.lineWidth=px*3;ctx.stroke();
    }
    const shade=ctx.createRadialGradient(512,512,px*12,512,512,px*40);shade.addColorStop(0,'#353d32');shade.addColorStop(.75,'#70604b');shade.addColorStop(.87,'#b99b6a');shade.addColorStop(1,'#46584c00');ctx.fillStyle=shade;ctx.beginPath();ctx.arc(512,512,40*px,0,Math.PI*2);ctx.fill();
  }
  if(key==='volcano'||key==='chaos') {
    for(let i=0;i<38;i++) {
      let x=vRandom()*1024,y=vRandom()*1024;ctx.beginPath();ctx.moveTo(x,y);
      for(let n=0;n<5;n++){x+=(vRandom()-.5)*70;y+=vRandom()*55;ctx.lineTo(x,y);}
      ctx.lineWidth=4;ctx.strokeStyle=key==='volcano'?'#cc633b88':'#b47ed777';ctx.stroke();
      ctx.lineWidth=1;ctx.strokeStyle=key==='volcano'?'#ffae6f':'#c9a4ef';ctx.stroke();
    }
  }
  for(let i=0;i<22000;i++) {
    ctx.fillStyle=i%3===0?'#e2e0b31a':'#07151f18';
    ctx.fillRect(vRandom()*1024,vRandom()*1024,1+vRandom()*3,1+vRandom()*2);
  }
  // Paint worn camp circles directly into the ground; they never cover hazards.
  (mp.slots||[]).forEach(slot=>{const p=pixel(slot.p[0],slot.p[2]);ctx.strokeStyle='#d5cda82a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(...p,1024/size*5,0,Math.PI*2);ctx.stroke();});
  return worldCanvasTexture(c);
}
// Collapse static scenery to a handful of material batches, with vertex colors.
// This preserves silhouettes without hundreds of extra mobile draw calls.
function bakeScenery(root) {
  root.updateMatrixWorld(true);const batches=new Map(),meshes=[],geometries=new Set(),materials=new Set();
  root.traverse(o=>{
    if(!o.isMesh||!o.visible||o.material.transparent||o.material.map)return;
    const m=o.material,key=[m.roughness,m.metalness,m.emissive.getHex(),m.emissiveIntensity,m.side].join(':');
    if(!batches.has(key))batches.set(key,{source:m,position:[],normal:[],color:[]});
    const batch=batches.get(key),g=o.geometry,index=g.index,pos=g.attributes.position,nor=g.attributes.normal;
    const normalMatrix=new THREE.Matrix3().getNormalMatrix(o.matrixWorld),v=new THREE.Vector3(),n=new THREE.Vector3();
    for(let i=0;i<(index?index.count:pos.count);i++) {
      const at=index?index.getX(i):i;v.fromBufferAttribute(pos,at).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(nor,at).applyNormalMatrix(normalMatrix);
      batch.position.push(v.x,v.y,v.z);batch.normal.push(n.x,n.y,n.z);batch.color.push(m.color.r,m.color.g,m.color.b);
    }
    meshes.push(o);geometries.add(g);materials.add(m);
  });
  batches.forEach(b=>{
    const geometry=new THREE.BufferGeometry();
    for(const key of ['position','normal','color'])geometry.setAttribute(key,new THREE.Float32BufferAttribute(b[key],3));
    geometry.computeBoundingSphere();const material=b.source.clone();material.color.set(0xffffff);material.vertexColors=true;
    const m=new THREE.Mesh(geometry,material);m.castShadow=true;m.receiveShadow=true;root.add(m);
  });
  meshes.forEach(m=>m.removeFromParent());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
  return batches.size;
}
function buildSceneryTree(root,x,z,pal,scale=1,pine=false) {
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);root.add(g);
  const bark=vMaterial(0x494039),leaves=vMaterial(pal.leaf);
  vMesh(g,new THREE.CylinderGeometry(.16,.38,3.3,7),bark,0,1.65,0);
  if(pine)for(let i=0;i<3;i++)vMesh(g,new THREE.ConeGeometry(1.5-i*.3,2.5,7),leaves,0,2.3+i*.85,0);
  else {
    for(let i=0;i<4;i++) {
      const a=i*Math.PI*.5+.3,dx=Math.cos(a),dz=Math.sin(a);
      vRod(g,bark,[0,1.4,0],[dx*.9,3.4,dz*.9],.13);
      const leaf=vMesh(g,new THREE.IcosahedronGeometry(1.35,1),leaves,dx*.7,3.7+vRandom()*.5,dz*.7);leaf.scale.set(1,.65,1);
    }
  }
  const proxy=new THREE.Object3D();proxy.position.set(x,0,z);proxy.userData.solidRadius=.35*scale;mapObs.trees.push(proxy);
}

function buildMoonfenFungi(root,x,z,scale=1) {
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);root.add(g);
  const stalk=vMaterial(0x77898c),cap=vMaterial(0x687fa1,.05,.12),gills=vMaterial(0x92e1c9,.12,.4);
  for(let i=0;i<3;i++) {
    const dx=(i-1)*.7,h=i===1?2.8:1.1+i*.2,r=i===1?1.25:.58;
    vRod(g,stalk,[dx,0,0],[dx+.14,h,0],i===1?.14:.08);
    vMesh(g,new THREE.SphereGeometry(r,10,5,0,Math.PI*2,0,Math.PI/2),cap,dx+.14,h,0).scale.y=.45;
    vMesh(g,new THREE.CircleGeometry(r*.92,10),gills,dx+.14,h-.015,0,[Math.PI/2,0,0]);
    for(let j=0;j<5;j++){const a=j*Math.PI*2/5;vMesh(g,new THREE.OctahedronGeometry(.055,0),gills,dx+.14+Math.sin(a)*r*.55,h+r*.35,Math.cos(a)*r*.55);}
  }
  const proxy=new THREE.Object3D();proxy.position.set(x,0,z);proxy.userData.solidRadius=.32*scale;mapObs.trees.push(proxy);
}
function buildMoonfenSanctuary(root,palette) {
  const silver=vMaterial(0xaebfbe,.4),glow=vMaterial(palette.accent,.2,.45),stone=vMaterial(palette.stone),reed=vMaterial(0x607c72);
  // Shallow reflective pools are scenery; roads and camp footprints stay dry.
  for(const [x,z,r] of [[-8,-5,3.8],[-16,-39,3.3],[15,14,3.8],[39,38,3]]) {
    vMesh(visualWorld.root,new THREE.CircleGeometry(r,32),liquidMaterial(false),x,.018,z,[-Math.PI/2,0,0]);
    for(let i=0;i<12;i++) {
      const a=i*Math.PI*2/12,px=x+Math.cos(a)*(r+.15),pz=z+Math.sin(a)*(r+.15);
      const rock=vMesh(root,new THREE.IcosahedronGeometry(.32,0),stone,px,.12,pz);rock.scale.set(1.3,.55,1);
      vRod(root,reed,[px,0,pz],[px+.1,.65+(i%3)*.2,pz],.025);
      if(i%3===0){vMesh(root,new THREE.CircleGeometry(.32,8),reed,x+Math.cos(a)*r*.6,.04,z+Math.sin(a)*r*.6,[-Math.PI/2,0,0]);vMesh(root,new THREE.OctahedronGeometry(.14,0),glow,x+Math.cos(a)*r*.6,.17,z+Math.sin(a)*r*.6);}
    }
  }
  // The broken lunar dial provides a landmark visible from the entrance.
  vMesh(root,new THREE.CylinderGeometry(1.65,1.8,.25,16),stone,-8,.13,-5);
  vMesh(root,new THREE.TorusGeometry(1.3,.13,6,32,Math.PI*1.65),silver,-8,2.25,-5,[0,0,-.6]);
  vMesh(root,new THREE.OctahedronGeometry(.32,0),glow,-8,2.25,-5);
  for(const s of [-1,1])vMesh(root,new THREE.CylinderGeometry(.2,.32,1.7,7),stone,-8+s*1.5,.9,-5);
  buildMoonfenFungi(root,10,-22,1.8);buildMoonfenFungi(root,-16,14,1.5);
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2;vMesh(root,new THREE.CylinderGeometry(.12,.2,1.2,6),stone,Math.sin(a)*6,.6,34+Math.cos(a)*6);vMesh(root,new THREE.OctahedronGeometry(.15,0),glow,Math.sin(a)*6,1.4,34+Math.cos(a)*6);}
}

function buildRuin(root,x,z,palette,scale=1,arch=false) {
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);root.add(g);const stone=vMaterial(palette.stone),dark=vMaterial(palette.rock);
  for(const side of [-1,1]) {
    vBox(g,dark,side*1.5,.18,0,1,.36,1);
    vMesh(g,new THREE.CylinderGeometry(.28,.4,arch?3.4:2+vRandom(),7),stone,side*1.5,arch?1.9:1.2,0);
    vBox(g,stone,side*1.5,arch?3.55:2.4,0,.85,.25,.85);
  }
  if(arch) {
    for(let i=0;i<9;i++){const a=i*Math.PI/8;vBox(g,stone,Math.cos(a)*1.5,3.5+Math.sin(a)*1.1,0,.6,.48,.7,[0,0,a+Math.PI/2]);}
    vMesh(g,new THREE.OctahedronGeometry(.23,0),vMaterial(palette.accent,.3,.6),0,4.05,0);
  }
  for(let i=0;i<5;i++)vBox(g,dark,(vRandom()-.5)*4,.12,(vRandom()-.5)*2,.3+vRandom()*.6,.2,.3+vRandom()*.5,[0,vRandom()*3,0]);
}
function addWorldFlame(x,y,z,color=0xffb557) {
  const g=new THREE.Group();g.position.set(x,y,z);visualWorld.root.add(g);
  const flame=new THREE.Sprite(new THREE.SpriteMaterial({map:makeFlameTexture(),color,transparent:true,opacity:.9,depthWrite:false}));flame.position.y=.22;flame.scale.set(.55,.85,1);g.add(flame);
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:makeGlowTexture(),color,transparent:true,opacity:.28,depthWrite:false,blending:THREE.AdditiveBlending}));halo.scale.set(2,2,1);g.add(halo);
  visualWorld.fires.push({g,flame,halo,phase:vRandom()*6});
}
function buildBrazier(root,x,z,palette) {
  const metal=vMaterial(0x34393d,.5);
  vMesh(root,new THREE.CylinderGeometry(.13,.24,1.2,6),metal,x,.6,z);
  vMesh(root,new THREE.ConeGeometry(.45,.4,8,1,true),metal,x,1.3,z,[Math.PI,0,0]);addWorldFlame(x,1.5,z,palette.accent);
}
function buildHouse(root,x,z,palette,angle=0) {
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=angle;root.add(g);
  const plaster=vMaterial(0xc7bba0),wood=vMaterial(0x504236),roof=vMaterial(0x435b65),stone=vMaterial(palette.stone);
  vBox(g,stone,0,.3,0,5.3,.6,4.3);vBox(g,plaster,0,2.1,0,4.8,3.5,3.8);
  const r=vMesh(g,new THREE.CylinderGeometry(0,3.6,2.4,4),roof,0,4.7,0,[0,Math.PI/4,0]);r.scale.z=.86;
  for(let row=0;row<5;row++){
    const y=3.65+row*.4,half=2.45*(1-row*.16);
    vBox(g,roof,0,y,half*.84,half*2,.065,.095);vBox(g,roof,0,y,-half*.84,half*2,.065,.095);
  }
  for(const sx of [-2.25,0,2.25])vBox(g,wood,sx,2.2,1.94,.16,3.5,.12);
  for(const yy of [1,2.9,3.7])vBox(g,wood,0,yy,1.95,4.8,.13,.12);
  vBox(g,wood,0,1.25,2,1.05,2.15,.15);
  for(const sx of [-1.45,1.45]) {
    vBox(g,wood,sx,2.05,2.01,.86,1.22,.16);
    vBox(g,vMaterial(0xffb965,0,.45),sx,2.05,2.1,.62,.94,.05);
    vBox(g,wood,sx,2.05,2.14,.08,1,.08);vBox(g,wood,sx,2.05,2.14,.7,.07,.08);
  }
  vBox(g,stone,1.35,4.5,-.8,.7,2,.8);
  const step=vBox(g,stone,0,.12,2.55,1.6,.24,.8);step.receiveShadow=true;
}
function addWorldBanner(root,x,z,palette) {
  const pole=vMaterial(0x74634d,.35);vMesh(root,new THREE.CylinderGeometry(.055,.075,3.8,6),pole,x,1.9,z);
  vRod(root,pole,[x,3.6,z],[x+1.15,3.6,z],.045);vMesh(root,new THREE.OctahedronGeometry(.1,0),pole,x,3.9,z);
  const geo=new THREE.PlaneGeometry(1,1.45,6,8),fabric=vMaterial(visualWorld.key==='town'?0x526b78:0x564c70);fabric.side=THREE.DoubleSide;
  const banner=new THREE.Mesh(geo,fabric);banner.position.set(x+.56,2.83,z);visualWorld.root.add(banner);
  visualWorld.banners.push({mesh:banner,phase:vRandom()*6});
}
function liquidMaterial(lava) {
  const material=new THREE.ShaderMaterial({uniforms:{time:{value:0},cold:{value:new THREE.Color(lava?0x672318:0x315c69)},hot:{value:new THREE.Color(lava?0xffb24c:0x95cdc9)}},side:THREE.DoubleSide,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float time;uniform vec3 cold;uniform vec3 hot;varying vec2 vUv;void main(){vec2 p=vUv*12.;float n=(sin(p.x+time*.3)+sin(p.y*1.3-time*.2)+sin((p.x+p.y)*1.7))*.33;float vein=pow(1.-abs(n),5.);vec3 color=mix(cold,hot,.18+vein*.82);gl_FragColor=vec4(color,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  visualWorld.liquids.push(material);return material;
}
function clearVisualWorld() {
  if(visualWorld) { disposeObject(visualWorld.root);visualWorld=null; }
  clearVisualEffects();
}
function buildWarfrontTowns(root,palette) {
  for(const side of [-1,1]) {
    const x=side*WAR_BASE_X,color=side<0?0x70baff:0xe97755,base={...palette,accent:color,leaf:color};
    const stone=vMaterial(side<0?0x91a4b1:0x69554a),metal=vMaterial(color,.35,.3);
    const tiles=document.createElement('canvas');tiles.width=tiles.height=512;const tc=tiles.getContext('2d');
    tc.fillStyle=side<0?'#4a575e':'#493e32';tc.fillRect(0,0,512,512);
    for(let row=0;row<24;row++)for(let col=-1;col<25;col++){
      const shade=side<0?97+Math.floor(vRandom()*25):78+Math.floor(vRandom()*24);
      tc.fillStyle='rgb('+shade+','+(shade+(side<0?9:2))+','+(shade+(side<0?13:-8))+')';
      tc.fillRect(col*22+(row%2)*11+1,row*22+1,20,20);
    }
    tc.strokeStyle=side<0?'#b6ad8b':'#ab7544';tc.lineWidth=5;tc.beginPath();tc.arc(256,256,184,0,Math.PI*2);tc.stroke();
    tc.lineWidth=2;tc.beginPath();tc.arc(256,256,174,0,Math.PI*2);tc.stroke();
    const plaza=new THREE.MeshStandardMaterial({map:worldCanvasTexture(tiles),roughness:.9});
    vMesh(root,new THREE.CylinderGeometry(18.6,19,.2,64),plaza,x,.02,0);
    const ring=vMesh(root,new THREE.RingGeometry(18.7,19,80),metal,x,.15,0,[-Math.PI/2,0,0]);
    ring.userData.safeBorder=true;
    for(const z of [-12,12]) {
      const hx=x+side*6;
      if(side<0)buildHouse(root,hx,z,base,Math.PI/2);
      else {
        const hide=vMaterial(0x69533b),bone=vMaterial(0xcabb8c),wood=vMaterial(0x493a2e);
        vMesh(root,new THREE.CylinderGeometry(2.5,2.8,2.7,9),hide,hx,1.35,z);
        vMesh(root,new THREE.ConeGeometry(3.4,2.6,9),wood,hx,3.8,z);
        vBox(root,vMaterial(0x1e2118),hx-2.55,1.25,z,.12,2,1.1);
        for(const offset of [-1,1])vRod(root,bone,[hx-2.8,.1,z+offset*.9],[hx-2.9,3.5,z+offset*.6],.11);
      }
      for(const offset of [-1,1]){vBox(root,vMaterial(0x6b5942),x+side*1.5,.35,z+offset*2,.8,.7,.7);vBox(root,metal,x+side*1.5,.37,z+offset*2,.86,.12,.76);}
      const collision=new THREE.Object3D();collision.position.set(hx,0,z);collision.userData.solidRadius=3.3;mapObs.trees.push(collision);
      // Towers flank the open central approach; no high wall obscures the battlefield.
      vMesh(root,new THREE.CylinderGeometry(1.8,2.3,3.7,8),stone,x-side*8,1.85,z);
      vMesh(root,new THREE.ConeGeometry(2.1,1.7,8),metal,x-side*8,4.5,z);
      addWorldBanner(root,x-side*7,z-2,base);buildBrazier(root,x-side*12,z/2,base);
    }
    const label=document.createElement('canvas');label.width=512;label.height=128;
    const ctx=label.getContext('2d');ctx.fillStyle=side<0?'#a8d7ff':'#ffb393';ctx.font='bold 32px Georgia';ctx.textAlign='center';ctx.fillText(side<0?'HUMAN CITADEL':'ORC STRONGHOLD',256,65);
    const banner=vMesh(root,new THREE.PlaneGeometry(13,3.25),new THREE.MeshBasicMaterial({map:worldCanvasTexture(label),transparent:true,depthWrite:false,side:THREE.DoubleSide}),x,.22,0,[-Math.PI/2,0,0]);
    banner.receiveShadow=false;
  }
  buildWarfrontBowl(root,palette);
}
function buildWarfrontBowl(root,palette) {
  const stone=vMaterial(0x77736a),dark=vMaterial(0x474e57),gold=vMaterial(0xbca169,.75);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const ctx=canvas.getContext('2d');
  const earth=ctx.createRadialGradient(512,512,30,512,512,512);earth.addColorStop(0,'#494942');earth.addColorStop(.52,'#626858');earth.addColorStop(.68,'#767a62');earth.addColorStop(.78,'#95957c');earth.addColorStop(.83,'#a0a188');earth.addColorStop(.88,'#898e72');earth.addColorStop(1,'#788163');ctx.fillStyle=earth;ctx.fillRect(0,0,1024,1024);
  // Weathered stone segments, soil, cracks and an ancient central crest give the
  // bowl a readable identity without obscuring ground telegraphs.
  for(let ring=0;ring<7;ring++)for(let wedge=0;wedge<24;wedge++){
    const a=wedge*Math.PI/12+(ring%2)*Math.PI/24;ctx.beginPath();ctx.arc(512,512,60+ring*64,a+.009,a+Math.PI/12-.009);ctx.arc(512,512,111+ring*64,a+Math.PI/12-.009,a+.009,true);ctx.closePath();ctx.fillStyle=['#ad96752a','#bec0a922','#302f2a30'][Math.floor(vRandom()*3)];ctx.fill();ctx.strokeStyle='#292a253a';ctx.lineWidth=2;ctx.stroke();
  }
  for(let i=0;i<6000;i++){ctx.fillStyle=i%2?'#dfc18d22':'#202c282a';ctx.fillRect(vRandom()*1024,vRandom()*1024,vRandom()*5+1,vRandom()*3+1);}
  ctx.strokeStyle='#d7bb7988';ctx.lineWidth=3;for(const r of [62,80,180]){ctx.beginPath();ctx.arc(512,512,r,0,Math.PI*2);ctx.stroke();}ctx.beginPath();ctx.moveTo(470,535);ctx.lineTo(457,485);ctx.lineTo(490,510);ctx.lineTo(512,470);ctx.lineTo(536,510);ctx.lineTo(566,485);ctx.lineTo(554,535);ctx.closePath();ctx.stroke();
  dark.color.set(0xffffff);dark.map=worldCanvasTexture(canvas);
  // An eroded, entirely walkable basin: contour shading replaces the old
  // collision ring. Nothing at the rim can hide fighters or trap a patrol.
  const floor=vMesh(root,new THREE.CircleGeometry(43,96),dark,0,.014,0,[-Math.PI/2,0,0]);floor.name='Crownscar open basin';
  for(const radius of [29,34,39])vMesh(root,new THREE.RingGeometry(radius,radius+.13,96),stone,0,.02,0,[-Math.PI/2,0,0]);
  vMesh(root,new THREE.RingGeometry(13,13.18,72),gold,0,.028,0,[-Math.PI/2,0,0]);
  // Buried radial paving and low boundary inlays convey the former arena.
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    for(let step=0;step<3;step++){
      const radius=30+step*4,x=Math.sin(angle)*radius,z=Math.cos(angle)*radius;
      const tile=vBox(root,stone,x,.015,z,2.1,.035,2.8);tile.rotation.y=angle;
      vBox(root,gold,x,.04,z,.3,.018,.3).rotation.y=angle;
    }
  }
  // Sparse ceremonial landmarks sit outside the open fighting ground.
  for(const [x,z] of [[-41,-28],[41,-28],[-41,28],[41,28]]){
    buildBrazier(root,x,z,palette);addWorldBanner(root,x+1.8,z,{...palette,leaf:0xab6943});
  }
  for(const side of [-1,1])for(const z of [-85,85]){buildRuin(root,side*94,z,palette,1.6,true);addWorldBanner(root,side*100,z,palette);}
}
function buildEnvironment(key,mp) {
  const palette=WORLD_PALETTES[key]||WORLD_PALETTES.forest,size=mp.size||90;
  _visualSeed=Array.from(key).reduce((n,c)=>n*31+c.charCodeAt(0),123)>>>0;
  visualWorld={root:new THREE.Group(),fires:[],banners:[],floaters:[],liquids:[],key,palette};visualWorld.root.name='Environment: '+key;scene.add(visualWorld.root);
  scene.background=new THREE.Color(palette.sky);scene.fog=new THREE.Fog(palette.sky,key==='town'?48:26,key==='town'?115:Math.max(70,size*.6));
  sun.color.set(palette.sun);sun.intensity=key==='moonfen'?1.8:['dungeon','abyss','chaos'].includes(key)?1.7:2.5;
  hemisphere.color.set(palette.ambient);hemisphere.groundColor.set(palette.ground);hemisphere.intensity=1.7;
  renderer.toneMappingExposure=key==='volcano'?1.15:1.05;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(size+8,size+8),new THREE.MeshStandardMaterial({map:terrainTexture(key,mp,palette),roughness:.94}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);mapObs.ground=ground;
  const staticRoot=new THREE.Group();visualWorld.root.add(staticRoot);
  const rock=vMaterial(palette.rock),stone=vMaterial(palette.stone),grass=vMaterial(palette.leaf);
  // Every cliff sits outside the square movement boundary, including corners.
  visualWorld.border=[];
  for(let i=0;i<56;i++) {
    const side=Math.floor(i/14),along=(i%14/13-.5)*(size+18),edge=size/2+11;
    const x=side<2?(side===0?-edge:edge):along,z=side<2?along:(side===2?-edge:edge);
    const m=vMesh(visualWorld.root,new THREE.IcosahedronGeometry(1,0),rock.clone(),x,1.6,z);
    m.scale.set(3.5,2.5+vRandom()*2,3.5);m.material.transparent=true;visualWorld.border.push(m);
  }
  const roadPoints=[...(mp.slots||[]),...(mp.npcs||[]),...(mp.portals||[])].map(s=>new THREE.Vector3(s.p[0],0,s.p[2]));
  const routeStart=new THREE.Vector3(0,0,key==='town'?2:-10);
  const reserved=key==='town'?[[mp.fountain[0],mp.fountain[2],3.6],...mp.buildings.map(p=>[p[0],p[1],4])]:[[7,-19,4],[-8,-5,6]];
  const clear=(x,z,r=4)=>(key==='warfront'&&(Math.hypot(x,z)<45||Math.hypot(Math.abs(x)-WAR_BASE_X,z)<22)) || Math.abs(x)<4 || reserved.some(p=>Math.hypot(x-p[0],z-p[1])<p[2]) || (mp.portals||[]).some(p=>Math.hypot(x-p.p[0],z-p.p[2])<r+2) ||
    (mp.npcs||[]).some(p=>Math.hypot(x-p.p[0],z-p.p[2])<r) || (mp.slots||[]).some(p=>Math.hypot(x-p.p[0],z-p.p[2])<(p.rad||7)+1) ||
    roadPoints.some(p=>plDist(new THREE.Vector3(x,0,z),routeStart,p)<2.3);
  const outdoor=['town','forest','eslant','moonfen'].includes(key);
  for(let i=0;i<(key==='warfront'?350:key==='eslant'?200:100);i++) {
    const x=(vRandom()-.5)*(size-8),z=(vRandom()-.5)*(size-8);if(clear(x,z))continue;
    if(key==='moonfen') {if(i%3)buildMoonfenFungi(staticRoot,x,z,.55+vRandom()*.65);else buildSceneryTree(staticRoot,x,z,palette,.8+vRandom()*.5);}
    else if((key==='forest'||key==='town')&&i%3!==0)buildSceneryTree(staticRoot,x,z,palette,.7+vRandom()*.6,i%3===1);
    else if(key==='ice_cavern'||key==='chaos') {
      for(let j=0;j<3;j++){const height=1+vRandom()*2.5;const crystal=vMesh(staticRoot,new THREE.ConeGeometry(.35+vRandom()*.25,height,5),vMaterial(j?palette.rock:palette.accent,.25,j?0:.22),x+j*.4,height*.5,z+j*.2);crystal.rotation.z=(j-1)*.2;}
    } else {
      const m=vMesh(staticRoot,new THREE.IcosahedronGeometry(.6+vRandom(),0),rock,x,.45,z);m.scale.set(1.4,.8,1);m.rotation.y=vRandom()*6;
      if(!outdoor&&i%6===0)buildRuin(staticRoot,x,z,palette,.8,i%12===0);
    }
  }
  // Ground cover is baked; it does not create an object/update per blade.
  for(let i=0;i<(key==='eslant'?1600:950);i++) {
    const x=(vRandom()-.5)*size,z=(vRandom()-.5)*size;
    if(outdoor&&!clear(x,z,1)) {
      const h=.12+vRandom()*.35;
      vMesh(staticRoot,new THREE.ConeGeometry(.12,h,3),grass,x,h*.5,z);
      if(i%6===0)vMesh(staticRoot,new THREE.OctahedronGeometry(.1,0),vMaterial(key==='forest'?0x9aad70:0xcfb282),x,h,z);
    } else if(i%4===0) {
      const pebble=vMesh(staticRoot,new THREE.IcosahedronGeometry(.1+vRandom()*.16,0),stone,x,.05,z);pebble.scale.y=.4;
    }
  }
  if(key==='town') {
    mp.buildings.forEach(p=>{
      buildHouse(staticRoot,p[0],p[1],palette,p[2]);
      const obstacle=new THREE.Object3D();obstacle.position.set(p[0],0,p[1]);obstacle.userData.solidRadius=3.1;mapObs.trees.push(obstacle);
    });
    // A sunken fountain and radial plaza, outside the NPC and portal approach.
    const x=mp.fountain[0],z=mp.fountain[2];
    vMesh(staticRoot,new THREE.CylinderGeometry(2.5,2.7,.35,12),stone,x,.12,z);
    vMesh(visualWorld.root,new THREE.CircleGeometry(2.15,32),liquidMaterial(false),x,.34,z,[-Math.PI/2,0,0]);
    vMesh(staticRoot,new THREE.CylinderGeometry(.24,.5,1.7,8),stone,x,1,z);
    vMesh(staticRoot,new THREE.SphereGeometry(.38,8,6),vMaterial(0x89d8d2,.25,.25),x,2,z);
    [[-3,15],[4,20],[-12,-3],[12,-6]].forEach(p=>buildBrazier(staticRoot,p[0],p[1],palette));
    [[-4,21],[4,21],[-3,-13],[10,-13]].forEach(p=>addWorldBanner(staticRoot,p[0],p[1],palette));
  } else {
    buildRuin(staticRoot,7,-19,palette,1.2,true);buildBrazier(staticRoot,-3.8,-14,palette);buildBrazier(staticRoot,3.8,-14,palette);
    (mp.slots||[]).forEach((s,i)=>{
      const x=s.p[0]+7,z=s.p[2]-6;
      buildRuin(staticRoot,x,z,palette,.65,i%2===0);
      if(i%2===0)buildBrazier(staticRoot,x-2,z,palette);
    });
  }
  if(key==='warfront')buildWarfrontTowns(staticRoot,palette);
  if(key==='moonfen')buildMoonfenSanctuary(staticRoot,palette);
  if(key==='volcano') {
    // Lava remains outside the playable footprint; bright cracks within it are cosmetic.
    const lava=vMaterial(0xfb6330,.05,1.1);
    for(let i=0;i<14;i++){const a=i/14*Math.PI*2;vMesh(staticRoot,new THREE.CircleGeometry(5,16),lava,Math.cos(a)*(size*.5+2),-.12,Math.sin(a)*(size*.5+2),[-Math.PI/2,0,0]);}
    vMesh(visualWorld.root,new THREE.CircleGeometry(3.7,32),liquidMaterial(true),-8,.012,-5,[-Math.PI/2,0,0]);
    for(let i=0;i<13;i++){const a=i/13*Math.PI*2;const rockMesh=vMesh(staticRoot,new THREE.IcosahedronGeometry(.7,0),rock,-8+Math.cos(a)*3.8,.35,-5+Math.sin(a)*3.8);rockMesh.scale.y=.65;}
    for(let i=0;i<3;i++)addWorldFlame(-8+i-1,.2,-5+i*.5,0xff843d);
  } else if(key==='abyss'||key==='chaos') {
    vMesh(staticRoot,new THREE.CylinderGeometry(3.1,3.4,.23,10),stone,-8,.1,-5);
    const obelisk=new THREE.Group();obelisk.position.set(-8,2.6,-5);
    const shard=vMesh(obelisk,new THREE.OctahedronGeometry(1,0),vMaterial(palette.rock,.4),0,0,0);shard.scale.set(.65,1.8,.65);
    vMesh(obelisk,new THREE.TorusGeometry(1.5,.035,5,40),vMaterial(palette.accent,.3,.65),0,-.35,0,[Math.PI/3,0,.3]);
    for(let i=0;i<4;i++)vMesh(obelisk,new THREE.OctahedronGeometry(.18,0),vMaterial(palette.accent,.3,.7),Math.cos(i*Math.PI/2)*1.8,-.3,Math.sin(i*Math.PI/2)*1.8);
    visualWorld.root.add(obelisk);visualWorld.floaters.push({go:obelisk,baseY:2.6});
  } else if(key==='ice_cavern') {
    const frozen=vMaterial(0xb4e8ed,.3,.12);
    for(let i=0;i<7;i++){const h=2+vRandom()*3;vMesh(staticRoot,new THREE.ConeGeometry(.5,h,5),frozen,-8+(vRandom()-.5)*3,h*.5,-5+(vRandom()-.5)*3,[0,0,(vRandom()-.5)*.5]);}
  } else if(key==='eslant') {
    for(let i=0;i<4;i++){vMesh(staticRoot,new THREE.CylinderGeometry(.35,.5,4.5,8),stone,-11+i*2,2.25,-5);vBox(staticRoot,stone,-11+i*2,4.55,-5,1,.25,1);}
    vBox(staticRoot,stone,-8,4.8,-5,7,.4,1.1);
  }
  // Two unshadowed local lights provide warmth without an unbounded light per torch.
  visualWorld.lights=[0,1].map(()=>{const light=new THREE.PointLight(palette.accent,10,12,2);visualWorld.root.add(light);return light;});
  visualWorld.drawBatches=bakeScenery(staticRoot);
  createAmbientMotes(key,palette);
}
function tickEnvironment(dt) {
  if(!visualWorld)return;
  (visualWorld.border||[]).forEach(function(m){var p=m.position.clone().project(camera),hero=P.go.position.clone().project(camera);var occludes=Math.abs(p.x-hero.x)<.5&&Math.abs(p.y-hero.y)<.65&&m.position.distanceTo(camera.position)<P.go.position.distanceTo(camera.position);m.material.opacity=occludes?.12:1;m.material.depthWrite=!occludes;});
  visualWorld.fires.forEach(f=>{
    const flicker=Math.sin(gameTime*9+f.phase)*.12+Math.sin(gameTime*17+f.phase)*.07;
    f.flame.scale.y=.85+flicker;f.halo.material.opacity=.24+flicker*.2;
  });
  visualWorld.banners.forEach(b=>{const p=b.mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setZ(i,Math.sin(p.getX(i)*5+gameTime*2.6+b.phase)*.12*(.75-y));}p.needsUpdate=true;});
  visualWorld.floaters.forEach(f=>{f.go.position.y=f.baseY+Math.sin(gameTime*1.2)*.2;f.go.rotation.y+=dt*.2;});
  visualWorld.liquids.forEach(material=>material.uniforms.time.value=gameTime);
  const nearest=visualWorld.fires.slice().sort((a,b)=>planarDistance(a.g.position,P.go.position)-planarDistance(b.g.position,P.go.position));
  visualWorld.lights.forEach((light,i)=>{light.visible=gameSettings.quality!=='low'&&!!nearest[i];if(nearest[i])light.position.copy(nearest[i].g.position);});
  mapObs.portals.forEach(p=>{const art=p.userData.portal;if(art){art.ring.rotation.z-=dt*.14;art.disk.material.uniforms.time.value=gameTime;}});
}

function buildPortalArt(d) {
  const g=new THREE.Group();g.position.fromArray(d.p);g.userData.pd=d;
  const color=d.kind==='dungeon'?0xad83dc:0x75d6d6,stone=vMaterial(0x65717a),trim=vMaterial(0xb1a17c,.55),glow=vMaterial(color,.2,.85);
  vMesh(g,new THREE.CylinderGeometry(1.65,1.8,.23,12),stone,0,.1,0);
  for(const side of [-1,1]) {
    vBox(g,stone,side*1.3,1.7,0,.48,3.2,.68);
    vBox(g,trim,side*1.3,.65,0,.56,.12,.75);vBox(g,trim,side*1.3,2.9,0,.58,.13,.76);
    for(let i=0;i<3;i++)vMesh(g,new THREE.OctahedronGeometry(.065,0),glow,side*1.3,1.2+i*.48,.36);
  }
  for(let i=0;i<9;i++){const a=i*Math.PI/8;vBox(g,stone,Math.cos(a)*1.3,3.12+Math.sin(a)*.85,0,.52,.45,.67,[0,0,a+Math.PI/2]);}
  const ring=vMesh(g,new THREE.TorusGeometry(1.03,.035,6,64),glow,0,1.8,.03);ring.scale.y=1.32;
  const material=new THREE.ShaderMaterial({uniforms:{time:{value:0},tint:{value:new THREE.Color(color)}},side:THREE.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;uniform float time;uniform vec3 tint;void main(){vec2 p=vUv*2.-1.;float r=length(p);float a=atan(p.y,p.x);float swirl=sin(a*4.+r*17.-time*1.6)*.5+.5;float ring=pow(max(0.,1.-abs(r-.82)*8.),2.);float alpha=smoothstep(1.,.8,r)*(.48+swirl*.17);gl_FragColor=vec4(tint*(.18+swirl*.4+ring*.75),alpha);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const disk=vMesh(g,new THREE.CircleGeometry(1,64),material,0,1.8,.02);disk.scale.y=1.32;disk.castShadow=false;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=80;const ctx=canvas.getContext('2d');ctx.font='600 28px Georgia';ctx.textAlign='center';ctx.fillStyle='#e3e8d7';ctx.shadowColor='#081b27';ctx.shadowBlur=6;ctx.fillText(d.n,256,47);
  const label=new THREE.Sprite(new THREE.SpriteMaterial({map:worldCanvasTexture(canvas),transparent:true,depthTest:false}));label.position.set(0,4.55,0);label.scale.set(4,.625,1);g.add(label);
  g.userData.portal={ring,disk};return g;
}
