// ========================================
// HUD SYSTEM
// updateHUD: refreshes HP/MP/EXP bars, potion counts
// addLog: shows a message in the loot log (auto-fades after 3s)
// updateCharTab: refreshes the character stats popup
// ========================================

function updateHUD() {
  hpFill.style.width  = (P.hp / P.mhp * 100) + '%';
  mpFill.style.width  = (P.mana / P.mmana * 100) + '%';
  expFill.style.width = (P.exp / P.reqExp * 100) + '%';
  lvlBadge.textContent = 'Lv.' + P.lv;
  $('hp-num').textContent = Math.ceil(P.hp) + '/' + P.mhp;
  $('mp-num').textContent = Math.ceil(P.mana) + '/' + P.mmana;
  $('hp-potion').textContent = '🧪' + hpPotions;
  $('mp-potion').textContent = '💧' + mpPotions;
  // Regen indicator
  $('hp-regen').textContent = '+3.0/s';
  $('mp-regen').textContent = '+1.5/s';
  $('gold-display').textContent = '💰 ' + gold;
}

function addLog(m) {
  const d = document.createElement('div');
  d.textContent = m;
  lootLog.appendChild(d);
  setTimeout(function() { d.remove(); }, 3000);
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
