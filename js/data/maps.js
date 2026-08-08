// ========================================
// MAPS & MONSTERS — 5 maps, 20+ mob types, bosses
// ========================================
const MAPS = {
  town: {
    name: 'Town', sky: 0x8899cc, gnd: 0x8a7a5a, fogN: 15, fogF: 60,
    mobs: null, slots: null, boss: null,
    npcs: [
      { n:'Blacksmith', p:[5,0,8],  c:0xcc8844, t:'blacksmith', d:'Weapons & Armor (Common)' },
      { n:'Quest Master',p:[-7,0,6],c:0x44ccaa, t:'quest',      d:'Accept and complete quests' },
      { n:'Apothecary', p:[8,0,-4], c:0x88cc44, t:'potion',     d:'Potions & elixirs' },
      { n:'Banker',     p:[-6,0,-5],c:0xddcc44, t:'bank',       d:'Store your gold' },
      { n:'Anvil',      p:[3,0,-6], c:0xaaaaaa, t:'upgrade',    d:'Upgrade equipment here' }
    ],
    dummy: { n:'Training Dummy', pos:[0,0,0] },
    portals: [
      { n:'🌲 Forest',      tgt:'forest',      p:[0,0,-18] },
      { n:'🏰 Dungeon',     tgt:'dungeon',     p:[0,0,18] },
      { n:'🌋 Volcano',     tgt:'volcano',     p:[18,0,0] },
      { n:'❄️ Ice Cavern',  tgt:'ice_cavern',  p:[-18,0,0] }
    ]
  },

  forest: {
    name: 'Dark Forest', sky: 0x335533, gnd: 0x2d5a1e, fogN: 10, fogF: 55,
    mobs: [
      { n:'Wolf',   hp:80,  atk:12, def:3,  spd:3.5, exp:40,  c:0x888888, dc:0.4,  diff:1 },
      { n:'Goblin', hp:50,  atk:8,  def:2,  spd:2.5, exp:25,  c:0x66aa44, dc:0.3,  diff:1 },
      { n:'Treant', hp:150, atk:20, def:8,  spd:1.8, exp:90,  c:0x448844, dc:0.5,  diff:2 },
      { n:'Snake',  hp:35,  atk:6,  def:1,  spd:4.0, exp:20,  c:0x44aa22, dc:0.25, diff:1 },
      { n:'Boar',   hp:110, atk:15, def:5,  spd:4.5, exp:55,  c:0x886633, dc:0.45, diff:2 },
      { n:'Bandit', hp:70,  atk:10, def:4,  spd:3.2, exp:45,  c:0x994444, dc:0.35, diff:2 }
    ],
    slots: [
      { p:[-12, 0, -8],  mobs:['Wolf'],                  count:3, rad:5 },
      { p:[12,  0, -10], mobs:['Goblin','Bandit'],        count:4, rad:5 },
      { p:[-15, 0, 12],  mobs:['Snake','Boar'],           count:3, rad:4 },
      { p:[14,  0, 10],  mobs:['Treant','Boar'],          count:3, rad:6 }
    ],
    boss: { n:'Forest Giant', hp:800, atk:35, def:20, spd:2.0, exp:300, c:0x448822, dc:1.0, diff:4, interval:180,
            drops:[46,47,60,61,73,74,86,87] },
    portals: [
      { n:'🏠 Town',       tgt:'town',      p:[0,0,-18] },
      { n:'🏰 Dungeon',    tgt:'dungeon',   p:[18,0,18] }
    ]
  },

  dungeon: {
    name: 'Dark Dungeon', sky: 0x221122, gnd: 0x332233, fogN: 8, fogF: 45,
    mobs: [
      { n:'Skeleton', hp:100, atk:16, def:6,  spd:2.8, exp:55,  c:0xcccccc, dc:0.45, diff:2 },
      { n:'Wraith',   hp:70,  atk:22, def:4,  spd:4.0, exp:65,  c:0x8844cc, dc:0.5,  diff:2 },
      { n:'Golem',    hp:200, atk:25, def:14, spd:1.5, exp:120, c:0x888888, dc:0.6,  diff:3 },
      { n:'Troll',    hp:250, atk:28, def:12, spd:1.8, exp:140, c:0x557755, dc:0.55, diff:3 },
      { n:'Apostle',  hp:180, atk:30, def:10, spd:3.0, exp:160, c:0x664488, dc:0.65, diff:3 },
      { n:'Lich',     hp:120, atk:35, def:8,  spd:2.5, exp:180, c:0x442288, dc:0.7,  diff:3 }
    ],
    slots: [
      { p:[-12, 0, -10], mobs:['Skeleton','Wraith'],      count:4, rad:5 },
      { p:[12,  0, -8],  mobs:['Golem'],                   count:2, rad:6 },
      { p:[-14, 0, 12],  mobs:['Troll'],                   count:2, rad:6 },
      { p:[14,  0, 12],  mobs:['Apostle','Lich'],          count:3, rad:5 }
    ],
    boss: { n:'Demon Lord', hp:1200, atk:45, def:30, spd:2.5, exp:500, c:0xff2222, dc:1.0, diff:5, interval:240,
            drops:[46,47,48,60,61,73,74,86,87] },
    portals: [
      { n:'🏠 Town',        tgt:'town',        p:[0,0,-18] },
      { n:'🌲 Forest',      tgt:'forest',      p:[-18,0,0] },
      { n:'🌋 Volcano',     tgt:'volcano',     p:[18,0,0] },
      { n:'❄️ Ice Cavern',  tgt:'ice_cavern',  p:[0,0,18] }
    ]
  },

  volcano: {
    name: 'Fire Peak', sky: 0x331111, gnd: 0x3a2211, fogN: 8, fogF: 40,
    mobs: [
      { n:'Fire Imp',       hp:500,  atk:60, def:18, spd:4.0, exp:300, c:0xff4422, dc:0.50, diff:4 },
      { n:'Lava Golem',     hp:1200, atk:90, def:38, spd:1.5, exp:800, c:0xff6622, dc:0.65, diff:5 },
      { n:'Fire Drake',     hp:900,  atk:100,def:30, spd:3.5, exp:900, c:0xff8844, dc:0.70, diff:5 },
      { n:'Magma Serpent',  hp:700,  atk:78, def:24, spd:4.2, exp:650, c:0xff3333, dc:0.60, diff:5 }
    ],
    slots: [
      { p:[-12,0,-8],  mobs:['Fire Imp','Fire Imp','Magma Serpent'], count:3, rad:5 },
      { p:[12,0,-10],  mobs:['Fire Imp','Lava Golem'],               count:2, rad:5 },
      { p:[-14,0,10],  mobs:['Fire Drake'],                          count:2, rad:6 },
      { p:[14,0,12],   mobs:['Magma Serpent','Fire Imp'],            count:3, rad:5 }
    ],
    boss: { n:'Inferno Dragon', hp:8000, atk:150, def:55, spd:3.5, exp:3000, c:0xff4400, dc:1.0, diff:7, interval:360,
            drops:[46,47,48,60,61,73,74,86,87] },
    portals: [
      { n:'🏰 Dungeon', tgt:'dungeon', p:[0,0,-18] }
    ]
  },

  ice_cavern: {
    name: 'Ice Cavern', sky: 0x334466, gnd: 0x8899bb, fogN: 7, fogF: 42,
    mobs: [
      { n:'Frost Wolf',      hp:600,  atk:65, def:20, spd:4.0, exp:350, c:0xaaccff, dc:0.55, diff:4, element:'ice' },
      { n:'Ice Golem',       hp:1400, atk:95, def:40, spd:1.5, exp:850, c:0x88bbff, dc:0.70, diff:5, element:'ice' },
      { n:'Frozen Wraith',   hp:750,  atk:85, def:22, spd:4.5, exp:700, c:0x99ccff, dc:0.65, diff:5, element:'ice' },
      { n:'Yeti',            hp:1000, atk:80, def:32, spd:3.0, exp:750, c:0xbbccee, dc:0.60, diff:5, element:'ice' },
      { n:'Crystal Spider',  hp:500,  atk:55, def:16, spd:5.0, exp:400, c:0xccddff, dc:0.50, diff:4, element:'ice' }
    ],
    slots: [
      { p:[-12,0,-8],  mobs:['Frost Wolf','Crystal Spider'],     count:3, rad:5 },
      { p:[12,0,-10],  mobs:['Frost Wolf','Frozen Wraith'],      count:3, rad:5 },
      { p:[-14,0,10],  mobs:['Ice Golem'],                        count:2, rad:6 },
      { p:[14,0,12],   mobs:['Yeti','Crystal Spider'],           count:3, rad:5 }
    ],
    boss: { n:'Frost Wyrm', hp:6000, atk:140, def:50, spd:3.0, exp:2500, c:0x88ccff, dc:1.0, diff:7, interval:300, element:'ice',
            drops:[46,47,48,60,61,73,74,86,87] },
    portals: [
      { n:'🏠 Town',     tgt:'town',     p:[0,0,-18] },
      { n:'🏰 Dungeon',  tgt:'dungeon',  p:[0,0,18] }
    ]
  }
};
