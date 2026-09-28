# Encounter fixes — v0.8.2

The Runesmith picker failed because the shared equipment predicate dereferenced empty inventory slots. It now accepts null slots safely; a landscape touch regression opens the actual picker, selects the item and scroll, and completes an upgrade.

## PvP opponents and controls

The twelve opposing adventurers now have stable individual names, with levels shown above their characters and in the selected-target panel. Existing opponent IDs and National Point cooldowns remain unchanged.

Orcs previously had only a Common/Rare weapon and no armor. They now fill every legal equipment slot with level-appropriate gear, using the same class stat allocation, equipment requirements, set bonuses and derived stat formulas as human characters. Equipment is +2 at levels 20–29, +3 at 30–49 and +4 at 50–70. They do not receive generated Unique items. Priests have stronger squad healing, and opponents carry five health and three mana potions sharing an eight-second potion cooldown.

Entering the warfront turns autobot off, clears its navigation and disables its controls. Its action loop also rejects PvP calls. Automatic basic attacks are paused there even if the saved preference is on. Manual Attack/Space, skills and party AI remain available. Leaving the map permits enabling autobot again; it does not restart itself.

## Set bonuses

Item details, comparison cards and the character sheet now explain actual numerical benefits, piece thresholds and active status. Counts use distinct item IDs, matching the stat engine. Items belonging to two sets show both memberships. The existing rule remains one active set: the qualifying set with the most distinct pieces; ties use definition order. This is stated explicitly instead of claiming that every qualifying set is active.

## Boss encounters

Removed the hard two-minute spawn override. First sightings take three minutes in the forest and five minutes in other regions. Subsequent cooldowns are 12 minutes (forest), 15 (dungeon/Moonfen), 18 (ice cavern), 20 (volcano/abyss), 25 (Eslant/warfront) and 30 (chaos). Deadlines use real elapsed time, including time outside the map or app, and survive saves and imports. Leaving a live boss resets its encounter when returning; it does not generate a second kill reward.

Boss raw attack is now `round(90 + 12 × level + 0.38 × level²)`, replacing the ineffective `round((10 + 3.2 × level) × 1.6)`. Armor and elemental resistance still mitigate the damage normally. Below half health, basic attacks gain 15% damage. Clearly telegraphed hazards deal 2.1× attack, or 2.5× below half health, while retaining the 1.7-second warning and existing dodge/interrupt behavior.

The damage audit covers all five classes in every boss region using full legal gear. For example, the Chaos Titan deals approximately 10–14% of maximum health per normal hit and 26–35% with its enraged telegraph against these reference builds. Lightly geared characters take more damage. Early caster builds can lose about 61% to an enraged Treant telegraph, making avoidance and a suitable party meaningful. This is a reference balance check, not a guarantee for every build.

## Loot

All combat loot uses one table for the player, independent AI and simulated off-map hunts. Enemy level controls eligibility, instead of the player's level. Regional restrictions remain enforced. Obsolete weak weapons are removed from each eligible equipment family; no unrestricted Legendary fallback remains.

Equipment chance increases from 20.25% at level 1 to 37.5% at 70; tougher variants have 50% more gear rolls and +1 drops. Ordinary enemies below level 5 drop Common gear; later bands progressively favor Rare, Epic and Legendary. Common gear disappears at level 25 and Rare gear at 45. Bosses guarantee one gear chest and increasingly upgraded equipment.

Unique items can originate only from Chaos Titan chests and level 60+ Oathbreaker chests, with a 12% chance. Early boss tables no longer contain endgame Unique items. National Exchange stock stops at Legendary; already-owned Unique gear remains untouched and can still be traded. Quest rewards already excluded Unique gear and continue to do so.

The Guide's **Monster loot & boss sightings** screen reads the actual runtime tables and shows eligible named items, per-kill rarity rates and boss cooldowns. [Full generated drop tables](MONSTER_LOOT_TABLES.md) cover every ordinary monster and boss; `node scripts/report-loot.cjs` regenerates that report after the encounter tests.

## Verification and delivery

- Static checks: all 31 runtime scripts parse and are included in offline caching.
- Full gameplay run: 105/106 passed. The old boss fixture expected a naked, stationary mage to survive. It was updated to use legal level-20 equipment, supplies and movement; its follow-up passed with a living party, two telegraphs, healing and ten movement steps to evade danger. Original and follow-up reports are retained separately.
- Final encounter-focused run: all 10 checks passed, including an additional monotonic loot-quality check within every region. Generated audit: 101 ordinary-monster/boss tables and 123 eligible equipment items; boss damage checked against all five classes.
- Six cached-release upgrade/offline checks, four landscape mobile checks and six content/save-transfer checks passed. The full suite also covered the native save/export adapter and 60-adventurer transfer limit.
- Android build passed. Signature verification and all 39 packaged web asset hashes passed. App ID remains `com.arpg.isometric`; versionName `0.8.2`, versionCode `802`, minimum Android 7/API 24. No physical device or emulator was available for an Android installation test.
- Published through the existing free Cloudflare Pages project. Permanent launcher and a new character on the immutable deployment were verified in the browser, including the new Guide.

Web revision: `d9e85bc3d4addf6d`.

APK: `C:/Users/gokse/Desktop/MMO/IsometricARPG-0.8.2.apk`, 4,597,800 bytes. SHA-256: `0076452f02f01fa79c9086fd55234405bc8b4dfb85659f9bd852cbd9179d7164`.

[Play/update](https://zelveron-isometric-arpg.pages.dev/update) · [Immutable deployment](https://dcf5cd81.zelveron-isometric-arpg.pages.dev/).
