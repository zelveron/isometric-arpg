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

function itemDetailsHTML(it) {
  var tc = TIERS[it.tier] || TIERS.c;
  var tierColor = '#' + tc.clr.toString(16).padStart(6, '0');

  // Build tooltip HTML
  var html = '<div style="color:' + tierColor + ';font-weight:bold;font-size:13px;margin-bottom:4px">' +
             itemIconHTML(it,56) + '<span>' + it.n + ' <small>[' + tc.n + ']</small></span></div>';

  // Upgrade level
  if ((it.upg || 0) > 0) {
    html += '<div style="color:#ffcc00;margin-bottom:2px">✦ Upgrade +' + it.upg + '</div>';
  }

  // Stats (with tier scaling shown)
  var stats = getItemStats(it);
  if (stats !== 'No stats') {
    html += '<div class="item-stat-summary" style="color:#ccc;margin-bottom:3px">' + stats + '</div>';
  }

  if(it.buildLabel)html+='<div class="item-trait-details"><b>'+it.buildLabel+'</b> · '+it.desc+'</div>';
  if(it.traitName&&itemTraitDescription(it,window.selectedClass))html+='<div class="item-trait-details"><b>'+it.traitName+'</b><br>'+itemTraitDescription(it,window.selectedClass)+(it.classTraits?' · Adapts to your class':'')+'</div>';
  if(isAccessory(it))html+='<div class="item-trait-details">Combine 3 identical accessories at the same rank. Maximum +5. No scroll needed.</div>';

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
  var typeNames = { weapon: '⚔️ Weapon', helmet: '⛑️ Helmet', gauntlet: '🛡️ Body armor', pauldron: '🦺 Pauldron',
                    boots: '👢 Boots', gloves: '🧤 Gloves', shield: '🛡️ Shield', ring: '💍 Ring',
                    earring: '💎 Earring', pendant: '📿 Pendant', belt: '⛓️ Belt', speed_potion: '⚡ Speed Potion' };
  html += '<div style="color:#888;font-size:9px;margin-top:2px">' + (typeNames[it.t] || it.t) + '</div>';

  if (it.desc) {
    html += '<div style="color:#9cf;margin-top:2px;font-size:10px">' + it.desc + '</div>';
  }

  // ── Set membership indicator ──
  var setText=itemSetDescription(it);
  if(setText)html+='<div class="set-bonus-details">'+setText+'</div>';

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

  return html;
}
function showTooltip(it, x, y) {
  // Touch uses the persistent inspector; synthesized hover must not cover it.
  if(window.matchMedia('(hover: none)').matches)return;
  var tip = _getTooltip();
  tip.innerHTML = itemDetailsHTML(it);
  tip.appendChild(equipmentComparison(it));
  tip.style.display = 'block';

  // Position: prefer right/below cursor, clamp to viewport
  var rect=tip.getBoundingClientRect(),tx=Math.min(x+15,innerWidth-rect.width-8),ty=Math.min(y+10,innerHeight-rect.height-8);
  tip.style.left = Math.max(5, tx) + 'px';
  tip.style.top  = Math.max(5, ty) + 'px';
}

function hideTooltip() {
  var tip = _getTooltip();
  tip.style.display = 'none';
}

// Preview the actual character totals on a detached actor, including off-hand
// scaling, primary stats, set bonuses, upgrades and resistance caps.
function equipmentComparison(it) {
  var root=document.createElement('div'); root.className='equipment-comparison';
  var slots=itemSlots(it,window.selectedClass), preferred=bestSlotFor(P,it);
  var labels={weapon1:'Main hand',weapon2:'Off hand',ring1:'Ring 1',ring2:'Ring 2',earring1:'Earring 1',earring2:'Earring 2'};
  var base={...P,cd:PCLS,cls:window.selectedClass,equip:{...equip}}; deriveActorStats(base);
  var fields=[['critChance','Critical chance',100],['critMult','Critical damage',100],['healPower','Healing power',100],['skillPower','Damage skill power',100],['gearGuard','Gear damage reduction',100],['atk','ATK'],['def','DEF'],['mhp','Max HP'],['mmana','Max mana'],['spd','Speed'],['atkSpeed','Attack speed',100],['atkRange','Range'],['dmgTaken','Damage taken',100,-1],['procRate','Proc rate',100]];
  slots.forEach(function(slot) {
    var old=equip[slot]; if(old===it)return;
    var block=document.createElement('section'); block.className='comparison-slot'; block.dataset.slot=slot; root.appendChild(block);
    var heading=document.createElement('h4'); heading.textContent='Replace '+(EQUIPMENT_LABELS[slot]||labels[slot]||slot); block.appendChild(heading);
    var pair=document.createElement('div');pair.className='comparison-pair';block.appendChild(pair);
    function card(item,label) {
      var el=document.createElement('div');el.className='comparison-card';
      var caption=document.createElement('small');caption.textContent=label;el.appendChild(caption);
      if(item) {
        el.insertAdjacentHTML('beforeend',itemIconHTML(item,36));
        var name=document.createElement('strong');name.textContent=item.n+' +'+(item.upg||0);el.appendChild(name);
        var rarity=document.createElement('span'),tier=TIERS[item.tier]||TIERS.c;
        rarity.className='comparison-rarity';rarity.style.color='#'+tier.clr.toString(16).padStart(6,'0');rarity.textContent=tier.n;el.appendChild(rarity);
        var stats=document.createElement('div');stats.className='comparison-current';stats.textContent=getItemStats(item);el.appendChild(stats);
        if(item.buildLabel){var build=document.createElement('div');build.className='item-trait-details';build.textContent=item.buildLabel+' · '+item.desc;el.appendChild(build);}
        if(item.traitName){var trait=document.createElement('div');trait.className='item-trait-details';trait.textContent=item.traitName+' · '+itemTraitDescription(item,window.selectedClass);el.appendChild(trait);}
        var sets=itemSetDescription(item);
        if(sets){var detail=document.createElement('div');detail.className='set-bonus-details';detail.textContent=sets;el.appendChild(detail);}
      } else {var empty=document.createElement('strong');empty.textContent='Empty slot';el.appendChild(empty);}
      pair.appendChild(el);
    }
    card(old,'CURRENTLY EQUIPPED');card(it,'SELECTED IN BAG');
    var impact=document.createElement('div');impact.className='comparison-impact';impact.textContent='Your character: now → after equipping';block.appendChild(impact);
    var next={...base,equip:{...equip,[slot]:it}}; deriveActorStats(next);
    var changed=false;
    function delta(label,before,after,percent,invert) {
      var diff=Math.round((after-before)*10)/10; if(!diff)return;
      changed=true; var row=document.createElement('div'); row.className='comparison-delta'; row.dataset.stat=label; row.dataset.delta=diff;
      row.style.color=diff*(invert||1)>0?'#8f8':'#f88';
      row.textContent=label+': '+(Math.round(before*10)/10)+' → '+(Math.round(after*10)/10)+' ('+(diff>0?'+':'')+diff+(percent?'%':'')+')'; block.appendChild(row);
    }
    fields.forEach(f=>delta(f[1],base[f[0]]*(f[2]||1),next[f[0]]*(f[2]||1),!!f[2],f[3]));
    ['str','dex','int'].forEach(k=>delta(k.toUpperCase(),base.effectiveStats[k],next.effectiveStats[k]));
    ['fire','ice','lightning','poison'].forEach(k=>delta(k+' resistance',Math.min(65,base.resistances[k+'Res']||0),Math.min(65,next.resistances[k+'Res']||0),true));
    var note=document.createElement('div'); note.className='comparison-current';
    note.textContent=(!changed?'No change to character totals. ':'')+(slot===preferred?'Equip button uses this slot.':'Use the named equip button to replace this slot.'); block.appendChild(note);
  });
  return root;
}

// â”€â”€ Refresh all stats / UI after gear change â”€â”€
function refreshStats() {
  recalc(); applyGearVisuals(P.go, equip, PCLS.color); updInv(); updateHUD();
  if ($('char-popup').style.display === 'block') updateCharTab();
  markSaveDirty();
}
var _selectedInvIdx = -1;
var _selectedEquipSlot = null;
var EQUIPMENT_LABELS={helmet:'Head',pauldron:'Shoulders',gauntlet:'Body',gloves:'Hands',boots:'Feet',weapon1:'Main hand',weapon2:'Off hand',ring1:'Ring 1',ring2:'Ring 2',earring1:'Ear 1',earring2:'Ear 2',pendant:'Neck',belt:'Waist'};
function inventoryTab(name) {
  ['bag','equipped'].forEach(function(key){
    document.getElementById('inventory-'+key).hidden=key!==name;
    var tab=document.getElementById('inventory-tab-'+key);tab.setAttribute('aria-selected',key===name?'true':'false');
  });
}
function closeInventory(){invPopup.style.display='none';hideTooltip();}

function updInv() {
  var selectionPanel=document.getElementById('inv-selection'); if(selectionPanel && _selectedInvIdx<0)selectionPanel.innerHTML='';
  if (!invGrid) return;
  document.getElementById('inv-gold').textContent = '💰 ' + gold + 'g';
  invGrid.innerHTML = '';

  for (var i = 0; i < 24; i++) {
    var s = document.createElement('button');s.type='button';s.setAttribute('aria-label','Empty bag slot '+(i+1));
    s.className = 'inv-slot';
    if (i === _selectedInvIdx) s.style.outline = '2px solid #f0c040';
    var it = inv[i];
    if (it) {
      s.style.borderColor = '#' + (itemColor(it) || 0x999999).toString(16).padStart(6, '0');
      s.style.color = s.style.borderColor;
      s.style.background = 'rgba(0,0,0,0.3)';
      renderItemSlot(s,it);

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


  for (var k = 0; k < pdSlots.length; k++) {
    var el = pdSlots[k], key = eqpKeys[k];
    if (equip[key]) {
      var eit = equip[key];
      renderItemSlot(el,eit);
      el.className = 'pd-slot filled';
      var c = '#' + (itemColor(eit) || 0x999999).toString(16).padStart(6, '0');
      el.style.color = c; el.style.borderColor = c;
      el.onmouseenter = (function(item) {
        return function(e) { showTooltip(item, e.clientX, e.clientY); };
      })(eit);
      el.onmousemove = (function(item) {
        return function(e) { showTooltip(item, e.clientX, e.clientY); };
      })(eit);
      el.onmouseleave = function() { hideTooltip(); };
    } else {
      el.innerHTML=itemIconHTML({t:({weapon1:'weapon',weapon2:'shield',gauntlet:'armor',ring1:'ring',ring2:'ring',earring1:'earring',earring2:'earring'})[key]||key,cls:window.selectedClass,n:'Empty',tier:'c'});
      el.setAttribute('aria-label',(EQUIPMENT_LABELS[key]||key)+': empty');
      el.className = 'pd-slot';
      el.style.color = '#666'; el.style.borderColor = '#444';
      el.onmouseenter = null; el.onmousemove = null; el.onmouseleave = null;
    }
    el.onclick = (function(slotKey) {
      return function(e) { e.stopPropagation(); clickPaperDoll(slotKey); hideTooltip(); };
    })(key);
    var label=document.createElement('span');label.className='equipment-slot-label';label.textContent=EQUIPMENT_LABELS[key]||key;el.appendChild(label);
    el.classList.toggle('selected',_selectedEquipSlot===key);
  }
  if(selectionPanel)showInventorySelection();
}

// â”€â”€ Select inventory item (click to equip) â”€â”€
function selectInvItem(idx) {
  _selectedEquipSlot=null;_selectedInvIdx=inv[idx]?idx:-1; updInv(); showInventorySelection();
}
function showInventorySelection() {
  var panel=document.getElementById('inv-selection');
  if(!panel) { panel=document.createElement('div'); panel.id='inv-selection'; document.getElementById('inv-close').before(panel); }
  panel.innerHTML=''; var slot=_selectedEquipSlot,idx=_selectedInvIdx,it=slot?equip[slot]:inv[idx];
  if(!it){panel.innerHTML='<p class="inventory-hint">Tap an item to inspect it.<br>Compare its stats, then choose an action.</p>';return;}
  var details=document.createElement('div');details.className='item-details';details.innerHTML=itemDetailsHTML(it);panel.appendChild(details);
  if(slot){var where=document.createElement('p');where.className='equipped-location';where.textContent='Equipped · '+EQUIPMENT_LABELS[slot];details.prepend(where);}
  else if(isAuctionGear(it)) {
    details.innerHTML='';details.appendChild(equipmentComparison(it));
    var full=document.createElement('details');full.className='full-item-details';
    var summary=document.createElement('summary');summary.textContent='Full item details & requirements';full.appendChild(summary);
    var content=document.createElement('div');content.innerHTML=itemDetailsHTML(it);full.appendChild(content);details.appendChild(full);
  }
  if(isAuctionGear(it)&&!canEquip(P,it,bestSlotFor(P,it))) {
    var requirement=document.createElement('p'); requirement.style.color='#f88';
    requirement.textContent='Requirements not met. Comparison previews the item when you can equip it.'; details.appendChild(requirement);
  }
  var actions=document.createElement('div');actions.className='inventory-actions';panel.prepend(actions);
  function button(label,fn,disabled) { var b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=!!disabled;b.onclick=fn;actions.appendChild(b); }
  if(slot)button(inv.includes(null)?'Unequip':'Bag full',()=>{if(equip[slot]===it)unequipItem(slot);},!inv.includes(null));
  else if(isAuctionGear(it)){
    var preferred=bestSlotFor(P,it),slots=itemSlots(it,window.selectedClass);
    button('Equip',()=>{if(inv[idx]===it)equipInventoryItem(idx,preferred);},!canEquip(P,it,preferred));
    if(slots.length>1)slots.forEach(s=>button('Equip · '+EQUIPMENT_LABELS[s],()=>{if(inv[idx]===it)equipInventoryItem(idx,s);},!canEquip(P,it,s)));
  }
  if(it.t==='speed_potion')button('Use',()=>{if(inv[idx]===it)useSpeedPotionFromInv(idx);});
  button(it.locked?'Unlock':'Lock',()=>{if((slot?equip[slot]:inv[idx])!==it)return;it.locked=!it.locked;updInv();markSaveDirty();});
  button('Deselect',()=>{_selectedInvIdx=-1;_selectedEquipSlot=null;updInv();});
}

function useSpeedPotionFromInv(idx) {
  var it = inv[idx];
  if (!it || it.t !== 'speed_potion') return;
  if(!actorAlive(P)||(P._potionCD||0)>0)return;
  P._potionCD=isWarActor(P)?WAR_POTION_COOLDOWN:GAME_RULES.potionCooldown;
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
  markSaveDirty();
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
  inv[idx] = old; _selectedInvIdx=-1;
  refreshStats();
  addLog('Equipped ' + it.n);
  return true;
}

// â”€â”€ Find the best empty slot for an item â”€â”€
function findBestSlot(it) { return bestSlotFor(P,it); }

function clickPaperDoll(slot) {
  if(!Object.prototype.hasOwnProperty.call(equip,slot))return;
  _selectedInvIdx=-1;_selectedEquipSlot=slot;updInv();
}
function equipInventoryItem(idx,slot) {
  var it=inv[idx];if(!canEquip(P,it,slot)){addLog('This slot, class, level or stat requirement is not met.');return false;}
  var old=equip[slot];equip[slot]=it;inv[idx]=old;_selectedInvIdx=-1;_selectedEquipSlot=slot;
  refreshStats();addLog('Equipped '+it.n);return true;
}
function unequipItem(slot) {
  var it=equip[slot];if(!it)return false;
  var empty=inv.indexOf(null);if(empty<0){addLog('Inventory full.');return false;}
  inv[empty]=it;equip[slot]=null;_selectedInvIdx=empty;_selectedEquipSlot=null;
  refreshStats();addLog('Unequipped '+it.n);return true;
}

function addInv(it) {
  if(!it)return false;
  var onCollect = function() { markSaveDirty(); if (typeof questCollect === 'function') questCollect(it); };
  if (it.t === "hp_potion") { addPotion(P,it,1); updateHUD(); onCollect(); markSaveDirty(); return true; }
  if (it.t === "mp_potion") { addPotion(P,it,1); updateHUD(); onCollect(); markSaveDirty(); return true; }
  if (it.t === 'scroll' || it.t === 'speed_potion' || it.t === 'upgrade_booster') {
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

// The forge commits once before its cosmetic reveal; closing/reloading cannot reroll.
var _upgItem=null, _upgItemIdx=-1, _upgScrollIdx=-1, _upgTrina=null;
var _upgradeBusy=false, _upgradeTimer=null, _upgradeReveal=null;
function openUpgrade() {
  var popup=$('upgrade-popup');popup.style.display='block';
  if(_upgradeBusy)return;
  _upgItem=null;_upgItemIdx=-1;_upgScrollIdx=-1;_upgTrina=null;
  popup.dataset.state='idle';$('upg-item-slot').className='upg-slot';$('upg-item-slot').textContent='Choose equipment';
  $('upg-scroll-slot').className='upg-slot';$('upg-scroll-slot').textContent='Add scroll';
  $('upg-result').textContent='Choose a weapon or armor + a Blessed Scroll, or combine three identical accessories.';
  $('upg-item-name').textContent='Awaiting an offering';checkUpgReady();
}
function finishUpgradeReveal() {
  if(!_upgradeReveal)return;
  clearTimeout(_upgradeTimer);_upgradeTimer=null;
  var result=_upgradeReveal;_upgradeReveal=null;_upgradeBusy=false;
  $('upgrade-popup').dataset.state=result.success?'success':'failure';
  var message=result.success?'SUCCESS · '+result.name+' is now +'+result.rank+'.'+(result.accessory?' Three pieces became one.':''):'DESTROYED · '+result.name+(result.accessory?' · all three accessories shattered.':' shattered. The item is gone.');
  $('upg-result').textContent=message;
  if(result.success&&inv[result.idx]===result.item) {
    _upgItem=result.item;_upgItemIdx=result.idx;renderItemSlot($('upg-item-slot'),result.item);
    $('upg-item-name').textContent=result.name+' · '+TIERS[result.item.tier].n+' · +'+result.rank;
  } else { _upgItem=null;_upgItemIdx=-1;$('upg-item-slot').textContent='✧'; }
  $('upg-scroll-slot').textContent='Add scroll';addLog(message);checkUpgReady();
}
function closeUpgrade() { finishUpgradeReveal();$('upgrade-popup').style.display='none';updInv(); }
function pickUpgItem() {
  if(_upgradeBusy)return;
  var result=$('upg-result');result.innerHTML='';
  var items=inv.map((it,idx)=>({it,idx})).filter(x=>isAuctionGear(x.it)&&!x.it.locked&&itemRank(x.it)<itemMaxUpgrade(x.it));
  if(!items.length){result.textContent='No eligible items. Unequip or unlock an item first.';return;}
  var list=document.createElement('div');list.className='forge-picker';result.appendChild(list);
  items.forEach(function(x) {
    var b=document.createElement('button');b.type='button';b.innerHTML=itemIconHTML(x.it,38);
    var text=document.createElement('span');text.textContent=x.it.n+' +'+itemRank(x.it)+' · '+TIERS[x.it.tier].n+(isAccessory(x.it)?' · '+(1+accessoryIngredients(x.it,inv).length)+'/3 matching pieces':'');b.appendChild(text);
    b.onclick=()=>selectUpgItem(x.idx,x.it);list.appendChild(b);
  });
}
function selectUpgItem(idx,it) {
  if(_upgradeBusy||inv[idx]!==it||!isAuctionGear(it)||it.locked||itemRank(it)>=itemMaxUpgrade(it))return;
  var wasAccessory=isAccessory(_upgItem);_upgItem=it;_upgItemIdx=idx;$('upgrade-popup').dataset.state='idle';
  if(isAccessory(it)||wasAccessory){_upgScrollIdx=-1;_upgTrina=null;$('upg-scroll-slot').textContent='Add scroll';}
  $('upg-item-slot').className='upg-slot filled';renderItemSlot($('upg-item-slot'),it);
  $('upg-item-name').textContent=it.n+' · '+TIERS[it.tier].n+' · +'+itemRank(it)+' → +'+(itemRank(it)+1);
  $('upg-result').textContent=isAccessory(it)?'Three identical pieces at the same rank become one. Only unlocked, unequipped copies in your bag are used.':'Core stats surge at +7, +8, +9 and +10. Traits and resistances grow separately.';checkUpgReady();
}
function pickUpgScroll() {
  if(_upgradeBusy)return;
  if(isAccessory(_upgItem)){checkUpgReady();return;}
  _upgScrollIdx=inv.findIndex(it=>it&&it.t==='scroll'&&!it.locked);
  if(_upgScrollIdx<0){$('upg-result').textContent='Buy a Blessed Scroll from the blacksmith first.';return;}
  renderItemSlot($('upg-scroll-slot'),inv[_upgScrollIdx]);checkUpgReady();
}
function toggleUpgradeTrina(){
  if(_upgradeBusy||!_upgItem||isAccessory(_upgItem)||upgradeChance(itemRank(_upgItem))>=1)return;
  _upgTrina=_upgTrina?null:inv.find(it=>it?.id===158&&!it.locked)||null;
  if(!_upgTrina&&!inv.some(it=>it?.id===158&&!it.locked))$('upg-result').textContent='Buy Trina’s Piece from Marshal Elowen for 2,500 National Points.';
  checkUpgReady();
}
function forgeUpgradeChance(rank){return isAccessory(_upgItem)?accessoryCombineChance(_upgItem):Math.min(1,upgradeChance(rank)+(_upgTrina?.id===158&&inv.includes(_upgTrina)&&!_upgTrina.locked ? .30 : 0));}
function checkUpgReady() {
  if(_upgradeBusy){
    $('upgrade-btn').disabled=true;$('upgrade-btn').textContent='Forging…';
    $('upg-item-slot').disabled=$('upg-scroll-slot').disabled=$('upg-trina').disabled=true;
    $('upgrade-close').setAttribute('aria-label','Skip reveal and close forge');
    return; // Keep the recipe preview unchanged until the saved result is revealed.
  }
  var it=_upgItem,accessory=isAccessory(it),rank=itemRank(it),max=itemMaxUpgrade(it),copies=accessory?accessoryIngredients(it,inv):[];
  var cost=accessory?accessoryCombineCost(it):25+rank*35,ready=it&&!it.locked&&rank<max&&inv[_upgItemIdx]===it&&(accessory?copies.length===2:inv[_upgScrollIdx]?.t==='scroll'&&!inv[_upgScrollIdx].locked);
  if(accessory||upgradeChance(rank)>=1||rank>=max||(_upgTrina&&(!inv.includes(_upgTrina)||_upgTrina.locked)))_upgTrina=null;
  var btn=$('upgrade-btn');btn.style.display='block';btn.disabled=_upgradeBusy||!ready||gold<cost;
  btn.textContent=_upgradeBusy?'Forging…':it?rank>=max?'Maximum rank reached':(accessory?'Combine 3 → 1':'Begin upgrade')+' · '+cost+'g':'Choose an item';
  $('upg-odds').textContent=rank>=max?'Masterwork · maximum rank':it?Math.round(forgeUpgradeChance(rank)*100)+'% success · '+(accessory?'3 identical +'+rank+' pieces · no scroll':'1 scroll'+(_upgTrina?' + 1 Trina (base '+Math.round(upgradeChance(rank)*100)+'% + 30 points, max 100%)':'')):'Success chance shown before you begin';
  $('upg-warning').textContent=rank>=max?'This item has reached +'+max+'. Choose another item.':it&&forgeUpgradeChance(rank)===1?'Guaranteed rank. '+(accessory?'Three pieces are consumed to create one.':'This attempt cannot fail.'):accessory?'Failure destroys ALL THREE accessories and consumes the gold.':'Failure permanently destroys the item. Gold, scroll and any selected Trina are consumed.';
  var booster=$('upg-trina');booster.hidden=accessory;booster.disabled=_upgradeBusy||!it||accessory||upgradeChance(rank)>=1||rank>=max;
  booster.setAttribute('aria-pressed',!!_upgTrina);booster.textContent=_upgTrina?'✦ Trina selected · remove':'✦ Add Trina · +30 percentage points';
  $('upg-materials').replaceChildren();
  if(accessory){
    $('upg-scroll-slot').textContent=(1+copies.length)+'/3 copies';
    $('upg-scroll-slot').setAttribute('aria-label','Matching accessories in your inventory');
    var materialText=document.createElement('p');materialText.textContent=copies.length===2?'Materials: 3 × '+it.n+' +'+rank:'Missing '+(2-copies.length)+' more unlocked '+it.n+' +'+rank+'. Equipped and locked copies are protected.';$('upg-materials').appendChild(materialText);
  }else $('upg-scroll-slot').setAttribute('aria-label','Add upgrade scroll');
  $('upg-preview').textContent=it&&rank<max?'Next rank: '+upgradeScale(it).toFixed(2)+'× → '+upgradeScale({...it,upg:rank+1}).toFixed(2)+'× core stats ('+Math.round((upgradeScale({...it,upg:rank+1})/upgradeScale(it)-1)*100)+'% increase)\n'+getItemStats({...it,upg:rank+1}):'';
  $('upg-item-slot').disabled=$('upg-scroll-slot').disabled=_upgradeBusy;
  $('upgrade-close').textContent='×';$('upgrade-close').setAttribute('aria-label',_upgradeBusy?'Skip reveal and close forge':'Close forge');
}
function doUpgrade() {
  if(_upgradeBusy)return;
  var it=_upgItem,idx=_upgItemIdx,accessory=isAccessory(it),rank=itemRank(it),copies=accessory?accessoryIngredients(it,inv):[];
  if(!it||inv[idx]!==it||!isAuctionGear(it)||it.locked||rank>=itemMaxUpgrade(it))return;
  if(accessory?copies.length!==2:!inv[_upgScrollIdx]||inv[_upgScrollIdx].locked||inv[_upgScrollIdx].t!=='scroll'){addLog(accessory?'Three identical unlocked accessories at the same rank are required.':'Select an unlocked item and scroll again.');checkUpgReady();return;}
  if(!accessory&&_upgTrina&&(!inv.includes(_upgTrina)||_upgTrina.locked||_upgTrina.id!==158)){addLog('Select an available, unlocked Trina again.');return;}
  var cost=accessory?accessoryCombineCost(it):25+rank*35;
  if(gold<cost){addLog('Upgrade costs '+cost+'g.');return;}
  var success=Math.random()<forgeUpgradeChance(rank);_upgradeBusy=true;gold-=cost;
  if(accessory)copies.forEach(copy=>inv[inv.indexOf(copy)]=null);
  else{
    if((inv[_upgScrollIdx].qty||1)>1)inv[_upgScrollIdx].qty--;else inv[_upgScrollIdx]=null;
    if(_upgTrina){var ti=inv.indexOf(_upgTrina);if((_upgTrina.qty||1)>1)_upgTrina.qty--;else inv[ti]=null;}
  }
  _upgTrina=null;
  if(success){it.upg=rank+1;delete it.failures;}else inv[idx]=null;
  _upgradeReveal={success,item:it,idx,name:it.n,rank:rank+1,accessory};_upgScrollIdx=-1;
  // Resolve ownership before animation or repeat taps; persistence is manual.
  refreshStats();markSaveDirty();
  $('upgrade-popup').dataset.state='forging';$('upg-result').textContent=accessory?'Three souls of metal intertwine…':'The runes awaken… the forge decides.';
  checkUpgReady();
  _upgradeTimer=setTimeout(finishUpgradeReveal,matchMedia('(prefers-reduced-motion: reduce)').matches?100:2400);
}
function upgradeChance(rank) { return [1,1,.9,.8,.7,.6,.5,.4,.3,.25][rank]||0; }

function sellJunk() {
  var gearTypes = ['weapon','shield','helmet','gauntlet','pauldron','boots','gloves','ring','earring','pendant','belt','acc','armor'];
  var total = 0, sold = 0;
  for (var i = 0; i < 24; i++) {
    var it = inv[i];
    if (!it || it.locked || !gearTypes.includes(it.t)) continue;
    if (it.tier !== 'c' && it.tier !== 'r') continue;
    var tc = TIERS[it.tier] || TIERS.c;
    total += Math.floor(Math.floor(auctionFullValue(it) * 0.4) * 0.5);
    inv[i] = null;
    sold++;
  }
  if (sold > 0) {
    gold += total;
    addLog('🗑️ Sold ' + sold + ' junk (inventory quick sale, 50% payout) for ' + total + 'g');
  } else {
    addLog('No junk (Common/Rare) to sell.');
  }
  if (_selectedInvIdx >= 0) _selectedInvIdx = -1;
  updInv(); markSaveDirty();
}

function sortInventory() {
  var tierRank = { u: 5, l: 4, e: 3, r: 2, c: 1 };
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
  var tierRank = { u: 5, l: 4, e: 3, r: 2, c: 1 };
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
  markSaveDirty();
}

function loadLoadout(i) {
  var lo=loadouts[i]; if(!lo)return;
  var owned=inv.filter(Boolean).concat(Object.values(equip).filter(Boolean)), used=new Set(), next={};
  for(var slot of Object.keys(equip)) {
    var uid=lo[slot]; next[slot]=null; if(!uid)continue;
    var it=owned.find(function(x) { return x._uid===uid; });
    if(!it || used.has(uid) || !canEquip(P,it,slot)) { addLog('Loadout is missing an item or a requirement is not met.'); return; }
    used.add(uid); next[slot]=it;
  }
  var remaining=owned.filter(function(it) { return !used.has(it._uid); });
  if(remaining.length>inv.length) { addLog('Inventory full. Loadout was not changed.'); return; }
  inv.fill(null); remaining.forEach(function(it,j) { inv[j]=it; }); Object.assign(equip,next); refreshStats();
}

function toggleLockSelected() {
  if (_selectedInvIdx < 0 || !inv[_selectedInvIdx]) { addLog('Select an item first.'); return; }
  inv[_selectedInvIdx].locked = !inv[_selectedInvIdx].locked;
  addLog(inv[_selectedInvIdx].locked ? '🔒 Item locked' : '🔓 Item unlocked');
  updInv(); markSaveDirty();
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
        total += Math.floor(auctionFullValue(it) * 0.4);
        inv[i] = null;
        sold++;
      }
    }
    if (sold > 0) {
      gold += total;
      addLog('Sold ' + sold + ' common items for ' + total + 'g');
      updInv(); markSaveDirty(); openSellMenu();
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
        total += Math.floor(auctionFullValue(it) * 0.4);
        inv[i] = null;
        sold++;
      }
    }
    if (sold > 0) {
      gold += total;
      addLog('Sold ' + sold + ' rare items for ' + total + 'g');
      updInv(); markSaveDirty(); openSellMenu();
    } else {
      addLog('No rare items to sell.');
    }
  });
  actions.appendChild(rareBtn);
  for (var si = 0; si < sellable.length; si++) {
    (function(idx) {
      var it = inv[idx];
      var tc = TIERS[it.tier] || TIERS.c;
      var price = Math.floor(auctionFullValue(it) * 0.4);
      var b = document.createElement('button');
      b.innerHTML = itemIconHTML(it,38) + ' ' + it.n + ' (+' + (it.upg||0) + ') — ' + price + 'g';
      b.style.cssText = 'display:block;width:100%;margin:2px 0;padding:8px;background:rgba(255,255,255,0.08);border:1px solid #555;border-radius:6px;color:#fff;font-size:11px;cursor:pointer;text-align:left';
      b.addEventListener('click', function() {
        if(inv[idx]!==it || it.locked)return;
        gold += price;
        inv[idx] = null;
        addLog('Sold ' + it.n + ' for ' + price + 'g');
        updInv();
        markSaveDirty();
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
        renderItemSlot(s,it);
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
            if (si >= 0) { inv[si] = stash[idx]; stash[idx] = null; updateStash(); updInv(); hideTooltip(); markSaveDirty(); }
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
        renderItemSlot(cell,invItem);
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
            updateStash(); updInv(); hideTooltip(); markSaveDirty();
            addLog('📦 Stored ' + it.n);
          };
        })(j);
      }
      fg.appendChild(cell);
    }
  }
}
