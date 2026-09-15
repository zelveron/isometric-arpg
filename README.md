# Isometric ARPG — Developer Handoff / README

> **Audience:** the next AI agent (or human) that will develop this game.
> This file is the single source of truth for architecture, state, systems, gotchas, and build steps.
> Read it fully before editing. Repo memory files (`/memories/repo/*.md`) contain additional
> historical notes — consult them too.

**The game:** a zero-build, open-and-run **isometric action RPG** built on **Three.js r160**.
Runs in any modern browser, mobile-first. No bundler, no npm install for the game itself —
just open `index.html`. All JS is classic `<script>` tags sharing one global scope.

---

## 0. How to run & test

- **Run:** open `index.html` in a browser. No server needed.
- **Desktop controls:** WASD/arrows move, mouse aims, click a mob to target, `1`/`2`/`3` cast skills,
  `4` casts the ultimate, `I` toggles inventory.
- **Mobile controls:** drag the left half of the screen for a floating joystick; tap mobs to target;
  right-side buttons for attack/skills/ultimate; bottom menu for panels.
- **Test hook:** the Town has a **Test NPC** (`t:'test'`) that grants gold, Lv.70, and full endgame gear
  via `giveTestSetup()` — the fastest way to eyeball endgame gear visuals and balance.
- **Automated verification:** load via Playwright, assert no `pageerror`, and drive state via
  `page.evaluate(...)` (e.g. call `giveTestSetup()` or set `equip.weapon1`). Then run the brace-balance
  check below.

---

## 1. Architecture & file layout

No ES modules. Global scope. Function hoisting is relied upon (functions may be called before their
definition appears, as long as they're declared at top level). **Duplicate top-level function
declarations are resolved by "last declaration wins"** — see §8 (Rendering) for a critical example.

```
index.html              — HTML shell, ALL CSS, DOM refs, <script> tags
js/
  lib/three.min.js      — vendored Three.js r160 legacy build (global THREE); DO NOT replace
  data/
    classes.js          — 5 class definitions + per-class skills
    items.js            — 130 items, tiers, on-hit procs, enchants, set bonuses
    maps.js             — 8 maps, 50+ mob defs, bosses, NPCs, portals
    quests.js           — 21 quests + objective logic (kill/reach/collect/talk)
  state.js              — all mutable global state + SAVE_VERSION
  systems/
    hud.js              — HUD: bars, loot log, quest tracker, boss bar, buffs, combat log
    inventory.js        — inventory, paper-doll equip, upgrading, stash, loadouts, selling
    auction.js          — auction house (listings, AI buyers/sellers, tick)
    skills.js           — skill tree, skill-slot assignment, skill buttons
    combat.js           — damage, projectiles, procs, status effects, loot, boss chests
    companions.js       — AI companions, parties, companion window, AI hunting sim
    animations.js       — tween animation engine (idle/run/attack/hit/cast/die/spawn)
    player.js           — recalc(), level up, save/load, new-game init
    world.js            — map building, rich mob/NPC/portal models, gear visuals, travel menu
  main.js               — Three.js setup, input, game loop, minimap, autobot, mob AoE
```

### Exact script load order (from `index.html`)

```
three.min.js → data/classes.js → data/items.js → data/maps.js → data/quests.js
→ state.js → systems/hud.js → inventory.js → auction.js → skills.js
→ combat.js → companions.js → animations.js → player.js → world.js → main.js
```

`main.js` is last; its top-level code runs at load time (DOM refs, renderer, `animate()` is called at
the end of `main.js`). `index.html` also has two tiny global functions defined inline at the bottom
(`selectClass`, `loadGame`) for the title screen buttons.

---

## 2. Global state (`js/state.js`) — full reference

Everything is a top-level `let`/`const` in global scope.

### Player
- `P` — player object: `go` (THREE.Group), `hp/mhp`, `mana/mmana`, `lv/exp/reqExp`,
  `atk/def/spd`, `skills[]`, `cds[]`, `skillSlots[0,1,2]`, `ultimateSkill`, `ultimateCd`,
  `map`, `str/dex/int/hpStat`, `statPts`, `critChance/critMult`, `atkSpeed/atkRange/dmgTaken/procRate`,
  `dead`, `debuffs[]`, `buffs[]`.
- `PCLS` — reference to the current `CLASSES[cls]` definition.

### World
- `gameTime`, `targetMob`, `mobs[]`, `projectiles[]`, `worldLoot[]`, `mapData`, `mapObs`
  (`{trees,portals,npcs}`), `MAX_MOBS = 24`.
- Boss/slot tracking: `bossAlive`, `bossTimer`, `_slotState[]`, `_slotRespawns[]` (per-slot respawn timers).

### Inventory & economy
- `inv` = `Array(24)` (main inventory), `stash` = `Array(28)` (bank).
- `equip` = 13 keys: `helmet, gauntlet, pauldron, boots, gloves, weapon1, weapon2, ring1, ring2,
  earring1, earring2, pendant, belt`.
- `gold`, `bankGold`, `hpPotions`, `mpPotions`, `_hpPotHeal/_mpPotMana/_hpPotHealPct/_mpPotManaPct`
  (best owned potion bookkeeping), `loadouts` = `[null,null,null]` (3 gear presets keyed by item `_uid`).
- `_uidCounter` + `ensureUid(it)` — assigns a stable `_uid` to item instances so loadouts can move real
  items without duplication.

### Quests
- `quests = { active, completed[], progress{} }`.

### Elemental / stealth / death recap
- `elemStats = { fireRes, iceRes, lightningRes }`, `stealthed`, `stealthBonus`.
- `_lastHitBy`, `_lastHitDmg`, `_sessionKills`, `_sessionStart`.

### Combat feel
- `_shake` (screen shake), `_hitStop` (freeze-frame), `_combo`/`_comboTimer` (kill streak), `_fx[]`
  (particle gibs).

### Daily dungeon
- `ABYSS_MIN_LEVEL = 15`, `ABYSS_COOLDOWN_MS = 24*3600*1000`, `_dailyAbyss` (last-entry timestamp ms).

### Save version
- `SAVE_VERSION = 2` — bump whenever the save schema changes.

### Autobot / QoL
- `botActive`, `botHPThreshold`, `botMPThreshold`, `botCanMove`, `botMoveRadius`, `autoPickup`,
  `_botAnchor`, `_lastNPC` (for NPC menu back-navigation).

### Logging
- `_dmgDoneTotal`, `_dmgTakenTotal`, `_dmgLogTimer` (DPS throttle) and `combatLog[]` (persistent
  combat-log panel feed; capped at 200 entries).

---

## 3. Data files

### `data/classes.js` — 5 classes
`CLASSES = { warrior, assassin, archer, mage, priest }`. Each class:
- Base: `name, icon, hp/mhp, mana/mmana, atk, def, spd, color` (3D body color),
  `str/dex/int/hpStat`, `statScale` (`'str'|'dex'|'int'`), `weaponSlots`.
- `skills[]` — each skill: `id, name, icon, lvlReq, desc, type, dmgMult, cd, mana, range, clr, elem`,
  and optional `status` (applied on hit), `buffs[]` (self-buffs), `proj` etc.
- Skill `type` ∈ `projectile | aoe | dash | melee | buff`. Negative `dmgMult` = healing.
- Classes have 6+ skills (levels 1/5/10/15/20/25/30) plus an **ultimate** unlocked at level 50.

### `data/items.js` — 130 items, 5 tiers
- `TIERS = { c, r, e, l, u }` with `{ n, clr, mult, costMul }`: Common 1.0×, Rare 1.4×, Epic 1.9×,
  Legendary 2.5×, Unique 3.2× (mult scales stats; `costMul` scales sell/buy price).
- `ITEMS[]` — ids 0–129 (NOT strictly in id order in the array; always look up by `id`).
  Fields: `id, n, t` (type: `weapon|shield|helmet|gauntlet|pauldron|boots|gloves|ring|earring|pendant|belt|acc|armor|scroll|hp_potion|mp_potion|speed_potion`),
  `cls` (`warrior|assassin|archer|mage|priest|all`), `icon`, `tier`, `cost`,
  stat bonuses (`atk/def/hpB/strB/dexB/intB/mana/fireRes/iceRes/lightningRes`), `reqStat/reqVal/reqLv`,
  trade-off affixes (`dmgTakenB, atkSpdB, rangeB, procRateB`).
- `PROCS` — on-hit proc table; assigned to items by id at load time via an IIFE.
- `ENCHANTS` — `{ flame, glacier, lightning, poison }`; `itemEnchant(it)` resolves the elemental
  enchant (explicit or derived from id), used for the +7 weapon burn visual.
- Sets: `getActiveSetBonus()`, `findSetForItem(itemId)` — Eslant Conqueror (ids 112–117) and
  Chaos Sovereign (ids 118–123) grant stat + aura bonuses.

### `data/maps.js` — 8 maps
`MAPS = { town, forest, dungeon, volcano, ice_cavern, abyss, eslant, chaos }`. Each map:
`name, sky, gnd, fogN, fogF, size?, mobs[], slots[], boss?, npcs?, portals[], dummy?, spawn?`.
- `mobs[]` — each: `n, shape, hp, atk, def, spd, exp, c` (color), `dc` (drop chance), `diff` (1–16),
  optional `element` (`fire|ice|lightning|dark`).
- `slots[]` — spawn clusters: `{ p:[x,0,z], mobs:[names], count, rad }`.
- `boss` — `{ n, shape, hp, atk, def, spd, exp, c, dc, diff, interval, drops[], element? }`.
- `eslant` has `size:200` (all others default 90); `eslant` and `town` define `npcs`.
- Level gates (`mapLevelReq`): dungeon 11, ice_cavern 21, volcano 31, abyss 15, eslant 40, chaos 50.

### `data/quests.js` — 21 quests, 4 objective types
`QUESTS[]` — ids 0–20, linear `prereq` chain. Each: `{ id, n, npc, desc, obj, reward, prereq, map? }`.
- Objective types:
  - `kill` — `{ type:'kill', mob, count }`, gated by `q.map`.
  - `reach` — `{ type:'reach', map, x, z, radius }`.
  - `collect` — `{ type:'collect', match:{field:value,...}, count, label }` (matches item fields).
  - `talk` — `{ type:'talk', npc, label }`.
- Functions: `acceptQuest(q)`, `questProgress(mobName)`, `questCollect(it)`, `questTalk(npcName)`,
  `completeQuest(q)`, `getActiveQuest()`, `checkReachQuest()`.
- Hooks: `questProgress` is called from `killMob`; `questCollect` from `addInv`; `questTalk` from
  `handleNPC`; `checkReachQuest` is called every frame in `update()`.

---

## 4. Systems — per-file reference

### `systems/player.js`
`recalc()` (recompute ATK/MHP/MANA/DEF/SPD from class + stats + gear), `lvUp()`, `startGame()`,
`rebuildSkills()`, `newGameInit()`, `loadSavedGame()`, `saveGame()`, `autoSave()`, `doStart()`,
`playerDied()`.
- **Damage formulas (verified):**
  - ATK ≈ `weaponAtk*(1+stat*0.01) + stat*2 + (lv-1)*8 + PCLS.atk*0.3` (weaponAtk already tier-scaled).
  - MHP ≈ `PCLS.mhp + hpStat*12 + (lv-1)*18`; DEF ≈ `PCLS.def + (lv-1)*1 + gear`.
- `lvUp()` grants +5 stat points. Stats cap at 255.

### `systems/hud.js`
`updateHUD()` (bars, gold, potions, quest tracker), `addLog(m)` (transient loot log, also feeds
`logCombat('sys')`), `addDmgDone(m)`, `addDmgTaken(m)`, `logCombat(kind,msg)`,
`renderCombatLog()`, `toggleCombatLog()`, `updateCharTab()`, `updateBuffsDisplay()`,
`updateStatusBar()`, `updateComboUI()`, `showBossBar/updateBossBar/hideBossBar()`,
`trackBestPotion/bestPotHeal/bestPotMana()`.
- The **combat log panel** (`#combat-log-panel`, toggled by the 📜 button) is a persistent
  scrollable feed: damage dealt = green, taken = red, system messages = neutral.

### `systems/inventory.js`
`showTooltip/hideTooltip`, `refreshStats()`, `updInv()` (renders 24 inv slots + paper doll),
`selectInvItem`, `useSpeedPotionFromInv`, `autoEquip`, `findBestSlot`, `clickPaperDoll`, `addInv`,
`openUpgrade/closeUpgrade`, `sellJunk()` (sells Common+Rare), `sortInventory()`, `sortStash()`,
`saveLoadout/loadLoadout`, `toggleLockSelected`, `openSellMenu()` (Merchant sell list w/ "Sell all
Common" + "Sell all Rare"), `openStash/closeStash/updateStash()`.
- `addInv` stacking: potions increment counters; scrolls/speed potions stack by id; other items take a
  grid slot. On success it calls `questCollect(it)`.
- **Stash popup** now shows BOTH the stash grid AND a second grid of the player's inventory — click an
  inventory item to store that specific item (no more auto-first-item). Stash slots render quantity
  (`qty`) and upgrade (`+n`) like the main inventory.

### `systems/auction.js`
`isAuctionGear`, `auctionFullValue`, `auctionItemPrice`, `collectAIListings`, `refreshAuctionListings`,
`auctionSlotFor`, `findAIBuyer`, `tickAuction`, `openAuction`, `closeAuction`, `auctionTab`,
`auctionSpecs`, `auctionFilterClass`, `auctionFilterTier`, `renderAuction`, `auctionBuy`,
`auctionInstantSell`, `auctionListSell`.
- Simulated player-to-player economy: AI buyers/sellers + a periodic repricing tick.

### `systems/skills.js`
`openSkillTree()`, `equipSkill(slotIdx)`, `updateSkillButtons()`.
- Skill tree popup; assigning a skill to a slot updates the HUD skill buttons.

### `systems/combat.js`
`dmgNum` (floating numbers), `addShake`, `addHitStop`, `showCastCharge`, `showComboPopup`,
`superEffectivePop`, `getElemMult` (elemental weakness/resist), `applyStatus` (mob status),
`applyPlayerDebuff`, `dmgMob` (core damage + kill), `triggerProcs`, `procPop`, `mkArrowProj`,
`mkSpellProj`, `killMob`, `spawnLoot`, `spawnBossChest`, `basicAtk`, `castSkill`, `executeSkill`,
`castUltimate`, `executeUltimate`, `getAim`, `plDist`, `weaponTrail`, `breakStealth`, `targetNearest`,
`startDPS`, `recordDPSHit`, `tickDPS`, `updateTargetUI`.
- **Combat math:** player melee vs mob ≈ `P.atk - mobDef*0.4` then `- mobDef*0.3` (~0.7× mob DEF total);
  mob vs player ≈ `mobAtk - P.def*0.35` (min 1); mob AoE ≈ `0.6*mobAtk - P.def*0.25`.
  Skill damage scales `min(1.5, 1 + (lv-lvlReq)*0.02)`.
- `killMob` grants XP, combo/streak, quest progress, loot (tier from `diff`), boss chest, gold
  (Golden ×3, Albino ×2), and schedules slot respawn (~30s).

### `systems/companions.js`
`MAX_COMPANIONS = 25`. `getLevelMap`, `aiSpawnPos`, `spawnCompanion`, `aiStashItem`,
`pickAIUpgradeTarget`, `aiTryUpgrade`, `companionRecalc`, `restoreCompanions` (from save),
`aiLearn`, `aiBestSkill`, `aiSafeHP`, `simulateAIHunt`, `tickAIParties`, `tickCompanions`,
`aiDmgMob`, `aiKillMob`, `aiUsePortal`, `aiChangeMap`, `companionSkillFX`, `shareXP`,
`compReqExp`, `aiDied`, `mkCompanion`, `toggleParty`, `updatePartyUI`, `showAIWindow`,
`showGiveItemMenu`, `companionEquipItem`.
- Companions persist in the save (`companions`, `party` arrays) and are restored via
  `restoreCompanions()`. Party members share XP. AI hunts/levels/gears independently.

### `systems/animations.js`
Tween engine: `playAnim(obj, type, opts)` + `tickAnims(dt)`; internal `_tickAttack/_tickCast/_tickHit/
_tickDie/_tickSpawn/_finishAnim`, `_collectLimbs/_restoreLimbs` (limb-based animation via `_part`
tags), easing helpers `_easeOut/_easeInOut/_lerp`.
- Animation types: `idle, run, attack, hit, cast, die, spawn`.

### `systems/world.js` — see §8 (rendering) and §5 (maps). Key logic functions:
`buildMap(k)`, `spawnMob(forceSlotIdx)`, `spawnBoss()`, `mapLevelReq(k)`, `teleport(k)`,
`openTravelMenu(pd)`, `handleNPC(d)`, `giveTestSetup()`, `showShopItems()`, `buyPotion()`,
plus deco builders (`mkTownDeco/mkTree/mkVolcanoDeco/mkIceDeco/mkEslantDeco/mkNPC/mkAuctionHouse/mkPortal`).

---

## 5. NPCs (in `world.js`)

`handleNPC(d)` dispatches on `d.t`:
- `blacksmith` — shop (weapons/armors/scrolls/sell), `upgrade` — Anvil (`openUpgrade`),
  `auction` — auction house, `quest` — Quest Master (accept/abandon), `potion` — Apothecary
  (buy potions w/ qty picker), `bank` — deposit/withdraw + `openStash`, `test` — dev test NPC.
- Town NPCs: Blacksmith, Quest Master, Apothecary, Banker, Anvil, Auction House, Test NPC.
- Eslant also has a smaller NPC set (Blacksmith, Apothecary, Banker, Anvil, Auction House).

---

## 6. `main.js` — game loop & input

- DOM refs + Three.js setup (WebGL renderer, PCF soft shadows, PerspectiveCamera(50°),
  ambient + directional shadow light).
- Material helpers: `mat(c,e)` (MeshStandardMaterial), `bmat(c)` (MeshBasicMaterial) — **both global**.
- Input: keyboard (`keys`), joystick (touch/mouse on left half), skill/attack/target/ult buttons,
  bottom menu, stat allocation, potions, NPC close, death respawn, click-targeting (raycast →
  NPCs → portals → companions → mobs → screen-space fallback).
- `update(dt)` steps: animations → companions/AI → autobot → AoE rings → movement → camera →
  shake → cooldowns → ultimate → mob AI (patrol/chase/attack + AoE) → respawns → boss timer →
  projectiles → loot → regen → buffs/debuffs → mob status → target UI → NPC labels → particles →
  combo timer → boss bar → `checkReachQuest()` → `tickAuction()` → set aura → weapon burn →
  `updateHUD()` → `drawMinimap()`.
- `animate()` — `requestAnimationFrame` loop; hit-stop pauses `update()` but always renders;
  any thrown error is logged once (`window._renderErrLogged`) and rendering continues.
- `drawMinimap()` — canvas `#minimap` (170×170): player (green), mobs (orange), bosses (red),
  portals (blue/purple), NPCs (cyan diamonds), party (yellow), quest objectives (gold star/rings/
  pulsing diamond), map name.
- `mobAoE(m)` / `applyMobAoE(...)` — telegraphed AoE attacks. `spawnExplosion`, `pickupNearby`,
  `tickBot`, `useBestHPPotion`, `useBestMPPotion`.

---

## 7. Quest system wiring (summary)

| Objective | Progress source | Completion check |
|-----------|-----------------|------------------|
| `kill` | `questProgress(mobName)` ← `killMob` | count ≥ needed (on `q.map`) |
| `reach` | `checkReachQuest()` every frame | distance ≤ radius (on `q.map`) |
| `collect` | `questCollect(it)` ← `addInv` | matched items count ≥ needed |
| `talk` | `questTalk(npcName)` ← `handleNPC` | immediate (on `q.map`) |

`completeQuest(q)` grants gold + XP (leveling up via `while (exp >= reqExp) lvUp()`) + optional item,
then `updateHUD()` + `autoSave()`.

---

## 8. Rendering & models — IMPORTANT GOTCHA

`world.js` contains **multiple declarations of `mkPlayer`, `applyGearVisuals`, `mkMob`** (legacy
duplication). In classic scripts **the last top-level declaration wins**, so the effective ones are:

- `mkPlayer(cls)` → `buildHero(cls, {})` (line ~1989)
- `mkMob(def)` → `buildMob(def)` (line ~1990)
- `applyGearVisuals(g, equip, baseColor)` → the **tier-aware** version (~line 332)

The earlier basic `mkPlayer`/`mkMob`/`applyGearVisuals` bodies are **dead code**. Do not edit them —
edit `buildHero`, `buildMob`, or the tier-aware `applyGearVisuals`.

- **`buildHero(cd, opts)`** — detailed class-specific hero (legs/boots, torso, arms/hands, head/face,
  and class features: warrior helm+horns+cape, assassin hood+mask+scabbards, archer hood+quiver,
  mage hat+robe+orb, priest halo+robe+emblem). Parts are tagged `userData._part` (`body/head/leg/arm/...`)
  so `applyGearVisuals` can recolor the body and animations can move limbs.
- **`buildMob(def)`** — distinct per-`shape` mob models (`beast_small, beast, beast_large, humanoid,
  giant, plant, insect, spirit, golem, reptile, serpent, bird, spiked, vampire, fire_imp`), each with
  HP bar + name tag (`g.userData = { bar, barTxt, defName }`) and an elemental aura ring for
  `def.element` mobs.
- **`applyGearVisuals`** — removes old `_gear`-tagged meshes, then builds tier-aware weapons/armor with
  `gm(tier,color)` material factory (higher tiers get more metalness + emissive glow) and
  `glowM(color,intensity)` for glowing accents. Per-class weapon models (warrior axe/greatsword,
  assassin dagger, archer bow, mage staff, priest flanged mace) + offhand (dual dagger or shield),
  chest/gauntlet recolor, helmet, gloves, boots. Legendary/Unique weapons get rune rings/orbs.

### Critical rendering invariants
- **Mob HP bar:** `m.go.userData.bar` is the fill `Mesh` (scaled via `bar.scale.x`), `barTxt` is the
  floating DOM name tag, `defName` the name. `dmgMob`/`aiDmgMob` and the minimap rely on these.
  Any synthetic/test mob MUST include them (see `spawnDummy`).
- **Emissive access MUST guard** `child.material.emissive !== undefined` — `MeshBasicMaterial` has no
  `emissive`, and a raw `.set()` will throw. Both the elite-variant glow and weapon burn do this.
- **Elite mob variants** (`spawnMob`, 5% chance): Albino (2× HP, 2× XP, white) or Golden (1.5× HP,
  3× gold on kill). The variant must be applied to `def` **BEFORE** `mkMob(def)`, then glow via a
  guarded `go.traverse(...)`.

---

## 9. Maps, spawning & bosses (`world.js`)

- `buildMap(k)` — cleans up previous map (mobs, loot, projectiles, particles, labels, ground plane to
  avoid z-fighting), applies Chaos random mods (`mapData.chaosMod`), builds ground/scenery/NPCs/
  portals, spawns companions on hunting maps (not abyss), spawns slotted mobs, resets boss timer,
  spawns the town dummy.
- `spawnMob(forceSlotIdx)` — picks a slot under capacity, picks a mob name from the slot's `mobs`,
  applies Chaos mod + `MOB_BALANCE[diff]` scaling, rolls elite variant, then `mkMob(def)`.
- `MOB_BALANCE` / `BOSS_BALANCE` tables scale hp/atk/def by `diff` (1–16).
- `spawnBoss()` — scales via `BOSS_BALANCE`, bigger model (`scale 1.5`), `_isBoss:true`,
  boss bar + hit-stop intro.
- `teleport(k)` — level gates (`mapLevelReq`), Abyss daily cooldown, then `buildMap` + move player +
  autosave.
- `openTravelMenu(pd)` — destination list w/ level reqs and Abyss cooldown countdown.

---

## 10. Save / load

- `saveGame()` → `localStorage['arpg_save']` JSON with `ver = SAVE_VERSION` (= 2).
- Auto-saves on: level up, teleport, equip, upgrade, death, NPC transactions, loadout save.
- `loadSavedGame()` parses defensively (`||` defaults) and falls back to `newGameInit()` on corruption.
- Persisted: class, stats, level, gold/bank/potions, `inv`, `equip`, `map`, `quests`, `companions` +
  `party` (restored via `restoreCompanions`), loadouts, bot settings, `_dailyAbyss`.

---

## 11. Key UI/DOM ids (for CSS/JS work)

Top bar: `hp-fill, mp-fill, exp-fill, exp-num, hp-num, mp-num, lvl-badge, gold-display, quick-stats,
save-btn, bot-btn, bot-settings-btn, combat-log-btn, status-bar`.
HUD overlays: `map-name, boss-bar-wrap/boss-bar-name/boss-bar/boss-bar-fill, target-ui,
quest-tracker, minimap, loot-log, buffs-display, combo-display, dps-display, party-panel,
combat-log-panel/combat-log-body`.
Menus/panels: `inv-popup/inv-grid/paperdoll/pd-slot, char-popup, skill-tree-popup, npc-window/
npc-title/npc-desc/npc-gold/npc-actions, auction-popup/auction-body, stash-popup/stash-grid/
stash-from-grid, bot-settings-popup, death-popup/death-respawn`.
Buttons: `attack-btn, target-btn, sk0/sk1/sk2, ult-btn/ult-icon, hp-potion, mp-potion, menu-inv/
menu-char/menu-skills/menu-pickup`.

---

## 12. Critical gotchas for the next agent

1. **Never edit JS/HTML from PowerShell** (`Set-Content`, `Out-File`, `>` redirects) — PS 5.1 writes
   UTF-8 **with BOM** and corrupts emoji, breaking the scripts. Use editor-based file tools only.
2. **Duplicate function declarations in `world.js`** — the last one wins. Edit `buildHero`/`buildMob`/
   tier-aware `applyGearVisuals`, not the old dead copies.
3. **Emissive guard** on `MeshBasicMaterial` (see §8).
4. **Synthetic/simple mobs must carry `userData.bar` + `barTxt`** or `dmgMob`/`aiDmgMob` throw.
5. **`addInv` returns `true/false`** and is the single choke point for `collect` quest progress.
6. **Scroll/potion stacks use `qty`; gear uses `upg`.** Stash + inventory renderers must show both
   (a previous bug showed stacks as `+0`).
7. **`Sell Junk` sells Common + Rare** (locked items are skipped). Merchant sell menu has separate
   "Sell all Common" / "Sell all Rare".
8. **Brace balance after every JS edit** (see below); the language server is a good first check but
   brace count is the definitive sanity check.
9. **Save schema changes** require bumping `SAVE_VERSION` and keeping `loadSavedGame` defensive.
10. **Abyss is a once-per-day instance** gated by `_dailyAbyss` timestamp.

---

## 13. Verification workflow

```powershell
$files = @('js\main.js','js\data\quests.js','js\systems\world.js','js\systems\inventory.js','js\systems\hud.js')
foreach($f in $files){
  $c = Get-Content $f -Raw
  $o = ([regex]::Matches($c,'\{')).Count
  $cl = ([regex]::Matches($c,'\}')).Count
  "$f : { $o / } $cl"   # must be equal
}
```

Then load `index.html` in Playwright and assert no `pageerror`. Use `page.evaluate` to force state
(e.g. `giveTestSetup()` for endgame, `equip.weapon1 = ...; refreshStats()` for gear visuals).

---

## 14. Android APK build

See repo memory `apk-build.md`. Scripts: `make-apk.bat` (full), `build-final.bat` (fast rebuild),
`fix-kotlin.bat` (Kotlin duplicate-class patch). Uses JDK 21 (`%TEMP%\jdk21`) + Android SDK; Capacitor
project in `%TEMP%\arpg-apk-build`. Output: `IsometricARPG.apk`.

---

## 15. Repo memory files (consult + update)

- `/memories/repo/notes.md` — architecture, load order, global state, and the implementation facts
  recorded during development (quest types, minimap, elite variants, combat log, etc.).
- `/memories/repo/balance-notes.md` — verified damage formulas and tuning history (one-shot bug root
  cause was an exponential stat/level multiplier in the ATK formula).
- `/memories/repo/apk-build.md` — APK build steps + troubleshooting.

**Rule of thumb:** before changing combat balance, fix the player damage curve first, then scale mobs
by `diff`. The `diff` field is shared across maps, so a single per-diff curve can't perfectly encode
per-map intended player level.
