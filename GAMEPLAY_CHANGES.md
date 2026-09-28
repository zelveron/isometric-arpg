# Gameplay overhaul — v0.3

The game remains an offline ARPG. Adventurers are persistent simulated characters, with explicit recruitment and shared combat rules. There is no dependency on an LLM or an online game server.

## Playing this version

Run `npm start` to build and serve the release at `http://127.0.0.1:4173`. Start a new character or continue an existing save. Saves are local to their browser and site address. The **Guide** explains controls, recommended stats, recruitment, contracts, graphics settings and backup export. The **Party** button opens the roster; recruit up to five companions to form a party of six including yourself. **Rewards** contains gear choices and inventory overflow rewards.

Use Assist to focus your selected enemy, Follow to stay together, Hold to defend an area, or Retreat to regroup. Party members travel with you. Removing someone does not silently invite them again. A fallen companion stays in your party and regroups after 12 seconds; a remembered defeat raises caution against that species.

## Rules and balance

* All five classes and AI companions share stat aggregation, armor, resistance, cooldowns, potions, action validation, projectiles and death/reward processing.
* Level cap: 70. XP required: `round(140 + 35 × level + 8 × level²)`. Legacy saves keep their level and proportional progress through the current level. Each level grants five stat points. Companions allocate three to their primary stat and two to health; players can use the same recommendation or choose manually.
* Upgrade cap: +10, with +8% of the base item stats per rank. A failed attempt keeps the item and its rank and adds 15 percentage points to the next success chance. Scrolls and the displayed gold cost are consumed only on a validated attempt.
* Armor multiplier: `100 / (100 + defense)`. Matching elemental resistance then reduces damage by up to 65%. Equipment drawback modifiers still apply. All gear slots contribute their relevant bonuses, including shield defense, weapon HP/mana and accessory attributes.
* Basic attacks use a shared 0.85-second interval modified by attack speed. Ranged basics deal 85% attack power in exchange for range. Attack speed, movement speed and critical chance have explicit caps. Ability cooldowns belong to ability IDs and survive reassignment and save/load.
* Regional monster levels follow entry bands, with readable health, attack and XP growth. Late enemies no longer receive the old escalating difficulty multipliers on top of their already large stats. Eslant populates every spawn cluster within the 24-monster budget.
* Combat HP regeneration stops for six seconds after fighting; resting replenishes HP and mana. Actual potion types retain their own quantities and share an eight-second cooldown. Death removes at most 3% of the current level's required XP, without removing earned levels or gold.
* Noncombat progression includes regional quest paths, class-appropriate reward choices and repeatable guild hunts, boss expeditions and scout routes. Guild contracts build reputation and trust with participating companions.

These are tunable starting values, not a claim of perfect balance. `npm test` emits `test-results/balance.json`, including class/level weapon comparisons, basic-attack time to kill and kills per level. The matrix uses attainable +3 weapons and excludes ability bursts, armor loadouts, critical hits, movement and party damage; it is a controlled comparison, not a predicted playthrough duration.

## Companion decisions

The controller separates perception, intention and legal actions. Decisions are staggered at roughly 200–425 ms, with small persistent differences in caution, loyalty, reaction time and flanking preference. Existing targets have continuity; actors see a local area with line of sight rather than every monster on the map.

Ranged classes hold distance and kite. Priests evaluate effective healing, reserve an incoming heal to reduce waste and preserve mana for support. Warriors prioritize peeling enemies off allies, taunt for four seconds and interrupt visible attacks. Assassins seek a flank. All actors obey the same range, resource, status and cast restrictions. Companions use three equipped abilities plus an unlocked ultimate; their loadout advances with their level.

Orange telegraphs are simulation-time hazards. Companions search reachable safe positions, with emergency movement taking precedence over a cast. Boss control resistance does not erase burn or poison, and interrupt immunity limits repeated lockouts. Threat considers damage, healing, target continuity and taunts. Boss patterns change below half health and include circles, cones and rings with safe interiors.

Off-screen adventurers continue cooldowns, recovery, coarse hunting, legal equipment selection, supply purchases and gradual upgrades. This is deliberately a coarse simulation: it does not reproduce every off-screen projectile. They budget gold and travel back to town for supplies. Their deaths and kill history change their caution and target preferences. Short contextual messages explain healing, retreats and interrupts.

## Reliability and controls

Inventory swaps and loadouts validate ownership and capacity before committing. Upgrading never removes a selected item from its real inventory slot. All 28 stash slots persist; restored item IDs are repaired. Quest rewards wait safely if the pack is full. Market purchases revalidate stock; locked items cannot be sold or listed; listings can be cancelled. Vendor and auction values use one base price to avoid buy/sell arbitrage.

Saves have periodic and page-lifecycle flushes, a previous-save backup, schema validation and an export button. Failed storage writes are reported. Old potion pools migrate conservatively to ordinary potions because their original mixture cannot be reconstructed. Invalid equipped items move to inventory or held rewards. A damaged save is preserved if no usable backup exists.

Map transitions invalidate delayed gameplay actions, projectiles and hazards. Map-owned GPU resources and expired effects are disposed. Graphics presets control resolution and shadows. Hold Attack / Space repeats basic attacks; taps select targets on either half of a touch screen; blur clears held input. Portrait menus have separate space from combat buttons. Generated sound cues require a user gesture and can be muted.

## Validation and release

Run `npm ci`, `npm run check`, then `npm test`. On Windows, tests use installed Chrome by default; set `CHROME_PATH` for a different browser path. On other systems, install the Playwright Chromium browser with `npx playwright install chromium`. The browser tests use isolated saves and seeded fixtures and write their results/screenshots to the ignored `test-results` directory.

The implementation passed 48 regression checks, including 320 short simulation frames across every class/region combination, matching player/companion stats in 25 class/level comparisons, touch taps on both screen halves, nested-save recovery, temporary-stat cleanup on death, and interrupted enemy windups. A controlled level-20 party beat its boss in 25 seconds with three telegraphed attacks and two group heals. These fixtures isolate behavior; that duration is not a target for an entire quest or a claim about naturally acquired equipment. See `tests/gameplay.cjs` for the scenarios and `test-results/gameplay.json` for local results. `npm run balance` runs only the 40-row class/level comparison.

`npm run build:web` copies only runtime files to `dist/web`, verifies their SHA-256 hashes and writes `asset-manifest.json`. Its service worker cache name changes with the runtime content. Use **that complete directory** as the web assets for Android/iOS wrappers. Verify an Android package with `node scripts/verify-apk.cjs path/to/game.apk` after building the web bundle.

The previously committed APK is a historical artifact and does not contain this overhaul. Native device performance, native wrapper behavior and long-term progression still require device testing and longer human play sessions. Browser emulation and controlled simulations cannot establish that teammates feel human to a particular player; they establish the implemented behaviors and catch regressions in their rules.
