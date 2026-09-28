// Controls, sound, recruitment and the field guide. No audio plays before a gesture.
var _audioContext=null, _attackHeld=false, _bufferedSkill=null, _lastSound=0;
function initializeReleaseUpdates() {
  var badge=document.createElement('div');badge.id='release-info';
  badge.textContent='v'+document.querySelector('meta[name="arpg-release"]').content;
  badge.style.cssText='position:fixed;bottom:3px;left:50%;transform:translateX(-50%);color:#b6c6d5;font-size:10px;pointer-events:none;z-index:70';document.body.appendChild(badge);
  if(window.Capacitor?.isNativePlatform?.()||!('serviceWorker' in navigator))return;
  var refreshing=false,notice=null,controlled=!!navigator.serviceWorker.controller;
  function offer(registration) {
    if(notice)return;
    notice=document.createElement('button');notice.id='release-update';notice.textContent='Update ready — save & restart';
    notice.style.cssText='position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:100;background:#f1d193;color:#152234;border:1px solid #fff0bf;border-radius:7px;padding:10px;font-weight:700';document.body.appendChild(notice);
    notice.onclick=function() {
      if(P.go&&saveGame(true)===false) { notice.textContent='Save failed — export a backup from Guide first';return; }
      refreshing=true;if(registration.waiting)registration.waiting.postMessage({type:'ACTIVATE_RELEASE'});else location.reload();
    };
  }
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(function(registration) {
    if(registration.waiting)offer(registration);
    registration.addEventListener('updatefound',function() { var worker=registration.installing;if(worker)worker.addEventListener('statechange',function() { if(worker.state==='installed'&&navigator.serviceWorker.controller)offer(registration); }); });
    navigator.serviceWorker.addEventListener('controllerchange',function() { if(refreshing)location.reload();else if(controlled&&P.go)offer(registration);controlled=true; });
    document.addEventListener('visibilitychange',function() { if(!document.hidden)registration.update().catch(()=>{}); });
    registration.update().catch(()=>{});
  }).catch(function() { badge.title='Offline updates unavailable in this browser'; });
}
function playGameSound(kind) {
  if(!gameSettings.sound || !_audioContext || _audioContext.state!=='running' || gameTime-_lastSound<0.05)return;
  _lastSound=gameTime;
  var oscillator=_audioContext.createOscillator(),gain=_audioContext.createGain(),time=_audioContext.currentTime;
  var frequency={attack:180,swing:580,cast:420,heal:660,impact:135,critical:190}[kind]||300;
  oscillator.type=kind==='impact'||kind==='critical'?'triangle':'sine'; oscillator.frequency.setValueAtTime(frequency,time);
  oscillator.frequency.exponentialRampToValueAtTime(kind==='swing'?160:frequency*.45,time+.10);
  gain.gain.setValueAtTime((gameSettings.volume??.15)*(kind==='swing'?.32:.8),time); gain.gain.exponentialRampToValueAtTime(.001,time+.13);
  oscillator.connect(gain); gain.connect(_audioContext.destination); oscillator.start(time); oscillator.stop(time+0.16);
}
function applyGameSettings() {
  var quality=gameSettings.quality;
  renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='low'?1:quality==='high'?2:1.5));
  renderer.shadowMap.enabled=quality!=='low'; sun.castShadow=quality!=='low';
  var size=quality==='high'?2048:1024;
  if(sun.shadow.mapSize.x!==size) { sun.shadow.mapSize.set(size,size); if(sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map=null; } }
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight); markSaveDirty();
}
function clearGameInput() { keys={}; moveInput.set(0,0); _attackHeld=false; _bufferedSkill=null; $('move-stick').style.display='none'; window.dispatchEvent(new Event('arpg-clear-input')); }
function tickPlayerControls() {
  if(P.dead)return;
  if(_attackHeld||keys[' ']||(gameSettings.autoAttack&&P.map!=='warfront'))basicAtk();
  if(_bufferedSkill) { if(gameTime>_bufferedSkill.until)_bufferedSkill=null; else if(castSkill(_bufferedSkill.slot))_bufferedSkill=null; }
}
function pinPopupHeader(panel,title,close) {
  if(!panel||!title||!close)return;
  panel.classList.add('pinned-popup');panel.setAttribute('role','dialog');
  var header=document.createElement('header');header.className='popup-header';
  close.classList.add('popup-close');close.setAttribute('aria-label','Close '+(title.textContent||'window'));close.textContent='×';
  header.append(title,close);panel.prepend(header);
}
function openGuidePanel(title) {
  var panel=$('field-guide'); panel.innerHTML='';panel.className='';
  var heading=document.createElement('h2'); heading.textContent=title; panel.appendChild(heading);
  var close=document.createElement('button'); close.textContent='Close'; close.className='guide-close'; close.onclick=()=>panel.style.display='none'; panel.appendChild(close);
  pinPopupHeader(panel,heading,close);panel.scrollTop=0;panel.style.display='block'; return panel;
}
function guideText(panel,text) { var p=document.createElement('p'); p.textContent=text; panel.appendChild(p); }
function guideButton(panel,label,fn) { var b=document.createElement('button'); b.textContent=label; b.onclick=fn; panel.appendChild(b); return b; }
function showFieldGuide() {
  var panel=openGuidePanel('Your adventure');
  guideText(panel,'Autosave is off. Tap the 💾 Save button to keep your progress before closing the game.');
  guideText(panel,'Start with First Blood in the forest. Recruit up to five adventurers for a party of six including you. Bring a warrior, priest and damage dealers. Select a monster to call your party onto it.');
  guideText(panel,'Move with WASD / arrows or drag the left side of the screen. Tap a monster to target it. Hold Attack or Space for repeated attacks; 1–5 use your five skills, R uses your ultimate. Assign abilities in Skills. Your attacks never move you automatically.');
  guideText(panel,'Assist follows you and fights your target. Follow avoids starting fights. Hold defends your chosen position. Retreat orders everyone to regroup. Orange circles, cones and rings show exactly where an enemy attack will land.');
  guideText(panel,'Spend five stat points each level. Your class scales with '+(PCLS?PCLS.statScale.toUpperCase():'its primary stat')+'. Health improves survival. Armor reduces physical and elemental hits; matching elemental resistance reduces them further, up to 65%.');
  guideText(panel,'Weapon and armor core stats reach 2.4× at +7, 3.2× at +8, 4.4× at +9 and 6× at +10. The first two ranks are guaranteed; later failures destroy the item and consume the scroll and gold. Accessories combine three identical pieces of the same rank, without a scroll, up to +5 (6.4× core stats). Success: 100/100/100/95/90%; failure destroys all three. Legendary and Unique traits grow separately, up to twice their base strength. Potions share an 8-second cooldown outside PvP. On the battlefield, health potions restore up to 15% HP over 4 seconds and potions share a 12-second cooldown. Death costs at most 3% of the current level’s XP.');
  guideText(panel,'Guild reputation: '+guildProgress.reputation+' · Contracts: '+guildProgress.contracts+' · Boss victories: '+guildProgress.bossKills+'. Companions remember defeats and become more cautious against those enemies.');
  guideText(panel,'Equipment art grows with upgrades: +3 glowing gems, +5 runes, +7 elemental auras and motes, +9 orbiting energy. Chest armor, shields and weapons share these effects for you and your companions. Low graphics reduces particles and disables shadows and torch lights; enemy attack outlines remain visible.');
  guideButton(panel,'Recruit / inspect adventurers',showRoster);
  guideButton(panel,'Claim held rewards ('+pendingRewards.length+')',()=>{claimRewards();showFieldGuide();});
  guideButton(panel,'Regional contracts',showContractBoard);
  guideButton(panel,'Monster loot & boss sightings',()=>showLootGuide(P.map==='town'?'forest':P.map));
  guideButton(panel,'Guild roster / recruit',()=>showGuild());
  guideButton(panel,'Guild contracts',showGuildContracts);
  guideButton(panel,'Reward choices ('+rewardChoices.length+')',showRewardChoices);
  guideButton(panel,'Allocate recommended stats',()=>{ if(P.statPts>0) { var hp=Math.floor(P.statPts*0.4); P.hpStat+=hp; P[PCLS.statScale]+=P.statPts-hp; P.statPts=0; refreshStats(); showFieldGuide(); } });
  guideButton(panel,'Reset stat points in town — '+(50+P.lv*10)+'g',respecPlayer);
  ['low','medium','high'].forEach(q=>guideButton(panel,(gameSettings.quality===q?'✓ ':'')+q+' graphics',()=>{gameSettings.quality=q;applyGameSettings();showFieldGuide();}));
  guideButton(panel,'Sound: '+(gameSettings.sound?'on':'off'),()=>{gameSettings.sound=!gameSettings.sound;markSaveDirty();showFieldGuide();});
  guideButton(panel,'Automatic basic attacks: '+(gameSettings.autoAttack?'on':'off'),()=>{gameSettings.autoAttack=!gameSettings.autoAttack;markSaveDirty();showFieldGuide();});
  guideButton(panel,'Faction war — Lv.20+',showWarGuide);
  guideButton(panel,'Save backup & transfer',showSaveTransfer);
}
function showRoster() {
  var panel=openGuidePanel('Adventurers');
  guideText(panel,'Up to six members: you and five companions. Adventurers visit shops, practice, hunt contracts and return for supplies. Recruit locally, or call them back through this roster while you are in town. Yellow names identify your party. Twelve independent adventurers populate ordinary hunting maps, and 24 patrol the PvP frontier and form expeditions of up to four. Blue minimap dots mark them.');
  companions.forEach(function(c,i) {
    var row=document.createElement('section'); row.className='guide-row'; panel.appendChild(row);
    guideText(row,c.cd.icon+' '+c.name+' · Lv.'+actorCombatLevel(c)+' '+c.cd.name+' · '+MAPS[c.map].name+' · '+c.intent+' · Trust '+Math.floor(c.relationship||0));
    if(partyMembers.includes(i))row.firstChild.style.color='#ffe16a';
    guideButton(row,partyMembers.includes(i)?'Leave party':'Invite',()=>{toggleParty(i);showRoster();});
    guideButton(row,'Talk / give equipment',()=>{panel.style.display='none';showAIWindow(i);});
  });
}
function showContractBoard() {
  var panel=openGuidePanel('Regional contracts');
  guideText(panel,'Choose one active contract. First boss sightings take 3–5 minutes after visiting a region; defeated bosses return after 12–30 minutes. Cooldowns survive travel and reloads. See Monster loot & boss sightings in the Guide. Contracts award gear suitable for your class; full packs send rewards to your held rewards.');
  QUESTS.slice().sort((a,b)=>mapLevelReq(a.map)-mapLevelReq(b.map)).forEach(function(q) {
    if(quests.completed.includes(q.id))return;
    var available=(q.prereq===null||quests.completed.includes(q.prereq))&&P.lv>=mapLevelReq(q.map);
    var b=guideButton(panel,q.n+' · '+(q.map||'Any region')+' · '+q.desc,()=>{acceptQuest(q);showContractBoard();});
    b.disabled=!available||quests.active!==null;
  });
  if(quests.active!==null)guideButton(panel,'Abandon current contract',()=>{quests.active=null;quests.progress={};markSaveDirty();showContractBoard();});
}
function respecPlayer() {
  var cost=50+P.lv*10;
  if(P.map!=='town') { addLog('Reset stats in town.'); return; }
  if(gold<cost) { addLog('Need '+cost+' gold.'); return; }
  gold-=cost; ['str','dex','int','hpStat'].forEach(stat=>P[stat]=PCLS[stat]); P.statPts=(P.lv-1)*5;
  Object.keys(equip).forEach(function(slot) { var it=equip[slot]; if(it&&!canEquip(P,it,slot)) { equip[slot]=null; queueReward(it); } });
  refreshStats(); showFieldGuide();
}
async function exportSaveBackup() {
  var data=captureSaveData();
  if(!data) { try{data=readSaveBackup(localStorage.getItem('arpg_save')||'');}catch(e){return false;} }
  if(window.Capacitor?.isNativePlatform?.()) {
    var result=await window.Capacitor.Plugins.GameFiles.exportSave({json:JSON.stringify(data)});
    return result.saved;
  }
  // Serialize current memory even when browser storage is full.
  return downloadSaveJSON(JSON.stringify(data),'arpg-save-'+new Date().toISOString().slice(0,10)+'.json');
}
function downloadSaveJSON(text,filename) {
  var blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob);
  var link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
}
function initializeInterface() {
  var controls=document.createElement('div');controls.id='utility-tools';controls.setAttribute('aria-label','Game controls');gameUI.appendChild(controls);
  ['save-btn','bot-btn','bot-settings-btn','combat-log-btn'].forEach(id=>controls.appendChild($(id)));
  for(var [id,selector] of [['npc-window','#npc-close'],['auction-popup','button[onclick="closeAuction()"]'],['stash-popup','button[onclick="closeStash()"]'],['char-popup','#char-close'],['skill-tree-popup','#skill-tree-close'],['bot-settings-popup','#bot-settings-close']]){
    var modal=$(id);pinPopupHeader(modal,modal.querySelector('h3'),modal.querySelector(selector));
  }
  var deathClose=document.createElement('button');deathClose.title='Close and respawn';deathClose.onclick=()=>$('death-respawn').click();
  pinPopupHeader($('death-popup'),$('death-popup').querySelector('h3'),deathClose);
  var panel=document.createElement('div'); panel.id='field-guide'; panel.setAttribute('role','dialog'); panel.setAttribute('aria-label','Adventure guide'); gameUI.appendChild(panel);
  var tools=document.createElement('div'); tools.id='adventure-tools'; gameUI.appendChild(tools);
  guideButton(tools,'Guide',showFieldGuide); guideButton(tools,'Party',showRoster);guideButton(tools,'Guild',()=>showGuild()); guideButton(tools,'Rewards',showRewardChoices);
  window.addEventListener('blur',clearGameInput);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearGameInput();});
  window.addEventListener('keydown',function(e) {
    if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
    if(e.key===' ')e.preventDefault();
    if(/^[1-5]$/.test(e.key))_bufferedSkill={slot:Number(e.key)-1,until:gameTime+0.2};
    if(e.key==='Escape') { $('field-guide').style.display='none'; clearGameInput(); }
  });
  $('attack-btn').addEventListener('pointerdown',function(e) { _attackHeld=true; e.currentTarget.setPointerCapture(e.pointerId); });
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>$('attack-btn').addEventListener(type,()=>_attackHeld=false));
  document.addEventListener('pointerdown',function() {
    try { if(!_audioContext) { var Audio=window.AudioContext||window.webkitAudioContext; if(Audio)_audioContext=new Audio(); } if(_audioContext&&_audioContext.state==='suspended')_audioContext.resume(); } catch(e) {}
  },{once:true});
  // A stationary touch on the left still selects/interacts; dragging remains movement.
  var start=null;
  renderer.domElement.addEventListener('touchstart',function(e) { var t=e.changedTouches[0]; start={x:t.clientX,y:t.clientY,id:t.identifier}; },{passive:true});
  renderer.domElement.addEventListener('touchend',function(e) {
    var t=Array.from(e.changedTouches).find(t=>start&&t.identifier===start.id);
    if(t&&Math.hypot(t.clientX-start.x,t.clientY-start.y)<10) { e.preventDefault(); renderer.domElement.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:t.clientX,clientY:t.clientY})); }
    start=null;
  },{passive:false});
  guideButton(charCreate,'Recover saved adventure / import',showSaveTransfer);
  if(savedAdventures().length)$('continue-btn').style.display='block';
  applyGameSettings();
}

// This field guide reads the exact same table as player and AI loot rolls.
function showLootGuide(map) {
  var panel=openGuidePanel('Monster loot & boss sightings'),data=MAPS[map];
  guideText(panel,'Stronger enemies unlock better equipment. Rates below are per credited kill. Gear favors your class 80% of the time when suitable items exist. Boss signature items receive an extra selection preference. Golden and Albino variants have 50% more gear rolls (up to 55%) and drop +1 gear.');
  Object.entries(MAPS).filter(([,d])=>d.mobs).forEach(([key,d])=>guideButton(panel,(key===map?'✓ ':'')+d.name,()=>showLootGuide(key)));
  guideText(panel,'Unique equipment: Chaos Titan, or The Oathbreaker at level 60+, only. These bosses have a 12% Unique chest chance. Ordinary enemies, early bosses and NPC vendors cannot generate Unique items. Existing items and player/AI resale remain available.');
  if(!data?.mobs)return;
  var entries=data.mobs.flatMap(raw=>{if(map!=='warfront')return [raw];var slots=data.slots.filter(s=>s.mobs.includes(raw.n)),out=[];if(slots.some(s=>!s.bowl))out.push(raw);if(slots.some(s=>s.bowl))out.push({...raw,bowl:true});return out;});
  entries.concat(data.boss?[data.boss]:[]).forEach(raw=>{
    var boss=raw===data.boss,def=campMonsterStats(balancedMonster(raw,map,boss),raw),profile=monsterLootProfile(def,boss),rows=monsterLootTable(def,boss);
    var section=document.createElement('details');section.className='guide-row loot-guide-entry';panel.appendChild(section);
    var heading=document.createElement('summary');heading.textContent=(boss?'BOSS · ':raw.bowl?'BOWL · ':'')+def.n+' · Lv.'+def.level;section.appendChild(heading);
    guideText(section,'Gear: '+(profile.gearChance*100).toFixed(1)+'% · Blessed Scroll: '+(profile.scrollChance*100).toFixed(0)+'% (separate roll)'+(profile.rank?' · Gear arrives at +'+profile.rank:''));
    if(boss){var due=bossSchedule[map],remaining=Number.isFinite(due)?Math.max(0,Math.ceil((due-Date.now())/60000)):null;
      guideText(section,'Respawn after defeat: '+data.boss.interval/60+' minutes. '+(remaining===null?'First sighting: '+(map==='forest'?3:5)+' minutes after your first visit.':remaining?'Next sighting in about '+remaining+' minutes.':'Present or ready to appear in this region.'));
    }
    rows.forEach(row=>{guideText(section,TIERS[row.tier].n+(row.regional?' · battlefield cache':'')+': '+(profile.gearChance*row.chance*100).toFixed(2)+'% per kill');
      guideText(section,row.items.map(it=>it.n+' (Lv.'+(it.reqLv||1)+', '+it.cls+')').join(' · '));});
  });
}
