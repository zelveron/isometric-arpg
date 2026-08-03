// ========================================
// MAPS & MONSTERS — 3 maps, 14 mob types, bosses
// ========================================
const MAPS = {
  town: {
    name: 'Town', sky: 0x8899cc, gnd: 0x8a7a5a, fogN: 15, fogF: 60,
    mobs: null, slots: null, boss: null,
    npcs: [
      { n:'Blacksmith', p:[5,0,8],  c:0xcc8844, t:'upgrade', d:'Upgrade weapons & armor' },
      { n:'Merchant',   p:[-6,0,5], c:0x44aacc, t:'shop',    d:'Buy & sell items' },
      { n:'Priestess',  p:[8,0,-4], c:0xffaacc, t:'heal',    d:'Healing & potions' },
      { n:'Banker',     p:[-6,0,-5],c:0xddcc44, t:'bank',    d:'Store your gold' }
    ],
    portals: [
      { n:'Forest',   tgt:'forest',   p:[0,0,-18] },
      { n:'Dungeon',  tgt:'dungeon',  p:[0,0,18] },
      { n:'Volcano',  tgt:'volcano',  p:[0,0,15] }
    ]
  },

  forest: {
    name: 'Dark Forest', sky: 0x335533, gnd: 0x2d5a1e, fogN: 10, fogF: 55,
    mobs: [
      { n:'Wolf',   hp:80,  atk:12, spd:3.5, exp:40,  c:0x888888, dc:0.4,  diff:1 },
      { n:'Goblin', hp:50,  atk:8,  spd:2.5, exp:25,  c:0x66aa44, dc:0.3,  diff:1 },
      { n:'Treant', hp:150, atk:20, spd:1.8, exp:90,  c:0x448844, dc:0.5,  diff:2 },
      { n:'Snake',  hp:35,  atk:6,  spd:4.0, exp:20,  c:0x44aa22, dc:0.25, diff:1 },
      { n:'Boar',   hp:110, atk:15, spd:4.5, exp:55,  c:0x886633, dc:0.45, diff:2 },
      { n:'Bandit', hp:70,  atk:10, spd:3.2, exp:45,  c:0x994444, dc:0.35, diff:2 }
    ],
    slots: [
      { p:[-12, 0, -8],  mobs:['Wolf'],                  count:3, rad:5 },
      { p:[12,  0, -10], mobs:['Goblin','Bandit'],        count:4, rad:5 },
      { p:[-15, 0, 12],  mobs:['Snake','Boar'],           count:3, rad:4 },
      { p:[14,  0, 10],  mobs:['Treant','Boar'],          count:3, rad:6 }
    ],
    boss: { n:'Forest Giant', hp:800, atk:35, spd:2.0, exp:300, c:0x448822, dc:1.0, diff:4, interval:180,
            drops:[46,47,60,61,73,74,86,87] },
    portals: [
      { n:'Town',    tgt:'town',    p:[0,0,-18] },
      { n:'Dungeon', tgt:'dungeon', p:[18,0,18] }
    ]
  },

  dungeon: {
    name: 'Dark Dungeon', sky: 0x221122, gnd: 0x332233, fogN: 8, fogF: 45,
    mobs: [
      { n:'Skeleton', hp:100, atk:16, spd:2.8, exp:55,  c:0xcccccc, dc:0.45, diff:2 },
      { n:'Wraith',   hp:70,  atk:22, spd:4.0, exp:65,  c:0x8844cc, dc:0.5,  diff:2 },
      { n:'Golem',    hp:200, atk:25, spd:1.5, exp:120, c:0x888888, dc:0.6,  diff:3 },
      { n:'Troll',    hp:250, atk:28, spd:1.8, exp:140, c:0x557755, dc:0.55, diff:3 },
      { n:'Apostle',  hp:180, atk:30, spd:3.0, exp:160, c:0x664488, dc:0.65, diff:3 },
      { n:'Lich',     hp:120, atk:35, spd:2.5, exp:180, c:0x442288, dc:0.7,  diff:3 }
    ],
    slots: [
      { p:[-12, 0, -10], mobs:['Skeleton','Wraith'],      count:4, rad:5 },
      { p:[12,  0, -8],  mobs:['Golem'],                   count:2, rad:6 },
      { p:[-14, 0, 12],  mobs:['Troll'],                   count:2, rad:6 },
      { p:[14,  0, 12],  mobs:['Apostle','Lich'],          count:3, rad:5 }
    ],
    boss: { n:'Demon Lord', hp:1200, atk:45, spd:2.5, exp:500, c:0xff2222, dc:1.0, diff:5, interval:240,
            drops:[46,47,48,60,61,73,74,86,87] },
    portals: [
      { n:'Town',    tgt:'town',    p:[0,0,-18] },
      { n:'Forest',  tgt:'forest',  p:[18,0,18] },
      { n:'Volcano', tgt:'volcano', p:[-18,0,-18] }
    ]
  },

  volcano: {
    name: 'Fire Peak', sky: 0x331111, gnd: 0x3a2211, fogN: 8, fogF: 40,
    mobs: [
      { n:'Fire Imp',       hp:250, atk:35, spd:3.8, exp:150, c:0xff4422, dc:0.45, diff:3 },
      { n:'Lava Golem',     hp:600, atk:55, spd:1.5, exp:400, c:0xff6622, dc:0.6,  diff:4 },
      { n:'Fire Drake',     hp:500, atk:65, spd:3.2, exp:500, c:0xff8844, dc:0.65, diff:4 },
      { n:'Magma Serpent',  hp:380, atk:50, spd:4.0, exp:350, c:0xff3333, dc:0.55, diff:4 }
    ],
    slots: [
      { p:[-12,0,-8],  mobs:['Fire Imp','Fire Imp','Magma Serpent'], count:3, rad:5 },
      { p:[12,0,-10],  mobs:['Fire Imp','Lava Golem'],               count:2, rad:5 },
      { p:[-14,0,10],  mobs:['Fire Drake'],                          count:2, rad:6 },
      { p:[14,0,12],   mobs:['Magma Serpent','Fire Imp'],            count:3, rad:5 }
    ],
    boss: { n:'Inferno Dragon', hp:4000, atk:90, spd:3.2, exp:1500, c:0xff4400, dc:1.0, diff:6, interval:300,
            drops:[46,47,48,60,61,73,74,86,87] },
    portals: [
      { n:'Dungeon', tgt:'dungeon', p:[0,0,-18] }
    ]
  }
};
