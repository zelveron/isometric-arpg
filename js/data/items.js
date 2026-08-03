// ========================================
// ITEMS & TIERS
//
// TIER ATTRIBUTES:
//   n       - Display name (Common / Rare / Epic / Legendary)
//   clr     - Color used for item borders and text (hex)
//   mult    - Stat multiplier: all stat bonuses are multiplied by this
//             e.g. a Rare (1.4x) Short Sword gives atk=6*1.4=8.4 instead of 6
//   costMul - Cost multiplier for shop prices
//   reqMul  - Stat requirement multiplier (not currently used, reserved)
//
// ITEM ATTRIBUTES:
//   id      - Unique numeric identifier
//   n       - Display name
//   t       - Item type (slot it occupies):
//             'weapon' | 'armor' | 'helmet' | 'gloves' | 'boots' | 'acc'
//             Special: 'scroll' | 'hp_potion' | 'mp_potion'
//   cls     - Class restriction: 'warrior' | 'rogue' | 'mage' | 'priest' | 'all'
//   icon    - Emoji shown in inventory
//   tier    - Tier key: 'c' (common) | 'r' (rare) | 'e' (epic) | 'l' (legendary)
//   cost    - Base gold cost in shops
//
//   ── Stat bonuses (all multiplied by tier.mult) ──
//   atk     - Flat attack bonus added after weapon scaling
//   def     - Defense bonus
//   hpB     - Max HP bonus
//   strB    - Strength bonus
//   dexB    - Dexterity bonus
//   intB    - Intelligence bonus
//   spdB    - Speed bonus
//   mana    - Mana bonus (on item)
//   heal    - HP restored (potions only)
//
//   ── Requirements ──
//   reqStat - Stat that must meet reqVal to equip ('str' | 'dex' | 'int')
//   reqVal  - Minimum stat value required to equip this item
// ========================================

const TIERS = {
  c: { n: 'Common',    clr: 0x999999, mult: 1.0, costMul: 1,  reqMul: 1   },
  r: { n: 'Rare',      clr: 0x4488ff, mult: 1.4, costMul: 3,  reqMul: 1.5 },
  e: { n: 'Epic',      clr: 0xaa44ff, mult: 1.9, costMul: 6,  reqMul: 2.2 },
  l: { n: 'Legendary', clr: 0xff8800, mult: 2.5, costMul: 12, reqMul: 3   }
};

const ITEMS = [
  // ── Warrior weapons (str req) ──
  { id: 0,  n: 'Short Sword',   t: 'weapon', cls: 'warrior', icon: '⚔️', tier: 'c', atk: 6,  strB: 2, reqStat: 'str', reqVal: 8,  cost: 80  },
  { id: 1,  n: 'Battle Axe',    t: 'weapon', cls: 'warrior', icon: '🪓', tier: 'r', atk: 12, strB: 4, reqStat: 'str', reqVal: 14, cost: 250 },
  { id: 2,  n: 'Greatsword',    t: 'weapon', cls: 'warrior', icon: '🗡️', tier: 'e', atk: 20, strB: 7, reqStat: 'str', reqVal: 22, cost: 550 },

  // ── Rogue weapons (dex req) ──
  { id: 3,  n: 'Dagger',        t: 'weapon', cls: 'rogue',   icon: '🔪', tier: 'c', atk: 7,  dexB: 2, reqStat: 'dex', reqVal: 8,  cost: 80  },
  { id: 4,  n: 'Kris',          t: 'weapon', cls: 'rogue',   icon: '🗡️', tier: 'r', atk: 14, dexB: 4, reqStat: 'dex', reqVal: 14, cost: 250 },
  { id: 5,  n: 'Shadow Blade',  t: 'weapon', cls: 'rogue',   icon: '🌑', tier: 'e', atk: 22, dexB: 7, reqStat: 'dex', reqVal: 22, cost: 550 },

  // ── Mage weapons (int req) ──
  { id: 6,  n: 'Apprentice Staff', t: 'weapon', cls: 'mage', icon: '🪄', tier: 'c', atk: 8,  intB: 3, reqStat: 'int', reqVal: 10, cost: 80  },
  { id: 7,  n: 'Wizard Staff',     t: 'weapon', cls: 'mage', icon: '🔮', tier: 'r', atk: 16, intB: 5, reqStat: 'int', reqVal: 16, cost: 250 },
  { id: 8,  n: 'Arcane Staff',     t: 'weapon', cls: 'mage', icon: '✨', tier: 'e', atk: 26, intB: 8, reqStat: 'int', reqVal: 24, cost: 550 },

  // ── Priest weapons (int req, bonus HP) ──
  { id: 9,  n: 'Holy Club',      t: 'weapon', cls: 'priest', icon: '🏏', tier: 'c', atk: 5,  intB: 2, hpB: 8,  reqStat: 'int', reqVal: 8,  cost: 80  },
  { id: 10, n: 'Blessed Mace',   t: 'weapon', cls: 'priest', icon: '🔨', tier: 'r', atk: 10, intB: 4, hpB: 16, reqStat: 'int', reqVal: 14, cost: 250 },
  { id: 11, n: 'Divine Scepter', t: 'weapon', cls: 'priest', icon: '👑', tier: 'e', atk: 17, intB: 7, hpB: 28, reqStat: 'int', reqVal: 22, cost: 550 },

  // ── Armor (all classes) ──
  { id: 12, n: 'Leather Armor', t: 'armor', cls: 'all', icon: '🛡️', tier: 'c', def: 4,  hpB: 8,  cost: 70  },
  { id: 13, n: 'Chainmail',     t: 'armor', cls: 'all', icon: '🛡️', tier: 'r', def: 8,  hpB: 18, cost: 220 },
  { id: 14, n: 'Plate Armor',   t: 'armor', cls: 'all', icon: '🛡️', tier: 'e', def: 14, hpB: 32, cost: 500 },

  // ── Helmets ──
  { id: 15, n: 'Cloth Cap',    t: 'helmet', cls: 'all', icon: '🧢', tier: 'c', def: 2, hpB: 4,  cost: 50  },
  { id: 16, n: 'Iron Helm',    t: 'helmet', cls: 'all', icon: '⛑️', tier: 'r', def: 4, hpB: 10, cost: 160 },
  { id: 17, n: 'Mythril Helm', t: 'helmet', cls: 'all', icon: '👑', tier: 'e', def: 7, hpB: 18, cost: 380 },

  // ── Gloves ──
  { id: 18, n: 'Cloth Gloves',   t: 'gloves', cls: 'all', icon: '🧤', tier: 'c', atk: 2, dexB: 1, cost: 50  },
  { id: 19, n: 'Leather Gloves', t: 'gloves', cls: 'all', icon: '🧤', tier: 'r', atk: 4, dexB: 2, cost: 160 },
  { id: 20, n: 'Gauntlets',      t: 'gloves', cls: 'all', icon: '🧤', tier: 'e', atk: 7, dexB: 4, cost: 380 },

  // ── Boots ──
  { id: 21, n: 'Sandals',        t: 'boots', cls: 'all', icon: '👡', tier: 'c', spdB: 0.3, cost: 50  },
  { id: 22, n: 'Leather Boots',  t: 'boots', cls: 'all', icon: '👢', tier: 'r', spdB: 0.6, cost: 160 },
  { id: 23, n: 'Greaves',        t: 'boots', cls: 'all', icon: '👢', tier: 'e', spdB: 1.0, cost: 380 },

  // ── Accessories ──
  { id: 24, n: 'Copper Ring',  t: 'acc', cls: 'all', icon: '💍', tier: 'c', atk: 2,  intB: 2,  cost: 60  },
  { id: 25, n: 'Silver Ring',  t: 'acc', cls: 'all', icon: '💍', tier: 'r', atk: 4,  intB: 4,  cost: 180 },
  { id: 26, n: 'Ruby Ring',    t: 'acc', cls: 'all', icon: '💍', tier: 'e', atk: 7,  intB: 7,  cost: 420 },
  { id: 27, n: 'Diamond Ring', t: 'acc', cls: 'all', icon: '💎', tier: 'l', atk: 11, intB: 11, cost: 900 },

  // ── Scrolls & Potions ──
  { id: 28, n: 'Blessed Scroll', t: 'scroll',     cls: 'all', icon: '📜', tier: 'c', cost: 200 },
  { id: 29, n: 'HP Potion',      t: 'hp_potion',  cls: 'all', icon: '🧪', heal: 40, cost: 30  },
  { id: 30, n: 'MP Potion',      t: 'mp_potion',  cls: 'all', icon: '💧', mana: 40, cost: 25  }
];

// ── Item helper functions ──
function itemColor(it) {
  return TIERS[it.tier] ? TIERS[it.tier].clr : 0x999999;
}

function itemTierName(it) {
  return TIERS[it.tier] ? TIERS[it.tier].n : 'Common';
}

function getItemStats(it) {
  const t = TIERS[it.tier] || TIERS.c;
  const m = t.mult;
  let s = '';
  if (it.atk)  s += '⚔️ATK +' + (it.atk * m).toFixed(0) + ' ';
  if (it.def)  s += '🛡️DEF +' + (it.def * m).toFixed(0) + ' ';
  if (it.strB) s += '💪STR +' + (it.strB * m).toFixed(0) + ' ';
  if (it.dexB) s += '🏃DEX +' + (it.dexB * m).toFixed(0) + ' ';
  if (it.intB) s += '📖INT +' + (it.intB * m).toFixed(0) + ' ';
  if (it.hpB)  s += '❤️HP +'  + (it.hpB * m).toFixed(0) + ' ';
  if (it.spdB) s += '🏃SPD +' + (it.spdB * m).toFixed(1) + ' ';
  return s || 'No stats';
}

function getScaledStat(it, key) {
  const t = TIERS[it.tier] || TIERS.c;
  return (it[key] || 0) * t.mult;
}
