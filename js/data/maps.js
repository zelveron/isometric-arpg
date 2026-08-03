// ========================================
// MAPS & MONSTERS
//
// MAP ATTRIBUTES:
//   name  - Display name shown in the HUD
//   sky   - Background / fog color (hex)
//   gnd   - Ground plane color (hex)
//   fogN  - Fog near distance (everything closer than this is fully visible)
//   fogF  - Fog far distance  (everything beyond this is fully fogged)
//   mobs  - Array of monster definitions that can spawn here (null = safe zone)
//   npcs  - Array of NPCs placed in this map
//   portals - Array of portals to other maps
//
// NPC ATTRIBUTES:
//   n - Name displayed above NPC
//   p - World position [x, y, z]
//   c - Body color (hex)
//   t - NPC type: 'upgrade' | 'shop' | 'heal' | 'bank'
//   d - Description shown in the NPC dialog
//
// PORTAL ATTRIBUTES:
//   n   - Name displayed (e.g. "Forest")
//   tgt - Target map key (must match a key in MAPS)
//   p   - World position [x, y, z]
//
// MONSTER ATTRIBUTES:
//   n   - Name displayed above the monster
//   hp  - Hit points (also determines HP bar length)
//   atk - Base attack damage dealt per hit to the player
//   spd - Movement speed (units per second)
//   exp - Experience points awarded on kill
//   c   - Body / main color (hex)
//   dc  - Drop Chance: probability (0.0–1.0) that this mob drops loot on death
//         e.g. 0.4 = 40% chance, 0.7 = 70% chance
// ========================================

const MAPS = {
  town: {
    name: 'Town',
    sky: 0x8899cc, gnd: 0x8a7a5a,
    fogN: 15, fogF: 60,
    mobs: null,
    npcs: [
      { n: 'Blacksmith', p: [5, 0, 8],  c: 0xcc8844, t: 'upgrade', d: 'Upgrade weapons & armor' },
      { n: 'Merchant',   p: [-6, 0, 5], c: 0x44aacc, t: 'shop',    d: 'Buy & sell items' },
      { n: 'Priestess',  p: [8, 0, -4], c: 0xffaacc, t: 'heal',    d: 'Healing & potions' },
      { n: 'Banker',     p: [-6, 0, -5], c: 0xddcc44, t: 'bank',   d: 'Store your gold' }
    ],
    portals: [
      { n: 'Forest',  tgt: 'forest',  p: [0, 0, -18] },
      { n: 'Dungeon', tgt: 'dungeon', p: [0, 0, 18] }
    ]
  },

  forest: {
    name: 'Dark Forest',
    sky: 0x335533, gnd: 0x2d5a1e,
    fogN: 10, fogF: 50,
    mobs: [
      { n: 'Wolf',   hp: 80,  atk: 12, spd: 3.5, exp: 40,  c: 0x888888, dc: 0.4 },
      { n: 'Goblin', hp: 50,  atk: 8,  spd: 2.5, exp: 25,  c: 0x66aa44, dc: 0.3 },
      { n: 'Treant', hp: 150, atk: 20, spd: 1.8, exp: 90,  c: 0x448844, dc: 0.6 }
    ],
    npcs: [],
    portals: [
      { n: 'Town', tgt: 'town', p: [0, 0, -18] }
    ]
  },

  dungeon: {
    name: 'Dark Dungeon',
    sky: 0x221122, gnd: 0x332233,
    fogN: 8, fogF: 40,
    mobs: [
      { n: 'Skeleton', hp: 100, atk: 16, spd: 2.8, exp: 55,  c: 0xcccccc, dc: 0.45 },
      { n: 'Wraith',   hp: 70,  atk: 22, spd: 4,   exp: 65,  c: 0x8844cc, dc: 0.5  },
      { n: 'Golem',    hp: 200, atk: 25, spd: 1.5, exp: 120, c: 0x888888, dc: 0.7  }
    ],
    npcs: [],
    portals: [
      { n: 'Town', tgt: 'town', p: [0, 0, -18] }
    ]
  }
};
