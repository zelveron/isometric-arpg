// ========================================
// ITEMS & TIERS — 88 items across all tiers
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
  { id:3,  n:'Dagger',           t:'weapon', cls:'rogue',   icon:'🔪', tier:'c', atk:7,  dexB:2, reqStat:'dex', reqVal:8,  cost:80  },
  { id:4,  n:'Kris',             t:'weapon', cls:'rogue',   icon:'🗡️', tier:'r', atk:14, dexB:4, reqStat:'dex', reqVal:14, cost:250 },
  { id:5,  n:'Shadow Blade',     t:'weapon', cls:'rogue',   icon:'🌑', tier:'e', atk:22, dexB:7, reqStat:'dex', reqVal:22, cost:550 },
  { id:6,  n:'Apprentice Staff', t:'weapon', cls:'mage',    icon:'🪄', tier:'c', atk:8,  intB:3, reqStat:'int', reqVal:10, cost:80  },
  { id:7,  n:'Wizard Staff',     t:'weapon', cls:'mage',    icon:'🔮', tier:'r', atk:16, intB:5, reqStat:'int', reqVal:16, cost:250 },
  { id:8,  n:'Arcane Staff',     t:'weapon', cls:'mage',    icon:'✨', tier:'e', atk:26, intB:8, reqStat:'int', reqVal:24, cost:550 },
  { id:9,  n:'Holy Club',        t:'weapon', cls:'priest',  icon:'🏏', tier:'c', atk:5,  intB:2, hpB:8,  reqStat:'int', reqVal:8,  cost:80  },
  { id:10, n:'Blessed Mace',     t:'weapon', cls:'priest',  icon:'🔨', tier:'r', atk:10, intB:4, hpB:16, reqStat:'int', reqVal:14, cost:250 },
  { id:11, n:'Divine Scepter',   t:'weapon', cls:'priest',  icon:'👑', tier:'e', atk:17, intB:7, hpB:28, reqStat:'int', reqVal:22, cost:550 },
  { id:12, n:'Leather Armor',    t:'armor',  cls:'all', icon:'🛡️', tier:'c', def:4,  hpB:8,  cost:70  },
  { id:13, n:'Chainmail',        t:'armor',  cls:'all', icon:'🛡️', tier:'r', def:8,  hpB:18, cost:220 },
  { id:14, n:'Plate Armor',      t:'armor',  cls:'all', icon:'🛡️', tier:'e', def:14, hpB:32, cost:500 },
  { id:15, n:'Cloth Cap',        t:'helmet', cls:'all', icon:'🧢', tier:'c', def:2, hpB:4,  cost:50  },
  { id:16, n:'Iron Helm',        t:'helmet', cls:'all', icon:'⛑️', tier:'r', def:4, hpB:10, cost:160 },
  { id:17, n:'Mythril Helm',     t:'helmet', cls:'all', icon:'👑', tier:'e', def:7, hpB:18, cost:380 },
  { id:18, n:'Cloth Gloves',     t:'gloves', cls:'all', icon:'🧤', tier:'c', atk:2, dexB:1, cost:50  },
  { id:19, n:'Leather Gloves',   t:'gloves', cls:'all', icon:'🧤', tier:'r', atk:4, dexB:2, cost:160 },
  { id:20, n:'Gauntlets',        t:'gloves', cls:'all', icon:'🧤', tier:'e', atk:7, dexB:4, cost:380 },
  { id:21, n:'Sandals',          t:'boots',  cls:'all', icon:'👡', tier:'c', spdB:0.3, cost:50  },
  { id:22, n:'Leather Boots',    t:'boots',  cls:'all', icon:'👢', tier:'r', spdB:0.6, cost:160 },
  { id:23, n:'Greaves',          t:'boots',  cls:'all', icon:'👢', tier:'e', spdB:1.0, cost:380 },
  { id:24, n:'Copper Ring',      t:'acc',    cls:'all', icon:'💍', tier:'c', atk:2,  intB:2,  cost:60  },
  { id:25, n:'Silver Ring',      t:'acc',    cls:'all', icon:'💍', tier:'r', atk:4,  intB:4,  cost:180 },
  { id:26, n:'Ruby Ring',        t:'acc',    cls:'all', icon:'💍', tier:'e', atk:7,  intB:7,  cost:420 },
  { id:27, n:'Diamond Ring',     t:'acc',    cls:'all', icon:'💎', tier:'l', atk:11, intB:11, cost:900 },
  { id:28, n:'Blessed Scroll',   t:'scroll',    cls:'all', icon:'📜', tier:'c', cost:200 },
  { id:29, n:'HP Potion',        t:'hp_potion', cls:'all', icon:'🧪', heal:40, cost:30  },
  { id:30, n:'MP Potion',        t:'mp_potion', cls:'all', icon:'💧', mana:40, cost:25  },
  // ── WARRIOR ──
  { id:31, n:'Iron Broadsword',   t:'weapon', cls:'warrior', icon:'⚔️', tier:'c', atk:15, reqStat:'str', reqVal:10, reqLv:1,  cost:120 },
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
  // ── ROGUE ──
  { id:49, n:'Hunter Dagger',     t:'weapon', cls:'rogue', icon:'🔪', tier:'c', atk:12, reqStat:'dex', reqVal:12, reqLv:1,  cost:100 },
  { id:50, n:'Short Bow',         t:'weapon', cls:'rogue', icon:'🏹', tier:'c', atk:14, reqStat:'dex', reqVal:10, reqLv:1,  cost:110 },
  { id:51, n:'Leather Hood',      t:'helmet', cls:'rogue', icon:'🧢', tier:'c', def:6,  reqStat:'dex', reqVal:8,  reqLv:1,  cost:60  },
  { id:52, n:'Horn Bow',          t:'weapon', cls:'rogue', icon:'🏹', tier:'r', atk:40, reqStat:'dex', reqVal:32, reqLv:14, cost:380 },
  { id:53, n:'Mirage Dagger',     t:'weapon', cls:'rogue', icon:'🔪', tier:'r', atk:48, reqStat:'dex', reqVal:38, reqLv:18, cost:420 },
  { id:54, n:'Crimson Leather Vest',t:'armor',cls:'rogue', icon:'🦺', tier:'r', def:25, spdB:0.5, reqStat:'dex', reqVal:28, reqLv:12, cost:350 },
  { id:55, n:'Shard Dagger',      t:'weapon', cls:'rogue', icon:'🔪', tier:'e', atk:75, reqStat:'dex', reqVal:60, reqLv:28, cost:880 },
  { id:56, n:'Iron Bow',          t:'weapon', cls:'rogue', icon:'🏹', tier:'e', atk:80, reqStat:'dex', reqVal:65, reqLv:30, cost:920 },
  { id:57, n:'Chitin Rogue Suit', t:'armor',  cls:'rogue', icon:'🦺', tier:'e', def:55, reqStat:'dex', reqVal:70, reqLv:35, cost:980 },
  { id:58, n:'Eagle Eye Bow',     t:'weapon', cls:'rogue', icon:'🏹', tier:'l', atk:125,reqStat:'dex', reqVal:90, reqLv:45, cost:2400 },
  { id:59, n:'Mythic Chitin Shell',t:'armor',cls:'rogue', icon:'🛡️', tier:'l', def:85, reqStat:'dex', reqVal:95, reqLv:48, cost:2800 },
  { id:60, n:'Dark Vane Dagger',  t:'weapon', cls:'rogue', icon:'🗡️', tier:'u', atk:160,reqStat:'dex', reqVal:125,reqLv:60, cost:4800 },
  { id:61, n:'Bow of Destruction',t:'weapon', cls:'rogue', icon:'🏹', tier:'u', atk:175,reqStat:'dex', reqVal:135,reqLv:65, cost:5200 },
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
  { id:75, n:'Wooden Mace',        t:'weapon', cls:'priest', icon:'🔨', tier:'c', atk:10, reqStat:'int', reqVal:10, reqLv:1,  cost:80  },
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
  { id:87, n:'Shield of Seven Heavens',t:'shield',cls:'priest',icon:'✨', tier:'u', def:140,reqStat:'int', reqVal:135,reqLv:65, cost:5500 }
];

function itemColor(it) { return TIERS[it.tier] ? TIERS[it.tier].clr : 0x999999; }
function itemTierName(it) { return TIERS[it.tier] ? TIERS[it.tier].n : 'Common'; }

function getItemStats(it) {
  var t = TIERS[it.tier] || TIERS.c; var m = t.mult; var s = '';
  if (it.atk)  s += '⚔️ATK +' + (it.atk * m).toFixed(0) + ' ';
  if (it.def)  s += '🛡️DEF +' + (it.def * m).toFixed(0) + ' ';
  if (it.strB) s += '💪STR +' + (it.strB * m).toFixed(0) + ' ';
  if (it.dexB) s += '🏃DEX +' + (it.dexB * m).toFixed(0) + ' ';
  if (it.intB) s += '📖INT +' + (it.intB * m).toFixed(0) + ' ';
  if (it.hpB)  s += '❤️HP +'  + (it.hpB * m).toFixed(0) + ' ';
  if (it.spdB) s += '🏃SPD +' + (it.spdB * m).toFixed(1) + ' ';
  if (it.mana) s += '💧MP +'  + (it.mana * m).toFixed(0) + ' ';
  return s || 'No stats';
}

function getScaledStat(it, key) {
  var t = TIERS[it.tier] || TIERS.c;
  return (it[key] || 0) * t.mult;
}
