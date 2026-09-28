# Hunting density and equipment choices — v0.13.4

## Camp review

The old global limit was 24 ordinary monsters outside PvP. Eslant's twelve camps requested 48, but only half could spawn. The initial spawning loop also stopped after four monsters per camp. Most frontier camps held just two monsters. Respawn tickets were discarded if a spawn could not be completed.

| Map | Previous camps / actual initial monsters | New camps / monsters |
| --- | ---: | ---: |
| Dark Forest, Dark Dungeon, Fire Peak, Ice Cavern, Moonfen | 6 / 24 each | 10 / 60 each |
| Abyssal Crypt | 4 / 12 | 8 / 48 |
| Chaos Dungeon | 6 / 18 | 10 / 60 |
| Eslant | 12 / 24 | 16 / 96 |
| Sundered March | 32 / 68 | 40 / 168 |

Ordinary maps use six monsters per camp. The frontier has four per outer camp and six per bowl camp. Eslant's overlapping camps were relocated into distinct inner and outer routes. Frontier additions are mirrored between nations and stay outside protected towns. The minimap still uses actual world coordinates.

Spawns spread across camp clearings with collision and separation checks. Failed placements retain a retry ticket. Replacements are limited to two creations per frame. Respawn delays are 16–18 seconds on ordinary maps, 18–20 in Eslant, Abyss and outer PvP, 20–22 in Chaos, and 25–27 in the bowl. Boss spawn schedules and per-kill rewards are unchanged.

Distant actors skip drawing and idle pose work beyond 75 world units, but continue simulating and appearing on the minimap. This limits additional rendering work on the large maps; it does not promise a particular frame rate on an untested phone.

## Equipment alternatives

150 new pieces expand the catalogue from 198 to 348 items. Existing item IDs, upgrade ranks, locks, ownership and saved gear remain valid. Weapon choices enter at levels 1 / 5 / 15 / 35 / 60 for Common / Rare / Epic / Legendary / Unique. Armor alternatives follow the existing unlock level for that slot and rarity: Legendary armor starts at 42–50 and Unique armor at 65. Existing later-level and regional items remain available.

Every class gets three weapons per rarity:

- **Ravager:** more weapon attack, fewer primary attributes and slower basic attacks. Suits heavy hits and burst skills.
- **Windrunner:** less weapon attack, more primary attributes and faster basic attacks. Attack speed does not reduce skill cooldowns.
- **Class focus:** Sentinel trades damage for warrior durability; Nightstalker favors assassin critical attacks; Farshot adds archer reach and critical chance; Spellweaver favors mage damage skills and mana; Lifebinder favors priest healing and mana.

Every rarity has three choices for body armor, helmets, pauldrons, gloves and boots:

- **Bastion:** more armor, health and damage reduction, less offense.
- **Skirmisher:** less protection, more attributes and attack speed.
- **Channeler:** less protection, more mana and class-appropriate spell, healing or critical bonuses.

Legendary/Unique blessings and the large +7–+10 improvements remain. Shared and class-specific passives now add together instead of one silently overwriting the other. New Unique gear remains restricted to apex bosses. Other alternatives enter existing level-appropriate loot pools and Common vendor stock. Higher density supplies more loot opportunities; per-kill rarity chances have not been raised.

Tooltips and comparison cards identify each build and its trade-off. Comparison totals now explicitly include STR/DEX/INT as well as speed, attack, critical hits and defensive stats.

AI equipment selection considers a stable preference: burst, sustained attacks, frontline defense, critical precision, spell damage or healing. These preferences change the weighting of actual derived character stats, not an arbitrary rarity/name bonus. They apply when keeping loot, equipping, buying, selling and choosing upgrades. The AI inspection screen exposes the preference. Existing PvP faction normalization and the player's approximately 1.75× baseline advantage remain in effect.

## Validation evidence

- `test-results/hunting-density-after.json`: all camps filled, reachable and separated; no extra bosses.
- `test-results/equipment-build-choices.json`: all five classes choose at least two different weapon and armor builds when preferences change.
- Item catalogue checks retain strict rarity progression, rank improvements, legal class slots and apex-only Unique loot.
- Respawn checks cover blocked placement, retained tickets, staggered replenishment and capacity limits.
- New equipment and AI preferences survive manual save/reload. Autosave remains disabled.
- Landscape comparison and hunting screenshots are in `test-results/`.
