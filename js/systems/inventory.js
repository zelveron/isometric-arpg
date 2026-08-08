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
                    earring: '💎 Earring', pendant: '📿 Pendant', belt: '⛓️ Belt' };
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
      if ((it.upg || 0) > 0) s.textContent += '\n+' + it.upg;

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
  if (it.t === 'hp_potion')  { hpPotions++; if ((it.heal || 0) > _hpPotHeal) _hpPotHeal = it.heal || 0; trackBestPotion(); updateHUD(); return true; }
  if (it.t === 'mp_potion')  { mpPotions++; if ((it.mana || 0) > _mpPotMana) _mpPotMana = it.mana || 0; trackBestPotion(); updateHUD(); return true; }
  if (it.t === 'scroll') {
    for (var i = 0; i < 24; i++) {
      if (inv[i] && inv[i].id === it.id) { inv[i].qty = (inv[i].qty || 1) + 1; updInv(); return true; }
    }
  }
  var idx = inv.indexOf(null);
  if (idx >= 0) { inv[idx] = { ...it, qty: 1, upg: 0 }; updInv(); return true; }
  return false;
}

function eqItem(i) {
  var it = inv[i];
  if (!it || !['weapon', 'shield', 'armor', 'helmet', 'gloves', 'boots', 'acc'].includes(it.t)) return;
  if (it.cls !== 'all' && it.cls !== window.selectedClass) {
    addLog('Wrong class! Needs ' + it.cls); return;
  }
  if (it.reqLv && P.lv < it.reqLv) { addLog('Need Lv.' + it.reqLv + ' (you are Lv.' + P.lv + ')'); return; }
  if (it.reqStat && P[it.reqStat] < it.reqVal) {
    addLog('Need ' + it.reqVal + ' ' + it.reqStat.toUpperCase() + ' (have ' + P[it.reqStat] + ')'); return;
  }
  // Rogue dual-wield: can equip a second weapon in shield slot
  var slot = it.t;
  if (window.selectedClass === 'assassin' && it.t === 'weapon' && equip.weapon && !equip.shield) {
    slot = 'shield'; // put second weapon in off-hand
    addLog('Dual-wielding!');
  }
  // Priest can equip shield
  if (window.selectedClass === 'priest' && it.t === 'shield') {
    slot = 'shield';
  }
  var old = equip[slot];
  equip[slot] = { ...it };
  inv[i] = old;
  recalc();
  applyGearVisuals(P.go, equip, PCLS.color);
  updInv();
  addLog('Equipped ' + it.n);
  autoSave();
}

function tryUpgrade(i) {
  var it = inv[i];
  if (!it || !['weapon', 'shield', 'armor', 'helmet', 'gloves', 'boots', 'acc'].includes(it.t)) return;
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
  if (_upgScrollIdx >= 0) { inv[_upgScrollIdx] = { id:24, n:'Blessed Scroll', t:'scroll', cls:'all', icon:'📜', tier:'c', upg:0 }; }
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
  if (_upgScrollIdx >= 0) { inv[_upgScrollIdx] = { id:24, n:'Blessed Scroll', t:'scroll', cls:'all', icon:'📜', tier:'c', upg:0 }; }
  var si = -1;
  for (var i = 0; i < 24; i++) {
    if (inv[i] && inv[i].t === 'scroll') { si = i; break; }
  }
  if (si < 0) { addLog('No Blessed Scroll in inventory!'); return; }
  _upgScrollIdx = si;
  inv[si] = null;
  var slot = document.getElementById('upg-scroll-slot');
  slot.className = 'upg-slot filled';
  slot.innerHTML = '📜<br>0';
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

  // Consume scroll
  inv[_upgScrollIdx] = null;

  if (Math.random() < rate) {
    it.upg = (it.upg || 0) + 1;
    result.innerHTML = '<span style="color:#8f8">✅ Success! ' + it.n + ' → +' + it.upg + '</span>';
    inv[_upgItemIdx] = it; // Return upgraded item
    var slot = document.getElementById('upg-item-slot');
    slot.innerHTML = it.icon + '<br>' + it.upg;
  } else if (lv >= 4 && Math.random() < 0.5) {
    inv[_upgItemIdx] = null; // Item destroyed
    result.innerHTML = '<span style="color:#f44">💥 ' + it.n + ' DESTROYED!</span>';
    document.getElementById('upg-item-slot').className = 'upg-slot';
    document.getElementById('upg-item-slot').innerHTML = 'Item';
  } else {
    it.upg = Math.max(0, (it.upg || 0) - 1);
    result.innerHTML = '<span style="color:#f88">⬇ ' + it.n + ' downgraded to +' + it.upg + '</span>';
    inv[_upgItemIdx] = it; // Return downgraded item
    var slot2 = document.getElementById('upg-item-slot');
    slot2.innerHTML = it.icon + '<br>' + it.upg;
  }

  _upgItem = null;
  _upgScrollIdx = -1;
  _upgItemIdx = -1;
  document.getElementById('upg-scroll-slot').className = 'upg-slot';
  document.getElementById('upg-scroll-slot').innerHTML = 'Scroll';
  document.getElementById('upgrade-btn').style.display = 'none';
  recalc();
  updInv();
  autoSave();
}

// â”€â”€ Sell menu at Merchant â”€â”€
function openSellMenu() {
  var npcWin = $('npc-window'), actions = $('npc-actions');
  actions.innerHTML = '<div style="color:#f0c040;font-size:11px;margin-bottom:6px">💍° Click an item to sell it</div>';
  var sellable = [];
  var gearTypes = ['weapon','shield','helmet','gauntlet','pauldron','boots','gloves','ring','earring','pendant','belt','acc','armor'];
  for (var i = 0; i < 24; i++) {
    if (inv[i] && gearTypes.includes(inv[i].t)) {
      sellable.push(i);
    }
  }
  if (sellable.length === 0) {
    actions.innerHTML += '<div style="color:#888;font-size:10px">No equipment to sell!</div>';
  }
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
  if (!sg) return;
  sg.innerHTML = '';
  for (var i = 0; i < 24; i++) {
    var s = document.createElement('div');
    s.className = 'inv-slot';
    var it = stash[i];
    if (it) {
      s.style.borderColor = '#' + (itemColor(it) || 0x999999).toString(16).padStart(6, '0');
      s.style.color = s.style.borderColor;
      s.style.background = 'rgba(0,0,0,0.3)';
      s.textContent = it.icon + '\n+' + (it.upg || 0);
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
          // Move from stash to inventory
          var si = inv.indexOf(null);
          if (si >= 0) { inv[si] = stash[idx]; stash[idx] = null; updateStash(); updInv(); hideTooltip(); autoSave(); }
          else addLog('Inventory full!');
        };
      })(i);
    }
    sg.appendChild(s);
  }

  // Stash from inventory button
  document.getElementById('stash-inv-btn').onclick = function() {
    // Add first equipped item or first inv item to stash
    var si2 = stash.indexOf(null);
    if (si2 < 0) { addLog('Stash full!'); return; }
    for (var j = 0; j < 24; j++) {
      if (inv[j] && ['weapon','shield','armor','helmet','gloves','boots','acc'].includes(inv[j].t)) {
        stash[si2] = inv[j]; inv[j] = null;
        updateStash(); updInv(); autoSave(); addLog('Stored item!');
        return;
      }
    }
    addLog('No equipment in inventory!');
  };
}
