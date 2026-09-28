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
//            'melee'      = hits one selected enemy within range
//            'buff'       = self-buff (temporary stat boost)
//   dmgMult - ATK multiplier for damage (negative = healing). 0 = utility/buff.
//   cd     - Cooldown in seconds
//   mana   - Mana cost
//   range  - Range in world units
//   clr    - Visual effect color (hex)
//
// Each class has 13–14 skills; choose five active skills plus the level 50 ultimate.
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
      {"id":0,"name":"Pommel Strike","icon":"🛡️","lvlReq":1,"desc":"1.2x ATK strike; interrupt a telegraphed attack with any weapon.","type":"melee","dmgMult":1.2,"cd":5,"mana":8,"range":4.2,"clr":16746564,"elem":"none"},
      {"id":1,"name":"War Cry","icon":"📢","lvlReq":1,"desc":"0.8x ATK shout; taunts nearby enemies for 4s","type":"aoe","dmgMult":0.8,"cd":8,"mana":20,"range":4,"clr":16755268,"elem":"none"},
      {"id":2,"name":"Charge","icon":"💨","lvlReq":1,"desc":"Dash through enemies dealing 1.0x ATK","type":"dash","dmgMult":1,"cd":4,"mana":12,"range":7,"clr":16764006,"elem":"none"},
      {"id":3,"name":"Whirlwind","icon":"🌪️","lvlReq":5,"desc":"Spin attack for 1.5x ATK to all around you","type":"aoe","dmgMult":1.5,"cd":8,"mana":25,"range":3.5,"clr":16755302,"elem":"none"},
      {"id":4,"name":"Ground Slam","icon":"💥","lvlReq":10,"desc":"Slam ground for 2.0x ATK, stunning foes","type":"aoe","dmgMult":2,"cd":12,"mana":35,"range":5,"clr":13404228,"elem":"none","status":"stun","statusDuration":1.5},
      {"id":5,"name":"Berserker Rage","icon":"😡","lvlReq":15,"desc":"+35% ATK for 16s","type":"buff","dmgMult":0,"cd":30,"mana":40,"range":0,"clr":16720384,"elem":"none","buffGroup":"offense","buffs":[{"stat":"atk","pct":0.35,"dur":16}]},
      {"id":8,"name":"Rampage Cleave","icon":"🪓","lvlReq":20,"desc":"Cleave all nearby foes for 2.0x ATK","type":"aoe","dmgMult":2,"cd":8,"mana":30,"range":4.5,"clr":16737843,"elem":"none"},
      {"id":9,"name":"Iron Bulwark","icon":"🛡️","lvlReq":25,"desc":"+50% DEF and 15% damage reduction for 12s.","type":"buff","dmgMult":0,"cd":30,"mana":40,"range":0,"clr":8956671,"elem":"none","buffs":[{"stat":"def","pct":0.5,"dur":12},{"reduction":0.15,"dur":12}],"buffGroup":"guard"},
      {"id":10,"name":"Leap Slam","icon":"💥","lvlReq":30,"desc":"Leap up to 8m and slam a 3.5m area for 2.4x ATK; stun for 1.2s.","type":"aoe","dmgMult":2.4,"cd":10,"mana":35,"range":3.5,"clr":16755268,"elem":"none","status":"stun","leap":true,"castRange":8,"windup":0.65,"statusDuration":1.2},
      {"id":11,"name":"Blade Storm","icon":"🌪️","lvlReq":35,"desc":"Spin and strike everything around you for 2.8x ATK","type":"nova","dmgMult":2.8,"cd":12,"mana":45,"range":5,"clr":16746564,"elem":"none"},
      {"id":12,"name":"Bloodlust","icon":"😡","lvlReq":40,"desc":"+35% ATK and heal for 12% of direct damage dealt for 12s.","type":"buff","dmgMult":0,"cd":35,"mana":50,"range":0,"clr":16720384,"elem":"none","buffs":[{"stat":"atk","pct":0.35,"dur":12},{"lifesteal":0.12,"dur":12}],"buffGroup":"offense"},
      {"id":13,"name":"Titan Crush","icon":"⚒️","lvlReq":45,"desc":"Devastating blow for 3.5x ATK, stunning","type":"melee","dmgMult":3.5,"cd":15,"mana":55,"range":4.2,"clr":16764006,"elem":"none","status":"stun","statusDuration":1.5},
      {"id":6,"name":"Earthshaker","icon":"🌍","lvlReq":50,"desc":"ULTIMATE — Slam the earth for 8.0x ATK to ALL nearby enemies, stunning and knocking them back","type":"ultimate","ult":"earthshaker","dmgMult":8,"cd":90,"mana":80,"range":12,"clr":16746564,"elem":"none","ultimate":true}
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
      {"id":0,"name":"Backstab","icon":"🗡️","lvlReq":1,"desc":"2.4x ATK to one target; 50% more from behind. Reach: 4.2m.","type":"melee","dmgMult":2.4,"cd":5,"mana":10,"range":4.2,"clr":4521796,"elem":"none","backstab":true,"windup":0.18,"singleTarget":true},
      {"id":1,"name":"Toxic Blade","icon":"☠️","lvlReq":1,"desc":"1.7x ATK to one target and poison for 5s. Reach: 4.2m.","type":"melee","dmgMult":1.7,"cd":8,"mana":15,"range":4.2,"clr":8978244,"elem":"none","status":"poison","statusDuration":5,"singleTarget":true},
      {"id":2,"name":"Shadow Step","icon":"🌑","lvlReq":1,"desc":"Step behind one enemy within 14m for 1.2x ATK. Requires a clear route.","type":"dash","dmgMult":1.2,"cd":9,"mana":12,"range":14,"clr":2271812,"elem":"none","shadowStep":true,"windup":0.15,"singleTarget":true},
      {"id":7,"name":"Sprint","icon":"💨","lvlReq":3,"desc":"+3 speed for 12 seconds","type":"buff","dmgMult":0,"cd":31,"mana":15,"range":0,"clr":4521932,"elem":"none","buffGroup":"mobility","singleTarget":false},
      {"id":3,"name":"Heartseeker","icon":"🔪","lvlReq":5,"desc":"Drive both daggers into ONE target for 3.8x ATK. Reach: 4.2m.","type":"melee","dmgMult":3.8,"cd":10,"mana":24,"range":4.2,"clr":8965256,"elem":"none","windup":0.25,"singleTarget":true},
      {"id":4,"name":"Vanish","icon":"👻","lvlReq":1,"desc":"Cleanse harmful effects, lose enemy locks and vanish for 5s. +3 speed for 3s; next strike gains 50% damage. Damage reveals you.","type":"stealth","dmgMult":0,"cd":20,"mana":24,"range":0,"clr":4473992,"elem":"none","stealthDuration":5,"ambushMult":1.5,"windup":0.12,"singleTarget":false},
      {"id":5,"name":"Assassinate","icon":"💀","lvlReq":15,"desc":"5x ATK to ONE target; 35% more below 30% HP. Reach: 4.2m.","type":"melee","dmgMult":5,"cd":18,"mana":40,"range":4.2,"clr":16711680,"elem":"none","executeBonus":0.35,"windup":0.28,"singleTarget":true},
      {"id":8,"name":"Venom Rupture","icon":"☠️","lvlReq":20,"desc":"2.8x ATK to one target; 50% more if poisoned. Reach: 4.2m.","type":"melee","dmgMult":2.8,"cd":10,"mana":28,"range":4.2,"clr":8978244,"elem":"none","poisonBonus":0.5,"windup":0.2,"singleTarget":true},
      {"id":9,"name":"Shadow Grace","icon":"🌫️","lvlReq":25,"desc":"+3 speed and +20% crit chance for 8s.","type":"buff","dmgMult":0,"cd":30,"mana":35,"range":0,"clr":4473992,"elem":"none","buffs":[{"stat":"spd","val":3,"dur":8},{"stat":"crit","val":0.2,"dur":8}],"buffGroup":"mobility","singleTarget":false},
      {"id":10,"name":"Blood Razor","icon":"🗡️","lvlReq":30,"desc":"3.2x ATK to one target; heal for 20% of damage dealt. Reach: 4.2m.","type":"melee","dmgMult":3.2,"cd":10,"mana":38,"range":4.2,"clr":16720452,"elem":"none","lifesteal":0.2,"singleTarget":true},
      {"id":11,"name":"Death Flurry","icon":"💃","lvlReq":35,"desc":"Five dagger hits over 1s: 5x ATK total to ONE target. Moving, control or lost reach ends the channel.","type":"melee","dmgMult":5,"cd":14,"mana":42,"range":4.5,"clr":8965256,"elem":"none","channelHits":5,"channelDuration":1,"windup":0.18,"singleTarget":true},
      {"id":12,"name":"Assassin's Mark","icon":"🎯","lvlReq":40,"desc":"1.8x ATK to one target; mark for 8s (+20% damage from you). Reach: 4.5m.","type":"melee","dmgMult":1.8,"cd":16,"mana":50,"range":4.5,"clr":16711680,"elem":"none","mark":8,"singleTarget":true},
      {"id":13,"name":"Nightfall","icon":"🌑","lvlReq":45,"desc":"3.6x ATK to ONE target, retreat up to 5m and disappear for 1.5s.","type":"melee","dmgMult":3.6,"cd":22,"mana":50,"range":4.5,"clr":10044620,"elem":"none","afterStealth":1.5,"retreat":5,"windup":0.2,"singleTarget":true},
      {"id":6,"name":"Death Mark","icon":"💀","lvlReq":50,"desc":"ULTIMATE: 7x ATK to ONE target; +35% below 30% HP. Mark for 10s (+20% damage from you). Reach: 4.5m.","type":"melee","ult":"deathmark","dmgMult":7,"cd":90,"mana":80,"range":4.5,"clr":13386956,"elem":"none","ultimate":true,"executeBonus":0.35,"mark":10,"windup":0.35,"singleTarget":true}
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
      {"id":0,"name":"Power Shot","icon":"🏹","lvlReq":1,"desc":"Quick heavy arrow for 1.3x ATK","type":"projectile","dmgMult":1.3,"cd":1.5,"mana":8,"range":15,"clr":4521796,"elem":"none"},
      {"id":1,"name":"Frost Arrow","icon":"❄️","lvlReq":1,"desc":"1.0x ATK ice arrow; freeze for 1.2s. Bosses resist freezes.","type":"projectile","dmgMult":1,"cd":6,"mana":15,"range":15,"clr":4500223,"elem":"ice","status":"freeze","statusDuration":1.2},
      {"id":2,"name":"Explosive Shot","icon":"💥","lvlReq":1,"desc":"1.6x ATK fire arrow + burn; nearby enemies take 60% splash damage.","type":"projectile","dmgMult":1.6,"cd":6,"mana":20,"range":15,"clr":16737843,"elem":"fire","status":"burn","splash":2.8,"splashMult":0.6},
      {"id":3,"name":"Poison Arrow","icon":"🐍","lvlReq":5,"desc":"1.5x ATK arrow + poison for 6s.","type":"projectile","dmgMult":1.5,"cd":5,"mana":18,"range":15,"clr":8978244,"elem":"none","status":"poison","statusDuration":6},
      {"id":4,"name":"Snipe","icon":"🎯","lvlReq":10,"desc":"Aim for 0.9s, then fire a long-range 3.2x ATK shot.","type":"projectile","dmgMult":3.2,"cd":12,"mana":35,"range":19,"clr":16768324,"elem":"none","windup":0.9},
      {"id":5,"name":"Eagle Eye","icon":"🦅","lvlReq":15,"desc":"+25% ATK + 20% crit for 15s","type":"buff","dmgMult":0,"cd":25,"mana":40,"range":0,"clr":4521864,"elem":"none","buffGroup":"focus"},
      {"id":8,"name":"Multi Shot","icon":"🏹","lvlReq":20,"desc":"Hit up to 5 different nearby targets for 1.1x ATK each","type":"projectile","dmgMult":1.1,"cd":6,"mana":25,"range":15,"clr":6750054,"elem":"none","multi":5},
      {"id":9,"name":"Hawk Eye","icon":"🦅","lvlReq":25,"desc":"+30% crit chance for 15s. Replaces Eagle Eye.","type":"buff","dmgMult":0,"cd":30,"mana":35,"range":0,"clr":4521864,"elem":"none","buffs":[{"stat":"crit","val":0.3,"dur":15}],"buffGroup":"focus"},
      {"id":10,"name":"Piercing Arrow","icon":"🎯","lvlReq":30,"desc":"2.6x ATK arrow pierces up to 3 enemies in a line, losing 25% damage per extra hit.","type":"projectile","dmgMult":2.6,"cd":8,"mana":30,"range":19,"clr":16768324,"elem":"none","pierce":3},
      {"id":11,"name":"Rain of Arrows","icon":"🌧️","lvlReq":35,"desc":"Three volleys over 2s deal a total of 2.4x ATK in a 4.5m area.","type":"aoe","dmgMult":2.4,"cd":12,"mana":45,"range":4.5,"clr":4521864,"elem":"none","pulses":3,"castRange":17},
      {"id":12,"name":"Wind Walk","icon":"💨","lvlReq":40,"desc":"Remove harmful effects and gain +3 speed for 10s.","type":"buff","dmgMult":0,"cd":25,"mana":40,"range":0,"clr":6750156,"elem":"none","buffs":[{"stat":"spd","val":3,"dur":10}],"buffGroup":"mobility","cleanse":true},
      {"id":13,"name":"Arrow Tempest","icon":"🌪️","lvlReq":45,"desc":"Unleash arrows all around you for 3.5x ATK","type":"nova","dmgMult":3.5,"cd":18,"mana":55,"range":6,"clr":8978278,"elem":"none"},
      {"id":6,"name":"Starfall","icon":"☄️","lvlReq":50,"desc":"ULTIMATE — Four volleys over 3s deal a total of 6x ATK in a 7m area.","type":"ultimate","ult":"arrowrain","dmgMult":6,"cd":90,"mana":80,"range":7,"clr":4521864,"elem":"none","ultimate":true,"targeted":true,"castRange":19,"pulses":4}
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
      {"id":0,"name":"Fireball","icon":"🔥","lvlReq":1,"desc":"Fireball for 1.5x ATK + burn","type":"projectile","dmgMult":1.5,"cd":2,"mana":12,"range":17,"clr":16729088,"elem":"fire","status":"burn"},
      {"id":1,"name":"Frost Nova","icon":"❄️","lvlReq":1,"desc":"Defensive frost burst around you: 1.8x ATK and freeze for 1.5s.","type":"aoe","dmgMult":1.8,"cd":8,"mana":25,"range":4.5,"clr":4500223,"elem":"ice","status":"freeze","selfArea":true,"statusDuration":1.5},
      {"id":2,"name":"Teleport","icon":"✨","lvlReq":1,"desc":"Blink to target location instantly","type":"dash","dmgMult":0,"cd":4,"mana":15,"range":10,"clr":11158783,"elem":"none"},
      {"id":3,"name":"Lightning Bolt","icon":"⚡","lvlReq":5,"desc":"Lightning strike for 2.0x ATK","type":"projectile","dmgMult":2,"cd":3,"mana":20,"range":19,"clr":16777028,"elem":"lightning"},
      {"id":4,"name":"Meteor","icon":"☄️","lvlReq":10,"desc":"Meteor for 2.5x ATK to area + burn","type":"aoe","dmgMult":2.5,"cd":14,"mana":40,"range":4.5,"clr":16737860,"elem":"fire","status":"burn","windup":0.8,"castRange":17},
      {"id":5,"name":"Arcane Shield","icon":"🛡️","lvlReq":15,"desc":"Absorb up to 1.8x ATK damage for 12s. Replaces Mana Barrier.","type":"buff","dmgMult":0,"cd":25,"mana":35,"range":0,"clr":6702335,"elem":"none","buffGroup":"guard","shield":1.8,"buffs":[{"dur":12}]},
      {"id":8,"name":"Ice Lance","icon":"❄️","lvlReq":20,"desc":"2.4x ATK ice shard pierces 2 enemies; freeze for 1s. Second hit deals 75% damage.","type":"projectile","dmgMult":2.4,"cd":7,"mana":28,"range":19,"clr":4508927,"elem":"ice","status":"freeze","pierce":2,"statusDuration":1},
      {"id":9,"name":"Chain Lightning","icon":"⚡","lvlReq":25,"desc":"2.2x ATK lightning jumps to 4 different enemies within 5m, losing 25% damage each jump.","type":"projectile","dmgMult":2.2,"cd":8,"mana":30,"range":19,"clr":16777028,"elem":"lightning","chain":4,"chainRange":5,"chainFalloff":0.75},
      {"id":10,"name":"Blizzard","icon":"🌨️","lvlReq":30,"desc":"Four pulses over 3s deal a total of 2.6x ATK; brief freezes in a 4.5m area.","type":"aoe","dmgMult":2.6,"cd":12,"mana":50,"range":4.5,"clr":6737151,"elem":"ice","status":"freeze","pulses":4,"castRange":17,"statusDuration":0.6},
      {"id":11,"name":"Arcane Burst","icon":"💫","lvlReq":35,"desc":"Explode arcane energy around you for 2.8x ATK","type":"nova","dmgMult":2.8,"cd":10,"mana":45,"range":5,"clr":10044671,"elem":"none"},
      {"id":12,"name":"Mana Barrier","icon":"🔮","lvlReq":40,"desc":"For 12s, redirect 45% of damage to mana (1 mana per damage). Replaces Arcane Shield.","type":"buff","dmgMult":0,"cd":30,"mana":25,"range":0,"clr":6702335,"elem":"none","buffs":[{"manaBarrier":0.45,"dur":12}],"buffGroup":"guard"},
      {"id":13,"name":"Inferno","icon":"🔥","lvlReq":45,"desc":"Firestorm: four pulses over 3s deal 3.8x ATK total + burn in a 5m area.","type":"aoe","dmgMult":3.8,"cd":18,"mana":65,"range":5,"clr":16737826,"elem":"fire","status":"burn","pulses":4,"castRange":17},
      {"id":6,"name":"Cataclysm","icon":"🌋","lvlReq":50,"desc":"ULTIMATE — 6x ATK cataclysm at the enemy’s location, in a 7m area, plus burn.","type":"ultimate","ult":"meteorswarm","dmgMult":6,"cd":90,"mana":100,"range":7,"clr":16737826,"elem":"fire","ultimate":true,"targeted":true,"castRange":19,"windup":1}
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
      {"id":0,"name":"Smite","icon":"⚡","lvlReq":1,"desc":"Divine lightning for 1.0x ATK","type":"projectile","dmgMult":1,"cd":2,"mana":10,"range":15,"clr":16777096,"elem":"lightning","windup":0.8},
      {"id":1,"name":"Holy Light","icon":"💛","lvlReq":1,"desc":"Heal for 1.2x ATK in an area Cast: 1.15s; moving or control interrupts.","type":"aoe","dmgMult":-1.2,"cd":8,"mana":30,"range":5,"clr":16777028,"elem":"none","windup":1.15},
      {"id":2,"name":"Blessing of Vigor","icon":"🙏","lvlReq":1,"desc":"Party within 18m gains +20% maximum HP for 12 minutes. 1.2s interruptible cast; does not instantly heal.","type":"buff","dmgMult":0,"cd":8,"mana":25,"range":0,"clr":16777215,"elem":"none","buffGroup":"priest-vigor","windup":1.2,"partyBuff":true,"buffs":[{"stat":"mhp","pct":0.2,"dur":720}]},
      {"id":3,"name":"Aegis Covenant","icon":"✨","lvlReq":5,"desc":"Party within 18m gains +30% DEF for 12 minutes. 1.4s interruptible cast.","type":"buff","dmgMult":0,"cd":8,"mana":30,"range":0,"clr":16777164,"elem":"none","buffGroup":"priest-aegis","windup":1.4,"partyBuff":true,"buffs":[{"stat":"def","pct":0.3,"dur":720}]},
      {"id":4,"name":"Judgment","icon":"⚖️","lvlReq":10,"desc":"Divine judgment for 2.2x ATK to area","type":"aoe","dmgMult":2.2,"cd":12,"mana":40,"range":5,"clr":16768324,"elem":"lightning","windup":0.8},
      {"id":5,"name":"Resurrection","icon":"💫","lvlReq":15,"desc":"Revive a fallen party member within 10m at 40% HP / 25% mana. Cast time: 1.8s.","type":"revive","dmgMult":0,"cd":60,"mana":60,"range":0,"clr":16777215,"elem":"none","revive":true,"castRange":10,"windup":1.8},
      {"id":8,"name":"Chain Heal","icon":"💛","lvlReq":20,"desc":"Heal the most injured ally for 2x ATK, then jump to 3 injured allies within 7m; each jump heals 15% less. Cast: 1.15s; moving or control interrupts.","type":"aoe","dmgMult":-2,"cd":10,"mana":35,"range":0,"clr":16777028,"elem":"none","healChain":4,"chainRange":7,"chainFalloff":0.85,"windup":1.15},
      {"id":9,"name":"Holy Nova","icon":"✨","lvlReq":25,"desc":"2x ATK holy burst around you; also heal nearby allies for 0.8x ATK.","type":"nova","dmgMult":2,"cd":12,"mana":40,"range":5,"clr":16777096,"elem":"lightning","healSplash":0.8,"selfArea":true,"windup":0.8},
      {"id":10,"name":"Guardian Angel","icon":"👼","lvlReq":30,"desc":"Protect an ally: +40% DEF and 20% damage reduction for 12s.","type":"buff","dmgMult":0,"cd":30,"mana":45,"range":0,"clr":16777215,"elem":"none","buffs":[{"stat":"def","pct":0.4,"dur":12},{"reduction":0.2,"dur":12}],"allyTarget":true,"buffGroup":"guard","windup":0.8},
      {"id":11,"name":"Sanctuary","icon":"⛪","lvlReq":35,"desc":"Consecrate a 6m area for 2s: three healing pulses total 3x ATK and cleanse harmful effects. Cast: 1.15s; moving or control interrupts.","type":"aoe","dmgMult":-3,"cd":15,"mana":55,"range":6,"clr":16768324,"elem":"none","pulses":3,"cleanse":true,"windup":1.15},
      {"id":12,"name":"Divine Storm","icon":"⚡","lvlReq":40,"desc":"Holy lightning for 3.0x ATK to an area","type":"aoe","dmgMult":3,"cd":14,"mana":50,"range":6,"clr":16768324,"elem":"lightning","windup":0.8},
      {"id":13,"name":"Seraphim Wings","icon":"🪽","lvlReq":45,"desc":"+30% ATK and +30% DEF for 15s.","type":"buff","dmgMult":0,"cd":35,"mana":60,"range":0,"clr":16777215,"elem":"none","buffs":[{"stat":"atk","pct":0.3,"dur":15},{"stat":"def","pct":0.3,"dur":15}],"buffGroup":"offense","windup":0.8},
      {"id":6,"name":"Divine Wrath","icon":"⚡","lvlReq":50,"desc":"ULTIMATE — 5x ATK around you; heal nearby party members for 50% HP, cleanse and grant +50% DEF for 8s. Works without an enemy.","type":"ultimate","ult":"divinewrath","dmgMult":5,"cd":90,"mana":100,"range":8,"clr":16772744,"elem":"lightning","ultimate":true,"selfArea":true,"friendlyUltimate":true,"windup":0.8}
    ]
  }
};
