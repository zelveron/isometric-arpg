// ========================================
// CLASS DEFINITIONS
//
// CLASS ATTRIBUTES:
//   name      - Display name
//   icon      - Emoji icon
//   hp / mhp  - Starting / max hit points
//   mana/mmana- Starting / max mana
//   atk       - Base attack (contributes ~40% of final ATK; weapon is dominant)
//   def       - Base physical defense (reduces incoming mob damage)
//   spd       - Movement speed (units per second)
//   color     - 3D model body color (hex)
//
//   ── Starting stats (allocated automatically at level 1) ──
//   str       - Strength:      increases weapon damage for Warrior
//   dex       - Dexterity:     increases weapon damage for Rogue, also boosts SPD
//   int       - Intelligence:  increases weapon damage for Mage/Priest, also boosts mana
//   hpStat    - Health stat:   increases max HP for all classes
//   statScale - Which stat multiplies weapon damage: 'str' | 'dex' | 'int'
//
// SKILL ATTRIBUTES:
//   name  - Display name
//   icon  - Emoji shown on the skill button
//   type  - Skill behavior:
//           'projectile' = ranged shot that travels until it hits or expires
//           'aoe'        = area-of-effect circle at target point
//           'dash'       = teleport/dash in aim direction, damages along path
//           'melee'      = hits all enemies within range
//   dmg   - Base damage (negative = healing)
//   cd    - Cooldown in seconds
//   mana  - Mana cost
//   range - Range in world units
//   clr   - Visual effect color (hex)
// ========================================

const CLASSES = {
  warrior: {
    name: 'Warrior', icon: '🛡️',
    hp: 220, mhp: 220, mana: 60, mmana: 60,
    atk: 18, def: 12, spd: 5.5,
    color: 0xcc6644,
    str: 8, dex: 4, int: 3, hpStat: 7,
    statScale: 'str',
    skills: [
      { name: 'Shield Bash', icon: '🛡️', type: 'melee',      dmg: 25, cd: 1.8, mana: 8,  range: 2.5, clr: 0xff8844 },
      { name: 'War Cry',     icon: '📢', type: 'aoe',        dmg: 15, cd: 6,   mana: 20, range: 4,   clr: 0xffaa44 },
      { name: 'Charge',      icon: '💨', type: 'dash',       dmg: 20, cd: 4,   mana: 12, range: 7,   clr: 0xffcc66 }
    ]
  },
  rogue: {
    name: 'Rogue', icon: '🗡️',
    hp: 140, mhp: 140, mana: 70, mmana: 70,
    atk: 24, def: 6, spd: 8,
    color: 0x44cc44,
    str: 4, dex: 8, int: 3, hpStat: 5,
    statScale: 'dex',
    skills: [
      { name: 'Backstab',    icon: '🗡️', type: 'melee',      dmg: 35, cd: 1.5, mana: 10, range: 2,   clr: 0x44ff44 },
      { name: 'Poison Dart', icon: '🐍', type: 'projectile', dmg: 20, cd: 3,   mana: 15, range: 10,  clr: 0x88ff44 },
      { name: 'Shadow Step', icon: '🌑', type: 'dash',       dmg: 15, cd: 3,   mana: 12, range: 9,   clr: 0x22aa44 }
    ]
  },
  mage: {
    name: 'Mage', icon: '🔮',
    hp: 110, mhp: 110, mana: 130, mmana: 130,
    atk: 32, def: 4, spd: 5.5,
    color: 0x6644cc,
    str: 2, dex: 3, int: 10, hpStat: 4,
    statScale: 'int',
    skills: [
      { name: 'Fireball',  icon: '🔥', type: 'projectile', dmg: 35, cd: 2, mana: 12, range: 14, clr: 0xff4400 },
      { name: 'Frost Nova', icon: '❄️', type: 'aoe',        dmg: 45, cd: 5, mana: 25, range: 5,  clr: 0x44aaff },
      { name: 'Teleport',  icon: '✨', type: 'dash',       dmg: 0,  cd: 4, mana: 15, range: 10, clr: 0xaa44ff }
    ]
  },
  priest: {
    name: 'Priest', icon: '✨',
    hp: 160, mhp: 160, mana: 110, mmana: 110,
    atk: 14, def: 8, spd: 5.5,
    color: 0xffff44,
    str: 3, dex: 3, int: 8, hpStat: 6,
    statScale: 'int',
    skills: [
      { name: 'Smite',      icon: '⚡', type: 'projectile', dmg: 22,  cd: 2, mana: 10, range: 12, clr: 0xffff88 },
      { name: 'Holy Light', icon: '💛', type: 'aoe',        dmg: -25, cd: 8, mana: 30, range: 5,  clr: 0xffff44 },
      { name: 'Blessing',   icon: '🙏', type: 'dash',       dmg: -10, cd: 5, mana: 20, range: 0,  clr: 0xffffff }
    ]
  }
};
