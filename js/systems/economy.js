// Adventurers use the same stock, requirements, upgrade odds and money as the hero.
function aiRecord(c,text) {
  c.economyHistory=(c.economyHistory||[]).concat(text).slice(-12); markSaveDirty();
}
function aiGearPreference(c){
  var choices={warrior:['burst','tempo','guard'],assassin:['burst','tempo','precision'],archer:['burst','tempo','precision'],mage:['burst','tempo','caster'],priest:['burst','tempo','support']}[c.cls]||['burst','tempo','guard'];
  var saved=c.personality?.gearStyle;
  if(choices.includes(saved))return saved;
  var serial=Number(String(c.id||'1').replace(/\D/g,''))||1;
  return choices[(serial-1)%choices.length];
}
const AI_GEAR_LABELS={burst:'Burst damage',tempo:'Fast sustained attacks',guard:'Durable frontline',precision:'Critical precision',caster:'Spell damage and mana',support:'Healing and survival'};
function aiEquipmentScore(c,eq) {
  var trial={...c,equip:eq,buffs:[],hp:c.mhp,mana:c.mmana}; deriveActorStats(trial);
  var preference=aiGearPreference(c),speed=preference==='tempo'?1.65:preference==='burst'||preference==='caster'||preference==='support'?.2:.8;
  var damage=trial.atk*Math.pow(trial.atkSpeed,speed)*Math.pow(1+trial.critChance*(trial.critMult-1),preference==='precision'?2:1)*Math.pow(trial.skillPower||1,preference==='caster'?2:preference==='tempo'?.4:1)*(c.cls==='priest'?Math.pow(trial.healPower||1,preference==='support'?2:.25):1);
  var toughness=trial.mhp/armorMultiplier(trial.def)/Math.max(.35,1+trial.dmgTaken)/(1-(trial.gearGuard||0));
  var res=Object.values(trial.resistances).reduce((sum,n)=>sum+Math.min(65,n),0)/400;
  var defensive=preference==='guard'?.64:preference==='support'?.32:preference==='burst'?.18:preference==='tempo'?.22:c.cls==='warrior'?.36:.26;
  return Math.pow(damage,1-defensive)*Math.pow(toughness*(1+res),defensive)*
    (1+Math.min(.08,trial.atkRange*.012)+Math.min(.1,(trial.mmana/(c.cd.mmana+40)-1)*.025));
}
function aiGearChoice(c,it) {
  var base=aiEquipmentScore(c,c.equip),best=null;
  itemSlots(it,c.cls).filter(slot=>canEquip(c,it,slot)&&!c.equip[slot]?.locked).forEach(function(slot) {
    var score=aiEquipmentScore(c,{...c.equip,[slot]:it}),gain=score/base-1;
    if(!best||gain>best.gain)best={slot:slot,gain:gain,score:score};
  });
  return best;
}
function aiKeepItem(c,it) {
  if(it.locked)return true;
  if(isAccessory(it)&&Object.values(c.equip).some(w=>w&&w.id===it.id&&itemRank(w)===itemRank(it)&&itemRank(w)<5))return true;
  if(Object.keys(c.equip).some(slot=>(c.equip[slot]?.upg||0)>=2&&aiUpgradeBackup(c,slot)?.it===it))return true;
  if((it.cls!==c.cls&&it.cls!=='all')||(it.reqLv||1)>c.lv+4)return false;
  var future={...c,lv:Math.min(70,c.lv+4),equip:c.equip};
  future[c.cd.statScale]+=12; future.hpStat+=8;
  var choice=aiGearChoice(future,it); return !!choice&&choice.gain>.012;
}
function aiEquipStash(c) {
  if(c.target||(c._combatUntil||0)>gameTime||c._casting)return;
  for(var n=0;n<12;n++) {
    var choices=c.stash.map(it=>({it:it,choice:aiGearChoice(c,it)})).filter(x=>!x.it.locked&&x.choice&&x.choice.gain>.012);
    choices.sort((a,b)=>b.choice.gain-a.choice.gain); var pick=choices[0]; if(!pick)break;
    c.stash.splice(c.stash.indexOf(pick.it),1); delete pick.it._price; delete pick.it._listed;
    var old=c.equip[pick.choice.slot]; c.equip[pick.choice.slot]=pick.it; if(old)c.stash.push(old);
    companionRecalc(c); applyGearVisuals(c.go,c.equip,c.cd.color); aiRecord(c,'Equipped '+pick.it.n+' in '+pick.choice.slot+'.');
  }
}
function aiPotionChoice(c,type,budget) {
  var max=type==='hp'?c.mhp:c.mmana,need=max*(type==='hp'?.4:.5);
  return ITEMS.filter(it=>it.t===type+'_potion'&&it.cost<=budget).map(function(it) {
    var amount=(type==='hp'?it.heal:it.mana)||max*(type==='hp'?it.healPct:it.manaPct);
    return {it:it,amount:amount,score:Math.min(need,amount)/it.cost*Math.min(1,amount/need)};
  }).sort((a,b)=>b.score-a.score||a.it.cost-b.it.cost)[0]?.it;
}
function aiSupplyReserve(c) {
  var hp=aiPotionChoice(c,'hp',Math.max(15,c.gold/4)),mp=aiPotionChoice(c,'mp',Math.max(12,c.gold/4));
  return Math.max(80,(hp?.cost||15)*2+(mp?.cost||12)*2);
}
function aiAtService(c,type) {
  if(!actorAlive(c)||!['town','warfront'].includes(c.map)||c.target||c._casting||(c._combatUntil||0)>gameTime)return false;
  var npc=MAPS[c.map].npcs.find(n=>n.t===type);
  // The auction is a building: its safe waiting positions are farther from the root than vendor characters.
  return !!npc&&planarDistance(c.go.position,{x:npc.p[0],z:npc.p[2]})<(type==='auction'?5.4:4.2);
}
function aiRestock(c) {
  // Alternate health and mana purchases so a poor caster keeps money for both.
  var bought=0;
  for(var round=0;round<6;round++)for(var type of ['hp','mp']) {
    var count=type==='hp'?c.hpPotions:c.mpPotions,desired=type==='mp'&&c.cls==='priest'?6:4;
    var stock=aiPotionChoice(c,type,Math.max(0,c.gold/(round===0?2:1)));
    if(count>=desired||!stock)continue;
    c.gold-=stock.cost; addPotion(c,stock,1); bought++;
  }
  if(bought)aiRecord(c,'Bought '+bought+' potions; keeping supplies for the next hunt.');
}
function aiListSurplus(c) {
  aiEquipStash(c);
  c.stash.slice().forEach(function(it) {
    if(!isAuctionGear(it)||aiKeepItem(c,it)) { delete it._listed; delete it._price; return; }
    if(it._listed)return;
    // Common replacements and stale listings provide cash rather than filling the market forever.
    var interested=companions.some(b=>b!==c&&aiGearChoice(b,it)?.gain>.012);
    if(it.tier==='c'&&!interested) {
      c.stash.splice(c.stash.indexOf(it),1); var value=Math.max(1,Math.floor(auctionFullValue(it)*.45)); c.gold+=value;
      aiRecord(c,'Sold surplus '+it.n+' to the merchant for '+value+' coins.'); return;
    }
    var price=Math.max(10,Math.floor(auctionFullValue(it)*.7)),fee=Math.max(1,Math.floor(price*.05));
    if(c.gold<fee+27)return;
    c.gold-=fee; it._listed=true; it._price=price;
    aiRecord(c,'Listed '+it.n+' for '+price+' coins (fee '+fee+').');
  });
}
function aiAccessoryPurchaseGain(c,it,price){
  if(!isAccessory(it)||it.locked)return 0;
  const entry=Object.entries(c.equip).find(([,w])=>w&&w.id===it.id&&itemRank(w)===itemRank(it)&&itemRank(w)<5&&!w.locked);
  if(!entry)return 0;
  const [slot,w]=entry,copies=accessoryIngredients(w,c.stash);
  if(copies.length>=2||c.gold<price*(2-copies.length)+accessoryCombineCost(w)+aiSupplyReserve(c))return 0;
  const gain=aiEquipmentScore(c,{...c.equip,[slot]:{...w,upg:itemRank(w)+1}})/aiEquipmentScore(c,c.equip)-1;
  return gain/(3-copies.length);
}
function aiPurchaseGain(c,it,price){return Math.max(aiGearChoice(c,it)?.gain||0,aiAccessoryPurchaseGain(c,it,price));}
function aiWantsPurchase(c,it,price) {
  return Number.isFinite(price)&&price>0&&!it.locked&&((aiGearChoice(c,it)?.gain||0)>.018||aiAccessoryPurchaseGain(c,it,price)>.008)&&
    c.gold-price>=aiSupplyReserve(c)&&price<=auctionFullValue(it)*1.5;
}
function aiBuyEquipment(c,market) {
  var candidates=[];
  if(market) {
    collectAIListings().forEach(l=>{if(companions[l.sellerIdx]!==c)candidates.push({...l,seller:companions[l.sellerIdx]});});
    _playerListings.filter(l=>Date.now()>=l.soldAt).forEach(l=>candidates.push({item:l.item,price:l.price,playerListing:l}));
  } else ITEMS.filter(it=>isAuctionGear(it)&&it.tier==='c'&&!it.region).forEach(it=>candidates.push({item:it,price:it.cost||50}));
  candidates=candidates.filter(l=>aiWantsPurchase(c,l.item,l.price));
  candidates.sort((a,b)=>aiPurchaseGain(c,b.item,b.price)/Math.max(1,b.price)-aiPurchaseGain(c,a.item,a.price)/Math.max(1,a.price));
  var pick=candidates[0]; if(!pick)return false;
  if(pick.seller) {
    var idx=pick.seller.stash.indexOf(pick.item); if(idx<0||!pick.item._listed||pick.item._price!==pick.price)return false;
    pick.seller.stash.splice(idx,1); pick.seller.gold+=pick.price; aiRecord(pick.seller,'Sold '+pick.item.n+' to '+c.name+' for '+pick.price+' coins.');
  } else if(pick.playerListing) {
    var idx=_playerListings.indexOf(pick.playerListing); if(idx<0)return false;
    _playerListings.splice(idx,1); gold+=pick.price;
    addLog(c.name+' bought your '+pick.item.n+' for '+pick.price+' coins.'); updateHUD();
  }
  c.gold-=pick.price;
  var item=pick.seller||pick.playerListing?pick.item:ensureUid({...pick.item}); delete item._listed; delete item._price;
  aiConsiderItem(c,item); aiEquipStash(c); aiRecord(c,'Bought '+item.n+' for '+pick.price+' coins.'); return true;
}
function aiUpgradeBackup(c,slot) {
  var base=aiEquipmentScore(c,c.equip);
  return c.stash.filter(it=>!it._listed&&!it.locked&&canEquip(c,it,slot)).map(it=>({it:it,score:aiEquipmentScore(c,{...c.equip,[slot]:it})}))
    .filter(x=>x.score>=base*.9).sort((a,b)=>b.score-a.score)[0]||null;
}
function aiUpgradeEquipment(c) {
  if(aiCombineAccessories(c))return;
  var limit=Math.min(8,1+Math.floor(c.lv/8)),base=aiEquipmentScore(c,c.equip),reserve=aiSupplyReserve(c);
  var choices=Object.entries(c.equip).filter(([slot,it])=>it&&!isAccessory(it)&&!it.locked&&(it.upg||0)<limit).map(function([slot,it]) {
    var rank=it.upg||0,cost=25+rank*35+(c.scrolls>0?0:ITEM_BY_ID[28].cost);
    var gain=aiEquipmentScore(c,{...c.equip,[slot]:{...it,upg:rank+1}})/base-1;
    var chance=upgradeChance(rank),backup=chance<1?aiUpgradeBackup(c,slot):null;
    // Only risk a useful item with a replacement and positive expected character value.
    var expected=chance*gain+(1-chance)*(backup?backup.score/base-1:-1);
    return {slot:slot,it:it,cost:cost,rank:rank,backup:backup?.it,value:expected/cost};
  }).filter(x=>c.gold>=x.cost+reserve&&x.value>0&&(upgradeChance(x.rank)===1||x.backup)).sort((a,b)=>b.value-a.value);
  var pick=choices[0]; if(!pick)return;
  if(ITEMS.some(it=>it.tier==='c'&&!it.region&&(aiGearChoice(c,it)?.gain||0)>.018&&aiWantsPurchase(c,it,it.cost||50)))return;
  c.gold-=pick.cost; if(c.scrolls>0)c.scrolls--;
  var success=Math.random()<upgradeChance(pick.rank);
  if(success) { pick.it.upg=pick.rank+1; delete pick.it.failures; }
  else { c.equip[pick.slot]=pick.backup; c.stash.splice(c.stash.indexOf(pick.backup),1); }
  companionRecalc(c); applyGearVisuals(c.go,c.equip,c.cd.color);
  aiRecord(c,success?'Upgraded '+pick.it.n+' to +'+(pick.rank+1)+'.':'Upgrade failed: '+pick.it.n+' destroyed. Equipped spare '+pick.backup.n+'.');
}

function aiCombineAccessories(c){
  if(c.target||c._casting||(c._combatUntil||0)>gameTime)return false;
  for(const [slot,it] of Object.entries(c.equip)){
    if(!isAccessory(it)||it.locked||itemRank(it)>=5)continue;
    const copies=accessoryIngredients(it,c.stash),cost=accessoryCombineCost(it),chance=accessoryCombineChance(it);
    if(copies.length!==2||c.gold<cost+aiSupplyReserve(c))continue;
    // Risky combinations need a fourth, usable fallback; ingredient copies cannot be that fallback.
    const spare=c.stash.find(other=>!copies.includes(other)&&!other.locked&&!other._listed&&canEquip(c,other,slot)&&gearValue(c,other,slot)>=gearValue(c,it,slot)*.75);
    if(chance<1&&!spare)continue;
    c.gold-=cost;copies.forEach(copy=>c.stash.splice(c.stash.indexOf(copy),1));
    const success=Math.random()<chance;
    if(success)it.upg=itemRank(it)+1;
    else{c.equip[slot]=spare;c.stash.splice(c.stash.indexOf(spare),1);}
    companionRecalc(c);applyGearVisuals(c.go,c.equip,c.cd.color);
    aiRecord(c,success?'Combined three '+it.n+' into +'+it.upg+'.':'Combination failed: three '+it.n+' destroyed; equipped a spare.');return true;
  }
  return false;
}

function aiVisitService(c,type) {
  if(!aiAtService(c,type))return;
  aiEquipStash(c);
  if(type==='potion')aiRestock(c);
  if(type==='auction') { aiListSurplus(c); aiBuyEquipment(c,true); }
  if(type==='blacksmith')aiBuyEquipment(c,false);
  if(type==='upgrade')aiUpgradeEquipment(c);
}
function companionStatBudget(c) {
  var earned=Math.max(0,(c.lv-1)*5),spent=['str','dex','int','hpStat'].reduce((n,key)=>n+Math.max(0,c[key]-c.cd[key]),0);
  return {earned:earned,spent:spent,unspent:Math.max(0,earned-spent)};
}
function allocateCompanionStats(c,points) {
  var amount=Math.max(0,Math.min(Math.floor(points),companionStatBudget(c).unspent));if(!amount)return;
  var healthRatio=c.cls==='warrior'||c.personality.caution>.5?.4:.2,primary=c.cd.statScale;
  var health=Math.round(amount*healthRatio),attack=amount-health;
  attack=Math.min(attack,Math.max(0,255-c[primary]));health=amount-attack;
  c[primary]+=attack;c.hpStat+=health;
  aiRecord(c,'Allocated '+amount+' points: '+attack+' '+primary.toUpperCase()+', '+health+' Health ('+companionStatBudget(c).spent+' total).');
}
function reconcileCompanionStats(c) {
  // Repair old saves by the earned budget, independent of their personality/version fields.
  var budget=(c.lv-1)*5;
  for(var key of ['str','dex','int','hpStat'])c[key]=Math.max(c.cd[key],Math.floor(c[key]||c.cd[key]));
  if(companionStatBudget(c).spent>budget)for(var key of ['str','dex','int','hpStat'])c[key]=c.cd[key];
  var primary=c.cd.statScale,overflow=Math.max(0,c[primary]-255);c[primary]-=overflow;c.hpStat+=overflow;
  allocateCompanionStats(c,companionStatBudget(c).unspent);
}
