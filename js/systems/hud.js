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
  if (hpPotions <= 0) _hpPotHeal = 0;
  if (mpPotions <= 0) _mpPotMana = 0;
}

function updateHUD() {
  hpFill.style.width  = (P.hp / P.mhp * 100) + '%';
  mpFill.style.width  = (P.mana / P.mmana * 100) + '%';
  expFill.style.width = (P.exp / P.reqExp * 100) + '%';
  $('exp-num').textContent = Math.floor(P.exp) + '/' + P.reqExp;
  lvlBadge.textContent = 'Lv.' + P.lv;
  $('hp-num').textContent = Math.ceil(P.hp) + '/' + P.mhp;
  $('mp-num').textContent = Math.ceil(P.mana) + '/' + P.mmana;
  $('hp-potion').textContent = '🧪' + hpPotions + (hpPotions > 0 ? '+' + _hpPotHeal : '');
  $('mp-potion').textContent = '💧' + mpPotions + (mpPotions > 0 ? '+' + _mpPotMana : '');
  // Regen indicator
  $('hp-regen').textContent = '+3.0/s';
  $('mp-regen').textContent = '+1.5/s';
  $('gold-display').textContent = '💰 ' + gold;
  // Quick stats
  var statEl = document.getElementById('quick-stats');
  if (statEl) statEl.textContent = '⚔️' + Math.floor(P.atk) + ' 🛡️' + Math.floor(P.def);

  // Quest tracker
  var qt = document.getElementById('quest-tracker');
  if (qt && quests.active !== null) {
    var aq = getActiveQuest();
    if (aq) {
      qt.style.display = 'block';
      qt.textContent = '📋 ' + aq.n + ': ' + quests.progress.count + '/' + quests.progress.needed;
    } else qt.style.display = 'none';
  }
}

function addLog(m) {
  var existing = lootLog.querySelectorAll('div');
  if (existing.length >= 6) existing[0].remove();
  const d = document.createElement('div');
  d.textContent = m;
  d.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  lootLog.appendChild(d);
  setTimeout(function() { if (d.parentElement) d.remove(); }, 5000);
}

function addDmgDone(m) {
  var existing = lootLog.querySelectorAll('div');
  if (existing.length >= 6) existing[0].remove();
  var d = document.createElement('div');
  d.innerHTML = '<span style=\'color:#4f4\'>⚔ ' + m + '</span>';
  d.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:7px';
  lootLog.appendChild(d);
  setTimeout(function() { if (d.parentElement) d.remove(); }, 4000);
}

function addDmgTaken(m) {
  var existing = lootLog.querySelectorAll('div');
  if (existing.length >= 6) existing[0].remove();
  var d = document.createElement('div');
  d.innerHTML = '<span style=\'color:#f44\'>💥 ' + m + '</span>';
  d.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:7px';
  lootLog.appendChild(d);
  setTimeout(function() { if (d.parentElement) d.remove(); }, 4000);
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
  $('cs-str').textContent = P.str;
  $('cs-dex').textContent = P.dex;
  $('cs-int').textContent = P.int;
  $('cs-hs').textContent  = P.hpStat;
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
