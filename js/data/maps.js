// ========================================
// MAPS & MONSTERS — 5 maps, 50+ mob types, bosses
// ========================================
const MAPS = {
  town: {
    name: 'Town', sky: 0x8899cc, gnd: 0x8a7a5a, fogN: 15, fogF: 80,
    spawn:[0,0.05,20], fountain:[-9,0,20],
    buildings:[[-16,4,Math.PI/2],[-13,12,Math.PI/2],[16,2,-Math.PI/2],[-7,-16,0],[16,-22,0],[-19,-16,0]],
    mobs: null, slots: null, boss: null,
    npcs: [
      { n:'Blacksmith', p:[9,0,3],  c:0xe6a252, t:'blacksmith', d:'Weapons & Armor (Common)' },
      { n:'Quest Master',p:[-5,0,10],c:0x55d2b2, t:'quest',      d:'Accept and complete quests' },
      { n:'Apothecary', p:[-9,0,4], c:0x91dc70, t:'potion',     d:'Potions & elixirs' },
      { n:'Banker',     p:[-7,0,-8],c:0xe9cf70, t:'bank',       d:'Store your gold' },
      { n:'Runesmith',  p:[9,0,-3], c:0x96bcff, t:'upgrade',    d:'Upgrade equipment at the anvil' },
      { n:'Auction House', p:[5,0,-11], c:0xd4af37, t:'auction', d:'Buy and sell rare items' },
      { n:'Test NPC',   p:[0,0,-14], c:0xff44ff, t:'test',      d:'Dev: grants gold, Lv.60 and full gear' }
    ],
    dummy: { n:'Training Dummy', pos:[0,0,0] },
    portals: [
      { n:'Travel Gate', p:[0,0,15], dests:['forest','dungeon','moonfen','volcano','ice_cavern','eslant','chaos'] },
      { n:'Abyss Gate', p:[16,0,-12], dests:['abyss'], kind:'dungeon' }
    ]
  },

  forest: {
    name: 'Dark Forest', sky: 0x335533, gnd: 0x2d5a1e, fogN: 10, fogF: 80,
    mobs: [
      { n:'Rat',          shape:'beast_small', hp:30,  atk:5,  def:1,  spd:5.0, exp:15,  c:0x887766, dc:0.15, diff:1 },
      { n:'Goblin',       shape:'humanoid',    hp:50,  atk:8,  def:2,  spd:2.5, exp:25,  c:0x66aa44, dc:0.18, diff:1 },
      { n:'Snake',        shape:'serpent',     hp:35,  atk:6,  def:1,  spd:4.0, exp:20,  c:0x44aa22, dc:0.15, diff:1 },
      { n:'Wolf',         shape:'beast',       hp:80,  atk:12, def:3,  spd:3.5, exp:40,  c:0x888888, dc:0.22, diff:1 },
      { n:'Bandit',       shape:'humanoid',    hp:70,  atk:10, def:4,  spd:3.2, exp:45,  c:0x994444, dc:0.20, diff:2 },
      { n:'Boar',         shape:'beast',       hp:110, atk:15, def:5,  spd:4.5, exp:55,  c:0x886633, dc:0.25, diff:2 },
      { n:'Spider',       shape:'insect',      hp:90,  atk:14, def:4,  spd:3.8, exp:50,  c:0x445544, dc:0.22, diff:2 },
      { n:'Treant',       shape:'plant',       hp:150, atk:20, def:8,  spd:1.8, exp:90,  c:0x448844, dc:0.28, diff:2 },
      { n:'Marauder',          shape:'humanoid',    hp:180, atk:24, def:10, spd:2.5, exp:110, c:0x557744, dc:0.28, diff:3 },
      { n:'Bear',         shape:'beast_large', hp:220, atk:28, def:12, spd:3.0, exp:130, c:0x664433, dc:0.30, diff:3 },
      { n:'Harpy',        shape:'bird',        hp:140, atk:22, def:7,  spd:5.5, exp:100, c:0x886644, dc:0.25, diff:3 },
      { n:'Dire Wolf',    shape:'beast_large', hp:300, atk:35, def:15, spd:4.0, exp:180, c:0x555555, dc:0.32, diff:4 },
      { n:'Ogre',         shape:'giant',       hp:400, atk:42, def:20, spd:2.0, exp:250, c:0x887755, dc:0.36, diff:4 },
      { n:'Thorn Beast',  shape:'spiked',      hp:350, atk:38, def:18, spd:3.5, exp:220, c:0x668844, dc:0.34, diff:5 }
    ],
    slots: [
      { p:[-33,0,-30], mobs:['Rat','Rat','Snake'],              count:4, rad:8 },
      { p:[0,0,-35],   mobs:['Goblin','Bandit','Wolf'],         count:4, rad:7 },
      { p:[33,0,-30],  mobs:['Spider','Boar','Wolf'],           count:4, rad:8 },
      { p:[-33,0,30],  mobs:['Marauder','Bear','Spider'],            count:4, rad:9 },
      { p:[0,0,35],    mobs:['Dire Wolf','Harpy'],              count:4, rad:8 },
      { p:[33,0,30],   mobs:['Treant','Ogre','Thorn Beast'],    count:4, rad:10 }
    ],
    boss: { n:'Ancient Treant', shape:'plant', hp:2200, atk:52, def:22, spd:1.7, exp:1200, c:0x338833, dc:1.2, diff:7, interval:720,
            drops:[1,4,7,10,13,16,19,22,25,37,38,67,80,89,92,95,96,99] },
    portals: [
      { n:'Travel Gate', p:[0,0,-12], dests:['town','dungeon','volcano','ice_cavern'] }
    ]
  },

  dungeon: {
    name: 'Dark Dungeon', sky: 0x221122, gnd: 0x332233, fogN: 8, fogF: 65,
    mobs: [
      { n:'Skeleton',     shape:'humanoid',  hp:120, atk:16, def:6,  spd:2.8, exp:55,  c:0xcccccc, dc:0.25, diff:2 },
      { n:'Wraith',       shape:'spirit',    hp:70,  atk:22, def:4,  spd:4.0, exp:65,  c:0x8844cc, dc:0.28, diff:2 },
      { n:'Zombie',       shape:'humanoid',  hp:160, atk:18, def:8,  spd:1.8, exp:70,  c:0x557744, dc:0.28, diff:3 },
      { n:'Golem',        shape:'golem',     hp:200, atk:25, def:14, spd:1.5, exp:120, c:0x888888, dc:0.32, diff:3 },
      { n:'Troll',        shape:'giant',     hp:250, atk:28, def:12, spd:1.8, exp:140, c:0x557755, dc:0.30, diff:3 },
      { n:'Apostle',      shape:'humanoid',  hp:180, atk:30, def:10, spd:3.0, exp:160, c:0x664488, dc:0.34, diff:3 },
      { n:'Lich',         shape:'vampire',   hp:120, atk:42, def:8,  spd:2.5, exp:200, c:0x442288, dc:0.30, diff:4 },
      { n:'Specter',      shape:'spirit',    hp:150, atk:48, def:6,  spd:5.0, exp:220, c:0x6644aa, dc:0.32, diff:4 },
      { n:'Stone Golem',  shape:'golem',     hp:400, atk:35, def:25, spd:1.3, exp:260, c:0x999999, dc:0.38, diff:5 },
      { n:'Death Knight', shape:'humanoid',  hp:350, atk:50, def:22, spd:2.8, exp:300, c:0x444444, dc:0.36, diff:5 },
      { n:'Demon',        shape:'spiked',    hp:300, atk:55, def:16, spd:3.5, exp:340, c:0xcc3333, dc:0.34, diff:6 },
      { n:'Vampire',      shape:'vampire',   hp:250, atk:60, def:14, spd:4.0, exp:380, c:0x883344, dc:0.32, diff:6 },
      { n:'Dark Mage',    shape:'humanoid',  hp:200, atk:65, def:12, spd:3.0, exp:420, c:0x442244, dc:0.30, diff:7 },
      { n:'Necromancer',  shape:'vampire',   hp:180, atk:72, def:10, spd:2.5, exp:480, c:0x331133, dc:0.28, diff:7 },
      { n:'Abomination',  shape:'giant',     hp:800, atk:85, def:32, spd:1.5, exp:600, c:0x553344, dc:0.42, diff:8 }
    ],
    slots: [
      { p:[-33,0,-30], mobs:['Skeleton','Zombie','Wraith'],     count:4, rad:7 },
      { p:[0,0,-35],   mobs:['Golem','Troll'],                   count:4, rad:8 },
      { p:[33,0,-30],  mobs:['Apostle','Specter'],               count:4, rad:7 },
      { p:[-33,0,30],  mobs:['Lich','Stone Golem'],              count:4, rad:8 },
      { p:[0,0,35],    mobs:['Death Knight','Demon'],            count:4, rad:9 },
      { p:[33,0,30],   mobs:['Vampire','Dark Mage','Necromancer','Abomination'], count:4, rad:10 }
    ],
    boss: { n:'Lich King', shape:'vampire', hp:4200, atk:85, def:38, spd:2.4, exp:2800, c:0x442288, dc:1.3, diff:9, interval:900,
            drops:[2,5,8,11,14,17,20,23,26,90,93,97] },
    portals: [
      { n:'Travel Gate', p:[0,0,-12], dests:['town','forest','volcano','ice_cavern'] }
    ]
  },

  volcano: {
    name: 'Fire Peak', sky: 0x331111, gnd: 0x3a2211, fogN: 8, fogF: 55,
    mobs: [
      { n:'Fire Imp',      shape:'fire_imp',  hp:500,  atk:60, def:18, spd:4.0, exp:300, c:0xff4422, dc:0.28, diff:4, element:'fire' },
      { n:'Lava Golem',    shape:'golem',     hp:1200, atk:90, def:38, spd:1.5, exp:800, c:0xff6622, dc:0.34, diff:5, element:'fire' },
      { n:'Fire Drake',    shape:'reptile',   hp:900,  atk:100,def:30, spd:3.5, exp:900, c:0xff8844, dc:0.36, diff:5, element:'fire' },
      { n:'Magma Serpent', shape:'serpent',   hp:700,  atk:78, def:24, spd:4.2, exp:650, c:0xff3333, dc:0.32, diff:5, element:'fire' },
      { n:'Hell Hound',    shape:'beast_large', hp:800, atk:88, def:26, spd:4.5, exp:750, c:0xcc3311, dc:0.32, diff:6, element:'fire' },
      { n:'Fire Elemental',shape:'fire_imp',  hp:650,  atk:95, def:20, spd:3.5, exp:700, c:0xff8822, dc:0.30, diff:6, element:'fire' },
      { n:'Pyromancer',    shape:'humanoid',  hp:550,  atk:105,def:16, spd:3.2, exp:850, c:0xff5511, dc:0.28, diff:7, element:'fire' },
      { n:'Magma Giant',   shape:'giant',     hp:2000, atk:120,def:45, spd:1.5, exp:1200,c:0xff4411, dc:0.40, diff:7, element:'fire' },
      { n:'Phoenix',       shape:'reptile',   hp:1000, atk:130,def:28, spd:5.5, exp:1400,c:0xffaa22, dc:0.34, diff:8, element:'fire' },
      { n:'Demon Knight',  shape:'giant',     hp:1800, atk:140,def:42, spd:3.0, exp:1500,c:0xcc2200, dc:0.38, diff:8, element:'fire' },
      { n:'Ash Wraith',    shape:'spirit',    hp:900,  atk:150,def:20, spd:5.0, exp:1600,c:0x996644, dc:0.34, diff:9, element:'fire' },
      { n:'Efreet',        shape:'humanoid',  hp:2500, atk:165,def:40, spd:4.0, exp:2000,c:0xff6600, dc:0.36, diff:10, element:'fire' },
      { n:'Balrog',        shape:'giant',     hp:3500, atk:185,def:55, spd:3.0, exp:2800,c:0xcc3300, dc:0.44, diff:11, element:'fire' },
      { n:'Hell Dragon',   shape:'reptile',   hp:5000, atk:200,def:50, spd:4.5, exp:3500,c:0xff2200, dc:0.46, diff:12, element:'fire' }
    ],
    slots: [
      { p:[-33,0,-30], mobs:['Fire Imp','Hell Hound'],          count:4, rad:8 },
      { p:[0,0,-35],   mobs:['Lava Golem','Fire Elemental'],     count:4, rad:9 },
      { p:[33,0,-30],  mobs:['Fire Drake','Magma Serpent'],      count:4, rad:8 },
      { p:[-33,0,30],  mobs:['Magma Giant','Pyromancer'],        count:4, rad:9 },
      { p:[0,0,35],    mobs:['Phoenix','Demon Knight'],          count:4, rad:10 },
      { p:[33,0,30],   mobs:['Ash Wraith','Efreet','Balrog','Hell Dragon'], count:4, rad:12 }
    ],
    boss: { n:'Inferno Dragon', shape:'reptile', hp:12000, atk:220, def:70, spd:3.5, exp:6000, c:0xff4400, dc:1.2, diff:13, interval:1200, element:'fire',
            drops:[39,40,41,42,55,56,57,68,69,70,81,82,83,27] },
    portals: [
      { n:'Travel Gate', p:[0,0,-12], dests:['town','forest','dungeon','ice_cavern'] }
    ]
  },

  ice_cavern: {
    name: 'Ice Cavern', sky: 0x334466, gnd: 0x8899bb, fogN: 7, fogF: 58,
    mobs: [
      { n:'Frost Wolf',     shape:'beast',     hp:600,  atk:65, def:20, spd:4.0, exp:350, c:0xaaccff, dc:0.30, diff:4, element:'ice' },
      { n:'Ice Golem',      shape:'golem',     hp:1400, atk:95, def:40, spd:1.5, exp:850, c:0x88bbff, dc:0.36, diff:5, element:'ice' },
      { n:'Frozen Wraith',  shape:'spirit',    hp:750,  atk:85, def:22, spd:4.5, exp:700, c:0x99ccff, dc:0.34, diff:5, element:'ice' },
      { n:'Yeti',           shape:'giant',     hp:1000, atk:80, def:32, spd:3.0, exp:750, c:0xbbccee, dc:0.32, diff:5, element:'ice' },
      { n:'Crystal Spider', shape:'insect',    hp:500,  atk:55, def:16, spd:5.0, exp:400, c:0xccddff, dc:0.28, diff:4, element:'ice' },
      { n:'Ice Elemental',  shape:'golem',     hp:1100, atk:100,def:48, spd:2.5, exp:950, c:0xaaddff, dc:0.38, diff:6, element:'ice' },
      { n:'Snow Beast',     shape:'beast_large',hp:1200,atk:110,def:35, spd:4.0, exp:1000,c:0xccddff, dc:0.36, diff:6, element:'ice' },
      { n:'Frost Giant',    shape:'giant',     hp:2200, atk:130,def:45, spd:2.0, exp:1300,c:0x99bbdd, dc:0.40, diff:7, element:'ice' },
      { n:'Glacial Drake',  shape:'reptile',   hp:1500, atk:140,def:38, spd:4.5, exp:1500,c:0x88bbff, dc:0.36, diff:7, element:'ice' },
      { n:'Ice Witch',      shape:'humanoid',  hp:800,  atk:155,def:20, spd:3.5, exp:1700,c:0xaaccee, dc:0.30, diff:8, element:'ice' },
      { n:'Wendigo',        shape:'giant',     hp:2800, atk:170,def:50, spd:4.5, exp:2000,c:0x8899cc, dc:0.42, diff:9, element:'ice' }
    ],
    slots: [
      { p:[-33,0,-30], mobs:['Frost Wolf','Crystal Spider'],      count:4, rad:8 },
      { p:[0,0,-35],   mobs:['Frost Wolf','Frozen Wraith'],       count:4, rad:7 },
      { p:[33,0,-30],  mobs:['Ice Golem','Ice Elemental'],        count:4, rad:8 },
      { p:[-33,0,30],  mobs:['Yeti','Snow Beast'],                count:4, rad:9 },
      { p:[0,0,35],    mobs:['Frost Giant','Glacial Drake'],      count:4, rad:10 },
      { p:[33,0,30],   mobs:['Ice Witch','Wendigo'],              count:4, rad:10 }
    ],
    boss: { n:'Frost Wyrm', shape:'reptile', hp:9000, atk:200, def:65, spd:3.0, exp:4500, c:0x88ccff, dc:1.2, diff:12, interval:1080, element:'ice',
            drops:[39,55,56,68,70,81,14,17,20,23,26,90,93,97] },
    portals: [
      { n:'Travel Gate', p:[0,0,-12], dests:['town','forest','dungeon','volcano'] }
    ]
  },

  abyss: {
    name: 'Abyssal Crypt', sky: 0x111422, gnd: 0x2a2433, fogN: 6, fogF: 55,
    mobs: [
      { n:'Crypt Warden',  shape:'humanoid',   hp:420,  atk:38, def:16, spd:2.6, exp:260, c:0x445588, dc:0.30, diff:5 },
      { n:'Abyss Stalker', shape:'vampire',    hp:360,  atk:46, def:12, spd:4.2, exp:300, c:0x332255, dc:0.32, diff:5 },
      { n:'Void Specter',  shape:'spirit',     hp:520,  atk:58, def:14, spd:4.6, exp:420, c:0x5522aa, dc:0.34, diff:6 },
      { n:'Abyss Hound',   shape:'beast_large',hp:720,  atk:62, def:22, spd:4.0, exp:480, c:0x331144, dc:0.34, diff:7 },
      { n:'Bone Colossus', shape:'golem',      hp:1000, atk:54, def:32, spd:1.6, exp:560, c:0x8899bb, dc:0.36, diff:7 },
      { n:'Crypt Lord',    shape:'spiked',     hp:1150, atk:72, def:26, spd:2.8, exp:660, c:0x662244, dc:0.38, diff:8 }
    ],
    slots: [
      { p:[-28,0,-28], mobs:['Crypt Warden','Abyss Stalker'], count:3, rad:7 },
      { p:[28,0,-28],  mobs:['Abyss Hound','Void Specter'],   count:3, rad:7 },
      { p:[-28,0,28],  mobs:['Void Specter','Bone Colossus'], count:3, rad:7 },
      { p:[28,0,28],   mobs:['Crypt Lord','Bone Colossus'],   count:3, rad:8 }
    ],
    boss: { n:'Abyss Monarch', shape:'vampire', hp:5500, atk:85, def:40, spd:2.6, exp:2800, c:0x8822aa, dc:1.4, diff:9, interval:1200,
            drops:[2,5,8,11,14,17,20,23,26,90,93,97] },
    portals: [
      { n:'Exit Portal', p:[0,0,0], dests:['town'] }
    ]
  },

  eslant: {
    name: 'Eslant', sky: 0x554433, gnd: 0x9a8a5a, fogN: 16, fogF: 90, size: 200, spawn: [0, 0.05, 14],
    mobs: [
      { n:'Eslant Treant',     shape:'plant',      hp:2600, atk:150, def:48, spd:1.8, exp:1800, c:0x448844, dc:0.40, diff:8, element:'dark' },
      { n:'Wasteland Reaver',          shape:'humanoid',   hp:3000, atk:165, def:55, spd:2.6, exp:2100, c:0x557744, dc:0.42, diff:8, element:'dark' },
      { n:'Eslant Troll',      shape:'giant',      hp:3600, atk:180, def:60, spd:1.8, exp:2500, c:0x667755, dc:0.44, diff:9, element:'dark' },
      { n:'Sand Wyrm',         shape:'serpent',    hp:2800, atk:175, def:45, spd:4.0, exp:2300, c:0xaa9966, dc:0.42, diff:9, element:'dark' },
      { n:'Harpy Queen',       shape:'bird',       hp:2400, atk:170, def:40, spd:5.5, exp:2200, c:0x886644, dc:0.40, diff:9, element:'dark' },
      { n:'Ancient Golem',     shape:'golem',      hp:5000, atk:190, def:80, spd:1.4, exp:3200, c:0x999988, dc:0.46, diff:10, element:'dark' },
      { n:'Eslant Apostle',    shape:'humanoid',   hp:3200, atk:200, def:58, spd:3.0, exp:2800, c:0x664488, dc:0.44, diff:10, element:'dark' },
      { n:'Desert Wraith',     shape:'spirit',     hp:2600, atk:210, def:44, spd:4.6, exp:2700, c:0x9966aa, dc:0.42, diff:10, element:'dark' },
      { n:'Stone Colossus',    shape:'giant',      hp:6500, atk:220, def:90, spd:1.5, exp:3800, c:0xaaaaaa, dc:0.48, diff:11, element:'dark' },
      { n:'Eslant Executioner',shape:'humanoid',   hp:4000, atk:240, def:66, spd:3.0, exp:3600, c:0x883333, dc:0.46, diff:11, element:'dark' },
      { n:'Sand Titan',        shape:'giant',      hp:8000, atk:260, def:100, spd:1.6, exp:4800, c:0xcc9966, dc:0.50, diff:12, element:'dark' },
      { n:'Eslant Warlord',    shape:'spiked',     hp:5500, atk:280, def:72, spd:3.2, exp:4500, c:0x882222, dc:0.48, diff:12, element:'dark' }
    ],
    slots: [
      // North side
      { p:[-60,0,-55], mobs:['Wasteland Reaver','Eslant Treant'],         count:4, rad:14 },
      { p:[0,0,-60],   mobs:['Eslant Troll','Sand Wyrm'],         count:4, rad:14 },
      { p:[60,0,-55],  mobs:['Harpy Queen','Wasteland Reaver'],           count:4, rad:14 },
      // East side
      { p:[55,0,-60],  mobs:['Ancient Golem','Eslant Apostle'],   count:4, rad:14 },
      { p:[60,0,0],    mobs:['Eslant Executioner','Desert Wraith'], count:4, rad:14 },
      { p:[55,0,60],   mobs:['Stone Colossus','Eslant Apostle'],  count:4, rad:14 },
      // South side
      { p:[60,0,55],   mobs:['Sand Titan','Eslant Warlord'],      count:4, rad:16 },
      { p:[0,0,60],    mobs:['Eslant Executioner','Stone Colossus'], count:4, rad:15 },
      { p:[-60,0,55],  mobs:['Desert Wraith','Sand Titan'],       count:4, rad:16 },
      // West side
      { p:[-55,0,60],  mobs:['Eslant Warlord','Ancient Golem'],   count:4, rad:15 },
      { p:[-60,0,0],   mobs:['Eslant Treant','Eslant Apostle'],   count:4, rad:14 },
      { p:[-55,0,-60], mobs:['Sand Wyrm','Harpy Queen'],          count:4, rad:14 }
    ],
    boss: { n:'Eslant Overlord', shape:'giant', hp:20000, atk:320, def:120, spd:2.4, exp:12000, c:0x882222, dc:1.5, diff:14, interval:1500, element:'dark',
            drops:[43,44,58,59,71,72,84,85,105,106,107,108,109,110,111,112,113,114,115,116,117] },
    npcs: [
      { n:'Blacksmith', p:[8,0,8],  c:0xcc8844, t:'blacksmith', d:'Weapons & Armor (Common)' },
      { n:'Apothecary', p:[-8,0,8], c:0x88cc44, t:'potion',     d:'Potions & elixirs' },
      { n:'Banker',     p:[-8,0,-8],c:0xddcc44, t:'bank',       d:'Store your gold' },
      { n:'Anvil',      p:[8,0,-8], c:0xaaaaaa, t:'upgrade',    d:'Upgrade equipment here' },
    ],
    portals: [
      { n:'Travel Gate', p:[0,0,-10], dests:['town','volcano'] }
    ]
  },

  chaos: {
    name: 'Chaos Dungeon', sky: 0x1a0b2e, gnd: 0x241b3a, fogN: 7, fogF: 60,
    mobs: [
      { n:'Chaos Imp',     shape:'fire_imp', hp:6000,  atk:280, def:70,  spd:4.5, exp:5500,  c:0xcc22cc, dc:0.48, diff:12, element:'dark' },
      { n:'Void Reaver',   shape:'vampire',  hp:7000,  atk:300, def:78,  spd:3.5, exp:6200,  c:0x8822aa, dc:0.50, diff:12, element:'dark' },
      { n:'Chaos Golem',   shape:'golem',    hp:9000,  atk:290, def:110, spd:1.5, exp:7000,  c:0x664488, dc:0.50, diff:13, element:'dark' },
      { n:'Dread Weaver',  shape:'insect',   hp:6500,  atk:310, def:72,  spd:5.0, exp:6600,  c:0x5522aa, dc:0.48, diff:13, element:'dark' },
      { n:'Chaos Knight',  shape:'humanoid', hp:8000,  atk:330, def:90,  spd:3.0, exp:7400,  c:0x332255, dc:0.52, diff:13, element:'dark' },
      { n:'Void Dragon',   shape:'reptile',  hp:11000, atk:340, def:100, spd:3.5, exp:9000,  c:0x7722cc, dc:0.52, diff:14, element:'dark' },
      { n:'Chaos Wraith',  shape:'spirit',   hp:7500,  atk:350, def:80,  spd:4.6, exp:8000,  c:0x9944dd, dc:0.50, diff:14, element:'dark' },
      { n:'Abyss Colossus',shape:'giant',    hp:13000, atk:360, def:130, spd:1.6, exp:10000, c:0x442288, dc:0.54, diff:15, element:'dark' }
    ],
    slots: [
      { p:[-28,0,-28], mobs:['Chaos Imp','Void Reaver'],      count:3, rad:8 },
      { p:[28,0,-28],  mobs:['Chaos Golem','Dread Weaver'],   count:3, rad:8 },
      { p:[-28,0,28],  mobs:['Chaos Knight','Chaos Wraith'],  count:3, rad:8 },
      { p:[28,0,28],   mobs:['Void Dragon','Abyss Colossus'], count:3, rad:9 },
      { p:[0,0,-30],   mobs:['Chaos Knight','Chaos Golem'],   count:3, rad:8 },
      { p:[0,0,30],    mobs:['Void Dragon','Chaos Wraith'],   count:3, rad:9 }
    ],
    boss: { n:'Chaos Titan', shape:'giant', hp:35000, atk:420, def:150, spd:2.2, exp:25000, c:0x881177, dc:1.6, diff:16, interval:1800, uniqueLoot:true, element:'dark',
            drops:[46,47,48,60,61,73,74,86,87,118,119,120,121,122,123] },
    portals: [
      { n:'Exit Portal', p:[0,0,0], dests:['town'] }
    ]
  },

  moonfen: {
    name:'Moonfen Sanctuary', size:100, sky:0x203842, gnd:0x263e3c, fogN:20, fogF:85,
    spawn:[0,.05,-17],
    mobs:[
      {n:'Mossback Toad',shape:'beast',diff:1,spd:2.2,c:0x719367,dc:.28},
      {n:'Lantern Wisp',shape:'spirit',diff:2,spd:3.2,c:0x72c7b6,dc:.28,role:'caster',element:'lightning'},
      {n:'Bog Basilisk',shape:'reptile',diff:3,spd:3,c:0x598f80,dc:.3,element:'poison'},
      {n:'Fen Stalker',shape:'beast',diff:4,spd:4.2,c:0x7c8f9e,dc:.3},
      {n:'Rootbound Guardian',shape:'plant',diff:5,spd:1.8,c:0x638477,dc:.34},
      {n:'Spore Witch',shape:'humanoid',diff:6,spd:2.6,c:0x977daa,dc:.32,role:'caster',element:'poison'},
      {n:'Moonwing Moth',shape:'bird',diff:7,spd:3.8,c:0xc1bdde,dc:.34,role:'ranged'},
      {n:'Drowned Sentinel',shape:'humanoid',diff:8,spd:2.5,c:0x67888d,dc:.36}
    ],
    slots:[
      {p:[-30,0,-29],mobs:['Mossback Toad','Lantern Wisp'],count:4,rad:7},
      {p:[29,0,-29],mobs:['Bog Basilisk','Mossback Toad'],count:4,rad:7},
      {p:[-32,0,0],mobs:['Fen Stalker','Rootbound Guardian'],count:4,rad:7},
      {p:[32,0,0],mobs:['Spore Witch','Lantern Wisp'],count:4,rad:7},
      {p:[-27,0,29],mobs:['Moonwing Moth','Rootbound Guardian'],count:4,rad:7},
      {p:[27,0,29],mobs:['Drowned Sentinel','Spore Witch'],count:4,rad:7}
    ],
    boss:{n:'Aurelith, the Moon Stag',shape:'beast_large',diff:9,spd:2.6,c:0xa4c7b5,dc:1.3,interval:900,
      drops:[130,131,132,133,134,135,136,137,138,139]},
    portals:[{n:'Moon Arch',p:[0,0,-12],dests:['town','dungeon','ice_cavern']}]
  }
};

// Hunting camps occupy side routes as well as the outer ring. Keep the travel
// corridors and Eslant's service square clear; terrain uses these footprints.
for(const key of ['forest','dungeon','volcano','ice_cavern','abyss','chaos','moonfen']){
  const map=MAPS[key],original=map.slots.slice();
  const points=key==='moonfen'?[[-14,15],[14,15],[-15,-34],[15,-34]]:[[-30,0],[30,0],[-15,12],[15,12]];
  points.forEach((p,i)=>map.slots.push({p:[p[0],0,p[1]],mobs:original[i%original.length].mobs.slice(),count:6,rad:7}));
  map.slots.forEach(s=>{s.count=6;s.respawn=key==='chaos'?20:key==='abyss'?18:16;});
}
{
  const map=MAPS.eslant,original=map.slots.slice();
  const points=[[-72,-65],[0,-76],[72,-65],[76,0],[72,65],[0,76],[-72,65],[-76,0],[-40,-40],[0,-40],[40,-40],[40,0],[40,40],[0,40],[-40,40],[-40,0]];
  map.slots=points.map((p,i)=>({p:[p[0],0,p[1]],mobs:original[i%original.length].mobs.slice(),count:6,rad:10,respawn:18}));
}
