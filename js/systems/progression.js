// Persistent guild membership is separate from the six-person active party.
function restorePlayerGuild(data) {
  var name=typeof data?.name==='string'?data.name.replace(/[<>]/g,'').trim().slice(0,24):'Dawnwatch';
  var members=Array.isArray(data?.members)?[...new Set(data.members.filter(id=>typeof id==='string'&&companions.some(c=>c.id===id)))].slice(0,29):[];
  return {name:name||'Dawnwatch',members};
}
function joinPlayerGuild(id) {
  if(!companions.some(c=>c.id===id)||playerGuild.members.includes(id))return false;
  if(playerGuild.members.length>=29){addLog('Guild is full: 30 members including you.');return false;}
  playerGuild.members.push(id);markSaveDirty();return true;
}
function leavePlayerGuild(id){playerGuild.members=playerGuild.members.filter(member=>member!==id);markSaveDirty();}
function inviteGuildMember(id) {
  var index=companions.findIndex(c=>c.id===id);if(index<0||!playerGuild.members.includes(id)||partyMembers.includes(index))return false;
  var c=companions[index];
  if(!actorAlive(c)){addLog(c.name+' is recovering. Try again after they revive.');return false;}
  if(c.map!==P.map&&P.map==='warfront'&&warBaseAt(P.go.position)==='human'&&(c._combatUntil||0)<=gameTime&&!c.target){
    if(partyMembers.length>=GAME_RULES.partySize-1){addLog('Party is full.');return false;}
    c.map=P.map;c.go.position.copy(P.go.position);c.spawn=P.go.position.toArray();
  }
  toggleParty(index);return partyMembers.includes(index);
}
function showGuild(tab='members') {
  var panel=openGuidePanel(playerGuild.name+' · Guild'),navigation=document.createElement('div');navigation.className='guild-tabs';panel.appendChild(navigation);
  panel.classList.add('guild-panel');
  [['members','Guild roster'],['recruit','Recruit'],['contracts','Contracts']].forEach(([id,name])=>{var button=guideButton(navigation,name,()=>id==='contracts'?showGuildContracts():showGuild(id));if(button)button.setAttribute('aria-selected',String(tab===id));});
  guideText(panel,(playerGuild.members.length+1)+'/30 guild members · '+(partyMembers.length+1)+'/6 in your party');
  var details=document.createElement('details');details.className='guild-options';panel.appendChild(details);var summary=document.createElement('summary');summary.textContent='Guild settings & invitations';details.appendChild(summary);
  guideText(details,'You are the leader. Invite members on this map, call distant members from Town, or call resting members from the Human Citadel. Guildmates adventure independently outside your party, and leaving a party keeps guild membership.');
  var settings=document.createElement('div');settings.className='guild-settings';details.appendChild(settings);
  var name=document.createElement('input');name.value=playerGuild.name;name.maxLength=24;name.setAttribute('aria-label','Guild name');settings.appendChild(name);
  guideButton(settings,'Rename guild',()=>{playerGuild.name=name.value.replace(/[<>]/g,'').trim().slice(0,24)||'Dawnwatch';markSaveDirty();showGuild(tab);});
  var search=document.createElement('input');search.placeholder='Find by name or class';search.setAttribute('aria-label','Search guild adventurers');search.className='guild-search';panel.appendChild(search);
  var list=document.createElement('div');list.className='guild-roster';panel.appendChild(list);
  function render(){
    list.replaceChildren();var query=search.value.toLowerCase();
    var rows=companions.filter(c=>playerGuild.members.includes(c.id)===(tab==='members')&&(c.name+' '+c.cd.name).toLowerCase().includes(query));
    if(!rows.length)guideText(list,tab==='members'?'No guildmates here yet. Open Recruit to build your guild.':'No matching adventurers.');
    rows.forEach(c=>{var row=document.createElement('section');row.className='guide-row guild-member';row.dataset.adventurer=c.id;list.appendChild(row);var index=companions.indexOf(c),inParty=partyMembers.includes(index);
      guideText(row,c.cd.icon+' '+c.name+' · Lv.'+actorCombatLevel(c)+' '+c.cd.name+' · '+MAPS[c.map].name+' · '+(c.alive?c.intent:'Recovering'));
      if(inParty)row.firstChild.style.color='#ffe16a';
      if(tab==='recruit')guideButton(row,'Add to guild',()=>{joinPlayerGuild(c.id);render();});
      else {guideButton(row,inParty?'In your party':'Invite to party',()=>{inviteGuildMember(c.id);render();});guideButton(row,'Remove from guild',()=>{leavePlayerGuild(c.id);render();});}
    });
  }search.addEventListener('input',render);render();
}

// Repeatable guild goals and reward choices supplement the regional quest chain.
let rewardChoices=[];
function offerQuestReward(q,item) {
  if(!isAuctionGear(item)) { queueReward(item); return; }
  var usable=ITEMS.filter(it=>isAuctionGear(it)&&it.region!=='warfront'&&(!it.region||it.region===q.map)&&canEquip(P,it,bestSlotFor(P,it))&&it.tier!=='u');
  if(q.map==='moonfen') { var regional=usable.filter(it=>it.region==='moonfen'); if(regional.length)usable=regional; }
  var weapons=usable.filter(it=>it.t==='weapon').sort((a,b)=>gearValue(P,b,'weapon1')-gearValue(P,a,'weapon1'));
  var armor=usable.filter(it=>it.t!=='weapon').sort((a,b)=>gearValue(P,b,bestSlotFor(P,b))-gearValue(P,a,bestSlotFor(P,a)));
  rewardChoices.push({questId:q.id,name:q.n,ids:[weapons[0]?.id,armor[0]?.id,28].filter((id,i,all)=>id!==undefined&&all.indexOf(id)===i)});
  addLog('Choose your contract reward in Guide → Reward choices.'); markSaveDirty();
}
function claimRewardChoice(index,id) {
  var choice=rewardChoices[index]; if(!choice || !choice.ids.includes(id) || !ITEM_BY_ID[id])return;
  rewardChoices.splice(index,1); queueReward(ITEM_BY_ID[id]); markSaveDirty();
}
function showRewardChoices() {
  var panel=openGuidePanel('Choose your rewards');
  if(!rewardChoices.length)guideText(panel,'No unclaimed reward choices.');
  rewardChoices.forEach(function(choice,index) {
    guideText(panel,choice.name+' — choose one');
    choice.ids.forEach(function(id) { var it=ITEM_BY_ID[id]; if(it)guideButton(panel,it.icon+' '+it.n+' · '+getItemStats(it),()=>{claimRewardChoice(index,id);showRewardChoices();}); });
  });
  guideButton(panel,'Claim held inventory rewards ('+pendingRewards.length+')',()=>{claimRewards();showRewardChoices();});
}
function startGuildContract(kind) {
  if(guildProgress.activeContract) { addLog('Finish or abandon your current guild contract first.'); return; }
  var map=P.map==='town'?getLevelMap(P.lv):P.map;
  if(!MAPS[map].slots)return;
  var needed=kind==='boss'?1:kind==='scout'?3:12;
  var spots=(MAPS[map].slots||[]).slice(0,3).map(s=>s.p.slice());
  guildProgress.activeContract={kind:kind,map:map,needed:needed,count:0,spots:spots,level:P.lv};
  addLog('Guild contract: '+kind+' in '+MAPS[map].name+'.'); markSaveDirty();
}
function advanceGuildContract(m) {
  var contract=guildProgress.activeContract;
  if(!contract || contract.map!==P.map)return;
  if((contract.kind==='hunt'&&!m._isDummy)||(contract.kind==='boss'&&m._isBoss))contract.count++;
  checkGuildContractCompletion();
}
function tickGuildContract() {
  var contract=guildProgress.activeContract;
  if(!contract || contract.kind!=='scout' || contract.map!==P.map || P.dead)return;
  var point=contract.spots[contract.count];
  if(point&&planarDistance(P.go.position,{x:point[0],z:point[2]})<5) { contract.count++; addLog('Scouted '+contract.count+'/'+contract.needed+' guild markers.'); checkGuildContractCompletion(); markSaveDirty(); }
}
function checkGuildContractCompletion() {
  var contract=guildProgress.activeContract;
  if(!contract || contract.count<contract.needed)return;
  guildProgress.activeContract=null; guildProgress.contracts++; guildProgress.reputation+=contract.kind==='boss'?20:5;
  var reward=Math.round(xpRequired(contract.level)*(contract.kind==='boss'?0.35:contract.kind==='scout'?0.1:0.2));
  var earnedXP=grantXP(P,reward), coins=40+contract.level*8; gold+=coins;
  queueReward(ITEM_BY_ID[28]);
  partyMembers.forEach(function(i) { var c=companions[i]; if(c&&c.map===P.map) { c.relationship=Math.min(100,c.relationship+2); grantXP(c,reward); } });
  addLog('Guild contract complete. +'+earnedXP+' XP · +'+coins+' coins, a Blessed Scroll, and party trust.'); markSaveDirty();
}
function showGuildContracts() {
  var panel=openGuidePanel('Adventurers’ guild');
  var rank=Math.floor(guildProgress.reputation/100)+1;
  guideText(panel,'Guild rank '+rank+' · Reputation '+guildProgress.reputation+'. Complete contracts together to build trust with your regular party.');
  var contract=guildProgress.activeContract;
  if(contract) {
    guideText(panel,contract.kind+' · '+MAPS[contract.map].name+' · '+contract.count+'/'+contract.needed);
    if(contract.kind==='scout') { var point=contract.spots[contract.count]; if(point)guideText(panel,'Next marker: x '+point[0]+', z '+point[2]+'. Your coordinates appear on the minimap.'); }
    guideButton(panel,'Abandon guild contract',()=>{guildProgress.activeContract=null;markSaveDirty();showGuildContracts();});
  } else {
    guideButton(panel,'Hunting patrol — defeat 12 enemies',()=>{startGuildContract('hunt');showGuildContracts();});
    guideButton(panel,'Boss expedition — defeat the regional boss',()=>{startGuildContract('boss');showGuildContracts();});
    guideButton(panel,'Scout route — visit three marked camps',()=>{startGuildContract('scout');showGuildContracts();});
  }
}
function validSaveShape(s) {
  var record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
  var point=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isFinite);
  if(!s || !Object.hasOwn(CLASSES,s.cls) || !Number.isFinite(s.lv))return false;
  for(var key of ['inv','stash','loadouts','pendingRewards','companions','party','auctionSell','qCompleted','skillSlots','rewardChoices'])if(s[key]!==undefined&&!Array.isArray(s[key]))return false;
  for(var key of ['eqp','cooldowns','potionBag','guildProgress','settings','qProgress'])if(s[key]!==undefined&&(!s[key]||typeof s[key]!=='object'||Array.isArray(s[key])))return false;
  if(s.skillSlots && (![3,GAME_RULES.skillSlots].includes(s.skillSlots.length)||s.skillSlots.some(id=>!Number.isInteger(id))))return false;
  if(s.companions && s.companions.some(c=>!c||!Object.hasOwn(CLASSES,c.cls)||(c.stash&&!Array.isArray(c.stash))))return false;
  if(s.partyHold!==undefined&&s.partyHold!==null&&!point(s.partyHold))return false;
  if(s.auctionSell&&s.auctionSell.some(l=>!record(l)||!record(l.item)||!Number.isFinite(l.price)))return false;
  if(s.loadouts&&s.loadouts.some(l=>l!==null&&!record(l)))return false;
  if(s.companions&&s.companions.some(c=>
    (c.pos!==undefined&&!point(c.pos))||
    ['equip','personality','memory','cooldowns','potionBag','townRoutine'].some(k=>c[k]!==undefined&&!record(c[k]))||
    (c.memory&&['mobKills','mobDeaths','skillUses','safeHP','mapXP'].some(k=>c.memory[k]!==undefined&&!record(c.memory[k])))||
    (c.contract!=null&&(!record(c.contract)||!point(c.contract.pos)||!Number.isFinite(c.contract.until)))))return false;
  var contract=s.guildProgress&&s.guildProgress.activeContract;
  if(contract!=null&&(!record(contract)||!['hunt','boss','scout'].includes(contract.kind)||!MAPS[contract.map]||
    !Number.isFinite(contract.count)||!Number.isFinite(contract.needed)||!Number.isFinite(contract.level)||
    !Array.isArray(contract.spots)||contract.spots.some(p=>!point(p))))return false;
  return true;
}
function restoreCooldowns(data) {
  var out={}; Object.entries(data||{}).forEach(function(pair) { if(/^\d+$/.test(pair[0]))out[pair[0]]=clampNumber(pair[1],0,180,0); }); return out;
}
function restorePotionBag(data) {
  var out={}; Object.entries(data||{}).forEach(function(pair) { var it=ITEM_BY_ID[pair[0]]; if(it&&['hp_potion','mp_potion'].includes(it.t))out[pair[0]]=Math.floor(clampNumber(pair[1],0,9999,0)); }); return out;
}
