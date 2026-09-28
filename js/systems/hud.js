// ========================================
// HUD SYSTEM
// updateHUD: refreshes HP/MP/EXP bars, potion counts
// addLog: shows a message in the loot log (auto-fades after 3s)
// updateCharTab: refreshes the character stats popup
// ========================================

// ── Track best potion for display ──
function trackBestPotion() {
  // _hpPotHeal / _mpPotMana are updated by addInv when potions are bought/used
  // Just ensure they reset when count hits 0
  if (hpPotions <= 0) { _hpPotHeal = 0; _hpPotHealPct = 0; }
  if (mpPotions <= 0) { _mpPotMana = 0; _mpPotManaPct = 0; }
}

// Effective restore amount of the best owned potion (flat vs % of max)
function displayedPotionRestore(type) {
  var amount=Math.max(0,...Object.keys(potionBag).filter(id=>potionBag[id]>0&&ITEM_BY_ID[id]&&ITEM_BY_ID[id].t===type+'_potion').map(id=>{var it=ITEM_BY_ID[id];return type==='hp'?(it.heal||P.mhp*(it.healPct||0)):(it.mana||P.mmana*(it.manaPct||0));}));
  return type==='hp'&&isWarActor(P)?Math.min(amount,P.mhp*WAR_POTION_FRACTION):amount;
}
function bestPotHeal() { return Math.round(displayedPotionRestore('hp')); }
function bestPotMana() { return Math.round(displayedPotionRestore('mp')); }

function updateHUD() {
  hpFill.style.width  = (P.hp / P.mhp * 100) + '%';
  mpFill.style.width  = (P.mana / P.mmana * 100) + '%';
  expFill.style.width = (P.exp / P.reqExp * 100) + '%';
  $('exp-num').textContent = Math.floor(P.exp) + '/' + P.reqExp;
  lvlBadge.textContent = 'Lv.' + P.lv;
  $('hp-num').textContent = Math.ceil(P.hp) + '/' + P.mhp;
  $('mp-num').textContent = Math.ceil(P.mana) + '/' + P.mmana;
  var hpPotLabel = document.getElementById('hp-potion-label');
  if (hpPotLabel) hpPotLabel.textContent = '🧪' + hpPotions + (hpPotions > 0 ? '+' + (bestPotHeal() || 40)+(isWarActor(P)?'/4s':'') : '');
  var mpPotLabel = document.getElementById('mp-potion-label');
  if (mpPotLabel) mpPotLabel.textContent = '💧' + mpPotions + (mpPotions > 0 ? '+' + (bestPotMana() || 40) : '');
  // Regen indicator
  var resting=(P._combatUntil||0)<gameTime;
  $('hp-regen').textContent = '+'+(P.dead?0:resting?P.mhp*0.025:0).toFixed(1)+'/s';
  $('mp-regen').textContent = '+'+(P.dead?0:resting?Math.max(3,P.mmana*0.035):P.combatManaRegen).toFixed(1)+'/s';
  $('gold-display').textContent = '💰 ' + gold;
  // Quick stats
  var statEl = document.getElementById('quick-stats');
  if (statEl) statEl.textContent = '⚔️' + Math.floor(P.atk) + ' 🛡️' + Math.floor(P.def);

  // Quest tracker (proper objective panel)
  var qt = document.getElementById('quest-tracker');
  if (qt) {
    var aq = getActiveQuest();
    if (quests.active !== null && aq) {
      var rewardTxt = '';
      if (aq.reward) {
        rewardTxt = (aq.reward.gold ? '💰' + aq.reward.gold + ' ' : '') + (aq.reward.exp ? '⭐' + aq.reward.exp : '');
      }
      qt.style.display = 'block';
      if (aq.obj.type === 'reach') {
        var onMap = (!aq.obj.map || aq.obj.map === P.map);
        var dist = quests.progress.dist;
        var distTxt = onMap ? (dist !== undefined && dist !== null ? dist + 'm away' : '') :
          'Travel to ' + (MAPS[aq.obj.map] ? MAPS[aq.obj.map].name : aq.obj.map);
        qt.innerHTML =
          '<div class="quest-title">📋 ' + aq.n + '</div>' +
          '<div class="quest-desc">' + aq.desc + '</div>' +
          '<div class="quest-count">📍 ' + distTxt + '</div>' +
          (rewardTxt ? '<div class="quest-reward">' + rewardTxt + '</div>' : '');
      } else {
        var needed = quests.progress.needed || aq.obj.count || 1;
        var count = Math.min(quests.progress.count || 0, needed);
        var pct = Math.round(count / needed * 100);
        var icon = aq.obj.type === 'collect' ? '📦' : aq.obj.type === 'talk' ? '💬' : '🗡️';
        var unit = aq.obj.type === 'collect' ? (aq.obj.label || 'collected') : aq.obj.type === 'talk' ? (aq.obj.npc || 'NPC') : (aq.obj.mob || '');
        qt.innerHTML =
          '<div class="quest-title">📋 ' + aq.n + '</div>' +
          '<div class="quest-desc">' + aq.desc + '</div>' +
          '<div class="quest-bar"><div class="quest-fill" style="width:' + pct + '%"></div></div>' +
          '<div class="quest-count">' + icon + ' ' + count + '/' + needed + (unit ? ' ' + unit : '') + '</div>' +
          (rewardTxt ? '<div class="quest-reward">' + rewardTxt + '</div>' : '');
      }
    } else {
      qt.style.display = 'none';
    }
  }
}

function addLog(m) {
  logCombat('sys',m);
  if(/defeated:|coins| XP|picked up|obtained|received|loot/i.test(m))return;
  // A single brief notification for actions/errors. Damage lives only in the log.
  if(document.getElementById('combat-log-panel').style.display==='block')return;
  lootLog.textContent=m;lootLog.hidden=false;
  clearTimeout(addLog.timer);addLog.timer=setTimeout(function(){lootLog.textContent='';lootLog.hidden=true;},4000);
}
function addDmgDone(m){logCombat('done',m);}
function addDmgTaken(m){logCombat('taken',m);}

// ── Combat log panel (persistent scrollable damage/activity feed) ──
function logCombat(kind, msg) {
  combatLog.push({ kind: kind, msg: msg });
  if (combatLog.length > 200) combatLog.splice(0, combatLog.length - 200);
  var panel = document.getElementById('combat-log-panel');
  var body = document.getElementById('combat-log-body');
  if (panel && body && panel.style.display === 'block') {
    var d = document.createElement('div');
    d.className = 'cl-entry cl-' + kind;
    d.textContent = msg;
    body.appendChild(d);
    while (body.childElementCount > 200) body.removeChild(body.firstChild);
    body.scrollTop = body.scrollHeight;
  }
}

function renderCombatLog() {
  var body = document.getElementById('combat-log-body');
  if (!body) return;
  body.innerHTML = '';
  for (var i = 0; i < combatLog.length; i++) {
    var d = document.createElement('div');
    d.className = 'cl-entry cl-' + combatLog[i].kind;
    d.textContent = combatLog[i].msg;
    body.appendChild(d);
  }
  body.scrollTop = body.scrollHeight;
}

function toggleCombatLog() {
  var panel = document.getElementById('combat-log-panel');
  if (!panel) return;
  if (panel.style.display === 'block') { panel.style.display = 'none'; }
  else { renderCombatLog(); panel.style.display = 'block';lootLog.textContent='';lootLog.hidden=true; }
  document.getElementById('combat-log-btn').setAttribute('aria-expanded',panel.style.display==='block'?'true':'false');
}

function updateCharTab() {
  $('cs-lv').textContent  = P.lv;
  $('cs-exp').textContent = P.exp + '/' + P.reqExp;
  $('cs-atk').textContent = Math.floor(P.atk);
  $('cs-def').textContent = Math.floor(P.def);
  $('cs-hp').textContent  = Math.floor(P.mhp);
  $('cs-mp').textContent  = Math.floor(P.mmana);
  $('cs-spd').textContent = P.spd.toFixed(1);
  $('cs-pts').textContent = P.statPts;
  // Primary stats shown as "base + equipment bonus"
  var bonusStr = 0, bonusDex = 0, bonusInt = 0, bonusHp = 0;
  for (var k in equip) {
    var it = equip[k];
    if (!it) continue;
    bonusStr += Math.round(itemStat(it,'strB'));
    bonusDex += Math.round(itemStat(it,'dexB'));
    bonusInt += Math.round(itemStat(it,'intB'));
    bonusHp += (it.hpB || 0);
  }
  $('cs-str').textContent = P.str + ' + ' + bonusStr;
  $('cs-dex').textContent = P.dex + ' + ' + bonusDex;
  $('cs-int').textContent = P.int + ' + ' + bonusInt;
  $('cs-hs').textContent=P.hpStat+' (+'+Math.round(Object.values(equip).reduce((n,it)=>n+itemStat(it,'hpB'),0))+' gear HP)';
  $('cs-national').textContent=Math.floor(P.nationalPoints||0);
  var breakdown=P.statBreakdown;
  $('cs-breakdown').textContent='Attack before buffs — class: '+breakdown.classAttack.toFixed(1)+', set: '+breakdown.setAttack+', weapons: '+Math.round(breakdown.weaponAttack)+', primary stat: '+Math.round(breakdown.primaryAttack)+', level training: '+Math.round(breakdown.levelAttack)+', other gear: '+Math.round(breakdown.gearAttack)+'. Critical hits: ×'+P.critMult+'. Resistances: '+Object.entries(P.resistances).map(([k,v])=>k.replace('Res','')+' '+Math.min(65,Math.max(0,v)).toFixed(0)+'%').join(', ')+'. Range bonus: '+(P.atkRange||0).toFixed(1)+'. Incoming damage modifier: '+Math.round((P.dmgTaken||0)*100)+'%.';
  $('cs-derived').textContent='Armor reduction '+Math.round((1-armorMultiplier(P.def))*100)+'% · Critical '+(P.critChance*100).toFixed(1)+'% · Attack interval '+(.85/P.atkSpeed).toFixed(2)+'s · Combat mana +'+P.combatManaRegen.toFixed(1)+'/s';
  $('cs-derived').textContent+=' · Gear ward '+Math.round((P.gearGuard||0)*100)+'% · Healing +'+Math.round(((P.healPower||1)-1)*100)+'% · Damage skills +'+Math.round(((P.skillPower||1)-1)*100)+'%';
  if(P.map==='warfront')$('cs-derived').textContent+=' · PvP hero advantage: 1.75× baseline · Both AI factions match your battlefield level';
  var setPanel=$('cs-sets');
  if(!setPanel){setPanel=document.createElement('div');setPanel.id='cs-sets';setPanel.className='set-bonus-details';$('cs-derived').after(setPanel);}
  var active=getActiveSetBonus(equip);
  setPanel.textContent=(active?'Active set: '+active.set.name+' ('+active.count+'/'+active.set.minPieces+')\n'+setBonusDescription(active.set):'No active set bonus.')+'\nOnly one set bonus applies: the set with the most distinct equipped pieces. Ties use the first qualifying set.';
}

function updateBuffsDisplay() {
  var el = document.getElementById('buffs-display');
  if (!el) return;
  el.innerHTML = '';
  if (!P.buffs || P.buffs.length === 0) return;
  for (var i = 0; i < P.buffs.length; i++) {
    var b = P.buffs[i];
    var d = document.createElement('div');
    d.style.cssText = 'background:rgba(0,0,0,0.7);color:#fff;font-size:9px;padding:2px 5px;border-radius:4px;border:1px solid ' +
      '#' + b.clr.toString(16).padStart(6, '0');
    d.textContent = b.icon + ' ' + Math.ceil(b.timer) + 's';
    el.appendChild(d);
  }
}

// ── Status bar next to autobot button ──
function updateStatusBar() {
  var el = document.getElementById('status-bar');
  if (!el) return;
  var html = '';
  // Buffs (green)
  if (P.buffs && P.buffs.length > 0) {
    for (var i = 0; i < P.buffs.length; i++) {
      var b = P.buffs[i];
      html += '<span style="background:rgba(50,200,50,0.6);color:#fff;padding:1px 4px;border-radius:3px;border:1px solid #4a4">' + (b.icon || '⬆') + Math.ceil(b.timer) + 's</span>';
    }
  }
  // Debuffs (red)
  if (P.debuffs && P.debuffs.length > 0) {
    for (var j = 0; j < P.debuffs.length; j++) {
      var db = P.debuffs[j];
      var icon = db.type === 'burn' ? '🔥' : db.type === 'poison' ? '☠️' : db.type === 'freeze' ? '❄️' : db.type === 'stun' ? '💫' : '⚠️';
      html += '<span style="background:rgba(220,50,50,0.6);color:#fff;padding:1px 4px;border-radius:3px;border:1px solid #a44">' + icon + Math.ceil(db.timer) + 's</span>';
    }
  }
  el.innerHTML = html;
}

// ── Combo / kill-streak display ──
function updateComboUI() { var el=$('combo-display');if(el)el.style.display='none'; }

// A bounded, fading edge feed for faction-player deaths, never monster loot.
var warKillfeed=[];
function warActorName(a){return a===P?'You':a?.name||a?.def?.n||'Environment';}
function addWarKill(source,victim){
  if(P.map!=='warfront'||!source||!victim||(!victim._warOrc&&victim!==P&&!companions.includes(victim)))return;
  warKillfeed.unshift({killer:warActorName(source),victim:warActorName(victim),faction:warFaction(source),until:gameTime+7});
  warKillfeed.length=Math.min(3,warKillfeed.length);updateWarKillfeed();
}
function updateWarKillfeed(){
  var feed=$('pvp-killfeed');if(!feed)return;
  warKillfeed=P.map==='warfront'?warKillfeed.filter(row=>row.until>gameTime):[];
  var signature=JSON.stringify(warKillfeed);if(feed.dataset.entries===signature)return;feed.dataset.entries=signature;
  feed.replaceChildren();feed.hidden=!warKillfeed.length;
  for(var entry of warKillfeed){
    var row=document.createElement('div');row.className='killfeed-row '+entry.faction;
    for(var text of [entry.killer,' ⚔ ',entry.victim]){var part=document.createElement('span');part.textContent=text;row.appendChild(part);}
    row.title=entry.killer+' defeated '+entry.victim;feed.appendChild(row);
  }
}
