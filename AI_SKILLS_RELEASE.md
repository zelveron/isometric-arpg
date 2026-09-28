# v0.6.0 — Adventurer economy, class roles, and iPhone hosting

Play: **https://zelveron-isometric-arpg.pages.dev/**

Published and verified in the browser: **v0.6.0 · 61612961**.

The game is deployed as static files on free Cloudflare Pages. No paid plan, custom domain, database, or server-side Functions were purchased or enabled. This address works while the development computer is off. Updates reuse this address so browser save storage keeps the same origin.

## iPhone and progression

1. Open the play address in Safari. Choose Share → Add to Home Screen; keep “Open as Web App” enabled if shown.
2. Launch the installed icon online once so the offline files can download. Use that icon for later sessions.
3. To continue the computer character, open Guide → Save backup & transfer → Export current adventure on the computer. Put the JSON file somewhere accessible from the phone, such as Files/iCloud Drive.
4. In the installed phone game, select Import save / iPhone help, choose that JSON, review the character, and press Restore this adventure.

Progress autosaves **on each device**. PC and phone saves do not synchronize automatically. Export a backup before clearing website data or changing devices. Hosting does not upload character saves or turn the local AI world into a shared multiplayer server.

## What the economy audit found and changed

| Finding | Result |
| --- | --- |
| Shopping and upgrades happened every 15 seconds anywhere in town | Adventurers walk to the apothecary, auction, blacksmith and runesmith, wait at the service, and perform bounded transactions. They finish combat recovery first. |
| AI only stocked basic potions | Purchases consider useful restoration, price, maximum resources, current stock and budget. Health and mana purchases alternate; priests carry extra mana supplies. |
| Equipment decisions compared one crude item score | Each legal slot is evaluated using a complete derived loadout: attack rate, crit, effective health, resistances, mana and class role. Dual weapons and paired accessories are compared separately. |
| Loot could be equipped during combat; retained items were never reconsidered | New gear waits in the stash until safe. Equipment is reconsidered after leveling and between encounters. Locked gear and useful equipment for the next few levels are protected. |
| Every unused item automatically appeared for sale | Adventurers deliberately list surplus at the auction, pay listing fees, and sell common unwanted items to merchants. Listings and prices survive saves. |
| AI did not buy from other AI; player listings could sell during a battle | Auction visits compare actual AI and player listings by useful improvement per coin. Transfers remove one owned item and move the exact price between buyer and seller. Buyers reserve supply money. |
| Only the main weapon was upgraded | Upgrade planning considers every equipped, unlocked slot, including armor, shields and the second dagger. It uses the player's scroll cost, fees and success odds. As of v0.8.0, failures destroy items; risky AI attempts require a real spare and positive expected character value. Rank budgets grow with level. |
| Saved scroll counts were lost on restore | Scrolls are restored and consumed before buying another scroll. |
| Every adventurer allocated the same stats | Each earned level spends exactly five points in the class's primary stat and Health. Warrior/cautious builds favor more Health. No hidden bonus points or free respecs. |
| Off-map encounters could charge a whole fight's damage repeatedly | Simulated damage is bounded by the elapsed encounter time. Low supplies/resources prompt a town return. |

The blacksmith now exposes common chest armor and accessories to the player too, matching the AI's shop stock. Click an adventurer to see supplies, coins and recent economic decisions. Party members use service visits in town under Assist; Follow, Hold and Retreat still take priority.

## Class audit

There are already **66 abilities** across five classes, with three active slots plus an ultimate. More buttons were not the main need: several named mechanics did not exist, and some utility effects simply hit a stat cap. This release makes those abilities distinct while keeping their existing save IDs.

### Warrior — protection, engagement and disruption

- Shield Bash becomes **Pommel Strike**, which works with the warrior's weapon and interrupts telegraphed attacks. Its cooldown is 5 seconds; War Cry taunts on an 8-second cooldown.
- Iron Bulwark supplies both defense and bounded damage reduction.
- Leap Slam now closes distance along a legal path before its local impact. Crowd-control durations are explicit.
- Bloodlust heals from direct damage dealt. It replaces Berserker Rage instead of stacking attack bonuses indefinitely.

### Assassin — positioning, poison and execution

- Backstab deals 50% more damage from behind; its frontal baseline and cooldown are reduced in efficiency to reward positioning.
- Shadow Step places the assassin behind the target only with a clear, walkable route. Companion flanking also accounts for large monsters' bodies.
- Vanish is respected by monster targeting and attacks already winding up. Attacking breaks stealth.
- Assassinate gains a low-health execution bonus; Blood Razor heals from its own hit.
- Assassin's Mark creates a real, source-specific damage mark. Death Mark becomes a focused execution ultimate rather than an enormous generic area attack.
- Shadow Grace provides usable speed and critical chance instead of an oversized speed bonus that immediately hits the cap.

### Archer — precision and ranged area pressure

- Explosive Shot explodes into nearby enemies. Poison Arrow has a longer poison duration.
- Snipe has a longer, visible aim time with a stronger hit.
- Piercing Arrow hits aligned targets; successive hits lose damage. Multi Shot continues to select distinct enemies.
- Rain of Arrows and Starfall deliver several visible volleys whose **total** damage matches their descriptions. Starfall targets the enemy's area.
- Eagle Eye and Hawk Eye replace each other. Wind Walk grants a useful movement bonus and removes harmful effects when cast.
- Frost Arrow provides a short escape window rather than a long repeated freeze lock.

### Mage — area control and resource-based defense

- Frost Nova is a local defensive blast around the mage.
- Chain Lightning jumps to up to four distinct nearby targets, losing 25% damage per jump. Ice Lance pierces two targets.
- Meteor has a longer cast; Blizzard and Inferno apply damage over several timed pulses at the cast location. Moving enemies can leave the area.
- Arcane Shield absorbs a finite damage budget. Mana Barrier converts a fraction of incoming damage into mana expenditure and stops absorbing when mana runs out. These defenses replace each other.
- Cataclysm lands at the enemy's cast location rather than accidentally centering on the mage.

### Priest — triage, recovery and protection

- Healing and ally protection select an injured nearby party member and validate ally membership, distance and line of sight.
- Resurrection actually revives a fallen party member at 40% health and 25% mana after a 1.8-second cast. Companion priests can revive the player. It does not refund the death XP penalty.
- Chain Heal jumps among four injured allies with diminishing healing. Sanctuary produces three healing/cleansing pulses in a fixed area.
- Holy Nova damages enemies and heals nearby allies. Guardian Angel can protect an ally with defense and damage reduction.
- Divine Wrath can be used for emergency party healing without an enemy target.
- Healing reservations reduce duplicate casts. Priests retain mana for support. Player autobot now uses equipped heals, resurrection and suitable buffs, including when no enemies remain.

## Validation and practical limits

- Final results: **74/74 gameplay, 12/12 graphics, 6/6 content, and 3/3 release checks passed**. All 27 runtime scripts parse and are included in offline precaching.
- Gameplay regressions cover all classes/maps, 66 legal ability casts, equipment requirements, transfers, upgrades, target geometry, healing, resurrection, mana shields, marks, stealth and autobot support.
- A controlled ten-minute off-map simulation verifies town visits, purchases, level gains, legal equipment and non-negative finances. In the seeded run, the initial adventurers reached level 5–6, traded equipment and began upgrades.
- Graphics checks cover nine regions, rendering, mobile camera layout and resource cleanup; content checks cover all 96 monster models, regional drops and portable saves.
- Release checks verify update activation, an existing character with five companions, and offline loading with progression intact.

These are deterministic game systems, including an approximation for combat in unloaded maps. They advance while the game simulation is running. The checks establish working mechanics and useful bounds; longer player sessions are still needed to tune encounter feel, class preference and the supply of rare items. The next useful balance inputs are class/level, equipped items, enemy name and whether the fight was solo or in a party.

## Deployment and maintenance

- `npm run deploy:cloudflare` rebuilds, checks the upload allowlist, and deploys only `dist/web` to the existing project in `cloudflare.json`.
- `npm run cloudflare:login` reconnects Wrangler if required. Authentication uses secure OS credential storage; no tokens are committed or included in the web build.
- On this Windows host, the supported native keychain adapter is installed under `../audit/cloudflare-tools`; the deployment helper detects it. On another host, install the supported keychain adapter if Wrangler requests it.
- The local Play Latest Game launcher and the public release use the same build pipeline. Cloudflare deployment is a separate step from a Git push.
- Test commands: `npm test`, `npm run test:graphics`, `npm run test:content`, `npm run test:release`, and `npm run check`.

Cloudflare agent setup: 14 official skills were installed into the user's Codex skills directory and five official MCP URLs were registered. The public documentation server requires no login. Other MCP services require their own OAuth authorization; these are separate from the working Wrangler deployment login. Restart Codex to load newly registered MCP servers; newly installed skills are available on the next turn.
