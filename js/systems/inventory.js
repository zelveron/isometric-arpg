// ========================================
// INVENTORY SYSTEM
// updInv:     renders the 24-slot inventory grid + 6 equip slots
//             each slot shows a tooltip on hover (desktop) or click (mobile)
// addInv:     adds an item to first empty inventory slot
// eqItem:     equips an item from inventory (checks class + stat reqs)
// tryUpgrade: upgrades equipment using Blessed Scrolls
// showTooltip / hideTooltip: display item details in a floating popup
// ========================================

// â”€â”€ Tooltip element (created once, reused) â”€â”€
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
  if (it.reqLv) {
    var lvMet = P.lv >= it.reqLv;
    html += '<div style="color:' + (lvMet ? '#8f8' : '#f88') + ';margin-bottom:2px">' +
            'Requires: Lv.' + it.reqLv + ' (you are Lv.' + P.lv + ')' + (lvMet ? ' ✓' : ' ✗') + '</div>';
  }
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
  var typeNames = { weapon: '⚔️ Weapon', helmet: '⛑️ Helmet', gauntlet: '🤖 Gauntlet', pauldron: '🦺 Pauldron',
                    boots: '👢 Boots', gloves: '🧤 Gloves', shield: '🛡️ Shield', ring: '💍 Ring',
                    earring: '💎 Earring', pendant: '📿 Pendant', belt: '⛓️ Belt', speed_potion: '⚡ Speed Potion' };
  html += '<div style="color:#888;font-size:9px;margin-top:2px">' + (typeNames[it.t] || it.t) + '</div>';

  if (it.desc) {
    html += '<div style="color:#9cf;margin-top:2px;font-size:10px">' + it.desc + '</div>';
  }

  // ── Set membership indicator ──
  var setInfo = typeof findSetForItem === 'function' ? findSetForItem(it.id) : null;
  if (setInfo) {
    var equippedCount = 0;
    for (var k3 in equip) { if (equip[k3] && setInfo.set.items.indexOf(equip[k3].id) >= 0) equippedCount++; }
    var setActive = equippedCount >= setInfo.set.minPieces;
    html += '<div style="color:' + (setActive ? '#8f8' : '#aaa') + ';margin-top:3px;font-size:10px">' +
            setInfo.set.icon + ' ' + setInfo.set.name + ' (' + equippedCount + '/' + setInfo.set.minPieces + ')' +
            (setActive ? ' ✓ bonus active' : '') + '</div>';
  }

  // ── On-hit proc affix ──
  if (it.proc && typeof PROCS !== 'undefined' && PROCS[it.proc]) {
    var pr2 = PROCS[it.proc];
    html += '<div style="color:#ffaa44;margin-top:3px;font-size:10px;line-height:1.3;border-top:1px solid #443;padding-top:3px">' +
            pr2.icon + ' <b>' + pr2.n + '</b>: ' + pr2.desc + '</div>';
  }

  // ── +7 elemental burn preview (weapons) ──
  if (it.t === 'weapon' && typeof itemEnchant === 'function' && typeof ENCHANTS !== 'undefined') {
    var encK = itemEnchant(it);
    if (encK && ENCHANTS[encK]) {
      html += '<div style="color:#ffaa44;margin-top:2px;font-size:9px">' +
              ENCHANTS[encK].icon + ' Burns with ' + ENCHANTS[encK].n + ' at +7 and above</div>';
    }
  }

  // ── Comparison vs currently equipped item ──
  var slotMap = { weapon:'weapon1', shield:'weapon2', helmet:'helmet', gauntlet:'gauntlet', pauldron:'pauldron',
                  boots:'boots', gloves:'gloves', ring:'ring1', earring:'earring1', pendant:'pendant', belt:'belt', armor:'gauntlet' };
  var compSlot = slotMap[it.t];
  if (compSlot && equip[compSlot]) {
    var eq = equip[compSlot];
    var cmp = getItemStats(it);
    var cmpStats = getItemStats(eq);
    if (cmp !== 'No stats' && cmpStats !== 'No stats') {
      var itStats = parseStats(it);
      var eqStats = parseStats(eq);
      html += '<div style="border-top:1px solid #444;margin-top:4px;padding-top:4px;font-size:9px">';
      html += '<div style="color:#888;margin-bottom:2px">Equipped: ' + eq.icon + ' ' + eq.n + '</div>';
      var keys = ['ATK','DEF','HP','Mana','SPD'];
      for (var ck = 0; ck < keys.length; ck++) {
        var k2 = keys[ck];
        var a = itStats[k2] || 0, b = eqStats[k2] || 0;
        if (a !== 0 || b !== 0) {
          var diff = a - b;
          var clr = diff > 0 ? '#8f8' : (diff < 0 ? '#f88' : '#888');
          html += '<div style="color:' + clr + '">' + k2 + ': ' + a + ' vs ' + b + (diff !== 0 ? ' (' + (diff > 0 ? '+' : '') + diff + ')' : '') + '</div>';
        }
      }
      html += '</div>';
    }
  }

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

// â”€â”€ Refresh all stats / UI after gear change â”€â”€
function refreshStats() {
  recalc(); applyGearVisuals(P.go, equip, PCLS.color); updInv(); updateHUD();
  if ($('char-popup').style.display === 'block') updateCharTab();
  autoSave();
}
var _selectedInvIdx = -1;

function updInv() {
  if (!invGrid) return;
  document.getElementById('inv-gold').textContent = '💰 ' + gold + 'g';
  invGrid.innerHTML = '';

  for (var i = 0; i < 24; i++) {
    var s = document.createElement('div');
    s.className = 'inv-slot';
    if (i === _selectedInvIdx) s.style.outline = '2px solid #f0c040';
    var it = inv[i];
    if (it) {
      s.style.borderColor = '#' + (itemColor(it) || 0x999999).toString(16).padStart(6, '0');
      s.style.color = s.style.borderColor;
      s.style.background = 'rgba(0,0,0,0.3)';
      s.textContent = it.icon;
      if ((it.qty || 0) > 1) s.textContent += '\n' + it.qty;
      if ((it.upg || 0) > 0) s.textContent += '\n+' + it.upg;
      if (it.locked) s.textContent += '\n🔒';

      s.addEventListener('mouseenter', (function(item) {
        return function(e) { showTooltip(item, e.clientX, e.clientY); };
      })(it));
      s.addEventListener('mousemove', (function(item) {
        return function(e) { showTooltip(item, e.clientX, e.clientY); };
      })(it));
      s.addEventListener('mouseleave', function() { hideTooltip(); });
    }
    s.onclick = (function(idx) {
      return function(e) { e.stopPropagation(); selectInvItem(idx); hideTooltip(); };
    })(i);
    invGrid.appendChild(s);
  }

  // â”€â”€ Paper-doll slots â”€â”€
  var pdSlots = document.querySelectorAll('.pd-slot');
  var eqpKeys = [];
  for (var j = 0; j < pdSlots.length; j++) {
    eqpKeys.push(pdSlots[j].dataset.slot);
  }
  var slotNames = {
    helmet:'⛑️', gauntlet:'🤖', pauldron:'🦺', boots:'👢', gloves:'🧤',
    weapon1:'⚔️', weapon2:'🛡️', ring1:'💍', ring2:'💍', earring1:'💎', earring2:'💎', pendant:'📿', belt:'⛓️'
  };

  for (var k = 0; k < pdSlots.length; k++) {
    var el = pdSlots[k], key = eqpKeys[k];
    if (equip[key]) {
      var eit = equip[key];
      el.textContent = eit.icon;
      el.className = 'pd-slot filled';
      var c = '#' + (itemColor(eit) || 0x999999).toString(16).padStart(6, '0');
      el.style.color = c; el.style.borderColor = c;
      el.addEventListener('mouseenter', (function(item) {
        return function(e) { showTooltip(item, e.clientX, e.clientY); };
      })(eit));
      el.addEventListener('mousemove', (function(item) {
        return function(e) { showTooltip(item, e.clientX, e.clientY); };
      })(eit));
      el.addEventListener('mouseleave', function() { hideTooltip(); });
    } else {
      el.textContent = slotNames[key] || '?';
      el.className = 'pd-slot';
      el.style.color = '#666'; el.style.borderColor = '#444';
      el.onmouseenter = null; el.onmousemove = null; el.onmouseleave = null;
    }
    el.onclick = (function(slotKey) {
      return function(e) { e.stopPropagation(); clickPaperDoll(slotKey); hideTooltip(); };
    })(key);
  }
}

// â”€â”€ Select inventory item (click to equip) â”€â”€
function selectInvItem(idx) {
  var it = inv[idx];
  if (!it) return;
  // Consumable speed potion: use with one click
  if (it.t === 'speed_potion') { useSpeedPotionFromInv(idx); return; }
  // If already selected, deselect
  if (_selectedInvIdx === idx) { _selectedInvIdx = -1; updInv(); return; }
  // If another item was selected, swap
  if (_selectedInvIdx >= 0) {
    var tmp = inv[idx]; inv[idx] = inv[_selectedInvIdx]; inv[_selectedInvIdx] = tmp;
    _selectedInvIdx = -1; updInv(); autoSave(); return;
  }
  // Try to auto-equip directly
  if (autoEquip(idx)) return;
  // Can't auto-equip — select it for manual placement
  _selectedInvIdx = idx; updInv();
}

// ── Use a speed potion directly from the inventory (one click) ──
function useSpeedPotionFromInv(idx) {
  var it = inv[idx];
  if (!it || it.t !== 'speed_potion') return;
  var now = performance.now() / 1000;
  if (now < _potionCD) return; // cooldown active
  _potionCD = now + 2; // 2s cooldown
  P.buffs = P.buffs || [];
  P.buffs = P.buffs.filter(function(b) { return b.name !== 'Swiftness'; });
  P.buffs.push({ name: 'Swiftness', icon: '⚡', stat: 'spd', val: 5, dur: 3600, timer: 3600, clr: 0x44aaff });
  recalc();
  addLog('⚡ Speed Potion: +5 SPD for 60 minutes!');
  // Consume one charge
  if ((it.qty || 1) > 1) { it.qty--; } else { inv[idx] = null; }
  _selectedInvIdx = -1;
  updInv();
  updateHUD();
  autoSave();
}

// â”€â”€ Auto-equip: find the right slot and equip immediately â”€â”€
function autoEquip(idx) {
  var it = inv[idx];
  if (!it) return false;
  // Check requirements
  if (it.cls !== 'all' && it.cls !== window.selectedClass) { addLog('Wrong class! Needs ' + it.cls); return false; }
  if (it.reqLv && P.lv < it.reqLv) { addLog('Need Lv.' + it.reqLv); return false; }
  if (it.reqStat && P[it.reqStat] < it.reqVal) { addLog('Need ' + it.reqVal + ' ' + it.reqStat.toUpperCase()); return false; }

  var slot = findBestSlot(it);
  if (!slot) return false;

  var old = equip[slot];
  equip[slot] = { ...it };
  inv[idx] = old;
  refreshStats();
  addLog('Equipped ' + it.n);
  return true;
}

// â”€â”€ Find the best empty slot for an item â”€â”€
function findBestSlot(it) {
  var t = it.t;
  // Map legacy types to new slots
  var slotMap = {
    'helmet': 'helmet', 'gauntlet': 'gauntlet', 'pauldron': 'pauldron',
    'boots': 'boots', 'gloves': 'gloves', 'shield': 'weapon2',
    'pendant': 'pendant', 'belt': 'belt', 'earring': 'earring1',
    'ring': 'ring1', 'acc': 'ring1', 'armor': 'gauntlet'
  };
  // Weapon: respect class weapon slots
  if (t === 'weapon') {
    var wSlots = (PCLS && PCLS.weaponSlots) ? PCLS.weaponSlots : ['weapon1'];
    // 2H classes: only weapon1
    if (wSlots.length === 1 && wSlots[0] === 'weapon1') return 'weapon1';
    // Dual-wield (assassin): weapon1 first, weapon2 second
    if (!equip.weapon1) return 'weapon1';
    if (!equip.weapon2) return 'weapon2';
    return 'weapon1';
  }
  // Shield: only classes with shield slot (priest)
  if (t === 'shield') {
    var wSlots2 = (PCLS && PCLS.weaponSlots) ? PCLS.weaponSlots : [];
    if (wSlots2.indexOf('shield') >= 0) return 'weapon2';
    return null; // other classes cannot equip shields
  }
  // Earring: earring1 first, then earring2
  if (t === 'earring') {
    if (!equip.earring1) return 'earring1';
    if (!equip.earring2) return 'earring2';
    return 'earring1';
  }
  // Ring/acc: ring1 first, then ring2
  if (t === 'ring' || t === 'acc') {
    if (!equip.ring1) return 'ring1';
    if (!equip.ring2) return 'ring2';
    return 'ring1';
  }
  return slotMap[t] || null;
}

// â”€â”€ Click paper-doll slot â”€â”€
function clickPaperDoll(slot) {
  // If we have a selected inventory item, try to equip it here
  if (_selectedInvIdx >= 0 && inv[_selectedInvIdx]) {
    var it = inv[_selectedInvIdx];
    if (it.cls !== 'all' && it.cls !== window.selectedClass) { addLog('Wrong class!'); return; }
    if (it.reqLv && P.lv < it.reqLv) { addLog('Need Lv.' + it.reqLv); return; }
    // Enforce weapon slot restrictions
    var foundSlot = findBestSlot(it);
    if (!foundSlot || foundSlot !== slot) {
      if (slot === 'weapon2' && it.t === 'weapon') {
        var wSlots = (PCLS && PCLS.weaponSlots) ? PCLS.weaponSlots : ['weapon1'];
        if (wSlots.length === 1 && wSlots[0] === 'weapon1') { addLog('Two-handed only!'); return; }
      }
      if (slot === 'weapon2' && it.t === 'shield') { addLog('Cannot equip shield!'); return; }
    }
    var old = equip[slot];
    equip[slot] = { ...inv[_selectedInvIdx] };
    inv[_selectedInvIdx] = old;
    _selectedInvIdx = -1;
  refreshStats();
    addLog('Equipped ' + equip[slot].n);
    return;
  }
  // No selected item — unequip to inventory
  if (equip[slot]) {
    var u = equip[slot]; equip[slot] = null;
    var emptyIdx = inv.indexOf(null);
    if (emptyIdx >= 0) inv[emptyIdx] = u;
    else addLog('Inventory full!');
    refreshStats();
    addLog('Unequipped ' + u.n);
  }
}

function addInv(it) {
  var onCollect = function() { if (typeof questCollect === 'function') questCollect(it); };
  if (it.t === 'hp_potion')  { hpPotions++; if ((it.heal || 0) > _hpPotHeal) _hpPotHeal = it.heal || 0; if ((it.healPct || 0) > _hpPotHealPct) _hpPotHealPct = it.healPct || 0; trackBestPotion(); updateHUD(); onCollect(); return true; }
  if (it.t === 'mp_potion')  { mpPotions++; if ((it.mana || 0) > _mpPotMana) _mpPotMana = it.mana || 0; if ((it.manaPct || 0) > _mpPotManaPct) _mpPotManaPct = it.manaPct || 0; trackBestPotion(); updateHUD(); onCollect(); return true; }
  if (it.t === 'scroll' || it.t === 'speed_potion') {
    for (var i = 0; i < 24; i++) {
      if (inv[i] && inv[i].id === it.id) { inv[i].qty = (inv[i].qty || 1) + 1; updInv(); onCollect(); return true; }
    }
  }
  var idx = inv.indexOf(null);
  if (idx >= 0) { inv[idx] = ensureUid({ ...it, qty: 1, upg: it.upg || 0 }); updInv(); onCollect(); return true; }
  return false;
}

// (Removed unused eqItem/tryUpgrade — equipping is handled by autoEquip/clickPaperDoll,
//  and upgrading by the doUpgrade popup flow.)

// â”€â”€ Upgrade UI â”€â”€
var _upgItem = null;
var _upgItemIdx = -1;
var _upgScrollIdx = -1;

function openUpgrade() {
  _upgItem = null; _upgItemIdx = -1; _upgScrollIdx = -1;
  document.getElementById('upg-item-slot').className = 'upg-slot';
  document.getElementById('upg-item-slot').innerHTML = 'Item';
  document.getElementById('upg-scroll-slot').className = 'upg-slot';
  document.getElementById('upg-scroll-slot').innerHTML = 'Scroll';
  document.getElementById('upg-result').textContent = '';
  document.getElementById('upgrade-btn').style.display = 'none';
  document.getElementById('upgrade-popup').style.display = 'block';
}

function closeUpgrade() {
  if (_upgItem && _upgItemIdx >= 0) { inv[_upgItemIdx] = _upgItem; _upgItem = null; }
  if (_upgScrollIdx >= 0) {
    // Return the consumed scroll
    var scroll = { id:28, n:'Blessed Scroll', t:'scroll', cls:'all', icon:'📜', tier:'c', qty:1 };
    if (inv[_upgScrollIdx] && inv[_upgScrollIdx].t === 'scroll') {
      inv[_upgScrollIdx].qty = (inv[_upgScrollIdx].qty || 1) + 1;
    } else {
      var emptyIdx = inv.indexOf(null);
      if (emptyIdx >= 0) inv[emptyIdx] = scroll;
    }
  }
  _upgItem = null; _upgItemIdx = -1; _upgScrollIdx = -1;
  document.getElementById('upgrade-popup').style.display = 'none';
  updInv();
}

function pickUpgItem() {
  // Show list of all upgradable items
  var gearTypes = ['weapon','shield','helmet','gauntlet','pauldron','boots','gloves','ring','earring','pendant','belt','acc','armor'];
  var upgradable = [];
  for (var i = 0; i < 24; i++) {
    if (inv[i] && gearTypes.includes(inv[i].t)) {
      upgradable.push({ idx: i, it: inv[i] });
    }
  }
  if (upgradable.length === 0) { addLog('No upgradable item in inventory!'); return; }

  // Build a simple picker inside the upgrade popup
  var result = document.getElementById('upg-result');
  result.innerHTML = '<div style="font-size:10px;margin-bottom:4px">Pick item to upgrade:</div>';
  for (var ui = 0; ui < upgradable.length; ui++) {
    (function(u) {
      var b = document.createElement('button');
      b.textContent = u.it.icon + ' ' + u.it.n + ' (+' + (u.it.upg||0) + ')';
      b.style.cssText = 'display:block;width:100%;margin:2px 0;padding:6px;background:rgba(255,255,255,0.08);border:1px solid #555;border-radius:6px;color:#fff;font-size:11px;cursor:pointer;text-align:left';
      var clr = '#' + itemColor(u.it).toString(16).padStart(6,'0');
      b.style.borderColor = clr; b.style.color = clr;
      b.addEventListener('click', function() {
        selectUpgItem(u.idx, u.it);
      });
      result.appendChild(b);
    })(upgradable[ui]);
  }
  var cancel = document.createElement('button');
  cancel.textContent = 'Cancel';
  cancel.style.cssText = 'margin-top:6px;padding:4px 12px;background:rgba(200,50,50,0.3);color:#f88;border:1px solid #c0392b;border-radius:4px;cursor:pointer;font-size:10px';
  cancel.addEventListener('click', function() { result.textContent = ''; });
  result.appendChild(cancel);
}

function selectUpgItem(idx, it) {
  if (_upgItem) { inv[_upgItemIdx] = _upgItem; }
  _upgItem = it; _upgItemIdx = idx;
  inv[idx] = null;
  var slot = document.getElementById('upg-item-slot');
  slot.className = 'upg-slot filled';
  slot.innerHTML = it.icon + '<br>' + (it.upg||0);
  var clr = '#' + itemColor(it).toString(16).padStart(6,'0');
  slot.style.color = clr; slot.style.borderColor = clr;
  document.getElementById('upg-result').textContent = '';
  checkUpgReady();
  updInv();
}

function pickUpgScroll() {
  // Return the previously-selected scroll before picking a new one
  if (_upgScrollIdx >= 0) {
    if (inv[_upgScrollIdx] && inv[_upgScrollIdx].t === 'scroll') {
      inv[_upgScrollIdx].qty = (inv[_upgScrollIdx].qty || 1) + 1;
    } else {
      inv[_upgScrollIdx] = { id:28, n:'Blessed Scroll', t:'scroll', cls:'all', icon:'📜', tier:'c', qty:1 };
    }
    _upgScrollIdx = -1;
  }
  var si = -1;
  for (var i = 0; i < 24; i++) {
    if (inv[i] && inv[i].t === 'scroll') { si = i; break; }
  }
  if (si < 0) { addLog('No Blessed Scroll in inventory!'); return; }
  _upgScrollIdx = si;
  // Consume one scroll from the stack
  if ((inv[si].qty || 1) > 1) {
    inv[si].qty--;
  } else {
    inv[si] = null;
  }
  // Show remaining scroll count in the anvil
  var remaining = 0;
  for (var r = 0; r < 24; r++) {
    if (inv[r] && inv[r].t === 'scroll') remaining += (inv[r].qty || 1);
  }
  var slot = document.getElementById('upg-scroll-slot');
  slot.className = 'upg-slot filled';
  slot.innerHTML = '📜<br>' + remaining;
  slot.style.color = '#ccc';
  slot.style.borderColor = '#ccc';
  checkUpgReady();
  updInv();
}

function checkUpgReady() {
  document.getElementById('upgrade-btn').style.display =
    (_upgItem && _upgScrollIdx >= 0) ? 'block' : 'none';
}

function doUpgrade() {
  if (!_upgItem || _upgScrollIdx < 0) return;
  var it = _upgItem;

  var rates = [1, 0.95, 0.85, 0.7, 0.55, 0.35, 0.2, 0.08];
  var lv = it.upg || 0;
  var rate = rates[Math.min(lv, rates.length - 1)];
  var result = document.getElementById('upg-result');
  var slot = document.getElementById('upg-item-slot');
  // Scroll already consumed in pickUpgScroll

  // ── Compute outcome and apply it immediately ──
  var outcome;
  if (Math.random() < rate) {
    it.upg = (it.upg || 0) + 1;
    outcome = 'success';
  } else if (lv >= 4 && Math.random() < 0.5) {
    inv[_upgItemIdx] = null;
    outcome = 'destroy';
  } else {
    it.upg = Math.max(0, (it.upg || 0) - 1);
    outcome = 'downgrade';
  }

  // ── Item stays in the slot on success/downgrade so you can keep upgrading ──
  if (outcome === 'destroy') {
    _upgItem = null;
    _upgItemIdx = -1;
  }

  // Scroll is consumed — clear the scroll slot (button reappears when a new scroll is added)
  _upgScrollIdx = -1;
  document.getElementById('upg-scroll-slot').className = 'upg-slot';
  document.getElementById('upg-scroll-slot').innerHTML = 'Scroll';
  document.getElementById('upgrade-btn').style.display = 'none';

  // ── Closing animation: white light swallows the item ──
  result.innerHTML = '<span style="color:#fff;font-weight:bold">⚒️ Upgrading...</span>';
  var flash = document.createElement('div');
  flash.className = 'upg-flash';
  flash.style.background = 'radial-gradient(circle, #ffffff 0%, rgba(255,255,255,0.7) 55%, transparent 100%)';
  flash.style.animation = 'upgClose 0.45s ease-out forwards';
  slot.appendChild(flash);
  slot.style.animation = 'upgShake 0.35s';
  setTimeout(function() { slot.style.animation = ''; }, 400);
  if (typeof addShake === 'function') addShake(0.12);

  // ── Reveal: flash the outcome color, then show the result ──
  setTimeout(function() {
    var color, text, slotHTML;
    if (outcome === 'success') {
      color = '#ffcc00'; text = '✅ SUCCESS! ' + it.n + ' → +' + it.upg;
      slotHTML = it.icon + '<br>' + it.upg;
      flash.style.background = 'radial-gradient(circle, #fffbe0 0%, rgba(255,204,0,0.85) 50%, transparent 100%)';
    } else if (outcome === 'destroy') {
      color = '#ff4444'; text = '💥 ' + it.n + ' DESTROYED!';
      slotHTML = '💔';
      flash.style.background = 'radial-gradient(circle, #ffdddd 0%, rgba(255,60,60,0.9) 50%, transparent 100%)';
    } else {
      color = '#ff8844'; text = '⬇ ' + it.n + ' downgraded to +' + it.upg;
      slotHTML = it.icon + '<br>' + it.upg;
      flash.style.background = 'radial-gradient(circle, #ffe8d0 0%, rgba(255,136,68,0.85) 50%, transparent 100%)';
    }
    result.innerHTML = '<span style="color:' + color + ';font-weight:bold;font-size:14px;text-shadow:0 0 8px ' + color + '">' + text + '</span>';
    slot.className = (outcome === 'destroy') ? 'upg-slot' : 'upg-slot filled';
    slot.innerHTML = slotHTML;
    if (outcome !== 'destroy') {
      var clr = '#' + itemColor(it).toString(16).padStart(6, '0');
      slot.style.color = clr; slot.style.borderColor = clr;
    }
    slot.style.animation = 'upgShake 0.3s';
    flash.style.animation = 'upgReveal 0.6s ease-out forwards';
    setTimeout(function() {
      if (flash.parentNode) flash.parentNode.removeChild(flash);
      slot.style.animation = '';
    }, 650);
    if (outcome === 'success' && typeof addShake === 'function') addShake(0.22);
    else if (outcome === 'destroy' && typeof addShake === 'function') addShake(0.35);
  }, 500);

  recalc();
  updInv();
  autoSave();
}

// â”€â”€ Inventory: sell junk + sort â”€â”€
function sellJunk() {
  var gearTypes = ['weapon','shield','helmet','gauntlet','pauldron','boots','gloves','ring','earring','pendant','belt','acc','armor'];
  var total = 0, sold = 0;
  for (var i = 0; i < 24; i++) {
    var it = inv[i];
    if (!it || it.locked || !gearTypes.includes(it.t)) continue;
    if (it.tier !== 'c' && it.tier !== 'r') continue;
    var tc = TIERS[it.tier] || TIERS.c;
    total += Math.floor((it.cost || 50) * (tc.costMul || 1) * 0.4);
    inv[i] = null;
    sold++;
  }
  if (sold > 0) {
    gold += total;
    addLog('🗑️ Sold ' + sold + ' junk (Common+Rare) for ' + total + 'g');
  } else {
    addLog('No junk (Common/Rare) to sell.');
  }
  if (_selectedInvIdx >= 0) _selectedInvIdx = -1;
  updInv(); autoSave();
}

function sortInventory() {
  var tierRank = { u: 5, e: 4, l: 3, r: 2, c: 1 };
  var items = [];
  for (var i = 0; i < 24; i++) { if (inv[i]) items.push(inv[i]); }
  items.sort(function(a, b) {
    var ra = tierRank[a.tier] || 0, rb = tierRank[b.tier] || 0;
    if (ra !== rb) return rb - ra;
    var ta = a.t || '', tb = b.t || '';
    if (ta !== tb) return ta < tb ? -1 : 1;
    return String(a.n).localeCompare(String(b.n));
  });
  for (var j = 0; j < 24; j++) inv[j] = j < items.length ? items[j] : null;
  if (_selectedInvIdx >= 0) _selectedInvIdx = -1;
  updInv();
  addLog('↕️ Inventory sorted');
}

function sortStash() {
  var tierRank = { u: 5, e: 4, l: 3, r: 2, c: 1 };
  var items = [];
  for (var i = 0; i < 28; i++) { if (stash[i]) items.push(stash[i]); }
  items.sort(function(a, b) {
    var ra = tierRank[a.tier] || 0, rb = tierRank[b.tier] || 0;
    if (ra !== rb) return rb - ra;
    var ta = a.t || '', tb = b.t || '';
    if (ta !== tb) return ta < tb ? -1 : 1;
    return String(a.n).localeCompare(String(b.n));
  });
  for (var j = 0; j < 28; j++) stash[j] = j < items.length ? items[j] : null;
  updateStash();
  addLog('↕️ Stash sorted');
}

// ── Gear loadouts: save/restore equipped sets by item identity (no duplication) ──
function saveLoadout(i) {
  if (i < 0 || i > 2) return;
  var lo = {};
  for (var k in equip) lo[k] = (equip[k] && equip[k]._uid) ? equip[k]._uid : null;
  loadouts[i] = lo;
  addLog('💾 Loadout ' + (i + 1) + ' saved');
  autoSave();
}

function loadLoadout(i) {
  if (i < 0 || i > 2 || !loadouts || !loadouts[i]) { addLog('Loadout ' + (i + 1) + ' is empty!'); return; }
  var lo = loadouts[i];

  // Map every item we currently own (equipped + inventory) by its unique id
  var owned = {};
  for (var k in equip) { if (equip[k] && equip[k]._uid) owned[equip[k]._uid] = { src: 'equip', key: k }; }
  for (var idx = 0; idx < 24; idx++) { if (inv[idx] && inv[idx]._uid) owned[inv[idx]._uid] = { src: 'inv', key: idx }; }

  // Validate that every item in the loadout is still owned
  var plan = {}, missing = [];
  for (var k in lo) {
    var uid = lo[k];
    if (!uid) continue;
    if (owned[uid]) plan[k] = owned[uid];
    else missing.push(k);
  }
  if (missing.length > 0) {
    addLog('⚠️ Cannot load Loadout ' + (i + 1) + ' — missing: ' + missing.join(', '));
    return;
  }

  // Capacity check so no item is ever lost
  var displaced = 0, freed = 0;
  for (var pk in plan) {
    if (plan[pk].src === 'inv') freed++;
    if (equip[pk]) displaced++;
  }
  var emptyInv = 0;
  for (var idx = 0; idx < 24; idx++) if (!inv[idx]) emptyInv++;
  if (displaced - freed > emptyInv) { addLog('⚠️ Inventory full — cannot swap to Loadout ' + (i + 1) + '.'); return; }

  // Move the real items out of their current homes (no clones, no duplicates)
  var toEquip = {};
  for (var k2 in plan) {
    var loc = plan[k2];
    toEquip[k2] = loc.src === 'equip' ? equip[loc.key] : inv[loc.key];
    if (loc.src === 'equip') equip[loc.key] = null; else inv[loc.key] = null;
  }
  // Collect items currently in the target slots (they get returned to inventory)
  var displacedItems = [];
  for (var k3 in toEquip) {
    if (equip[k3]) displacedItems.push(equip[k3]);
  }
  // Apply the loadout
  for (var k4 in toEquip) equip[k4] = toEquip[k4];
  // Put displaced items back into inventory
  for (var d = 0; d < displacedItems.length; d++) {
    var eIdx = inv.indexOf(null);
    if (eIdx >= 0) inv[eIdx] = displacedItems[d];
  }

  refreshStats();
  addLog('📂 Loadout ' + (i + 1) + ' equipped');
}

// ── Lock/unlock the selected inventory item (protects it from sell-junk) ──
function toggleLockSelected() {
  if (_selectedInvIdx < 0 || !inv[_selectedInvIdx]) { addLog('Select an item first.'); return; }
  inv[_selectedInvIdx].locked = !inv[_selectedInvIdx].locked;
  addLog(inv[_selectedInvIdx].locked ? '🔒 Item locked' : '🔓 Item unlocked');
  updInv(); autoSave();
}

// â”€â”€ Sell menu at Merchant â”€â”€
function openSellMenu() {
  var npcWin = $('npc-window'), actions = $('npc-actions');
  actions.innerHTML = '<div style="color:#f0c040;font-size:11px;margin-bottom:6px">💍° Click an item to sell it</div>';
  var sellable = [];
  var gearTypes = ['weapon','shield','helmet','gauntlet','pauldron','boots','gloves','ring','earring','pendant','belt','acc','armor'];
  for (var i = 0; i < 24; i++) {
    if (inv[i] && !inv[i].locked && gearTypes.includes(inv[i].t)) {
      sellable.push(i);
    }
  }
  if (sellable.length === 0) {
    actions.innerHTML += '<div style="color:#888;font-size:10px">No equipment to sell!</div>';
  }
  // Sell-all-junk button (common items only)
  var junkBtn = document.createElement('button');
  junkBtn.textContent = '🗑️ Sell all Common items';
  junkBtn.style.cssText = 'display:block;width:100%;margin:4px 0 8px;padding:8px;background:rgba(200,150,50,0.3);border:1px solid #c08020;border-radius:6px;color:#f0c040;font-size:11px;cursor:pointer;text-align:center';
  junkBtn.addEventListener('click', function() {
    var total = 0, sold = 0;
    for (var i = 0; i < 24; i++) {
      var it = inv[i];
      if (!it || it.locked || !gearTypes.includes(it.t)) continue;
      if (it.tier === 'c') {
        var tc = TIERS[it.tier] || TIERS.c;
        total += Math.floor((it.cost || 50) * tc.costMul * 0.4);
        inv[i] = null;
        sold++;
      }
    }
    if (sold > 0) {
      gold += total;
      addLog('Sold ' + sold + ' common items for ' + total + 'g');
      updInv(); autoSave(); openSellMenu();
    } else {
      addLog('No common items to sell.');
    }
  });
  actions.appendChild(junkBtn);
  // Sell-all-rare button (blue items)
  var rareBtn = document.createElement('button');
  rareBtn.textContent = '🗑️ Sell all Rare items';
  rareBtn.style.cssText = 'display:block;width:100%;margin:4px 0 8px;padding:8px;background:rgba(80,140,220,0.25);border:1px solid #4488ff;border-radius:6px;color:#aaccff;font-size:11px;cursor:pointer;text-align:center';
  rareBtn.addEventListener('click', function() {
    var total = 0, sold = 0;
    for (var i = 0; i < 24; i++) {
      var it = inv[i];
      if (!it || it.locked || !gearTypes.includes(it.t)) continue;
      if (it.tier === 'r') {
        var tc = TIERS[it.tier] || TIERS.r;
        total += Math.floor((it.cost || 50) * tc.costMul * 0.4);
        inv[i] = null;
        sold++;
      }
    }
    if (sold > 0) {
      gold += total;
      addLog('Sold ' + sold + ' rare items for ' + total + 'g');
      updInv(); autoSave(); openSellMenu();
    } else {
      addLog('No rare items to sell.');
    }
  });
  actions.appendChild(rareBtn);
  for (var si = 0; si < sellable.length; si++) {
    (function(idx) {
      var it = inv[idx];
      var tc = TIERS[it.tier] || TIERS.c;
      var price = Math.floor((it.cost || 50) * tc.costMul * 0.4);
      var b = document.createElement('button');
      b.textContent = it.icon + ' ' + it.n + ' (+' + (it.upg||0) + ') — ' + price + 'g';
      b.style.cssText = 'display:block;width:100%;margin:2px 0;padding:8px;background:rgba(255,255,255,0.08);border:1px solid #555;border-radius:6px;color:#fff;font-size:11px;cursor:pointer;text-align:left';
      b.addEventListener('click', function() {
        gold += price;
        inv[idx] = null;
        addLog('Sold ' + it.n + ' for ' + price + 'g');
        updInv();
        autoSave();
        openSellMenu(); // refresh
      });
      actions.appendChild(b);
    })(sellable[si]);
  }
  // Close button
  var cb = document.createElement('button');
  cb.textContent = 'Done';
  cb.style.cssText = 'margin-top:8px;padding:8px;width:100%;background:rgba(200,50,50,0.4);color:#fff;border:1px solid #c0392b;border-radius:8px;cursor:pointer;font-size:12px';
  cb.addEventListener('click', function() { npcWin.style.display = 'none'; });
  actions.appendChild(cb);
}
function openStash() {
  var sp = document.getElementById('stash-popup');
  if (!sp) return;
  sp.style.display = 'block';
  updateStash();
}

function closeStash() {
  document.getElementById('stash-popup').style.display = 'none';
}

function updateStash() {
  var sg = document.getElementById('stash-grid');
  if (sg) {
    sg.innerHTML = '';
    for (var i = 0; i < stash.length; i++) {
      var s = document.createElement('div');
      s.className = 'inv-slot';
      var it = stash[i];
      if (it) {
        s.style.borderColor = '#' + (itemColor(it) || 0x999999).toString(16).padStart(6, '0');
        s.style.color = s.style.borderColor;
        s.style.background = 'rgba(0,0,0,0.3)';
        s.textContent = it.icon;
        if ((it.qty || 0) > 1) s.textContent += '\n' + it.qty;
        if ((it.upg || 0) > 0) s.textContent += '\n+' + it.upg;
        s.addEventListener('mouseenter', (function(item) {
          return function(e) { showTooltip(item, e.clientX, e.clientY); };
        })(it));
        s.addEventListener('mousemove', (function(item) {
          return function(e) { showTooltip(item, e.clientX, e.clientY); };
        })(it));
        s.addEventListener('mouseleave', function() { hideTooltip(); });
        s.onclick = (function(idx) {
          return function(e) {
            e.stopPropagation();
            // Move from stash back to inventory
            var si = inv.indexOf(null);
            if (si >= 0) { inv[si] = stash[idx]; stash[idx] = null; updateStash(); updInv(); hideTooltip(); autoSave(); }
            else addLog('Inventory full!');
          };
        })(i);
      }
      sg.appendChild(s);
    }
  }

  // Player inventory — click any item to store it in the stash
  var fg = document.getElementById('stash-from-grid');
  if (fg) {
    fg.innerHTML = '';
    for (var j = 0; j < inv.length; j++) {
      var cell = document.createElement('div');
      cell.className = 'inv-slot';
      var invItem = inv[j];
      if (invItem) {
        cell.style.borderColor = '#' + (itemColor(invItem) || 0x999999).toString(16).padStart(6, '0');
        cell.style.color = cell.style.borderColor;
        cell.style.background = 'rgba(0,0,0,0.3)';
        cell.textContent = invItem.icon;
        if ((invItem.qty || 0) > 1) cell.textContent += '\n' + invItem.qty;
        cell.title = invItem.n;
        cell.addEventListener('mouseenter', (function(item) {
          return function(e) { showTooltip(item, e.clientX, e.clientY); };
        })(invItem));
        cell.addEventListener('mousemove', (function(item) {
          return function(e) { showTooltip(item, e.clientX, e.clientY); };
        })(invItem));
        cell.addEventListener('mouseleave', function() { hideTooltip(); });
        cell.onclick = (function(idx) {
          return function(e) {
            e.stopPropagation();
            var it = inv[idx];
            if (!it) return;
            var si = stash.indexOf(null);
            if (si < 0) { addLog('Stash full!'); return; }
            stash[si] = it; inv[idx] = null;
            updateStash(); updInv(); hideTooltip(); autoSave();
            addLog('📦 Stored ' + it.n);
          };
        })(j);
      }
      fg.appendChild(cell);
    }
  }
}
