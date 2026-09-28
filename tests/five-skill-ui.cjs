module.exports=async({test,assert})=>{
 await test('five skills: each class migrates old slots and preserves five choices, cooldowns and backups',async p=>{
  const rows=await p.evaluate(()=>{const rows=[];for(const cls of Object.keys(CLASSES)){
   selectedClass=cls;PCLS=CLASSES[cls];newGameInit();const early=P.skills.map(s=>({id:s.id,locked:P.lv<s.lvlReq,blocked:!skillReady(P,s,null)}));
   const save=captureSaveData();save.lv=70;save.skillSlots=[13,8,0];save.cooldowns={13:17,8:9};localStorage.arpg_save=JSON.stringify(save);
   const migrated=loadSavedGame(),slots=P.skillSlots.slice();_pendingSkillId=0;const assigned=equipSkill(4);saveGame(true);const final=P.skillSlots.slice(),backup=readSaveBackup(localStorage.arpg_save),again=loadSavedGame();
   rows.push({cls,early,migrated,slots,assigned,final,again,restored:P.skillSlots.slice(),cooldowns:P.cooldowns,backup:backup.skillSlots,distinct:new Set(P.skillSlots).size});
  }return rows;});for(const r of rows){assert.equal(r.early.length,5);assert(r.early.filter(s=>s.locked).every(s=>s.blocked));assert(r.migrated&&r.assigned&&r.again);assert.deepEqual(r.slots.slice(0,3),[13,8,0]);assert.equal(r.distinct,5);assert.deepEqual(r.restored,r.final);assert.deepEqual(r.backup,r.final);assert.equal(r.cooldowns[13],17);assert.equal(r.cooldowns[8],9);}return rows;
 });
 await test('five skills: duplicates, ultimates and invalid assignments cannot corrupt the bar',async p=>{
  const r=await p.evaluate(()=>{P.skillSlots=[0,0,6,999,2];rebuildSkills();const repaired=P.skillSlots.slice(),before=JSON.stringify(P.skillSlots);_pendingSkillId=0;const invalid=[-1,5,1.5,NaN].map(equipSkill);_pendingSkillId=6;const ult=equipSkill(4);_pendingSkillId=13;const locked=equipSkill(4);return {repaired,invalid,ult,locked,unchanged:before===JSON.stringify(P.skillSlots),lockedButton:$('sk3').disabled,saveValid:validSaveShape(captureSaveData())};});assert.equal(new Set(r.repaired).size,5);assert(!r.repaired.includes(6)&&!r.repaired.includes(999));assert.equal(r.repaired[0],0);assert.equal(r.repaired[4],2);assert(r.invalid.every(x=>!x)&&!r.ult&&!r.locked&&r.unchanged&&r.saveValid);return r;
 });
 await test('five skills: fourth and fifth buttons cast by touch and keyboard, with independent ultimate and cooldowns',async p=>{
  await p.evaluate(()=>{P.lv=70;P.skillSlots=[0,1,4,2,3];P.mana=9999;rebuildSkills();});
  await p.locator('#sk3').tap();assert(await p.evaluate(()=>P.cooldowns[2]>0&&!P.cooldowns[6]));
  await p.evaluate(()=>{gameTime+=2;tickScheduledActions();P._actionLock=0;P._casting=null;});await p.locator('#sk4').tap();assert(await p.evaluate(()=>P.cooldowns[3]>0));
  await p.evaluate(()=>{update(.1);});assert(await p.locator('#sk3 .cd-overlay').isVisible());assert(await p.locator('#sk4 .cd-sweep').isVisible());
  for(const [key,id] of [['4',2],['5',3],['r',6]]){
   await p.evaluate(()=>{P.cooldowns={};P.cds.fill(0);P._actionLock=0;P._casting=null;P.mana=9999;});await p.keyboard.press(key);assert(await p.evaluate(id=>P.cooldowns[id]>0,id));
  }
  return await p.evaluate(()=>({slots:P.skillSlots,ultimate:P.cooldowns[6],buttons:skEls.length}));
 },'priest',{viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 await test('five skills: touch loadout assigns and swaps slots without moving cooldowns or scroll position',async p=>{
  await p.evaluate(()=>{P.lv=70;P.cooldowns={0:8,11:12};rebuildSkills();openSkillTree();});
  await p.locator('[data-skill-id="11"]').tap();const scroll=await p.locator('#skill-grid').evaluate(el=>el.scrollTop);await p.locator('#slot-btn-4').tap();
  assert.equal(await p.evaluate(()=>P.skillSlots[4]),11);assert.equal(await p.locator('#skill-grid').evaluate(el=>el.scrollTop),scroll);
  await p.locator('[data-skill-id="0"]').tap();await p.locator('#slot-btn-3').tap();
  const r=await p.evaluate(()=>({slots:P.skillSlots.slice(),cooldowns:P.cooldowns,txt:$('skill-assignment-status').textContent}));assert.equal(r.slots[3],0);assert.equal(new Set(r.slots).size,5);assert.equal(r.cooldowns[0],8);assert.equal(r.cooldowns[11],12);assert(r.txt.includes('swapped'));
  await p.screenshot({path:'test-results/five-skill-loadout.png'});
  await p.locator('#skill-tree-close').tap();assert(!(await p.locator('#skill-tree-popup').isVisible()));assert((await p.locator('#sk4').getAttribute('aria-label')).includes('Death Flurry'));return r;
 },'assassin',{viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 await test('five skills: filters and locked previews explain availability; level-up unlocks reserved slots',async p=>{
  await p.evaluate(()=>openSkillTree());await p.getByRole('button',{name:'Unlocked',exact:true}).tap();assert.equal(await p.locator('#skill-grid .skill-card').count(),3);
  await p.getByRole('button',{name:'All',exact:true}).tap();await p.locator('[data-skill-id="13"]').tap();assert((await p.locator('#skill-selection-summary').textContent()).includes('level 45'));assert(await p.locator('#slot-btn-4').isDisabled());
  await p.locator('[data-skill-id="6"]').tap();assert((await p.locator('#skill-selection-summary').textContent()).includes('separate ultimate'));assert(await p.locator('#slot-btn-0').isDisabled());
  const r=await p.evaluate(()=>{const locked=$('sk3').disabled;while(P.lv<5)grantXP(P,xpRequired(P.lv)-P.exp);return {locked,unlocked:!$('sk3').disabled,stillLocked:$('sk4').disabled,slots:P.skillSlots.slice()};});assert(r.locked&&r.unlocked&&r.stillLocked);return r;
 },'warrior',{viewport:{width:667,height:375},isMobile:true,hasTouch:true});
 await test('five skills: choosing a slot with keyboard in the menu never casts through it',async p=>{
  await p.evaluate(()=>{P.lv=70;rebuildSkills();openSkillTree();});await p.locator('[data-skill-id="2"]').click();const mana=await p.evaluate(()=>P.mana);await p.keyboard.press('5');const r=await p.evaluate(()=>({id:P.skillSlots[4],mana:P.mana,cd:P.cooldowns[2]||0,buffer:_bufferedSkill}));assert.equal(r.id,2);assert.equal(r.mana,mana);assert.equal(r.cd,0);assert.equal(r.buffer,null);return r;
 },'priest');
 for(const [width,height,inset] of [[568,320,0],[667,375,0],[844,390,44],[932,430,44],[1280,720,0]])await test('five skills: killfeed and every combat button stay separate with ultimate and party '+width,async p=>{
  if(inset)await p.addStyleTag({content:':root{--ui-left:44px;--ui-right:44px;--ui-bottom:34px}'});
  await p.evaluate(()=>{P.lv=70;rebuildSkills();for(let i=0;i<5;i++)toggleParty(i);teleport('warfront');const orcs=mobs.filter(m=>m._warOrc);for(let i=0;i<3;i++)addWarKill(P,orcs[i]);targetMob=orcs[0];updateTargetUI();drawMinimap();camera.position.copy(P.go.position).add(new THREE.Vector3(12,18,12));camera.lookAt(P.go.position);renderer.render(scene,camera);});
  const r=await p.evaluate(()=>{const box=id=>{const e=$(id),r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {id,x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,clickable:e===hit||e.contains(hit)};};return {feed:box('pvp-killfeed'),party:box('party-panel'),buttons:['sk0','sk1','sk2','sk3','sk4','target-btn','attack-btn','hp-potion','mp-potion','ult-btn'].map(box)};});
  const overlap=(a,b)=>a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y;
  for(const b of r.buttons){assert(b.clickable&&b.width>=44&&b.height>=44&&b.x>=0&&b.right<=width&&b.bottom<=height,JSON.stringify({width,b}));assert(!overlap(r.feed,b),JSON.stringify({width,feed:r.feed,b}));assert(!overlap(r.party,b),JSON.stringify({width,party:r.party,b}));}
  const b4=r.buttons[3],b5=r.buttons[4],target=r.buttons[5];assert.equal(b4.y,target.y);assert.equal(b5.y,target.y);assert(b4.x>target.x&&b5.x>b4.x);
  await p.screenshot({path:'test-results/five-skill-hud-'+width+'.png'});
  await p.evaluate(()=>{$('party-panel').scrollTop=100;updatePartyUI();});
  assert(await p.locator('.party-member').first().isVisible());
  await p.evaluate(()=>openSkillTree());await p.locator('[data-skill-id="8"]').tap();
  const slotBox=await p.locator('#slot-btn-4').boundingBox(),closeBox=await p.locator('#skill-tree-close').boundingBox();
  assert(slotBox.x>=0&&slotBox.y>=0&&slotBox.x+slotBox.width<=width&&slotBox.y+slotBox.height<=height-16,'Slot 5 stays inside the landscape safe area');assert(closeBox.y>=0);
  await p.screenshot({path:'test-results/five-skill-menu-'+width+'.png'});await p.locator('#skill-tree-close').tap();
  const oldY=r.buttons[0].y;await p.evaluate(()=>{P.lv=40;rebuildSkills();});assert.equal((await p.locator('#sk0').boundingBox()).y,oldY,'Ultimate unlock never shifts the grid');return r;
 },'assassin',{viewport:{width,height},isMobile:true,hasTouch:true});
};
