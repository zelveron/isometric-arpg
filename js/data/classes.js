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
//   dex       - Dexterity:     increases weapon damage for Assassin/Archer, also boosts SPD
//   int       - Intelligence:  increases weapon damage for Mage/Priest, also boosts mana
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
//   dmgMult - ATK multiplier for damage (negative = healing). 0 = utility/buff.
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
    weaponSlots: ['weapon1'], // 2H sword
    skills: [
      { id:0, name:'Shield Bash',   icon:'🛡️', lvlReq:1,  desc:'Bash enemies with your shield for 1.2x ATK',             type:'melee',      dmgMult:1.2, cd:1.8, mana:8,  range:2.5, clr:0xff8844, elem:'none' },
      { id:1, name:'War Cry',       icon:'📢', lvlReq:1,  desc:'Damaging shout hits all nearby foes for 0.8x ATK',     type:'aoe',        dmgMult:0.8, cd:6,   mana:20, range:4,   clr:0xffaa44, elem:'none' },
      { id:2, name:'Charge',        icon:'💨', lvlReq:1,  desc:'Dash through enemies dealing 1.0x ATK',                type:'dash',       dmgMult:1.0, cd:4,   mana:12, range:7,   clr:0xffcc66, elem:'none' },
      { id:3, name:'Whirlwind',     icon:'🌪️', lvlReq:5,  desc:'Spin attack for 1.5x ATK to all around you',            type:'aoe',        dmgMult:1.5, cd:8,   mana:25, range:3.5, clr:0xffaa66, elem:'none' },
      { id:4, name:'Ground Slam',   icon:'💥', lvlReq:10, desc:'Slam ground for 2.0x ATK, stunning foes',               type:'aoe',        dmgMult:2.0, cd:12,  mana:35, range:5,   clr:0xcc8844, elem:'none', status:'stun' },
      { id:5, name:'Berserker Rage',icon:'😡', lvlReq:15, desc:'+50% ATK for 24s. Go berserk!',                         type:'buff',       dmgMult:0,   cd:30,  mana:40, range:0,   clr:0xff2200, elem:'none' }
    ]
  },
  assassin: {
    name: 'Assassin', icon: '🗡️',
    hp: 140, mhp: 140, mana: 70, mmana: 70,
    atk: 24, def: 6, spd: 8,
    color: 0x44cc44,
    str: 4, dex: 8, int: 3, hpStat: 5,
    statScale: 'dex',
    weaponSlots: ['weapon1', 'weapon2'], // dual daggers
    skills: [
      { id:0, name:'Backstab',      icon:'🗡️', lvlReq:1,  desc:'Quick stab for 1.5x ATK',                              type:'melee',      dmgMult:1.5, cd:1.5, mana:10, range:2,   clr:0x44ff44, elem:'none' },
      { id:1, name:'Toxic Blade',   icon:'☠️', lvlReq:1,  desc:'Poisoned strike for 0.8x ATK + poison',                type:'melee',      dmgMult:0.8, cd:3,   mana:15, range:2.5, clr:0x88ff44, elem:'none', status:'poison' },
      { id:2, name:'Shadow Step',   icon:'🌑', lvlReq:1,  desc:'Dash behind target for 0.7x ATK',                      type:'dash',       dmgMult:0.7, cd:3,   mana:12, range:9,   clr:0x22aa44, elem:'none' },
      { id:3, name:'Fan of Knives', icon:'🔪', lvlReq:5,  desc:'Blade fan for 1.3x ATK to all around + poison',        type:'aoe',        dmgMult:1.3, cd:7,   mana:22, range:4,   clr:0x88cc88, elem:'none', status:'poison' },
      { id:4, name:'Vanish',        icon:'👻', lvlReq:10, desc:'Turn invisible. Next attack 2.5x damage.',              type:'stealth',    dmgMult:0,   cd:18,  mana:35, range:0,   clr:0x444488, elem:'none' },
      { id:5, name:'Assassinate',   icon:'💀', lvlReq:15, desc:'Lethal strike for 3.0x ATK',                            type:'melee',      dmgMult:3.0, cd:20,  mana:40, range:1.8, clr:0xff0000, elem:'none' }
    ]
  },
  archer: {
    name: 'Archer', icon: '🏹',
    hp: 130, mhp: 130, mana: 80, mmana: 80,
    atk: 26, def: 5, spd: 7,
    color: 0x44aa44,
    str: 3, dex: 9, int: 3, hpStat: 5,
    statScale: 'dex',
    weaponSlots: ['weapon1'], // 2H bow
    skills: [
      { id:0, name:'Power Shot',    icon:'🏹', lvlReq:1,  desc:'Quick heavy arrow for 1.3x ATK',                   type:'projectile', dmgMult:1.3, cd:1.5, mana:8,  range:12, clr:0x44ff44, elem:'none' },
      { id:1, name:'Frost Arrow',   icon:'❄️', lvlReq:1,  desc:'Ice arrow for 1.0x ATK + freeze',                  type:'projectile', dmgMult:1.0, cd:4,   mana:15, range:12, clr:0x44aaff, elem:'ice', status:'freeze' },
      { id:2, name:'Explosive Shot',icon:'💥', lvlReq:1,  desc:'Fire arrow for 1.6x ATK + burn',                   type:'projectile', dmgMult:1.6, cd:6,   mana:20, range:12, clr:0xff6633, elem:'fire', status:'burn' },
      { id:3, name:'Poison Arrow',  icon:'🐍', lvlReq:5,  desc:'Toxic arrow for 1.5x ATK + strong poison',         type:'projectile', dmgMult:1.5, cd:5,   mana:18, range:12, clr:0x88ff44, elem:'none', status:'poison' },
      { id:4, name:'Snipe',         icon:'🎯', lvlReq:10, desc:'Precision shot for 2.5x ATK from long range',      type:'projectile', dmgMult:2.5, cd:12,  mana:35, range:16, clr:0xffdd44, elem:'none' },
      { id:5, name:'Eagle Eye',     icon:'🦅', lvlReq:15, desc:'+40% ATK + 30% crit for 15s',                      type:'buff',       dmgMult:0,   cd:25,  mana:40, range:0,   clr:0x44ff88, elem:'none' }
    ]
  },
  mage: {
    name: 'Mage', icon: '🔮',
    hp: 110, mhp: 110, mana: 130, mmana: 130,
    atk: 32, def: 4, spd: 5.5,
    color: 0x6644cc,
    str: 2, dex: 3, int: 10, hpStat: 4,
    statScale: 'int',
    weaponSlots: ['weapon1'], // 2H staff
    skills: [
      { id:0, name:'Fireball',      icon:'🔥', lvlReq:1,  desc:'Fireball for 1.5x ATK + burn',                          type:'projectile', dmgMult:1.5, cd:2,   mana:12, range:14, clr:0xff4400, elem:'fire', status:'burn' },
      { id:1, name:'Frost Nova',    icon:'❄️', lvlReq:1,  desc:'Ice blast for 1.8x ATK to all nearby + freeze',         type:'aoe',        dmgMult:1.8, cd:5,   mana:25, range:5,  clr:0x44aaff, elem:'ice', status:'freeze' },
      { id:2, name:'Teleport',      icon:'✨', lvlReq:1,  desc:'Blink to target location instantly',                    type:'dash',       dmgMult:0,   cd:4,   mana:15, range:10, clr:0xaa44ff, elem:'none' },
      { id:3, name:'Lightning Bolt',icon:'⚡', lvlReq:5,  desc:'Lightning strike for 2.0x ATK',                         type:'projectile', dmgMult:2.0, cd:3,   mana:20, range:16, clr:0xffff44, elem:'lightning' },
      { id:4, name:'Meteor',        icon:'☄️', lvlReq:10, desc:'Meteor for 2.5x ATK to area + burn',                    type:'aoe',        dmgMult:2.5, cd:14,  mana:40, range:6,  clr:0xff6644, elem:'fire', status:'burn' },
      { id:5, name:'Arcane Shield', icon:'🛡️', lvlReq:15, desc:'+50% DEF shield for 20s',                              type:'buff',       dmgMult:0,   cd:25,  mana:50, range:0,  clr:0x6644ff, elem:'none' }
    ]
  },
  priest: {
    name: 'Priest', icon: '✨',
    hp: 160, mhp: 160, mana: 110, mmana: 110,
    atk: 14, def: 8, spd: 5.5,
    color: 0xffff44,
    str: 3, dex: 3, int: 8, hpStat: 6,
    statScale: 'int',
    weaponSlots: ['weapon1', 'shield'], // mace + shield
    skills: [
      { id:0, name:'Smite',         icon:'⚡', lvlReq:1,  desc:'Divine lightning for 1.0x ATK',                         type:'projectile', dmgMult:1.0, cd:2,  mana:10, range:12, clr:0xffff88, elem:'lightning' },
      { id:1, name:'Holy Light',    icon:'💛', lvlReq:1,  desc:'Heal for 1.2x ATK in an area',                         type:'aoe',        dmgMult:-1.2,cd:8,  mana:30, range:5,  clr:0xffff44, elem:'none' },
      { id:2, name:'Blessing',      icon:'🙏', lvlReq:1,  desc:'Heal for 0.8x ATK + defense boost',                   type:'dash',       dmgMult:-0.8,cd:5,  mana:20, range:0,  clr:0xffffff, elem:'none' },
      { id:3, name:'Divine Shield', icon:'✨', lvlReq:5,  desc:'+50% DEF barrier for 14s',                             type:'buff',       dmgMult:0,   cd:18, mana:35, range:0,  clr:0xffffcc, elem:'none' },
      { id:4, name:'Judgment',      icon:'⚖️', lvlReq:10, desc:'Divine judgment for 2.2x ATK to area',                  type:'aoe',        dmgMult:2.2, cd:12, mana:40, range:5,  clr:0xffdd44, elem:'lightning' },
      { id:5, name:'Resurrection',  icon:'💫', lvlReq:15, desc:'Full heal + powerful defense buff',                    type:'buff',       dmgMult:-99, cd:60, mana:60, range:0,  clr:0xffffff, elem:'none' }
    ]
  }
};
