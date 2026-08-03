// ========================================
// INVENTORY SYSTEM
// updInv:     renders the 28-slot inventory grid + 6 equip slots
//             each slot shows a tooltip on hover (desktop) or click (mobile)
// addInv:     adds an item to first empty inventory slot
// eqItem:     equips an item from inventory (checks class + stat reqs)
// tryUpgrade: upgrades equipment using Blessed Scrolls
// showTooltip / hideTooltip: display item details in a floating popup
// ========================================

// ── Tooltip element (created once, reused) ──
var _tooltip = null;
function _getTooltip() {
  if (!_tooltip) {
    _tooltip = document.createElement('div');
    _tooltip.id = 'item-tooltip';
    _tooltip.style.cssText =
      'position:fixed;z-index:50;background:rgba(5,5,20,0.95);border:2px solid #888;' +
      'border-radius:10px;padding:10px 12px;color:#fff;font-size:11px;line-height:1.5;' +
      'pointer-events:none;display:none;max-width:200px;box-shadow:0 4px 16px rgba(0,0,0,0.6)';
    document.body.appendChild(_tooltip);
  }
  return _tooltip;
}

function showTooltip(it, x, y) {
  var tip = _getTooltip();
  var tc = TIERS[it.tier] || TIERS.c;
  var tierColor = '#' + tc.clr.toString(16).padStart(6, '0');

  // Build tooltip HTML
  var html = '<div style="color:' + tierColor + ';font-weight:bold;font-size:13px;margin-bottom:4px">' +
             it.icon + ' ' + it.n + ' <span style="font-size:10px">[' + tc.n + ']</span></div>';

  // Upgrade level
  if ((it.upg || 0) > 0) {
    html += '<div style="color:#ffcc00;margin-bottom:2px">✦ Upgrade +' + it.upg + '</div>';
  }

  // Stats (with tier scaling shown)
  var stats = getItemStats(it);
  if (stats !== 'No stats') {
    html += '<div style="color:#ccc;margin-bottom:3px">' + stats + '</div>';
  }

  // Requirements
  if (it.reqStat && it.reqVal) {
    var met = P[it.reqStat] >= it.reqVal;
    html += '<div style="color:' + (met ? '#8f8' : '#f88') + ';margin-bottom:2px">' +
            'Requires: ' + it.reqVal + ' ' + it.reqStat.toUpperCase() +
            ' (you have ' + P[it.reqStat] + ')' + (met ? ' ✓' : ' ✗') + '</div>';
  }
  if (it.cls !== 'all') {
    var clsOk = it.cls === window.selectedClass;
    html += '<div style="color:' + (clsOk ? '#8f8' : '#f88') + ';margin-bottom:2px">' +
            'Class: ' + it.cls.charAt(0).toUpperCase() + it.cls.slice(1) +
            (clsOk ? ' ✓' : ' ✗') + '</div>';
  }

  // Type badge
  var typeNames = { weapon: '⚔️ Weapon', armor: '🛡️ Armor', helmet: '⛑️ Helmet',
                    gloves: '🧤 Gloves', boots: '👢 Boots', acc: '💍 Accessory' };
  html += '<div style="color:#888;font-size:9px;margin-top:2px">' + (typeNames[it.t] || it.t) + '</div>';

  tip.innerHTML = html;
  tip.style.display = 'block';

  // Position: prefer right/below cursor, clamp to viewport
  var tx = x + 15, ty = y + 10;
  if (tx + 200 > window.innerWidth) tx = x - 210;
  if (ty + 160 > window.innerHeight) ty = y - 170;
  tip.style.left = Math.max(5, tx) + 'px';
  tip.style.top  = Math.max(5, ty) + 'px';
}

function hideTooltip() {
  var tip = _getTooltip();
  tip.style.display = 'none';
}

function updInv() {
  if (!invGrid) return;
  invGrid.innerHTML = '';

  // ── 28 inventory slots ──
  for (var i = 0; i < 28; i++) {
    var s = document.createElement('div');
    s.className = 'inv-slot';
    var it = inv[i];
    if (it) {
      s.style.borderColor = '#' + (itemColor(it) || 0x999999).toString(16).padStart(6, '0');
      s.style.color = s.style.borderColor;
      s.style.background = 'rgba(0,0,0,0.3)';
      s.textContent = it.icon + '\n+' + (it.upg || 0);

      // Hover tooltip (desktop)
      s.addEventListener('mouseenter', (function(item) {
        return function(e) { showTooltip(item, e.clientX, e.clientY); };
      })(it));
      s.addEventListener('mousemove', (function(item) {
        return function(e) { showTooltip(item, e.clientX, e.clientY); };
      })(it));
      s.addEventListener('mouseleave', function() { hideTooltip(); });

      // Click to equip (stops propagation to prevent targeting)
      s.onclick = (function(idx) {
        return function(e) { e.stopPropagation(); eqItem(idx); hideTooltip(); };
      })(i);
    }
    invGrid.appendChild(s);
  }

  // ── 6 equip slots (weapon, armor, helmet, gloves, boots, acc) ──
  var eqpSlots = document.querySelectorAll('.eqp-slot');
  var eqpKeys  = ['weapon', 'armor', 'helmet', 'gloves', 'boots', 'acc'];
  for (var j = 0; j < eqpSlots.length; j++) {
    var el = eqpSlots[j], key = eqpKeys[j];
    if (equip[key]) {
      var eit = equip[key];
      el.textContent = eit.icon + '\n+' + (eit.upg || 0);
      el.style.color = '#' + (itemColor(eit) || 0x999999).toString(16).padStart(6, '0');
      el.style.borderColor = el.style.color;

      // Hover tooltip for equipped items too
      el.addEventListener('mouseenter', (function(item) {
        return function(e) { showTooltip(item, e.clientX, e.clientY); };
      })(eit));
      el.addEventListener('mousemove', (function(item) {
        return function(e) { showTooltip(item, e.clientX, e.clientY); };
      })(eit));
      el.addEventListener('mouseleave', function() { hideTooltip(); });
    } else {
      el.textContent = ['Wpn', 'Arm', 'Hel', 'Glv', 'Bts', 'Acc'][j];
      el.style.color = '#aaa';
      el.style.borderColor = '#555';
    }
    el.onclick = (function(k) {
      return function() {
        if (equip[k]) {
          var u = equip[k];
          equip[k] = null;
          var idx = inv.indexOf(null);
          if (idx >= 0) inv[idx] = u;
          addLog('Unequipped ' + u.n);
          recalc();
          updInv();
          hideTooltip();
        }
      };
    })(key);
  }
}

function addInv(it) {
  if (it.t === 'hp_potion')  { hpPotions++; updateHUD(); return true; }
  if (it.t === 'mp_potion')  { mpPotions++; updateHUD(); return true; }
  if (it.t === 'scroll') {
    for (var i = 0; i < 28; i++) {
      if (inv[i] && inv[i].id === it.id) { inv[i].qty = (inv[i].qty || 1) + 1; return true; }
    }
  }
  var idx = inv.indexOf(null);
  if (idx >= 0) { inv[idx] = { ...it, qty: 1, upg: 0 }; updInv(); return true; }
  return false;
}

function eqItem(i) {
  var it = inv[i];
  if (!it || !['weapon', 'armor', 'helmet', 'gloves', 'boots', 'acc'].includes(it.t)) return;
  if (it.cls !== 'all' && it.cls !== window.selectedClass) {
    addLog('Wrong class! Needs ' + it.cls); return;
  }
  if (it.reqStat && P[it.reqStat] < it.reqVal) {
    addLog('Need ' + it.reqVal + ' ' + it.reqStat.toUpperCase() + ' (have ' + P[it.reqStat] + ')'); return;
  }
  var old = equip[it.t];
  equip[it.t] = { ...it };
  inv[i] = old;
  recalc();
  updInv();
  addLog('Equipped ' + it.n);
  autoSave();
}

function tryUpgrade(i) {
  var it = inv[i];
  if (!it || !['weapon', 'armor', 'helmet', 'gloves', 'boots', 'acc'].includes(it.t)) return;
  var si = inv.findIndex(function(s) { return s && s.t === 'scroll'; });
  if (si < 0) { addLog('Need Blessed Scroll!'); return; }

  var rates = [1, 0.95, 0.85, 0.7, 0.55, 0.35, 0.2, 0.08];
  var lv = it.upg || 0;
  var rate = rates[Math.min(lv, rates.length - 1)];
  inv[si] = null;

  if (Math.random() < rate) {
    it.upg = (it.upg || 0) + 1;
    addLog(it.n + ' -> +' + it.upg + '!');
  } else if (lv >= 4 && Math.random() < 0.5) {
    inv[i] = null;
    addLog(it.n + ' DESTROYED!');
  } else {
    it.upg = Math.max(0, (it.upg || 0) - 1);
    addLog(it.n + ' downgraded...');
  }
  recalc();
  autoSave();
}
