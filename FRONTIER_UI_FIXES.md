# v0.11.0 — Frontier and interface repairs

Website release at https://zelveron-isometric-arpg.pages.dev/. Open https://zelveron-isometric-arpg.pages.dev/update online to install the current offline assets without clearing your save. No APK is built for this release.

## Movement and battlefield

- Removed the Eslant auction building, whose collision overlapped the arrival point. The Auction House remains in Town. Travel and save loading resolve arrivals to a walkable position; party travel already uses the same safe-placement rules.
- Replaced Crownscar's broken rock wall with an open, weathered arena floor, shaded basin contours, buried radial paving, a central crest and sparse outer braziers. Its full perimeter is traversable; there are no collision walls at the rim. Neutral camps and both protected citadels keep their coordinates, so the minimap and faction restrictions remain aligned.
- Human and orc patrols are tested crossing the basin from 32 directions each, through the actual movement and collision code.

## Combat display and characters

- The only top-center enemy health bar belongs to the currently selected living enemy. It displays name, level, health fill and current/maximum HP, plus compact status text. Deselecting hides it. Bosses follow the same rule; the global boss-bar DOM, functions and frame-loop behavior are removed.
- Save, autobot, settings and combat log occupy a separate right-hand toolbar beneath Guide/Party/Guild/Rewards. Buttons retain at least 44-pixel touch targets.
- The right-edge PvP killfeed shows up to three recent player/AI deaths for seven seconds, attributed to the final damage source. It does not intercept map input, does not announce neutral monster farming kills, and clears on travel. Nearby party UI shifts below it while entries are visible.
- Player and companion models, including orcs, are uniformly scaled to 120%. Attached armor, weapons and health markers scale with them. Companion revival preserves that scale. Service NPCs retain their existing larger presentation.
- Orc adventurers use the jointed player skeleton and real class-appropriate equipped armor and weapons. Their faces have muted green skin, small tusks and pointed ears, with crimson faction details. They use player running, attack and casting poses, while keeping their names, levels, loadouts and combat rules.

## Popup headers and Trina

- Auction, stash, character, skills, autobot settings, NPC/travel, guide/guild and save-transfer windows have a pinned top-right close button. Inventory and forge retain fixed header controls. The death dialog's close button respawns the character, so dismissing it cannot strand a dead character.
- Marshal Elowen sells **Trina's Piece for 2,500 National Points**, from level 20. It stacks in inventory and persists in saves. It cannot drop from monsters or enter gear vendors' selection pools.
- At the Runesmith, choose equipment and a Blessed Scroll, then optionally select Trina. It adds **30 percentage points**, capped at 100%: 25% becomes 55%; 80% becomes 100%. The UI displays the combined chance before commitment.
- One Trina and one scroll are consumed on success or failure. Guaranteed base ranks disable Trina to avoid wasting it. Locked/missing materials and insufficient gold prevent commitment. Failed upgrades still destroy the equipment.
- Ownership and materials are saved before the cosmetic reveal. Double tapping, closing the window or reloading cannot duplicate an attempt or reroll its result.

## Verification

`tests/frontier-fixes.cjs` runs with the main gameplay suite and checks arrival, bowl crossings, responsive selected HP, both-faction killfeed, character rigs and revival size, scrolled close buttons, Trina purchases/loot exclusion, successful/failed upgrades and persisted ownership.

`tests/frontier-visual.cjs` captures landscape battlefield, orc lineup, killfeed, guild and Trina forge views. Existing gameplay, graphics, mobile and release/service-worker checks cover the surrounding systems. Browser checks use Chrome mobile emulation; they are not a physical iPhone test.

Release verification: 141 gameplay checks verified (140 passed in the full run; the old regional-item count assertion was corrected to count gear separately from Trina and passed its targeted rerun), 13 graphics checks, 4 mobile checks, 6 frontier visual checks and 6 offline/update checks. All 31 runtime scripts parse and are precached. The release revision is `739189ef633fbc22`; machine-readable results are in `test-results/verification-v0110.json`.
