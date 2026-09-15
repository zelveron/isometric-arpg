// ========================================
// AUCTION HOUSE (AI-driven market)
// Buy tab: items AI adventurers no longer want (their stash)
// Sell tab: list your gear — AI companions buy what fits them
// ========================================

// Max number of listings shown in the Buy tab. Effectively unlimited — the real
// ceiling is supply: MAX_COMPANIONS (25) × per-companion stash cap (200) = 5000.
const AUCTION_SLOTS = 5000;
var _auctionListings = [];   // { sellerIdx, item, price }
var _playerListings = [];    // { item, price, soldAt }
var _auctionTab = 'buy';
var _auctionClassFilter = 'all';
var _auctionTierFilter = 'all';

function isAuctionGear(it) {
  return ['weapon','shield','helmet','gauntlet','pauldron','boots','gloves','ring','earring','pendant','belt','acc','armor'].indexOf(it.t) >= 0;
}

// ── Listings come from AI companions' unused stash (no random items) ──

// Full market value of an item (used for pricing + selling)
function auctionFullValue(it) {
  var tc = TIERS[it.tier] || TIERS.c;
  var base = (it.cost || 50) * (tc.costMul || 1);
  // Each upgrade consumed at least one Blessed Scroll (200g each), on top of the item itself.
  // The auction markup (auctionItemPrice) then adds the upgrader's profit for the risk taken.
  return base + (it.upg || 0) * 200;
}

// Buy price: high-end tiers carry a heavy markup → very expensive
function auctionItemPrice(it) {
  var markup = { c: 1.5, r: 1.5, e: 1.5, l: 1.55, u: 1.65 }[it.tier] || 1.5;
  var price = auctionFullValue(it) * markup;
  price *= 0.92 + Math.random() * 0.16;
  return Math.max(10, Math.floor(price));
}

function collectAIListings() {
  var out = [];
  for (var i = 0; i < companions.length; i++) {
    var c = companions[i];
    if (!c || !c.stash) continue;
    for (var s = 0; s < c.stash.length; s++) {
      var it = c.stash[s];
      if (!it || !isAuctionGear(it)) continue;
      if (it._price === undefined) it._price = auctionItemPrice(it);
      out.push({ sellerIdx: i, item: it, price: it._price });
    }
  }
  var tr = { u: 5, l: 4, e: 3, r: 2, c: 1 };
  out.sort(function(a, b) { return (tr[b.item.tier] || 0) - (tr[a.item.tier] || 0); });
  return out;
}

function refreshAuctionListings() {
  _auctionListings = collectAIListings().slice(0, AUCTION_SLOTS);
}

function auctionSlotFor(c, it) {
  var sm = { weapon:'weapon1', shield:'weapon2', helmet:'helmet', gauntlet:'gauntlet', pauldron:'pauldron', boots:'boots', gloves:'gloves', ring:'ring1', earring:'earring1', pendant:'pendant', belt:'belt', armor:'gauntlet', acc:'ring2' };
  var slot = sm[it.t];
  if (slot === 'ring1' && c.equip.ring1) slot = 'ring2';
  if (slot === 'earring1' && c.equip.earring1) slot = 'earring2';
  return slot;
}

function findAIBuyer(item, price) {
  for (var i = 0; i < companions.length; i++) {
    var c = companions[i];
    if (!c || !c.alive || !c.go) continue;
    if (c.gold < price) continue;
    if (item.cls !== 'all' && item.cls !== c.cls) continue;
    if (item.reqLv && item.reqLv > c.lv) continue;
    var slot = auctionSlotFor(c, item);
    if (!slot || c.equip[slot]) continue;
    var wslots = c.cd.weaponSlots || [];
    if (item.t === 'shield' && wslots.indexOf('shield') < 0) continue;
    if (item.t === 'weapon' && slot === 'weapon2' && wslots.indexOf('weapon2') < 0) continue;
    return i;
  }
  return -1;
}

// ── Called each frame from main.js — resolves your active sale listings ──
function tickAuction() {
  if (!_playerListings || !_playerListings.length) return;
  var now = Date.now();
  var changed = false;
  for (var i = _playerListings.length - 1; i >= 0; i--) {
    var PL = _playerListings[i];
    if (now < PL.soldAt) continue;
    var buyer = findAIBuyer(PL.item, PL.price);
    if (buyer >= 0) {
      var c = companions[buyer];
      c.gold -= PL.price;
      gold += PL.price;
      var slot = auctionSlotFor(c, PL.item);
      if (slot) {
        c.equip[slot] = { ...PL.item, upg: PL.item.upg || 0 };
        companionRecalc(c);
        c.hp = Math.min(c.hp, c.mhp);
        if (c.go) applyGearVisuals(c.go, c.equip, c.cd.color);
      }
      addLog('🏛️ ' + c.name + ' bought your ' + PL.item.icon + ' ' + PL.item.n + ' for ' + PL.price + 'g!');
      _playerListings.splice(i, 1);
      changed = true;
    } else {
      PL.soldAt = now + 30000; // no buyer yet — stay on the market
    }
  }
  if (changed) { updateHUD(); autoSave(); }
}

// ── Popup ──
function openAuction() {
  var popup = document.getElementById('auction-popup');
  if (!popup) return;
  popup.style.display = 'block';
  auctionTab('buy');
}

function closeAuction() {
  var popup = document.getElementById('auction-popup');
  if (popup) popup.style.display = 'none';
}

function auctionTab(tab) {
  _auctionTab = tab;
  var buyBtn = document.getElementById('auction-tab-buy');
  var sellBtn = document.getElementById('auction-tab-sell');
  if (buyBtn && sellBtn) {
    buyBtn.style.background = tab === 'buy' ? 'rgba(212,175,55,0.35)' : 'rgba(255,255,255,0.06)';
    buyBtn.style.color = tab === 'buy' ? '#ffd700' : '#fff';
    sellBtn.style.background = tab === 'sell' ? 'rgba(212,175,55,0.35)' : 'rgba(255,255,255,0.06)';
    sellBtn.style.color = tab === 'sell' ? '#ffd700' : '#fff';
  }
  renderAuction();
}

// Compact spec summary for auction cards
function auctionSpecs(it) {
  var s = typeof getItemStats === 'function' ? getItemStats(it) : '';
  if (it.reqLv) s += '<br>🔒 Requires Lv.' + it.reqLv + '+';
  else if (it.reqStat && it.reqVal) s += '<br>🔒 ' + it.reqVal + ' ' + it.reqStat.toUpperCase();
  if (it.cls && it.cls !== 'all') s += ' · ' + it.cls.charAt(0).toUpperCase() + it.cls.slice(1);
  if (it.t === 'weapon' && typeof itemEnchant === 'function' && typeof ENCHANTS !== 'undefined') {
    var enc = ENCHANTS[itemEnchant(it)];
    if (enc) s += '<br>' + enc.icon + ' Burns with ' + enc.n + ' at +7';
  }
  if (it.proc && typeof PROCS !== 'undefined' && PROCS[it.proc]) {
    s += '<br>' + PROCS[it.proc].icon + ' <b>' + PROCS[it.proc].n + '</b>: ' + PROCS[it.proc].desc;
  }
  return s;
}

function auctionFilterClass(cls) { _auctionClassFilter = cls; renderAuction(); }
function auctionFilterTier(tier) { _auctionTierFilter = tier; renderAuction(); }

function renderAuction() {
  var body = document.getElementById('auction-body');
  if (!body) return;
  refreshAuctionListings();
  var html = '';

  if (_auctionTab === 'buy') {
    var classes = [['all','All'],['warrior','🛡️ War'],['assassin','🗡️ Sin'],['archer','🏹 Arc'],['mage','🔮 Mage'],['priest','✨ Priest']];
    var tiers = [['all','All'],['c','Common'],['r','Rare'],['e','Epic'],['l','Legendary'],['u','Unique']];

    html += '<div class="auction-filters"><span class="auction-filter-label">Class</span>';
    for (var cfi = 0; cfi < classes.length; cfi++) {
      html += '<button class="auction-filter' + (_auctionClassFilter === classes[cfi][0] ? ' on' : '') + '" onclick="auctionFilterClass(\'' + classes[cfi][0] + '\')">' + classes[cfi][1] + '</button>';
    }
    html += '</div><div class="auction-filters"><span class="auction-filter-label">Rarity</span>';
    for (var tfi = 0; tfi < tiers.length; tfi++) {
      html += '<button class="auction-filter' + (_auctionTierFilter === tiers[tfi][0] ? ' on' : '') + '" onclick="auctionFilterTier(\'' + tiers[tfi][0] + '\')">' + tiers[tfi][1] + '</button>';
    }
    html += '</div>';

    var shown = [];
    for (var i = 0; i < _auctionListings.length; i++) {
      var it = _auctionListings[i].item;
      if (_auctionClassFilter !== 'all' && it.cls !== 'all' && it.cls !== _auctionClassFilter) continue;
      if (_auctionTierFilter !== 'all' && it.tier !== _auctionTierFilter) continue;
      shown.push(i);
    }

    html += '<div style="font-size:10px;color:#d4af37;margin:4px 0">💰 Your gold: ' + gold + 'g · ' + shown.length + ' listing(s)</div>';

    if (shown.length === 0) {
      html += '<div style="color:#888;font-size:10px;padding:14px">No items match your filters. AI adventurers list gear they no longer need as they hunt.</div>';
    } else {
      html += '<div class="auction-grid">';
      for (var s2 = 0; s2 < shown.length; s2++) {
        var idx = shown[s2];
        var L = _auctionListings[idx];
        var it2 = L.item;
        var tc = TIERS[it2.tier] || TIERS.c;
        var clr = '#' + tc.clr.toString(16).padStart(6, '0');
        var seller = companions[L.sellerIdx] ? companions[L.sellerIdx].name : 'Trader';
        html += '<div class="auction-card" style="border-color:' + clr + '">' +
          '<div class="auction-icon">' + it2.icon + '</div>' +
          '<div class="auction-name" style="color:' + clr + '">' + it2.n + (it2.upg ? ' +' + it2.upg : '') + '</div>' +
          '<div class="auction-tier">' + tc.n + '</div>' +
          '<div class="auction-stats">' + auctionSpecs(it2) + '</div>' +
          '<div class="auction-seller">by ' + seller + '</div>' +
          '<div class="auction-price">' + L.price + 'g</div>' +
          '<button class="auction-buy" onclick="auctionBuy(' + idx + ')">Buy</button>' +
          '</div>';
      }
      html += '</div>';
    }
  } else {
    html += '<div style="font-size:10px;color:#d4af37;margin-bottom:6px">💰 Your gold: ' + gold + 'g — list items to sell or instant-sell</div>';
    var gear = [];
    for (var j = 0; j < 24; j++) { if (inv[j] && isAuctionGear(inv[j])) gear.push({ idx: j, it: inv[j] }); }
    if (gear.length === 0) {
      html += '<div style="color:#888;font-size:10px;padding:10px">No sellable gear in your inventory.</div>';
    }
    for (var g = 0; g < gear.length; g++) {
      var item = gear[g].it;
      var instant = Math.max(1, Math.floor(auctionFullValue(item) * 0.45));
      html += '<div class="auction-sell-row">' +
        '<span style="flex:1;text-align:left">' + item.icon + ' ' + item.n + (item.upg ? ' +' + item.upg : '') + '</span>' +
        '<button class="auction-buy" style="width:auto;margin:0;padding:4px 8px" onclick="auctionInstantSell(' + gear[g].idx + ')">⚡ ' + instant + 'g</button>' +
        '<button class="auction-list" style="width:auto;margin:0;padding:4px 8px" onclick="auctionListSell(' + gear[g].idx + ')">📜 List</button>' +
        '</div>';
    }
    if (_playerListings.length) {
      html += '<div style="font-size:10px;color:#d4af37;margin-top:10px;text-align:left">📜 Active listings (AI buy when they want them):</div>';
      for (var p = 0; p < _playerListings.length; p++) {
        var PL = _playerListings[p];
        html += '<div style="font-size:9px;color:#ccc;text-align:left;padding:2px 0">' +
          PL.item.icon + ' ' + PL.item.n + ' — ' + PL.price + 'g</div>';
      }
    }
  }
  body.innerHTML = html;
}

// ── Buy from the house ──
function auctionBuy(idx) {
  var L = _auctionListings[idx];
  if (!L) return;
  if (gold < L.price) { addLog('🏛️ Not enough gold for that!'); return; }
  if (!addInv(L.item)) { addLog('🏛️ Inventory full!'); return; }
  gold -= L.price;
  var c = companions[L.sellerIdx];
  if (c) {
    c.gold += L.price;
    if (c.stash) {
      var si = c.stash.indexOf(L.item);
      if (si >= 0) c.stash.splice(si, 1);
    }
  }
  addLog('🏛️ Bought ' + L.item.icon + ' ' + L.item.n + ' from ' + (c ? c.name : 'the market') + ' for ' + L.price + 'g');
  updInv(); updateHUD(); renderAuction(); autoSave();
}

function auctionInstantSell(idx) {
  var it = inv[idx];
  if (!it) return;
  var price = Math.max(1, Math.floor(auctionFullValue(it) * 0.45));
  gold += price;
  inv[idx] = null;
  addLog('🏛️ Instant-sold ' + it.icon + ' ' + it.n + ' for ' + price + 'g');
  updInv(); updateHUD(); renderAuction(); autoSave();
}

function auctionListSell(idx) {
  var it = inv[idx];
  if (!it) return;
  var price = Math.max(1, Math.floor(auctionFullValue(it) * 0.7));
  var fee = Math.max(1, Math.floor(price * 0.05));
  if (gold < fee) { addLog('🏛️ Need ' + fee + 'g listing fee!'); return; }
  gold -= fee;
  inv[idx] = null;
  _playerListings.push({ item: it, price: price, soldAt: Date.now() + 60000 });
  addLog('🏛️ Listed ' + it.icon + ' ' + it.n + ' for ' + price + 'g (fee ' + fee + 'g)');
  updInv(); updateHUD(); renderAuction(); autoSave();
}

// (AI barter removed — trading happens through the Auction House)

