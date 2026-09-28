// ========================================
// ITEM IDENTITIES — final power budgets are applied by itemization.js
// ========================================
const TIERS = {
  c: { n: 'Common',    clr: 0x999999, mult: 1.0, costMul: 1   },
  r: { n: 'Rare',      clr: 0x4488ff, mult: 1.4, costMul: 3   },
  e: { n: 'Epic',      clr: 0xaa44ff, mult: 1.9, costMul: 6   },
  l: { n: 'Legendary', clr: 0xff8800, mult: 2.5, costMul: 12  },
  u: { n: 'Unique',    clr: 0xff4444, mult: 3.2, costMul: 25  }
};

const ITEMS = [
  { id:0,  n:'Short Sword',      t:'weapon', cls:'warrior', icon:'⚔️', tier:'c', atk:6,  strB:2, reqStat:'str', reqVal:8,  cost:80  },
  { id:1,  n:'Battle Axe',       t:'weapon', cls:'warrior', icon:'🪓', tier:'r', atk:12, strB:4, reqStat:'str', reqVal:14, cost:250 },
  { id:2,  n:'Greatsword',       t:'weapon', cls:'warrior', icon:'🗡️', tier:'e', atk:20, strB:7, reqStat:'str', reqVal:22, cost:550 },
  { id:3,  n:'Dagger',           t:'weapon', cls:'assassin',   icon:'🔪', tier:'c', atk:7,  dexB:2, reqStat:'dex', reqVal:8,  cost:80  },
  { id:4,  n:'Kris',             t:'weapon', cls:'assassin',   icon:'🗡️', tier:'r', atk:14, dexB:4, reqStat:'dex', reqVal:14, cost:250 },
  { id:5,  n:'Shadow Blade',     t:'weapon', cls:'assassin',   icon:'🌑', tier:'e', atk:22, dexB:7, reqStat:'dex', reqVal:22, cost:550 },
  { id:6,  n:'Apprentice Staff', t:'weapon', cls:'mage',    icon:'🪄', tier:'c', atk:8,  intB:3, reqStat:'int', reqVal:10, cost:80  },
  { id:7,  n:'Wizard Staff',     t:'weapon', cls:'mage',    icon:'🔮', tier:'r', atk:16, intB:5, reqStat:'int', reqVal:16, cost:250 },
  { id:8,  n:'Arcane Staff',     t:'weapon', cls:'mage',    icon:'✨', tier:'e', atk:26, intB:8, reqStat:'int', reqVal:24, cost:550 },
  { id:9,  n:'Holy Club',        t:'weapon', cls:'priest',  icon:'🏏', tier:'c', atk:5,  intB:2, hpB:8,  reqStat:'int', reqVal:8,  cost:80  },
  { id:10, n:'Blessed Mace',     t:'weapon', cls:'priest',  icon:'🔨', tier:'r', atk:10, intB:4, hpB:16, reqStat:'int', reqVal:14, cost:250 },
  { id:11, n:'Divine Scepter',   t:'weapon', cls:'priest',  icon:'👑', tier:'e', atk:17, intB:7, hpB:28, reqStat:'int', reqVal:22, cost:550 },
  { id:12, n:'Leather Armor',    t:'armor',  cls:'all', icon:'🛡️', tier:'c', def:4,  hpB:8,  cost:70  },
  { id:13, n:'Chainmail',        t:'armor',  cls:'all', icon:'🛡️', tier:'r', def:8,  hpB:18, cost:220 },
  { id:14, n:'Plate Armor',      t:'armor',  cls:'all', icon:'🛡️', tier:'e', def:14, hpB:32, fireRes:5, cost:500 },
  { id:15, n:'Cloth Cap',        t:'helmet', cls:'all', icon:'🧢', tier:'c', def:2, hpB:4,  cost:50  },
  { id:16, n:'Iron Helm',        t:'helmet', cls:'all', icon:'⛑️', tier:'r', def:4, hpB:10, cost:160 },
  { id:17, n:'Mythril Helm',     t:'helmet', cls:'all', icon:'👑', tier:'e', def:7, hpB:18, iceRes:5, cost:380 },
  { id:18, n:'Cloth Gloves',     t:'gloves', cls:'all', icon:'🧤', tier:'c', atk:2, dexB:1, cost:50  },
  { id:19, n:'Leather Gloves',   t:'gloves', cls:'all', icon:'🧤', tier:'r', atk:4, dexB:2, cost:160 },
  { id:20, n:'Gauntlets',        t:'gloves', cls:'all', icon:'🧤', tier:'e', atk:7, dexB:4, cost:380 },
  { id:21, n:'Sandals',          t:'boots',  cls:'all', icon:'👡', tier:'c', def:3, dexB:1, cost:50  },
  { id:22, n:'Leather Boots',    t:'boots',  cls:'all', icon:'👢', tier:'r', def:6, dexB:2, cost:160 },
  { id:23, n:'Greaves',          t:'boots',  cls:'all', icon:'👢', tier:'e', def:10, dexB:4, cost:380 },
  { id:24, n:'Copper Ring',      t:'ring',    cls:'all', icon:'💍', tier:'c', atk:2,  intB:2,  cost:60  },
  { id:25, n:'Silver Ring',      t:'ring',    cls:'all', icon:'💍', tier:'r', atk:4,  intB:4,  cost:180 },
  { id:26, n:'Ruby Ring',        t:'ring',    cls:'all', icon:'💍', tier:'e', atk:7,  intB:7,  cost:420 },
  { id:27, n:'Diamond Ring',     t:'ring',    cls:'all', icon:'💎', tier:'l', atk:11, intB:11, fireRes:8, iceRes:8, lightningRes:8, cost:900 },
  { id:28, n:'Blessed Scroll',   t:'scroll',    cls:'all', icon:'📜', tier:'c', cost:200 },
  { id:29, n:'HP Potion',        t:'hp_potion', cls:'all', icon:'🧪', heal:40, cost:30  },
  { id:30, n:'MP Potion',        t:'mp_potion', cls:'all', icon:'💧', mana:40, cost:25  },
  // ── WARRIOR ──
  { id:31, n:'Iron Broadsword',   t:'weapon', cls:'warrior', icon:'⚔️', tier:'c', atk:15, reqStat:'str', reqVal:8,  reqLv:1,  cost:120 },
  { id:32, n:'Wooden Club',       t:'weapon', cls:'warrior', icon:'🏏', tier:'c', atk:10, reqStat:'str', reqVal:5,  reqLv:1,  cost:60  },
  { id:33, n:'Bronze Helmet',     t:'helmet', cls:'warrior', icon:'🪖', tier:'c', def:8,  reqStat:'str', reqVal:8,  reqLv:1,  cost:80  },
  { id:34, n:'Training Shield',   t:'shield', cls:'warrior', icon:'🛡️', tier:'c', def:10, reqStat:'str', reqVal:8,  reqLv:1,  cost:90  },
  { id:35, n:'Glave Polearm',     t:'weapon', cls:'warrior', icon:'🔱', tier:'r', atk:45, reqStat:'str', reqVal:35, reqLv:15, cost:400 },
  { id:36, n:'Chitin Pauldron',   t:'armor',  cls:'warrior', icon:'🦺', tier:'r', def:35, hpB:40,  reqStat:'str', reqVal:30, reqLv:12, cost:380 },
  { id:37, n:'Iron Shield',       t:'shield', cls:'warrior', icon:'🛡️', tier:'r', def:25, reqStat:'str', reqVal:25, reqLv:10, cost:280 },
  { id:38, n:'Steel Gauntlets',   t:'gloves', cls:'warrior', icon:'🧤', tier:'r', def:18, hpB:20,  reqStat:'str', reqVal:20, reqLv:8,  cost:220 },
  { id:39, n:'Raptor Scythe',     t:'weapon', cls:'warrior', icon:'🔪', tier:'e', atk:85, reqStat:'str', reqVal:65, reqLv:30, cost:900 },
  { id:40, n:'Iron Impact Mace',  t:'weapon', cls:'warrior', icon:'🔨', tier:'e', atk:90, reqStat:'str', reqVal:75, reqLv:35, cost:1000 },
  { id:41, n:'Shell Armor Chest', t:'armor',  cls:'warrior', icon:'🛡️', tier:'e', def:65, hpB:80,  reqStat:'str', reqVal:70, reqLv:32, cost:950 },
  { id:42, n:'Giant Cleaver',     t:'weapon', cls:'warrior', icon:'🪓', tier:'e', atk:100,reqStat:'str', reqVal:80, reqLv:38, cost:1100 },
  { id:43, n:'Dragon Slayer Claymore', t:'weapon', cls:'warrior', icon:'🗡️', tier:'l', atk:140,hpB:100, reqStat:'str', reqVal:95,  reqLv:45, cost:2500 },
  { id:44, n:'Dread Shield',      t:'shield', cls:'warrior', icon:'🛡️', tier:'l', def:110, reqStat:'str', reqVal:90, reqLv:42, cost:2200 },
  { id:45, n:"Titan's Plate Armor",t:'armor', cls:'warrior', icon:'🛡️', tier:'l', def:120,hpB:180, reqStat:'str', reqVal:105,reqLv:50, cost:3000 },
  { id:46, n:'Hell Breaker',      t:'weapon', cls:'warrior', icon:'💀', tier:'u', atk:180, reqStat:'str', reqVal:130,reqLv:60, cost:5000 },
  { id:47, n:'Gigantic Axe',      t:'weapon', cls:'warrior', icon:'🪓', tier:'u', atk:195,hpB:200, reqStat:'str', reqVal:140,reqLv:65, cost:5500 },
  { id:48, n:'Blade of the Fallen King', t:'weapon', cls:'warrior', icon:'👑', tier:'u', atk:210, reqStat:'str', reqVal:150,reqLv:70, cost:6000 },
  // ── ASSASSIN ──
  { id:49, n:'Hunter Dagger',    t:'weapon', cls:'assassin',icon:'🗡️', tier:'c', atk:12, reqStat:'dex', reqVal:8,  reqLv:5,  cost:200 },
  { id:50, n:'Short Bow',        t:'weapon', cls:'archer', icon:'🏹', tier:'c', atk:14, reqStat:'dex', reqVal:9,  reqLv:3,  cost:180 },
  { id:51, n:'Leather Hood',      t:'helmet', cls:'all', icon:'🧢', tier:'c', def:6,  reqStat:'dex', reqVal:8,  reqLv:1,  cost:60  },
  { id:52, n:'Horn Bow',         t:'weapon', cls:'archer', icon:'🏹', tier:'r', atk:40, reqStat:'dex', reqVal:25, reqLv:12, cost:380 },
  { id:53, n:'Mirage Dagger',    t:'weapon', cls:'assassin',icon:'🗡️', tier:'r', atk:48, reqStat:'dex', reqVal:28, reqLv:14, cost:420 },
  { id:54, n:'Crimson Leather Vest',t:'armor',cls:'all', icon:'🦺', tier:'r', def:25, dexB:3, reqStat:'dex', reqVal:28, reqLv:12, cost:350 },
  { id:55, n:'Shard Dagger',      t:'weapon', cls:'assassin', icon:'🔪', tier:'e', atk:75, reqStat:'dex', reqVal:60, reqLv:28, cost:880 },
  { id:56, n:'Iron Bow',          t:'weapon', cls:'archer', icon:'🏹', tier:'e', atk:80, reqStat:'dex', reqVal:65, reqLv:30, cost:920 },
  { id:57, n:'Chitin Leather Suit', t:'armor',  cls:'assassin', icon:'🦺', tier:'e', def:55, reqStat:'dex', reqVal:70, reqLv:35, cost:980 },
  { id:58, n:'Eagle Eye Bow',     t:'weapon', cls:'archer', icon:'🏹', tier:'l', atk:125,reqStat:'dex', reqVal:90, reqLv:45, cost:2400 },
  { id:59, n:'Mythic Chitin Shell',t:'armor',cls:'assassin', icon:'🛡️', tier:'l', def:85, reqStat:'dex', reqVal:95, reqLv:48, cost:2800 },
  { id:60, n:'Dark Vane Dagger',  t:'weapon', cls:'assassin', icon:'🗡️', tier:'u', atk:160,reqStat:'dex', reqVal:125,reqLv:60, cost:4800 },
  { id:61, n:'Bow of Destruction',t:'weapon', cls:'archer', icon:'🏹', tier:'u', atk:175,reqStat:'dex', reqVal:135,reqLv:65, cost:5200 },
  // ── MAGE ──
  { id:62, n:'Apprentice Staff',  t:'weapon', cls:'mage', icon:'🪄', tier:'c', atk:18, mana:20,  reqStat:'int', reqVal:10, reqLv:1,  cost:100 },
  { id:63, n:'Wooden Wand',       t:'weapon', cls:'mage', icon:'🪄', tier:'c', atk:12, reqStat:'int', reqVal:5,  reqLv:1,  cost:60  },
  { id:64, n:'Cotton Robe',       t:'armor',  cls:'mage', icon:'👘', tier:'c', def:5,  mana:15,  reqStat:'int', reqVal:8,  reqLv:1,  cost:70  },
  { id:65, n:'Salamander Staff',  t:'weapon', cls:'mage', icon:'🪄', tier:'r', atk:42, reqStat:'int', reqVal:32, reqLv:15, cost:400 },
  { id:66, n:'Viper Wand',        t:'weapon', cls:'mage', icon:'🪄', tier:'r', atk:38, reqStat:'int', reqVal:30, reqLv:12, cost:360 },
  { id:67, n:'Mystic Robe',       t:'armor',  cls:'mage', icon:'👘', tier:'r', def:15, reqStat:'int', reqVal:25, reqLv:10, cost:340 },
  { id:68, n:'Elixir Staff',      t:'weapon', cls:'mage', icon:'🪄', tier:'e', atk:80, reqStat:'int', reqVal:55, reqLv:28, cost:880 },
  { id:69, n:'Crystal Staff',     t:'weapon', cls:'mage', icon:'🔮', tier:'e', atk:88, mana:80,  reqStat:'int', reqVal:68, reqLv:32, cost:950 },
  { id:70, n:'Crimson Robe',      t:'armor',  cls:'mage', icon:'👘', tier:'e', def:35, mana:100, reqStat:'int', reqVal:60, reqLv:30, cost:900 },
  { id:71, n:'Archon Flame Robe', t:'armor',  cls:'mage', icon:'👘', tier:'l', def:45, mana:120, reqStat:'int', reqVal:85, reqLv:42, cost:2600 },
  { id:72, n:'Lycaon Staff',      t:'weapon', cls:'mage', icon:'🪄', tier:'l', atk:130,reqStat:'int', reqVal:95, reqLv:48, cost:2800 },
  { id:73, n:'Scorching Staff',   t:'weapon', cls:'mage', icon:'🔥', tier:'u', atk:150,mana:200, reqStat:'int', reqVal:120,reqLv:60, cost:5000 },
  { id:74, n:'Staff of Destruction',t:'weapon',cls:'mage', icon:'💥', tier:'u', atk:185,mana:250, reqStat:'int', reqVal:140,reqLv:68, cost:5800 },
  // ── PRIEST ──
  { id:75, n:'Wooden Mace',        t:'weapon', cls:'priest', icon:'🔨', tier:'c', atk:10, reqStat:'int', reqVal:8,  reqLv:1,  cost:80  },
  { id:76, n:'Buckler Shield',     t:'shield', cls:'priest', icon:'🛡️', tier:'c', def:12, reqStat:'int', reqVal:8,  reqLv:1,  cost:70  },
  { id:77, n:'Priest Novice Robe', t:'armor',  cls:'priest', icon:'👘', tier:'c', def:8,  mana:10,    reqStat:'int', reqVal:8,  reqLv:1,  cost:70  },
  { id:78, n:'Holy Mace',          t:'weapon', cls:'priest', icon:'🔨', tier:'r', atk:35, reqStat:'int', reqVal:28, reqLv:12, cost:360 },
  { id:79, n:'Tower Shield of Grace',t:'shield',cls:'priest',icon:'🛡️', tier:'r', def:40, reqStat:'int', reqVal:30, reqLv:14, cost:380 },
  { id:80, n:'Cleric Cap',         t:'helmet', cls:'priest', icon:'🧢', tier:'r', def:18, mana:30,    reqStat:'int', reqVal:25, reqLv:10, cost:320 },
  { id:81, n:'Iron Mace of Judgment',t:'weapon',cls:'priest',icon:'🔨', tier:'e', atk:60, reqStat:'int', reqVal:60, reqLv:28, cost:880 },
  { id:82, n:'Chitin Shield',      t:'shield', cls:'priest', icon:'🛡️', tier:'e', def:70, reqStat:'int', reqVal:65, reqLv:32, cost:920 },
  { id:83, n:'Priest Shell Vest',  t:'armor',  cls:'priest', icon:'🦺', tier:'e', def:60, hpB:50,     reqStat:'int', reqVal:70, reqLv:35, cost:980 },
  { id:84, n:'Divine Aegis Shield',t:'shield', cls:'priest', icon:'🛡️', tier:'l', def:90, hpB:120,   reqStat:'int', reqVal:90, reqLv:45, cost:2600 },
  { id:85, n:'Holy Animor',        t:'weapon', cls:'priest', icon:'⚜️', tier:'l', atk:115,reqStat:'int', reqVal:95, reqLv:48, cost:2800 },
  { id:86, n:'Smite Hammer',       t:'weapon', cls:'priest', icon:'🔨', tier:'u', atk:130,reqStat:'int', reqVal:125,reqLv:60, cost:5000 },
  { id:87, n:'Shield of Seven Heavens',t:'shield',cls:'priest',icon:'✨', tier:'u', def:140,reqStat:'int', reqVal:135,reqLv:65, cost:5500 },
  // ── ACCESSORIES ──
  { id:88, n:'Iron Gauntlet',     t:'gauntlet',cls:'all', icon:'🤖', tier:'c', def:3, hpB:5,  cost:55  },
  { id:89, n:'Steel Gauntlet',    t:'gauntlet',cls:'all', icon:'🤖', tier:'r', def:6, hpB:12, cost:170 },
  { id:90, n:'Mythril Gauntlet',  t:'gauntlet',cls:'all', icon:'🤖', tier:'e', def:10,hpB:22, cost:400 },
  { id:91, n:'Leather Pauldron',  t:'pauldron',cls:'all',icon:'🦺', tier:'c', def:3, atk:2,  cost:55  },
  { id:92, n:'Iron Pauldron',     t:'pauldron',cls:'all',icon:'🦺', tier:'r', def:6, atk:4,  cost:170 },
  { id:93, n:'War Pauldron',      t:'pauldron',cls:'all',icon:'🦺', tier:'e', def:10,atk:7,  cost:400 },
  { id:94, n:'Copper Earring',    t:'earring',cls:'all',icon:'💎', tier:'c', mana:10, intB:1, cost:45  },
  { id:95, n:'Silver Earring',    t:'earring',cls:'all',icon:'💎', tier:'r', mana:20, intB:3, cost:140 },
  { id:96, n:'Ruby Pendant',      t:'pendant',cls:'all',icon:'📿', tier:'r', hpB:25, atk:5,   cost:200 },
  { id:97, n:'Dragon Pendant',    t:'pendant',cls:'all',icon:'📿', tier:'e', hpB:50, atk:10,  cost:450 },
  { id:98, n:'Iron Belt',         t:'belt',   cls:'all',icon:'⛓️', tier:'c', def:2, hpB:10,  cost:50  },
  { id:99, n:'War Belt',          t:'belt',   cls:'all',icon:'⛓️', tier:'r', def:5, hpB:20,  cost:160 },
  // ── Potion tiers ──
  { id:100, n:'Small HP Potion', t:'hp_potion', cls:'all', icon:'🧪', heal:25, cost:15  },
  { id:101, n:'Large HP Potion', t:'hp_potion', cls:'all', icon:'🧪', heal:80, cost:55  },
  { id:102, n:'Small MP Potion', t:'mp_potion', cls:'all', icon:'💧', mana:25, cost:12  },
  { id:103, n:'Large MP Potion', t:'mp_potion', cls:'all', icon:'💧', mana:80, cost:45  },
  { id:104, n:'Speed Potion',   t:'speed_potion', cls:'all', icon:'⚡', desc:'+5 SPD for 60 minutes', cost:50  },

  // ── Premium potion tiers (scale with high-level HP/MP pools) ──
  { id:124, n:'Greater HP Potion', t:'hp_potion', cls:'all', icon:'🧪', heal:250, cost:140 },
  { id:125, n:'Major HP Potion',   t:'hp_potion', cls:'all', icon:'🧪', heal:700, cost:340 },
  { id:126, n:'Supreme HP Elixir', t:'hp_potion', cls:'all', icon:'🧪', healPct:0.5, cost:900, desc:'Restores 50% of Max HP' },
  { id:127, n:'Greater MP Potion', t:'mp_potion', cls:'all', icon:'💧', mana:200, cost:120 },
  { id:128, n:'Major MP Potion',   t:'mp_potion', cls:'all', icon:'💧', mana:550, cost:300 },
  { id:129, n:'Supreme MP Elixir', t:'mp_potion', cls:'all', icon:'💧', manaPct:0.5, cost:800, desc:'Restores 50% of Max MP' },

  // ── Trade-off Arsenal (Lv.45 Legendary — same tier, different pros/cons) ──
  { id:105, n:'Glass Cannon Blade', t:'weapon', cls:'warrior', icon:'⚔️', tier:'l', atk:170, reqStat:'str', reqVal:95,  reqLv:45, cost:3000, dmgTakenB:0.35, desc:'Massive ATK, but you take +35% damage' },
  { id:106, n:'Swift Daggers',      t:'weapon', cls:'assassin',icon:'🗡️', tier:'l', atk:105, reqStat:'dex', reqVal:95,  reqLv:45, cost:3000, atkSpdB:0.5, desc:'+50% attack speed, lower ATK' },
  { id:107, n:'Marksman Longbow',   t:'weapon', cls:'archer', icon:'🏹', tier:'l', atk:115, reqStat:'dex', reqVal:95,  reqLv:45, cost:3000, rangeB:6, desc:'+6 attack range, lower ATK' },
  { id:108, n:"Gambler's Staff",     t:'weapon', cls:'mage', icon:'🪄', tier:'l', atk:120, reqStat:'int', reqVal:95,  reqLv:45, cost:3000, procRateB:0.75, desc:'+75% proc chance, lower ATK' },
  { id:109, n:"Executioner's Maul",  t:'weapon', cls:'priest', icon:'🔨', tier:'l', atk:145, reqStat:'int', reqVal:95,  reqLv:45, cost:3000, atkSpdB:-0.25, desc:'Heavy hits, but -25% attack speed' },
  { id:110, n:'Berserker Pendant',  t:'pendant', cls:'all', icon:'📿', tier:'l', atk:30, reqLv:45, cost:2600, dmgTakenB:0.25, desc:'+ATK, but you take +25% damage' },
  { id:111, n:'Bulwark Shell',      t:'shield', cls:'all', icon:'🛡️', tier:'l', def:150, reqLv:45, cost:2600, atkSpdB:-0.3, desc:'Huge DEF, but -30% attack speed' },

  // ── Eslant Conqueror set (Lv.45+) ──
  { id:112, n:'Eslant Warplate',    t:'armor',  cls:'warrior', icon:'🛡️', tier:'l', def:110, hpB:160, fireRes:10, reqStat:'str', reqVal:100, reqLv:46, cost:2800 },
  { id:113, n:'Eslant Helm',        t:'helmet', cls:'all', icon:'⛑️', tier:'l', def:50, hpB:80, fireRes:8,  reqLv:45, cost:2200 },
  { id:114, n:'Eslant Greaves',     t:'boots',  cls:'all', icon:'👢', tier:'l', def:35, dexB:6, reqLv:45, cost:2000 },
  { id:115, n:'Eslant Gauntlets',   t:'gloves', cls:'all', icon:'🧤', tier:'l', atk:18, dexB:4, reqLv:45, cost:2000 },
  { id:116, n:'Eslant War Belt',    t:'belt',   cls:'all', icon:'⛓️', tier:'l', def:22, hpB:60, reqLv:45, cost:2000 },
  { id:117, n:'Eslant Signet',      t:'ring',   cls:'all', icon:'💍', tier:'l', atk:16, intB:4, fireRes:6, reqLv:45, cost:2200 },

  // ── Chaos Sovereign set (Lv.50+) ──
  { id:118, n:'Chaos Crown',        t:'helmet',  cls:'all', icon:'👑', tier:'l', def:65, hpB:120, lightningRes:10, reqLv:50, cost:3200 },
  { id:119, n:'Chaos Plate',        t:'armor',   cls:'all', icon:'🛡️', tier:'l', def:130, hpB:220, lightningRes:12, reqLv:51, cost:3600 },
  { id:120, n:'Chaos Pauldron',     t:'pauldron',cls:'all', icon:'🦺', tier:'l', def:40, atk:14, reqLv:50, cost:2600 },
  { id:121, n:'Chaos Greaves',      t:'boots',   cls:'all', icon:'👢', tier:'l', def:45, dexB:8, reqLv:50, cost:2600 },
  { id:122, n:'Chaos Loop',         t:'ring',    cls:'all', icon:'💍', tier:'l', atk:22, intB:6, lightningRes:8, reqLv:50, cost:2800 },
  { id:123, n:'Chaos Pendant',      t:'pendant', cls:'all', icon:'📿', tier:'l', hpB:140, atk:18, reqLv:52, cost:3400 }
];

// Regional sidegrades between early rare gear and level 28 epic weapons.
ITEMS.push(...[
  {
    "id": 130,
    "n": "Moonward Longsword",
    "t": "weapon",
    "cls": "warrior",
    "icon": "⚔️",
    "atk": 59,
    "strB": 3,
    "tier": "r",
    "region": "moonfen",
    "reqLv": 18,
    "cost": 610,
    "desc": "Moonfen craftsmanship: pale silver, jade inlays and crescent emblems."
  },
  {
    "id": 131,
    "n": "Wispfang Dagger",
    "t": "weapon",
    "cls": "assassin",
    "icon": "🗡️",
    "atk": 61,
    "dexB": 2,
    "tier": "r",
    "region": "moonfen",
    "reqLv": 18,
    "cost": 610,
    "desc": "Moonfen craftsmanship: pale silver, jade inlays and crescent emblems."
  },
  {
    "id": 132,
    "n": "Moonwing Bow",
    "t": "weapon",
    "cls": "archer",
    "icon": "🏹",
    "atk": 57,
    "dexB": 3,
    "tier": "r",
    "region": "moonfen",
    "reqLv": 18,
    "cost": 610,
    "desc": "Moonfen craftsmanship: pale silver, jade inlays and crescent emblems."
  },
  {
    "id": 133,
    "n": "Lanternbloom Staff",
    "t": "weapon",
    "cls": "mage",
    "icon": "🪄",
    "atk": 57,
    "intB": 3,
    "mana": 25,
    "tier": "r",
    "region": "moonfen",
    "reqLv": 18,
    "cost": 610,
    "desc": "Moonfen craftsmanship: pale silver, jade inlays and crescent emblems."
  },
  {
    "id": 134,
    "n": "Aurelith Scepter",
    "t": "weapon",
    "cls": "priest",
    "icon": "🔨",
    "atk": 46,
    "intB": 3,
    "hpB": 20,
    "tier": "r",
    "region": "moonfen",
    "reqLv": 18,
    "cost": 610,
    "desc": "Moonfen craftsmanship: pale silver, jade inlays and crescent emblems."
  },
  {
    "id": 135,
    "n": "Rootwoven Mantle",
    "t": "armor",
    "cls": "all",
    "icon": "🦺",
    "def": 29,
    "hpB": 32,
    "tier": "r",
    "region": "moonfen",
    "reqLv": 16,
    "cost": 460,
    "desc": "Moonfen craftsmanship: pale silver, jade inlays and crescent emblems."
  },
  {
    "id": 136,
    "n": "Moonwarden Helm",
    "t": "helmet",
    "cls": "all",
    "icon": "👑",
    "def": 18,
    "mana": 20,
    "tier": "r",
    "region": "moonfen",
    "reqLv": 16,
    "cost": 460,
    "desc": "Moonfen craftsmanship: pale silver, jade inlays and crescent emblems."
  },
  {
    "id": 137,
    "n": "Fenstrider Boots",
    "t": "boots",
    "cls": "all",
    "icon": "👢",
    "def": 12,
    "dexB": 3,
    "tier": "r",
    "region": "moonfen",
    "reqLv": 16,
    "cost": 460,
    "desc": "Moonfen craftsmanship: pale silver, jade inlays and crescent emblems."
  },
  {
    "id": 138,
    "n": "Aurelith Aegis",
    "t": "shield",
    "cls": "all",
    "icon": "🛡️",
    "def": 39,
    "hpB": 24,
    "tier": "r",
    "region": "moonfen",
    "reqLv": 16,
    "cost": 460,
    "desc": "Moonfen craftsmanship: pale silver, jade inlays and crescent emblems."
  },
  {
    "id": 139,
    "n": "Lantern Tear",
    "t": "pendant",
    "cls": "all",
    "icon": "📿",
    "def": 7,
    "hpB": 36,
    "mana": 28,
    "tier": "r",
    "region": "moonfen",
    "reqLv": 16,
    "cost": 460,
    "desc": "Moonfen craftsmanship: pale silver, jade inlays and crescent emblems."
  }
]);

// ── On-hit proc affixes (unique & legendary items) ──
const PROCS = {
  // ── Unique procs (strong & specific) ──
  execute: { n: 'Executioner', icon: '💀', chance: 1, passive: true,
    desc: 'Deal +40% damage to enemies below 25% HP' },
  cleave: { n: 'Whirlwind Cleave', icon: '🪓', chance: 0.22, clr: 0xff8844,
    desc: '22% chance to strike nearby enemies for 50% damage',
    effect: function(m, dmg) {
      var hit = 0;
      for (var i = 0; i < mobs.length; i++) {
        var nm = mobs[i];
        if (!nm.alive || nm === m) continue;
        if (m.go.position.distanceTo(nm.go.position) <= 4) {
          dmgMob(nm, Math.floor(dmg * 0.5), 'none', {});
          hit++;
        }
      }
      if (hit > 0) addShake(0.12);
    } },
  soulvamp: { n: 'Soul Drain', icon: '🩸', chance: 0.25, clr: 0xff2244,
    desc: '25% chance to heal 15% of damage and bleed the target',
    effect: function(m, dmg) {
      var heal = Math.max(1, Math.floor(dmg * 0.15));
      P.hp = Math.min(P.mhp, P.hp + heal);
      dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2.2, 0)), -heal, null, false);
      applyStatus(m, 'poison', 4);
    } },
  grievous: { n: 'Grievous Wounds', icon: '🩸', chance: 0.3, clr: 0xaa1111,
    desc: '30% chance to inflict heavy bleeding (poison DoT)',
    effect: function(m, dmg) { applyStatus(m, 'poison', 5); } },
  detonate: { n: 'Detonation', icon: '💥', chance: 0.15, clr: 0xff8822,
    desc: '15% chance to explode for 80% AoE damage',
    effect: function(m, dmg) {
      spawnExplosion(m.go.position, 0xff8822, 16, 5);
      addShake(0.25); addHitStop(0.05);
      for (var i = 0; i < mobs.length; i++) {
        var nm = mobs[i];
        if (!nm.alive || nm === m) continue;
        if (m.go.position.distanceTo(nm.go.position) <= 5) dmgMob(nm, Math.floor(dmg * 0.8), 'fire', {});
      }
    } },
  stormcall: { n: 'Storm Arc', icon: '⚡', chance: 0.2, clr: 0xffff44,
    desc: '20% chance to chain lightning to 3 nearby enemies (60%)',
    effect: function(m, dmg) {
      var hit = 0;
      for (var i = 0; i < mobs.length && hit < 3; i++) {
        var nm = mobs[i];
        if (!nm.alive || nm === m) continue;
        if (m.go.position.distanceTo(nm.go.position) <= 6) {
          dmgMob(nm, Math.floor(dmg * 0.6), 'lightning', {});
          hit++;
        }
      }
      if (hit > 0) addShake(0.1);
    } },
  inferno: { n: 'Inferno', icon: '🔥', chance: 0.2, clr: 0xff6600,
    desc: '20% chance to burn the target and nearby enemies',
    effect: function(m, dmg) {
      applyStatus(m, 'burn', 4);
      for (var i = 0; i < mobs.length; i++) {
        var nm = mobs[i];
        if (!nm.alive || nm === m) continue;
        if (m.go.position.distanceTo(nm.go.position) <= 4) applyStatus(nm, 'burn', 3);
      }
    } },
  holyfire: { n: 'Holy Fire', icon: '✨', chance: 0.25, clr: 0xffee88,
    desc: '25% chance to smite for 150% damage and heal 8% HP',
    effect: function(m, dmg) {
      dmgMob(m, Math.floor(dmg * 1.5), 'lightning', { crit: true });
      P.hp = Math.min(P.mhp, P.hp + Math.floor(P.mhp * 0.08));
      addShake(0.15);
    } },
  divineward: { n: 'Divine Ward', icon: '🛡️', chance: 0.2, clr: 0x88aaff,
    desc: '20% chance to heal 10% HP and gain +40% DEF for 4s',
    effect: function(m, dmg) {
      var heal = Math.floor(P.mhp * 0.10);
      P.hp = Math.min(P.mhp, P.hp + heal);
      dmgNum(P.go.position.clone().add(new THREE.Vector3(0, 2.2, 0)), -heal, null, false);
      P.buffs = P.buffs || [];
      P.buffs = P.buffs.filter(function(b) { return b.name !== 'Divine Ward'; });
      recalc(); // get DEF without any existing Divine Ward so it doesn't compound
      P.buffs.push({ name: 'Divine Ward', icon: '🛡️', stat: 'def', val: Math.floor(P.def * 0.4), dur: 4, timer: 4, clr: 0x88aaff });
      recalc();
    } },

  // ── Legendary procs (shared, moderate) ──
  manaleech: { n: 'Arcane Echo', icon: '💧', chance: 0.3, clr: 0x4488ff,
    desc: '30% chance to restore 6% max mana',
    effect: function(m, dmg) { P.mana = Math.min(P.mmana, P.mana + Math.floor(P.mmana * 0.06)); } },
  ignite: { n: 'Dragonfire', icon: '🔥', chance: 0.3, clr: 0xff6600,
    desc: '30% chance to burn the target',
    effect: function(m, dmg) { applyStatus(m, 'burn', 3); } },
  stun: { n: 'Concussive', icon: '💫', chance: 0.15, clr: 0xffff44,
    desc: '15% chance to stun the target',
    effect: function(m, dmg) { applyStatus(m, 'stun', 1.5); } },
  fury: { n: 'Bloodrage', icon: '🔥', chance: 0.2, clr: 0xff4422,
    desc: '20% chance to gain +50% ATK for 4s',
    effect: function(m, dmg) {
      P.buffs = P.buffs || [];
      P.buffs = P.buffs.filter(function(b) { return b.name !== 'Bloodrage'; });
      recalc(); // get ATK without any existing Bloodrage so it doesn't compound
      P.buffs.push({ name: 'Bloodrage', icon: '🔥', stat: 'atk', val: Math.floor(P.atk * 0.5), dur: 4, timer: 4, clr: 0xff4422 });
      recalc();
    } },
  aegis: { n: 'Aegis', icon: '🛡️', chance: 0.2, clr: 0x88aaff,
    desc: '20% chance to gain +40% DEF for 4s',
    effect: function(m, dmg) {
      P.buffs = P.buffs || [];
      P.buffs = P.buffs.filter(function(b) { return b.name !== 'Aegis'; });
      recalc(); // get DEF without any existing Aegis so it doesn't compound
      P.buffs.push({ name: 'Aegis', icon: '🛡️', stat: 'def', val: Math.floor(P.def * 0.4), dur: 4, timer: 4, clr: 0x88aaff });
      recalc();
    } },
  bleed: { n: 'Deep Wounds', icon: '🩸', chance: 0.3, clr: 0xaa2222,
    desc: '30% chance to make the target bleed (poison DoT)',
    effect: function(m, dmg) { applyStatus(m, 'poison', 4); } },
  frost: { n: 'Frostbite', icon: '❄️', chance: 0.18, clr: 0x44aaff,
    desc: '18% chance to freeze the target',
    effect: function(m, dmg) { applyStatus(m, 'freeze', 2); } }
};

// Assign on-hit procs to unique & legendary items by id
(function() {
  var procMap = {
    // Legendary
    27: 'manaleech', 43: 'ignite', 44: 'stun', 45: 'fury', 58: 'bleed',
    59: 'aegis', 71: 'ignite', 72: 'frost', 84: 'aegis', 85: 'stun',
    // Unique
    46: 'execute', 47: 'cleave', 48: 'soulvamp', 60: 'grievous', 61: 'detonate',
    73: 'inferno', 74: 'stormcall', 86: 'holyfire', 87: 'divineward'
  };
  ITEMS.forEach(function(it) {
    if (procMap[it.id]) it.proc = procMap[it.id];
  });
})();

// ── Elemental enchants (weapon burns at +7 and above) ──
const ENCHANTS = {
  flame:     { n: 'Flame',     icon: '🔥', clr: 0xff6600, elem: 'fire' },
  glacier:   { n: 'Glacier',   icon: '❄️', clr: 0x44aaff, elem: 'ice' },
  lightning: { n: 'Lightning', icon: '⚡', clr: 0xffff44, elem: 'lightning' },
  poison:    { n: 'Poison',    icon: '☠️', clr: 0x44ff44, elem: 'poison' }
};

// Thematic enchants for iconic weapons; everything else derives by id (stable per item)
(function() {
  var ench = {
    46: 'flame', 47: 'flame', 48: 'glacier',       // warrior uniques
    60: 'poison', 61: 'lightning',                 // assassin uniques
    73: 'flame', 74: 'lightning',                  // mage uniques
    86: 'lightning', 87: 'glacier',                // priest uniques
    43: 'flame', 58: 'lightning', 72: 'glacier', 85: 'flame', // legendaries
    5: 'poison', 35: 'flame', 39: 'poison', 40: 'lightning', 42: 'flame', 55: 'poison', 56: 'glacier', 69: 'glacier', 68: 'poison', 81: 'lightning', 83: 'lightning', 78: 'flame'
  };
  ITEMS.forEach(function(it) {
    if (ench[it.id] !== undefined) it.enchant = ench[it.id];
  });
})();

// Every item has a stable enchant (explicit or derived from id)
function itemEnchant(it) {
  if (!it) return null;
  if (it.enchant) return it.enchant;
  if (it.id === undefined) return null;
  var table = ['flame', 'glacier', 'lightning', 'poison'];
  return table[it.id % table.length];
}

// The equipped weapon's enchant when upgraded to +7 or higher
function weaponEnchantInfo() {
  if (typeof equip === 'undefined' || !equip.weapon1) return null;
  var w = equip.weapon1;
  if ((w.upg || 0) < 7) return null;
  var enc = itemEnchant(w);
  return ENCHANTS[enc] || null;
}

// ── Item Sets ──
const ITEM_SETS = {
  volcanic: {
    name: 'Volcanic Fury', icon: '🌋', clr: 0xff6633,
    items: [12,13,14,41,45,91,92,93,27,97], // armors + pauldrons + ring + pendant (fire-themed)
    bonus: { fireRes: 20, atk: 10, desc: '+10 ATK, +20 Fire Resist' },
    minPieces: 3
  },
  frostborn: {
    name: 'Frostborn', icon: '❄️', clr: 0x44aaff,
    items: [15,16,17,88,89,90,98,99],
    bonus: { iceRes: 20, def: 15, desc: '+15 DEF, +20 Ice Resist' },
    minPieces: 3
  },
  stormcaller: {
    name: 'Stormcaller', icon: '⚡', clr: 0xffff44,
    items: [18,19,20,21,22,23,24,25,26],
    bonus: { lightningRes: 20, atk: 15, desc: '+15 ATK, +20 Lightning Resist' },
    minPieces: 3
  },
  shadow: {
    name: 'Shadow Veil', icon: '🌑', clr: 0x9944cc,
    items: [27,39,49,50,77,94,95,96,97],
    bonus: { atk: 25, hpB: 100, desc: '+25 ATK, +100 HP' },
    minPieces: 3
  },
  eslant_conqueror: {
    name: 'Eslant Conqueror', icon: '🏜️', clr: 0xff8844,
    items: [112,113,114,115,116,117],
    bonus: { atk: 35, def: 35, hpB: 250, fireRes: 10, desc: '+35 ATK, +35 DEF, +250 HP, +10 Fire Resist' },
    minPieces: 3
  },
  chaos_sovereign: {
    name: 'Chaos Sovereign', icon: '🌀', clr: 0xaa44ff,
    items: [118,119,120,121,122,123],
    bonus: { atk: 55, def: 45, hpB: 380, lightningRes: 15, desc: '+55 ATK, +45 DEF, +380 HP, +15 Lightning Resist' },
    minPieces: 3
  }
};

function getActiveSetBonus(eq) {
  eq = eq || equip;
  var equippedIds = [];
  for (var k in eq) { if (eq[k]) equippedIds.push(eq[k].id); }
  var best = null;
  for (var sn in ITEM_SETS) {
    var set = ITEM_SETS[sn];
    var count = 0;
    for (var i = 0; i < set.items.length; i++) {
      if (equippedIds.indexOf(set.items[i]) >= 0) count++;
    }
    if (count >= set.minPieces) {
      if (!best || count > best.count) best = { set: set, count: count, name: sn };
    }
  }
  return best;
}

// Find which set (if any) an item belongs to
function findSetForItem(itemId) {
  for (var sn in ITEM_SETS) {
    if (ITEM_SETS[sn].items.indexOf(itemId) >= 0) return { name: sn, set: ITEM_SETS[sn] };
  }
  return null;
}

function equippedSetCount(set,eq) {
  return new Set(Object.values(eq||equip).filter(it=>it&&set.items.includes(it.id)).map(it=>it.id)).size;
}
function setBonusDescription(set) {
  var labels={atk:'ATK',def:'DEF',hpB:'Max HP',fireRes:'Fire resistance',iceRes:'Ice resistance',lightningRes:'Lightning resistance',poisonRes:'Poison resistance'};
  return Object.entries(labels).filter(([key])=>set.bonus[key]).map(([key,label])=>'+'+set.bonus[key]+(/Res$/.test(key)?'%':'')+' '+label).join(' · ');
}
function itemSetDescription(it,eq) {
  eq=eq||equip;var active=getActiveSetBonus(eq);
  return Object.entries(ITEM_SETS).filter(([,set])=>set.items.includes(it.id)).map(([key,set])=>{
    var count=equippedSetCount(set,eq),state=active?.name===key?'ACTIVE':count>=set.minPieces?'Ready; another set is active':'Needs '+Math.max(0,set.minPieces-count)+' more distinct pieces';
    return set.name+' — '+count+'/'+set.minPieces+' · '+state+'\n'+set.minPieces+' pieces: '+setBonusDescription(set);
  }).join('\n');
}

function itemColor(it) { return TIERS[it.tier] ? TIERS[it.tier].clr : 0x999999; }
function itemTierName(it) { return TIERS[it.tier] ? TIERS[it.tier].n : 'Common'; }

function getItemStats(it) {
  var t = TIERS[it.tier] || TIERS.c; var m = t.mult * upgradeScale(it); var s = '';
  if (it.atk)  s += '⚔️ATK +' + (it.atk * m).toFixed(0) + ' ';
  if (it.def)  s += '🛡️DEF +' + (it.def * m).toFixed(0) + ' ';
  if (it.strB) s += '💪STR +' + (it.strB * m).toFixed(0) + ' ';
  if (it.dexB) s += '🏃DEX +' + (it.dexB * m).toFixed(0) + ' ';
  if (it.intB) s += '📖INT +' + (it.intB * m).toFixed(0) + ' ';
  if (it.hpB)  s += '❤️HP +'  + (it.hpB * m).toFixed(0) + ' ';
  if (it.spdB) s += '🏃SPD +' + (it.spdB * m).toFixed(1) + ' ';
  if (it.mana) s += '💧MP +'  + (it.mana * m).toFixed(0) + ' ';
  if (it.heal) s += '🧪HP +' + it.heal + ' ';
  if (it.healPct) s += '🧪HP +' + Math.round(it.healPct * 100) + '% Max ';
  if (it.manaPct) s += '💧MP +' + Math.round(it.manaPct * 100) + '% Max ';
  if (it.atkSpdB) s += '⚡AS ' + (it.atkSpdB > 0 ? '+' : '') + Math.round(it.atkSpdB * 100) + '% ';
  if (it.rangeB) s += '🎯Range +' + it.rangeB + ' ';
  if (it.dmgTakenB) s += '💔+Taken ' + Math.round(it.dmgTakenB * 100) + '% ';
  if (it.procRateB) s += '✨Proc +' + Math.round(it.procRateB * 100) + '% ';
  for(var key of ['fireRes','iceRes','lightningRes','poisonRes'])if(it[key])s+='+'+(it[key]*itemTraitScale(it)).toFixed(1)+'% '+key.replace('Res',' resistance')+' ';
  return s || 'No stats';
}

function getScaledStat(it, key) {
  var t = TIERS[it.tier] || TIERS.c;
  return (it[key] || 0) * t.mult;
}

// Return numeric stats object for comparison
function parseStats(it) {
  var t = TIERS[it.tier] || TIERS.c; var m = t.mult * upgradeScale(it);
  return {
    ATK: Math.round((it.atk || 0) * m),
    DEF: Math.round((it.def || 0) * m),
    HP: Math.round((it.hpB || 0) * m),
    Mana: Math.round((it.mana || 0) * m),
    SPD: Math.round((it.spdB || 0) * m * 10) / 10
  };
}
