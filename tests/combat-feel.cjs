module.exports=async({test,assert})=>{
 async function field(p){await p.evaluate(()=>{
  P.lv=30;P.hpStat=70;P.str=P.dex=P.int=100;recalc();P.hp=P.mhp;P.mana=P.mmana;teleport('warfront');mapObs.trees=[];
  P.go.position.set(0,.05,0);companions.forEach(c=>{c.map='town';c.go.position.set(-59,.05,0);});
  mobs.filter(m=>m._warOrc).forEach((m,i)=>{m.go.position.set(30+i,.05,25);m.respawnProtection=0;m.at=0;});
 });}
 await test('combat feel: floating numbers show only player damage, including damage over time',async p=>{
  const r=await p.evaluate(()=>{
   buildMap('forest');mapObs.trees=[];const m=mobs[0],c=companions[0];c.map=P.map;m.hp=m.mhp=10000;m.def={...m.def,def:0};
   P.go.position.copy(m.go.position);c.go.position.copy(m.go.position);document.querySelectorAll('.combat-number').forEach(e=>e.remove());
   damageActor(P,5,'none',m);dmgMob(m,7,'none',{source:c});healActor(c,P,4);const before=document.querySelectorAll('.combat-number').length;
   dmgMob(m,13,'none',{source:P});applyStatus(m,'poison',2,P);tickMobStatuses(m,1.01);const owned=[...document.querySelectorAll('.combat-number')].map(e=>e.dataset.owner);
   for(let i=0;i<30;i++)dmgMob(m,1,'none',{source:P});return {before,owned,cap:document.querySelectorAll('.combat-number').length};
  });assert.equal(r.before,0);assert.deepEqual(r.owned,['player','player']);assert.equal(r.cap,18);return r;
 },'assassin');
 await test('combat feel: rogue contact lands during the lunge and recoil leaves collision unchanged',async p=>{
  const r=await p.evaluate(()=>{
   buildMap('forest');mapObs.trees=[];const m=mobs[0];m.hp=m.mhp=10000;m.go.position.set(0,.05,1.6);P.go.position.set(0,.05,0);const hp=m.hp,root=m.go.position.clone();
   actorBasicAttack(P,m);const immediate=m.hp;gameTime+=.1;tickScheduledActions();tickAnims(.1);const before=m.hp,lunge=P.go.userData.rig.body.position.z;
   gameTime+=.03;tickScheduledActions();tickAnims(.03);const hit=m.hp,recoil=m.go.userData.monsterRig.model.position.z;
   for(let i=0;i<8;i++){gameTime+=.05;tickAnims(.05);}const reset=m.go.userData.monsterRig.model.position.z;
   P._basicCD=P._actionLock=0;actorBasicAttack(P,m);const health=m.hp;P.go.position.set(0,.05,-20);gameTime+=.2;tickScheduledActions();
   return {hp,immediate,before,lunge,hit,recoil,reset,root:root.equals(m.go.position),miss:m.hp===health};
  });assert.equal(r.immediate,r.hp);assert.equal(r.before,r.hp);assert(r.lunge>.25);assert(r.hit<r.hp);assert(Math.abs(r.recoil)>.01);assert(Math.abs(r.reset)<.001);assert(r.root&&r.miss);return r;
 },'assassin');
 await test('combat feel: blue healing circle follows the patient, lasts a second and remains readable on refresh',async p=>{
  const r=await p.evaluate(()=>{
   gameSettings.quality='low';clearVisualEffects();P.hp=1;restoreCombatHealth(P,20,'spell');let s=visualEffects.shapes.find(s=>s.go.name==='Healing circle');
   tickVisualEffects(.5);P.go.position.x+=2;tickVisualEffects(.4);const visible=!!s.go.parent&&s.go.position.x===P.go.position.x;
   healVisual(P,1);tickVisualEffects(.01);const refresh=visualEffects.shapes.filter(s=>s.go.name==='Healing circle').length,alpha=s.go.children[1].material.opacity,color=s.go.children[1].material.color.getHex();
   tickVisualEffects(1.3);return {visible,refresh,alpha,color,removed:!s.go.parent};
  });assert(r.visible&&r.removed);assert.equal(r.refresh,1);assert(r.alpha>.6);assert.equal(r.color,0x479bff);return r;
 });
 await test('combat feel: PvP potion and healing budgets prevent instant refills on either faction',async p=>{
  await field(p);const r=await p.evaluate(()=>{
   const m=mobs.find(m=>m._warOrc);m.go.position.set(0,.05,8);const rows=[];
   for(const a of [P,m]){
    a.hp=a.mhp*.1;a._warRecovery=[];const before=a.hp;restoreCombatHealth(a,a.mhp,'potion');const immediate=a.hp-before;
    for(let i=0;i<40;i++)tickWarRecovery(a,.1);const potion=(a.hp-before)/a.mhp;
    a.hp=a.mhp*.1;a._warRecovery=[];a._warHealBurst=null;
    for(let i=0;i<5;i++)restoreCombatHealth(a,a.mhp,'spell');const burst=(a.hp-a.mhp*.1)/a.mhp,beforeTick=a.hp;tickWarRecovery(a,.1);
    rows.push({immediate,potion,burst,tick:(a.hp-beforeTick)/a.mhp,queued:a._warRecovery.reduce((s,h)=>s+h.remaining,0)/a.mhp});
   }
   potionBag={126:1};P._potionCD=0;P.hp=1;P._warRecovery=[];useActorPotion(P,'hp');const cd=P._potionCD,instant=P.hp;
   teleport('forest');P.hp=1;const pve=restoreCombatHealth(P,100,'spell');return {rows,cd,instant,pve,cleared:P._warRecovery.length};
  });r.rows.forEach(a=>{assert.equal(a.immediate,0);assert(Math.abs(a.potion-.15)<.001);assert(a.burst<=.12001);assert(a.tick<=.01001);assert(a.queued<=.30001);});assert.equal(r.cd,12);assert.equal(r.instant,1);assert.equal(r.pve,100);assert.equal(r.cleared,0);return r;
 });
 await test('combat feel: orc healing has a readable cast and an interrupt cancels it permanently',async p=>{
  await field(p);const r=await p.evaluate(()=>{
   const tank=mobs.find(m=>m._warOrc&&m.warClass==='warrior'),healer=mobs.find(m=>m._warOrc&&m.warClass==='priest');
   tank.go.position.set(0,.05,8);healer.go.position.set(2,.05,8);tank.hp=10;healer.skillCD=0;tickWarOrc(healer,.1,[P]);const instant=tank.hp,action=healer._warAction;
   applyStatus(healer,'stun',.1,P);tickMobStatuses(healer,.2);gameTime+=1;tickScheduledActions();const interrupted=tank.hp;
   healer.skillCD=0;tickWarOrc(healer,.1,[P]);gameTime+=1.16;tickScheduledActions();return {instant,interrupted,action,healed:tank.hp,cap:tank.mhp*.12+10};
  });assert.equal(r.instant,10);assert.equal(r.interrupted,10);assert.equal(r.action,'Mending Prayer');assert(r.healed>10&&r.healed<=r.cap+.01);return r;
 });
 await test('combat feel: capped potions choose the cheapest equivalent supply and retain PvP cooldown after reload',async p=>{
  await field(p);const r=await p.evaluate(()=>{
   const items=ITEMS.filter(it=>it.t==='hp_potion'&&(it.heal||P.mhp*(it.healPct||0))>=P.mhp*.15).sort((a,b)=>a.cost-b.cost);
   potionBag=Object.fromEntries(items.map(it=>[it.id,1]));syncPotionCounts(P);P.hp=1;P._potionCD=0;useActorPotion(P,'hp');
   const used=items.find(it=>potionBag[it.id]===0);saveGame(true);return {used:used.id,expected:items[0].id,label:bestPotHeal(),cap:Math.round(P.mhp*.15)};
  });assert.equal(r.used,r.expected);assert.equal(r.label,r.cap);await p.reload();const cooldown=await p.evaluate(()=>{loadSavedGame();return P._potionCD;});assert.equal(cooldown,12);return {...r,cooldown};
 });
 await test('combat feel: ranged attacks cannot hit through new cover or protected towns',async p=>{
  await field(p);const r=await p.evaluate(()=>{
   const m=mobs.find(m=>m._warOrc&&m.warClass==='archer');m.go.position.set(0,.05,8);P.go.position.set(0,.05,0);
   launchActorProjectile(m,P,{range:10,elem:'none',clr:0xffd08b},10000,false);const hp=P.hp;
   const cover=new THREE.Object3D();cover.position.set(0,0,4);cover.userData.solidRadius=1;mapObs.trees=[cover];
   for(let i=0;i<10;i++){gameTime+=.1;tickProjectiles(.1);}const blocked=P.hp===hp;
   mapObs.trees=[];P.go.position.set(-WAR_BASE_X+20,.05,0);m.go.position.set(-WAR_BASE_X+25,.05,0);launchActorProjectile(m,P,{range:10,elem:'none',clr:0xffd08b},10000,false);P.go.position.set(-WAR_BASE_X+17,.05,0);
   for(let i=0;i<10;i++){gameTime+=.1;tickProjectiles(.1);}return {blocked,protected:P.hp===hp,pending:projectiles.length};
  });assert(r.blocked&&r.protected);assert.equal(r.pending,0);return r;
 });
 await test('combat feel: ranged orcs spread out and fire arrows, holy lances and elemental spells',async p=>{
  await field(p);const r=await p.evaluate(()=>{
   const squad=mobs.filter(m=>m._warOrc&&m.warIndex<4&&m.warClass!=='warrior');squad.forEach(m=>{m.go.position.set(0,.05,7);m.skillCD=0;});
   const seen=new Set(),names=new Set();let hit=false;
   // Keep the target alive to observe the entire spell rotation; Frostbite correctly
   // recalculates real stats, so a fabricated maximum HP would be reset on impact.
   for(let i=0;i<400;i++){P.hp=P.mhp;gameTime+=.1;tickScheduledActions();squad.forEach(m=>tickWarOrc(m,.1,[P]));projectiles.forEach(p=>{seen.add(p.source.warClass);names.add(p.skill.name);});tickProjectiles(.1);hit=hit||P.hp<P.mhp;}
   const spacing=squad.map((m,i)=>Math.min(...squad.filter(x=>x!==m).map(x=>actorDistance(m,x))));
   return {seen:[...seen],names:[...names],spacing,hit,pending:projectiles.length,legal:squad.every(m=>factionCanOccupy(m,m.go.position))};
  });assert.equal(r.seen.length,3,JSON.stringify(r));for(const name of ['Aimed Shot','Ember Burst','Frost Lance','Chain Lightning','Judgment'])assert(r.names.includes(name),JSON.stringify(r));assert(r.spacing.every(d=>d>2.5));assert(r.hit&&r.legal);assert(r.pending<8);return r;
 });
 await test('combat feel: human ranged AI chooses a separate firing lane before another attack',async p=>{
  await field(p);const r=await p.evaluate(()=>{
   const archers=companions.filter(c=>c.cls==='archer').slice(0,2),m=mobs.find(m=>m._warOrc);m.go.position.set(0,.05,8);targetMob=m;partyMembers=archers.map(c=>companions.indexOf(c));P.go.position.set(0,.05,-3);
   archers.forEach(c=>{c.map='warfront';c.go.position.set(0,.05,0);c.hp=c.mhp;c.mana=c.mmana;c.target=m;});
   archers.forEach(decideCompanion);return archers.map(c=>({intent:c.intent,destination:c.destination?.toArray(),casting:!!c._casting}));
  });assert.equal(r.length,2);assert(r.every(x=>x.intent==='Spreading the firing line'&&x.destination&&!x.casting),JSON.stringify(r));assert.notDeepEqual(r[0].destination,r[1].destination);return r;
 });
 await test('combat feel: uncapped PvP damage scales with attack and retains armor mitigation',async p=>{
  const r=await p.evaluate(()=>{const rows=[];for(const lv of [20,40,70])for(const cls of Object.keys(CLASSES)){const a=buildWarLoadout(cls,lv),d=buildWarLoadout('mage',lv),raw=a.atk*WAR_DAMAGE,normal=incomingDamage(d,raw,'none'),heavy=incomingDamage(d,raw*10,'none');rows.push({cls,lv,normal,heavy,hp:d.mhp});}return rows;});assert(r.every(x=>x.heavy>9*x.normal));assert(r.some(x=>x.heavy>x.hp*.32));return r;
 });
};
