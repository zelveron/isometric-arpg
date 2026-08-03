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
//   name   - Display name
//   icon   - Emoji shown on the skill button
//   lvlReq - Minimum player level to unlock this skill
//   desc   - Short description shown in skill tree
//   type   - Skill behavior:
//            'projectile' = ranged shot that travels until it hits or expires
//            'aoe'        = area-of-effect circle at target point
//            'dash'       = teleport/dash in aim direction, damages along path
//            'melee'      = hits all enemies within range
//            'buff'       = self-buff (temporary stat boost)
//   dmg    - Base damage (negative = healing)
//   cd     - Cooldown in seconds
//   mana   - Mana cost
//   range  - Range in world units
//   clr    - Visual effect color (hex)
//
// Each class has 6 skills: 3 basic (lv 1) + 3 advanced (lv 5/10/15)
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
      { id:0, name:'Shield Bash',   icon:'🛡️', lvlReq:1,  desc:'Bash nearby enemies with your shield',                 type:'melee',      dmg:25, cd:1.8, mana:8,  range:2.5, clr:0xff8844 },
      { id:1, name:'War Cry',       icon:'📢', lvlReq:1,  desc:'Let out a war cry, damaging all nearby foes',          type:'aoe',        dmg:15, cd:6,   mana:20, range:4,   clr:0xffaa44 },
      { id:2, name:'Charge',        icon:'💨', lvlReq:1,  desc:'Dash forward, slamming through enemies',               type:'dash',       dmg:20, cd:4,   mana:12, range:7,   clr:0xffcc66 },
      { id:3, name:'Whirlwind',     icon:'🌪️', lvlReq:5,  desc:'Spin attack hitting all enemies around you',           type:'aoe',        dmg:40, cd:8,   mana:25, range:3.5, clr:0xffaa66 },
      { id:4, name:'Ground Slam',   icon:'💥', lvlReq:10, desc:'Slam the ground, stunning and damaging foes',           type:'aoe',        dmg:55, cd:12,  mana:35, range:5,   clr:0xcc8844 },
      { id:5, name:'Berserker Rage',icon:'😡', lvlReq:15, desc:'Enter a rage, massively boosting your attack power',   type:'buff',       dmg:0,  cd:30,  mana:40, range:0,   clr:0xff2200 }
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
      { id:0, name:'Backstab',      icon:'🗡️', lvlReq:1,  desc:'A quick stab from behind, dealing heavy damage',       type:'melee',      dmg:35, cd:1.5, mana:10, range:2,   clr:0x44ff44 },
      { id:1, name:'Poison Dart',   icon:'🐍', lvlReq:1,  desc:'Throw a poisoned dart at your target',                 type:'projectile', dmg:20, cd:3,   mana:15, range:10,  clr:0x88ff44 },
      { id:2, name:'Shadow Step',   icon:'🌑', lvlReq:1,  desc:'Vanish and reappear behind your target',               type:'dash',       dmg:15, cd:3,   mana:12, range:9,   clr:0x22aa44 },
      { id:3, name:'Fan of Knives', icon:'🔪', lvlReq:5,  desc:'Throw a fan of blades in all directions',              type:'aoe',        dmg:35, cd:7,   mana:22, range:4,   clr:0x88cc88 },
      { id:4, name:'Smoke Bomb',    icon:'💨', lvlReq:10, desc:'Vanish in smoke, blinding nearby enemies',             type:'aoe',        dmg:10, cd:10,  mana:30, range:4,   clr:0x666666 },
      { id:5, name:'Assassinate',   icon:'💀', lvlReq:15, desc:'A lethal strike that deals massive single-target damage',type:'melee',    dmg:80, cd:20,  mana:40, range:1.8, clr:0xff0000 }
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
      { id:0, name:'Fireball',      icon:'🔥', lvlReq:1,  desc:'Hurl a blazing fireball that explodes on impact',      type:'projectile', dmg:35, cd:2,   mana:12, range:14, clr:0xff4400 },
      { id:1, name:'Frost Nova',    icon:'❄️', lvlReq:1,  desc:'Freeze the ground around you, damaging all nearby',    type:'aoe',        dmg:45, cd:5,   mana:25, range:5,  clr:0x44aaff },
      { id:2, name:'Teleport',      icon:'✨', lvlReq:1,  desc:'Blink to a nearby location instantly',                 type:'dash',       dmg:0,  cd:4,   mana:15, range:10, clr:0xaa44ff },
      { id:3, name:'Lightning Bolt',icon:'⚡', lvlReq:5,  desc:'Call down a lightning strike on your target',          type:'projectile', dmg:50, cd:3,   mana:20, range:16, clr:0xffff44 },
      { id:4, name:'Meteor',        icon:'☄️', lvlReq:10, desc:'Rain a meteor from the sky, devastating an area',      type:'aoe',        dmg:70, cd:14,  mana:40, range:6,  clr:0xff6644 },
      { id:5, name:'Arcane Shield', icon:'🛡️', lvlReq:15, desc:'Surround yourself with arcane energy, absorbing damage',type:'buff',     dmg:0,  cd:25,  mana:50, range:0,  clr:0x6644ff }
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
      { id:0, name:'Smite',         icon:'⚡', lvlReq:1,  desc:'Strike your foe with divine lightning',                 type:'projectile', dmg:22,  cd:2,  mana:10, range:12, clr:0xffff88 },
      { id:1, name:'Holy Light',    icon:'💛', lvlReq:1,  desc:'Heal yourself and allies in an area with holy light',   type:'aoe',        dmg:-25, cd:8,  mana:30, range:5,  clr:0xffff44 },
      { id:2, name:'Blessing',      icon:'🙏', lvlReq:1,  desc:'Bless yourself, restoring health and boosting defense',type:'dash',       dmg:-10, cd:5,  mana:20, range:0,  clr:0xffffff },
      { id:3, name:'Divine Shield', icon:'✨', lvlReq:5,  desc:'Create a divine barrier that blocks incoming damage',   type:'buff',       dmg:0,   cd:18, mana:35, range:0,  clr:0xffffcc },
      { id:4, name:'Judgment',      icon:'⚖️', lvlReq:10, desc:'Call divine judgment on an area, dealing massive damage',type:'aoe',     dmg:60,  cd:12, mana:40, range:5,  clr:0xffdd44 },
      { id:5, name:'Resurrection',  icon:'💫', lvlReq:15, desc:'Fully restore your health and gain a powerful buff',    type:'buff',       dmg:-999,cd:60, mana:60, range:0,  clr:0xffffff }
    ]
  }
};
