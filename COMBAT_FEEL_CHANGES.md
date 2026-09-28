# Combat feedback and PvP recovery — v0.9.0

Floating damage numbers now show only damage caused by the local hero, including their damage-over-time effects and procs. Companion, enemy and incoming damage no longer fill the play area with numbers. Healing communicates through a blue ground effect instead of floating numbers. The combat log still records the hero's incoming and outgoing damage.

## Contact and recovery visuals

Assassins alternate the leading dagger, rotate their torso and lunge into the strike. Basic melee damage resolves at contact: 0.12 seconds for assassins and 0.16 for other melee classes. A target that leaves reach or moves behind cover before contact avoids the hit. Death, map changes and crowd control cancel pending hits. A short contact slash, sparks and impact sound reinforce successful hits. Critical player hits add a small camera impulse. Incoming hits cause a 0.23-second recoil on the visual body only; they do not move the collision root or stun-lock the victim. Large bosses recoil less.

Actual healing produces a blue circle below the patient, with an inner ring, cross, markings and rising motes. It follows the unit for 1.2 seconds and refreshes during ongoing recovery. Repeated ticks reuse the same effect. Alpha blending keeps the circle blue on bright ground, and the circle remains enabled on low graphics settings.

## Ranged PvP behavior

Both factions seek separate firing positions and move away from nearby allies. Units use movement and obstacle checks to spread out, maintaining roughly 2.8 units of personal space where terrain permits. Urgent friendly priest heals take precedence over repositioning. This is a preference, so a narrow path can still bring characters together temporarily.

Orc archers draw and fire visible arrows with an Aimed Shot windup. Mages rotate Ember Burst, Frost Lance and Chain Lightning; these have distinct projectile shapes, splash, a short slow and bounded chaining respectively. Priests fire holy lances and cast Judgment. Mending Prayer has a 0.85-second cast and a seven-second cooldown. Interrupting it cancels the scheduled heal, including if the stun expires before the original completion time. Projectiles recheck cover and protected-town rules on impact.

## PvP balance

These rules apply to the hero, human companions and orc opponents. Ordinary PvE damage, boss tuning, potion strength and healing remain unchanged.

| Mechanic | Battlefield rule |
|---|---|
| Faction damage | 42% of raw damage before armor/resistance, previously 55% |
| Exceptionally large hits | Damage above 18% of the victim's maximum HP has its excess reduced to 30%; an individual hit cannot exceed approximately 32% HP after rounding |
| Health potions | At most 15% maximum HP, delivered over four seconds; smaller potions retain their smaller amount |
| Potion cooldown | Health, mana and speed potions share 12 seconds, retained on save/load |
| Healing spells and healing procs | 60% of the ordinary amount |
| Instant healing | At most 12% maximum HP across all spells in each one-second recovery window |
| Remaining healing | Normally spread over two seconds; combined ongoing recovery is limited to 10% maximum HP per second |
| Queued recovery | At most 30% maximum HP; excess expires instead of creating an unlimited backlog |

The potion button shows the battlefield amount and `/4s`; consumption logs and the faction guide explain the delay. When multiple potions provide the same capped amount, the least expensive one is consumed first. Leaving the battlefield or dying clears pending battlefield recovery. Mana potions still restore mana immediately.

This targets the original problem: a 35% instant orc potion and a large immediate priest heal could refill most of a health bar at once. Damage spikes and repeated stacked instant heals are now constrained independently. Focus fire can still kill a target; these limits do not guarantee survival against a squad.

Reference builds at levels 20, 40 and 70 across all five classes deal approximately 4–8% maximum HP per unmodified reference hit against a same-level geared mage, and approximately 18–23% with the tested heavy critical attack. Actual outcomes vary with gear, resistances, skill multipliers, buffs, focus fire and movement. The automated matrix is a regression baseline, not a claim of perfect class balance.

The design follows the principle of separating PvP tuning from PvE, illustrated by Blizzard's [Iron Tide balance notes](https://worldofwarcraft.blizzard.com/en-gb/news/15682579) and [Mists of Pandaria Classic PvP notes](https://worldofwarcraft.blizzard.com/en-us/news/24223018), which discuss damage/health pacing and PvP healing reduction. Distinct attacks and movement matter in [Guild Wars 2's combat design](https://www.guildwars2.com/en/the-game/combat/). Our numerical values are tuned for this game's formulas rather than copied as a complete formula from another game.

## Verification

The full gameplay suite passed 114 checks. Ten focused combat checks, including two added afterward, cover player-only damage numbers, actual contact timing, collision-safe recoil, low-quality healing visibility, recovery budgets, interruption, potion selection and save/load cooldowns, protected-town projectiles, ranged spacing and all class/level damage ratios. The final focused run also includes offline loading. Together these provide 116 distinct passing gameplay checks; full and focused reports are retained separately in `test-results`.

Thirteen graphics checks cover all maps, equipment, particle limits, resource disposal and landscape screenshots of rogue contact and the blue circle. Four mobile checks and six update/offline checks passed. Browser tests use Chrome, with phone-sized landscape viewports for screenshots and mobile checks. Physical iPhone and Android playtesting remains necessary to assess the feel on the user's device.

Use the existing free [game updater](https://zelveron-isometric-arpg.pages.dev/update) to load this release without clearing saved progress. The Android build uses the same app ID and signing key as the previous personal test APK.

Published release: `0.9.0 · d23021ad` (full revision `d23021add4f8d9dd`). Both the permanent updater and an assassin startup on the [immutable release](https://818e4608.zelveron-isometric-arpg.pages.dev/) were verified without browser console errors. `../IsometricARPG-0.9.0.apk` contains all 39 verified release assets; its signature was checked against v0.8.2. Evidence: `test-results/verification-v090.json`.
