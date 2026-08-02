# Isometric ARPG — Browser-Based Mobile RPG

## Quick Start
```
Open index.html in any browser. That's it.
```
- **Desktop**: WASD move, mouse aim, click to target/cast
- **Mobile**: Left joystick move, right side skill buttons, tap mobs to target
- No build step, no dependencies, no install. Three.js loads from CDN.

---

## Project Architecture

This is a **single-file game** — all HTML, CSS, and JavaScript in `index.html` (57 KB). It uses:
- **Three.js r160** via CDN (`<script src="https://unpkg.com/three@0.160.0/build/three.min.js">`)
- **Regular `<script>` tag** (NOT ES module — modules had function hoisting issues in this environment)
- **localStorage** for save/load
- **CSS Grid/Flexbox** for mobile-optimized UI overlays
- **Touch events** + keyboard events for input

### File Structure
```
index.html
├── <style>         — All CSS (mobile-first, Brawl Stars-inspired layout)
├── <div>           — HTML: char creation, HUD, joysticks, skill panel, popups
├── <script>        — Global functions (selectClass, loadGame, Continue button)
├── <script src>    — Three.js CDN
└── <script>        — Main game engine (ALL game logic)
```

---

## Game Systems — Complete Reference

### 1. Character Creation
**HTML**: `#char-create` div with 4 `.class-card` elements
**JS**: `selectClass(cls)` — sets `window.selectedClass`, shows START button
**Flow**: User clicks class card → `onclick="selectClass('warrior')"` → START GAME button appears → `onclick="startGame()"` → `startGame()` → `newGameInit()` → `doStart()`

### 2. Classes (4 classes)
```js
const CLASSES = {
  warrior: { str:8, dex:4, int:3, hpStat:7, statScale:'str', atk:18, def:12, spd:5.5, hp:220, mana:60,
    skills: [Shield Bash(melee), War Cry(aoe), Charge(dash)] },
  rogue:   { str:4, dex:8, int:3, hpStat:5, statScale:'dex', atk:24, def:6,  spd:8,   hp:140, mana:70,
    skills: [Backstab(melee), Poison Dart(projectile), Shadow Step(dash)] },
  mage:    { str:2, dex:3, int:10, hpStat:4, statScale:'int', atk:32, def:4,  spd:5.5, hp:110, mana:130,
    skills: [Fireball(projectile), Frost Nova(aoe), Teleport(dash)] },
  priest:  { str:3, dex:3, int:8,  hpStat:6, statScale:'int', atk:14, def:8,  spd:5.5, hp:160, mana:110,
    skills: [Smite(projectile), Holy Light(aoe/heal), Blessing(dash/heal)] }
};
```
- `statScale` determines which stat boosts attack: STR for Warrior, DEX for Rogue, INT for Mage/Priest
- Skill types: `projectile` (fire and move), `aoe` (area damage), `dash` (teleport), `melee` (close range)
- Negative `dmg` values = healing skills

### 3. Stats & Damage Model
```js
// Player state
let P = { go:null, hp, mhp, mana, mmana, lv, exp, reqExp, atk, def, spd,
          skills:[], cds:[], map, str, dex, int, hpStat, statPts };

// recalc() — called after equip/unequip/stat allocation/level up
P.atk = PCLS.atk + statMult*2 + (lv-1)*1.5;  // statMult = STR|DEX|INT based on class
P.mhp = PCLS.mhp + hpStat*12 + (lv-1)*18;
P.mmana = PCLS.mmana + int*4 + (lv-1)*8;
P.def = PCLS.def + (lv-1)*1;
P.spd = PCLS.spd + dex*0.1;
// Then add equipment bonuses with upgrade multiplier
```

**Level Up**: `lvUp()` — +5 statPts, recalc, autoSave
**Stat Allocation**: Character tab (👤 Char button) → click + buttons → `P.str++`, `P.dex++`, etc. → recalc

### 4. Item System (31 items, 4 tiers)
```js
const TIERS = {
  c: { n:'Common',    clr:0x999999, mult:1.0 },  // gray
  r: { n:'Rare',      clr:0x4488ff, mult:1.4 },  // blue
  e: { n:'Epic',      clr:0xaa44ff, mult:1.9 },  // purple
  l: { n:'Legendary', clr:0xff8800, mult:2.5 }   // orange
};
```
- **Class-specific weapons**: Warrior (STR req), Rogue (DEX req), Mage (INT req), Priest (INT req)
- **Generic armor**: Helmet, Armor, Gloves, Boots, Accessory (all classes)
- **Equip check**: `eqItem()` validates `item.cls` matches player class AND `P[item.reqStat] >= item.reqVal`
- **Tier scaling**: Stats multiplied by `TIERS[tier].mult`
- **Inventory display**: Border color = tier color, tooltip shows stats + requirements
- **Loot drops**: Mobs drop class-appropriate weapons + generic armor, tier chosen by weighted random

### 5. Maps (3 maps)
```js
const MAPS = {
  town:    { sky:0x8899cc, gnd:0x8a7a5a, npcs:[Blacksmith, Merchant, Priestess, Banker],
             portals:[Forest, Dungeon], mobs:null },
  forest:  { sky:0x335533, gnd:0x2d5a1e, mobs:[Wolf, Goblin, Treant], portals:[Town] },
  dungeon: { sky:0x221122, gnd:0x332233, mobs:[Skeleton, Wraith, Golem], portals:[Town] }
};
```
- `buildMap(key)` — clears old map, creates ground, trees, NPCs, portals, spawns mobs
- `teleport(key)` — calls buildMap, moves player, autoSave
- Portals are 3D blue rings with pillars, detected by raycaster on click

### 6. Mob AI (state machine)
```
PATROL → (dist < 8) → CHASE → (dist < 2.5) → ATTACK → (dist > 3.5) → CHASE → (dist > 14) → PATROL
```
- **Patrol**: Walks toward random patrol target (ptgt), changes target every 1-3s
- **Chase**: Moves toward player at `mob.def.spd`
- **Attack**: Deals `mob.def.atk - P.def*0.3` damage every 1.5s
- **Death**: Grants EXP, drops loot (weighted random), spawns particle burst, destroys after 400ms
- Each mob has CSS-positioned name + HP text above it, updated every frame

### 7. Combat System
- **Targeting**: Click mob → raycaster check → if miss, screen-space distance fallback (60px threshold) → targetMob set → red selection ring appears
- **basicAtk()**: If `dist > 3` → show "Too far!"; otherwise deal `P.atk` damage (Rogue gets 30% crit)
- **Skills**: `castSkill(i)` — checks cooldown/mana, subtracts mana, sets cooldown, executes by type:
  - `projectile`: Creates sphere + trail, moves forward, hits first mob within 1.2 units
  - `aoe`: Creates expanding ring at target position, damages all mobs within `skill.range`
  - `dash`: Teleports player, damages mobs along path (point-line distance < 2)
  - `melee`: Damages all mobs within `skill.range`
- **Healing skills**: Negative `dmg` values add to `P.hp`

### 8. NPC Interactions
| NPC | Type | Actions |
|-----|------|---------|
| Blacksmith | upgrade | Upgrade Weapon, Upgrade Armor (uses Blessed Scroll from inventory) |
| Merchant | shop | Buy Weapon (class+tier), Buy Armor (random tier), Buy Scroll, Buy HP Potion, Buy MP Potion |
| Priestess | heal | Full Heal (50g), Buy HP Potion, Buy MP Potion |
| Banker | bank | Deposit 50g, Deposit All, Withdraw 50g, Withdraw All |

NPCs are detected by raycaster (highest priority, before portals and mobs). Interaction opens `#npc-window` popup with contextual buttons.

### 9. Save/Load (localStorage)
```js
saveGame() → localStorage.setItem('arpg_save', JSON.stringify({
  cls, hp, mhp, mana, mmana, atk, def, spd, lv, exp, reqExp,
  skillCds, str, dex, int, hpStat, statPts,
  gold, bankGold, hpPot, mpPot, inv, eqp, map
}));
```
- **Auto-save triggers**: Level up, teleport, equip/unequip, upgrade, death respawn
- **Manual save**: 💾 button in top bar
- **Continue**: If save exists, "📂 Continue" button appears on title screen → calls `loadSavedGame()`
- **Safety**: try-catch with fallback to `newGameInit()` if save is corrupted

### 10. UI Layout (Mobile-First)
```
┌──────────────────────────────┐
│  ❤️304/304 💧72/72  Lv.1 💾 │  ← #top-bar (HP/MP bars + numbers + save)
│           🏘️ Town            │  ← #map-name
│                              │
│       (3D Game World)        │  ← Three.js canvas
│                              │
│  🕹️              🔥 📢 💨   │  ← Left: joystick, Right: 3×2 skill grid
│  (joystick)      ⚔️ 🧪 💧   │
│      🎒Inv 👤Char ⚡Skills   │  ← #bottom-menu
└──────────────────────────────┘
```

Popups (centered): Inventory (28 slots + 6 equip), Character tab (stats + allocation), NPC dialog, Death popup

### 11. Three.js Rendering
- **Camera**: PerspectiveCamera(50°), positioned at player + (12,18,12), lerp follow
- **Lighting**: AmbientLight + DirectionalLight with shadows
- **Ground**: PlaneGeometry(60,60) rotated -90° on X
- **Player model**: CapsuleGeometry body + SphereGeometry head + class-specific hat
- **Mob models**: Different geometries per mob type (Wolf=Box+Cone, Spider=Sphere+legs, Skeleton=Capsule+Sphere, Wraith=Cone, Golem=Box stack, Treant=Cylinder+Sphere)
- **NPC models**: Capsule body + sphere head + yellow ring indicator
- **Portals**: TorusGeometry + CircleGeometry + Cylinder pillars
- **Decorations**: Trees (cylinder + cone), rocks (icosahedron), town buildings (box + cone roof)
- **HP bars**: PlaneGeometry colored bars (red fill on dark bg), always face camera
- **Selection ring**: RingGeometry under targeted mob, red/magenta

### 12. Game Loop (requestAnimationFrame)
```js
function update(dt) {
  // 1. Read input (moveInput + keys) → isometric movement
  // 2. Camera lerp follow
  // 3. Update skill cooldowns
  // 4. Mob AI (patrol/chase/attack)
  // 5. Mob spawner (if below MAX_MOBS)
  // 6. Projectile movement + collision
  // 7. Loot pickup detection
  // 8. NPC/portal/mob label screen-space positioning
  // 9. Target selection ring position
  // 10. Mana regen
  // 11. Update HUD
}
```

---

## Key Design Patterns

### Isometric Movement
```js
const isoFwd = new THREE.Vector3(1,0,1).normalize();   // North-East
const isoRight = new THREE.Vector3(1,0,-1).normalize(); // South-East
const move = isoFwd * -inputY + isoRight * inputX;      // Y negated for W=forward
```

### Click Priority (raycaster)
1. NPCs (highest priority)
2. Portals
3. Mobs (raycaster)
4. Mobs (screen-space distance fallback, 60px)

### Function Naming Convention
- `mk*()` — creates 3D objects (mkPlayer, mkMob, mkNPC, mkPortal, mkTree)
- `dmg*()` — damage-related (dmgMob, dmgNum)
- `upd*()` — UI updates (updInv, updateHUD, updateCharTab)
- `eq*()` — equipment (eqItem)
- `*Inv()` — inventory (addInv, updInv)

---

## Known Issues & Future Work

### Bugs
1. `updInv()` occasionally undefined on first call — wrapped in try-catch at `doStart`
2. Attack button click before game start triggers harmless null console error
3. Three.js CDN shows deprecation warning for `build/three.min.js` (use importmap in the future)

### Planned Features (not yet implemented)
- Sound effects (Web Audio API)
- Mini-map
- Boss mobs with special attacks
- Quest system
- Multiplayer (WebSocket)
- Particle effects on skill cast
- Better mobile virtual joystick (currently simple div-based)
- Equipment durability
- Crafting system
- PvP arena

---

## Complete Function Reference

### Core Flow
| Function | Line ~ | Purpose |
|----------|--------|---------|
| `startGame()` | 500 | Entry point from onclick, routes to newGameInit or loadSavedGame |
| `newGameInit()` | 508 | Resets all state to class defaults, calls doStart |
| `loadSavedGame()` | 514 | Parses localStorage, restores state, calls doStart |
| `saveGame()` | 540 | Serializes state to localStorage |
| `doStart()` | 546 | Hides char create, shows game UI, creates player model, builds map |
| `playerDied()` | 557 | Shows death popup, loses 30% EXP |

### Combat
| Function | Purpose |
|----------|---------|
| `basicAtk()` | Melee attack targetMob if within 3 units |
| `castSkill(i)` | Executes skill by type (projectile/aoe/dash/melee) |
| `getAim()` | Returns direction to targetMob or player forward |
| `dmgMob(m,dmg)` | Subtracts HP, updates bar, kills if <= 0 |
| `killMob(m)` | Grants EXP, drops loot, spawns particles, removes model |
| `dmgNum(pos,dmg)` | Creates floating CSS damage number |
| `plDist(p,a,b)` | Point-to-line-segment distance (for dash skills) |

### Mobs
| Function | Purpose |
|----------|---------|
| `spawnMob()` | Creates mob from currentMapData.mobs at random position |
| `mkMob(def)` | Builds 3D model with type-specific geometry + HP bar |

### Items & Inventory
| Function | Purpose |
|----------|---------|
| `itemColor(it)` | Returns tier hex color |
| `itemTierName(it)` | Returns tier name string |
| `getItemStats(it)` | Returns formatted stat string for tooltip |
| `getScaledStat(it,key)` | Returns tier-scaled stat value |
| `updInv()` | Renders 28 inventory slots + 6 equip slots with tier colors |
| `addInv(it)` | Adds item (potions increment counters, others go to grid) |
| `eqItem(i)` | Equips item from inventory slot, checks class + stat req |
| `recalc()` | Recalculates all derived stats from base + equipment |
| `tryUpgrade(i)` | Anvil: consumes scroll, rolls success rate, upgrades/destroys/downgrades |

### Maps & World
| Function | Purpose |
|----------|---------|
| `buildMap(k)` | Clears scene, creates ground, decorations, NPCs, portals, spawns mobs |
| `teleport(k)` | Calls buildMap, moves player, autoSave |
| `mkPlayer(cls)` | Builds class-specific 3D player model |
| `mkNPC(d)` | Builds NPC model + floating name label |
| `mkPortal(d)` | Builds portal ring + pillars |
| `mkTownDeco(p)` | Creates house (box + cone roof) |
| `mkTree(p,dk)` | Creates tree (cylinder trunk + cone leaves) |

### UI
| Function | Purpose |
|----------|---------|
| `updateHUD()` | Updates HP/MP/EXP bars, level badge, potion counts |
| `updateCharTab()` | Updates character tab stat displays |
| `addLog(m)` | Adds message to loot log (auto-removes after 3s) |
| `handleNPC(d)` | Opens NPC dialog with contextual action buttons |

### Rendering
| Function | Purpose |
|----------|---------|
| `mat(c,e)` | Creates MeshStandardMaterial |
| `bmat(c)` | Creates MeshBasicMaterial |
| `animate()` | requestAnimationFrame loop, calls update + render |

### Helpers
| Function | Purpose |
|----------|---------|
| `$(id)` | Shorthand for document.getElementById |
| `autoSave()` | Wraps saveGame in try-catch |
| `selectClass(cls)` | (Global scope) Sets selectedClass, shows START button |
| `loadGame()` | (Global scope) Sets _loadGame flag, clicks START button |

---

## Key Global Variables

| Variable | Type | Purpose |
|----------|------|---------|
| `P` | Object | All player state (hp, stats, skills, etc.) |
| `PCLS` | Object | Reference to current CLASSES definition |
| `mobs` | Array | Active mob objects {go, def, hp, mhp, state, spawn, ...} |
| `projectiles` | Array | Active projectile objects {go, dir, dmg, spd, sp} |
| `worldLoot` | Array | Ground loot objects {go, it, sp} |
| `inv` | Array(28) | Inventory slots (null or item object) |
| `equip` | Object | Equipped items {weapon, armor, helmet, gloves, boots, acc} |
| `gold` | Number | Player gold |
| `bankGold` | Number | Gold stored in bank |
| `hpPotions` | Number | HP potion count |
| `mpPotions` | Number | MP potion count |
| `targetMob` | Object | Currently targeted mob (or null) |
| `gameTime` | Number | Total elapsed game time |
| `mapData` | Object | Current MAPS entry |
| `mapObs` | Object | Current map 3D objects {trees, portals, npcs} |
