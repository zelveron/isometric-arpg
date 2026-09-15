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
function bestPotHeal() {
  return Math.max(_hpPotHeal || 0, Math.floor((_hpPotHealPct || 0) * P.mhp));
}
function bestPotMana() {
  return Math.max(_mpPotMana || 0, Math.floor((_mpPotManaPct || 0) * P.mmana));
}

function updateHUD() {
  hpFill.style.width  = (P.hp / P.mhp * 100) + '%';
  mpFill.style.width  = (P.mana / P.mmana * 100) + '%';
  expFill.style.width = (P.exp / P.reqExp * 100) + '%';
  $('exp-num').textContent = Math.floor(P.exp) + '/' + P.reqExp;
  lvlBadge.textContent = 'Lv.' + P.lv;
  $('hp-num').textContent = Math.ceil(P.hp) + '/' + P.mhp;
  $('mp-num').textContent = Math.ceil(P.mana) + '/' + P.mmana;
  var hpPotLabel = document.getElementById('hp-potion-label');
  if (hpPotLabel) hpPotLabel.textContent = '🧪' + hpPotions + (hpPotions > 0 ? '+' + (bestPotHeal() || 40) : '');
  var mpPotLabel = document.getElementById('mp-potion-label');
  if (mpPotLabel) mpPotLabel.textContent = '💧' + mpPotions + (mpPotions > 0 ? '+' + (bestPotMana() || 40) : '');
  // Regen indicator
  $('hp-regen').textContent = '+3.0/s';
  $('mp-regen').textContent = '+1.5/s';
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
  logCombat('sys', m);
  var existing = lootLog.querySelectorAll('div');
  if (existing.length >= 6) existing[0].remove();
  const d = document.createElement('div');
  d.textContent = m;
  d.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  lootLog.appendChild(d);
  setTimeout(function() { if (d.parentElement) d.remove(); }, 5000);
}

function addDmgDone(m) {
  logCombat('done', m);
  var existing = lootLog.querySelectorAll('div');
  if (existing.length >= 6) existing[0].remove();
  var d = document.createElement('div');
  d.innerHTML = '<span style=\'color:#4f4\'>⚔ ' + m + '</span>';
  d.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:7px';
  lootLog.appendChild(d);
  setTimeout(function() { if (d.parentElement) d.remove(); }, 4000);
}

function addDmgTaken(m) {
  logCombat('taken', m);
  var existing = lootLog.querySelectorAll('div');
  if (existing.length >= 6) existing[0].remove();
  var d = document.createElement('div');
  d.innerHTML = '<span style=\'color:#f44\'>💥 ' + m + '</span>';
  d.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:7px';
  lootLog.appendChild(d);
  setTimeout(function() { if (d.parentElement) d.remove(); }, 4000);
}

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
  else { renderCombatLog(); panel.style.display = 'block'; }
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
    bonusStr += (it.strB || 0);
    bonusDex += (it.dexB || 0);
    bonusInt += (it.intB || 0);
    bonusHp += (it.hpB || 0);
  }
  $('cs-str').textContent = P.str + ' + ' + bonusStr;
  $('cs-dex').textContent = P.dex + ' + ' + bonusDex;
  $('cs-int').textContent = P.int + ' + ' + bonusInt;
  $('cs-hs').textContent  = P.hpStat + ' + ' + bonusHp;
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
function updateComboUI() {
  var el = document.getElementById('combo-display');
  if (!el) return;
  if (_combo >= 2) {
    el.style.display = 'block';
    el.textContent = 'x' + _combo + ' COMBO';
  } else {
    el.style.display = 'none';
  }
}

// ── Boss health bar ──
function showBossBar(name, mhp) {
  var wrap = document.getElementById('boss-bar-wrap');
  if (!wrap) return;
  document.getElementById('boss-bar-name').textContent = '☠️ ' + name;
  document.getElementById('boss-bar-fill').style.width = '100%';
  wrap.style.display = 'block';
}
function updateBossBar(hp, mhp) {
  var wrap = document.getElementById('boss-bar-wrap');
  if (!wrap || wrap.style.display === 'none') return;
  var pct = Math.max(0, Math.min(100, (hp / mhp) * 100));
  document.getElementById('boss-bar-fill').style.width = pct + '%';
}
function hideBossBar() {
  var wrap = document.getElementById('boss-bar-wrap');
  if (wrap) wrap.style.display = 'none';
}
