# PvP balance — v0.13.3

The orc loadout builder supplied a complete optimized equipment set, while human AI used earned equipment. After the item upgrade rework, this produced huge differences in attack, armor and health. The old 58% PvP damage reduction further stretched fights, and high-level AI priests could heal faster than some classes could damage them.

## Current rules

- Human and orc AI in the frontier share the same combat profile for each class and use the player's battlefield level. Human AI retain their real earned level, attributes and equipment for normal maps and saving.
- The unbuffed player targets **1.75× individual AI combat power**. Expected basic attack DPS and effective health each stay between 1.5× and 2× the AI values; class roles trade a little damage against durability. AI blessings cannot exceed the minimum 1.5× player advantage in those two ratings.
- The profile follows the player's actual level, allocated attributes and equipment, excluding temporary player buffs. Changing equipment refreshes profiles while preserving current health and mana percentages. Player stats themselves are unchanged. Leaving the frontier restores companions' normal stats.
- Shared PvP damage reduction is now 25%, instead of 58%. There is no per-hit damage cap. AI elemental resistance cannot exceed 25% or the player's resistance, whichever is lower.
- AI healing has a shared recipient budget of 18% maximum health per three seconds. Several AI priests cannot stack separate budgets. This rule applies equally to both factions, including AI healing the player. Player-cast healing keeps its existing PvP rules. Potions still restore up to 15% over four seconds with a 12-second cooldown.
- Profiles are cached, so frame updates do not rebuild equipment or serialize saves. Saving remains manual only.

## Experiment

The matrix covers all five player classes, levels 20/30/40/50/60/70, four equipment profiles (Rare +3, Epic +7, Legendary +8, Unique +10), and four orc classes: **480 matchups**. Equipment is selected from eligible items at or below the requested rarity; accessory ranks use their separate progression.

| Measurement | Before | After |
| --- | ---: | ---: |
| AI stronger than player by baseline power | 180 / 480 | 0 / 480 |
| Player / AI baseline power range | 0.130–18.520× | 1.7496–1.7504× |
| Longest projected basic-attack kill time | 277.0 seconds | 14.1 seconds |

Baseline power is `sqrt(expected basic DPS × effective health)`. DPS includes attack speed, ranged basic scaling and expected critical damage. Effective health includes armor, damage-taken modifiers and equipment guard. This is a reproducible comparison, not a complete model of skill rotations, movement or team combat.

A separate deterministic browser experiment resolves **60 actual duels** using game skills, movement, casts, projectiles, critical rolls, potions and AI priest healing across five player classes, four enemy classes and three level/equipment profiles. The scripted player won 60/60, with no timeouts. Mean duration was **4.42 seconds**, maximum **16.1 seconds**. These are scripted solo matchups, not a guarantee against multiple enemies or every player input pattern. The user's phone save was not available to test directly.

Regression checks cover faction stat equality, battlefield levels and skills, blessings, healing budgets, gear changes, leaving the frontier, manual save/reload, profile caching, damage scaling, protection boundaries and extended battles.

Evidence: `test-results/pvp-balance-before.json`, `test-results/pvp-balance-after.json`, `test-results/pvp-resolved-duels.json`, and `test-results/pvp-verification-v0133.json`.

Reproduce with `TEST_MATCH='PvP|frontier:|encounters:.*orc|combat feel:|manual saving|player and companion stat parity'` and `PVP_AUDIT_PHASE=after`, then run `node tests/gameplay.cjs` with the installed browser available.
