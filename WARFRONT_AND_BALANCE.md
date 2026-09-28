# Sundered March and combat balance — v0.7.0

Play: https://zelveron-isometric-arpg.pages.dev/ . Existing characters, inventory, progression, and exports remain compatible. An installed copy can update through https://zelveron-isometric-arpg.pages.dev/update without clearing Safari website data.

## What changed

- XP, coins and loot remain in the combat log; they no longer create central announcements. Other short notifications occupy the left edge. Combo and kill-streak announcements are removed.
- Selected targets and boss health bars have bounded widths and truncated names. They do not cover Save, Autobot or Log. Guide, Party and Rewards are compact and right aligned; portrait phones place them below the main controls.
- Border cliffs now follow the **outside of the square map**. The previous circular arrangement intersected the playable corners. Cliffs are lower, fade when they obstruct the player, and stay clear of spawn locations. Monster and boss spawns search for valid positions clear of obstacles and edges.
- Hunting maps aim for **12 independent adventurers in addition to your party**, replacing the old minimum of three that counted recruited members. The persistent world roster is capped at 60; idle travellers can be reused at capacity. Town service routines continue, and the Abyss remains a private expedition.
- Independent adventurers form separate groups of two to four. They follow a leader, assist visible targets, heal and revive group members, and share nearby kill credit—including healers who dealt no damage. Recruiting someone detaches them from their independent group. These groups never silently add anyone to your party. Blue minimap dots identify independent humans; your party remains yellow.

## Faction war

Use the **Town Travel Gate → Sundered March** at level **20**. Guide → Faction war explains the rules in-game.

- Human Citadel is in the west; Orc Stronghold is in the east. Their protected circles are drawn on the ground and minimap.
- Opponents cannot enter the other faction's town. Damage into or out of either protected town is blocked at resolution, including delayed attacks and damage over time. Movement, dashes, knockback and shadow-step honor protection. Neutral monsters cannot enter either base.
- Twelve orcs fight in three squads with warrior, healer, archer and mage roles. They pursue enemies, maintain ranged distance, heal squad members, use limited potions, retreat when badly hurt, and respawn in their own base after 35 seconds. Offensive abilities have windups and recheck range, sight and safety before hitting.
- Orc base stats use the same class/stat/equipment calculation as humans, with legal common/rare weapons and an entry-level bracket. Their role-specific combat AI is separate from the full human skill-loadout system. Both sides' faction damage is multiplied by **0.55** before ordinary mitigation, reducing burst damage in group fights. Orc levels remain fixed until you re-enter the map.
- Independent human expeditions patrol the battlefield. They spend their own gold at the Frontier Apothecary, earn their own NP, and visit the marshal when they can afford an equipment improvement. Recruited companions retain your party commands.
- Neutral monsters: **Marchland Direhound, Ironhide Basilisk, Battlefield Revenant and Siege Colossus**. Regional boss: **The Oathbreaker**. These award ordinary XP, gold and loot, not National Points.
- Former outdoor Orc/Dark Orc monsters are now **Marauders/Wasteland Reavers**, with matching quest names and human appearance. Orc soldiers exist only on Sundered March.
- Deaths on this battlefield cost no XP. The player can respawn in Human Citadel; fallen companions regroup after their ordinary recovery delay.

This remains the offline-capable solo game with simulated factions. It is not a networked PvP server. Off-map battles do not generate NP.

### National Points

National Points are a persistent currency shown in **Character**, included in ordinary saves and exported backups. They are separate from spendable character attributes.

An eligible enemy soldier defeat grants **20 NP** to each living participating ally within 26 world units. An individual or their group must have contributed at least 5% of that opponent's health. No NP is granted for neutral monsters, distant spectators, dead characters, or opponents more than ten levels below the recipient. The same named opponent can reward that character only once per five minutes; this cooldown survives saving, reloading and re-entering the map. NPC soldiers do not additionally drop XP or gold.

At **Marshal Elowen**, spend NP on class-compatible existing equipment:

| Tier | Price per item | Minimum exchange level | Eligible defeats at 20 NP each |
|---|---:|---:|---:|
| Epic | 2,200 | 20 | 110 |
| Legendary | 6,500 | 40 | 325 |
| Unique | 15,000 | 55, or the item's higher requirement | 750 |

The item list includes weapons, body armor and rings where stock exists. Original item stat/level requirements remain in force. You must be near the marshal to purchase. A full inventory, insufficient NP, an invalid offer or insufficient level never deducts points. These are intentionally long-term prices; combat pacing and the effort to earn each tier can be tuned with play feedback.

## Stat audit and formulas

All five player classes and human AI share `deriveActorStats`. Orc combat stats also come from that calculation. Level-up grants five attribute points, with no hidden AI stat bonus. Fresh companion templates use three primary points and two Health points per prior level; subsequent earned levels choose three/two or four/one according to class and caution. Base attributes, equipment and allocated points survive this release; derived values recalculate on load.

### Findings and decisions

1. **Late-game class health was too similar.** Every class formerly gained 15 HP per Health point and 18 per level. With equal investment, the Warrior/Mage gap remained mostly their small starting difference. Class-specific health coefficients now preserve the frontline/backline distinction.
2. **Non-primary attributes had little purpose.** STR now provides a modest armor benefit for everyone. DEX contributes bounded critical chance for everyone. INT contributes combat mana recovery as well as the existing maximum mana benefit. The correct primary stat remains the strongest damage investment for each class.
3. **Mana pool growth also provided excessive sustain.** The old in-combat regeneration was 0.9% of maximum mana per second. A geared caster could regenerate more than the mana cost of repeated skills. Combat recovery is now tied to INT and capped at 5 mana/sec; mana items still provide a larger reserve. Out-of-combat recovery remains fast so travel does not become downtime.
4. **Armor could approach immunity with enough gear.** The diminishing-return formula is retained but now caps armor mitigation at 75%. Elemental resistance retains its separate 65% cap. Together, before temporary shields/buffs, the maximum reduction is 91.25%, rather than immunity.
5. **Weapon and primary-stat scaling already give gear meaningful value.** Those coefficients are retained. The 40-row class/level matrix confirms finite ordinary-monster kill times with legal +3 weapons. Replacing the attack formula wholesale would disrupt existing progression without fixing the identified health/sustain problems.
6. **The Character Health row mixed HP with attribute points.** It now labels actual scaled/upgraded gear HP separately. Combat details expose mitigation, critical chance, attack interval, mana recovery, resistances, range and attack sources.

### Item scaling and attack

Let `L` be level, `S` effective primary attribute, and `U` upgrade level (0–10).

```
tier multiplier: Common 1.0, Rare 1.4, Epic 1.9, Legendary 2.5, Unique 3.2
upgrade multiplier = 1 + 0.08 × U
scaled item stat = raw item stat × tier multiplier × upgrade multiplier

W = scaled main-hand weapon attack + 0.60 × scaled off-hand weapon attack
S = allocated primary attribute + scaled primary-attribute bonuses from gear

Attack = 0.65 × class base attack
       + W × (1 + 0.006 × S)
       + 1.30 × S
       + 3 × (L − 1)
       + scaled non-weapon attack bonuses
```

Set bonuses are added next; active percentage buffs use that pre-buff attack as their base. A shield contributes its defensive attributes, not off-hand weapon damage. Assassins can equip two daggers; the second contributes 60% attack, with its other legal bonuses applied normally. Equipment requirements use allocated base attributes, preventing gear from equipping itself through its own bonus.

Upgrades affect numeric attack/defense/HP/mana/primary-stat/movement bonuses. Item resistance, attack speed, range, incoming-damage modifier and proc-rate affixes are already expressed in their final units; their percentages are not multiplied again by rarity or upgrades.

### Class health and resources

| Class | Primary | Base ATK | Base DEF | Base HP | HP per Health point | HP per level above 1 | Base mana | Base speed | Base crit |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Warrior | STR | 18 | 12 | 220 | 18 | 22 | 60 | 5.5 | 5% |
| Assassin | DEX | 24 | 6 | 140 | 14 | 17 | 70 | 8.0 | 20% |
| Archer | DEX | 26 | 5 | 130 | 14 | 16 | 80 | 7.0 | 15% |
| Mage | INT | 32 | 4 | 110 | 12 | 14 | 130 | 5.5 | 5% |
| Priest | INT | 14 | 8 | 160 | 16 | 19 | 110 | 5.5 | 5% |

```
Maximum HP = base HP + Health × class HP coefficient
           + (L − 1) × class level coefficient + scaled gear HP + set HP
Maximum mana = base mana + 4 × effective INT + 5 × (L − 1) + scaled gear mana
Defense = base DEF + 1.2 × (L − 1) + 0.15 × effective STR + scaled gear DEF + set DEF

Critical chance = class base crit + min(8%, effective DEX × 0.03%) + active buffs
Final critical chance is capped at 65%; critical damage is ×1.75.
Attack interval = 0.85 / attack-speed multiplier; multiplier is bounded to 0.5–1.8.
Movement speed = class speed + scaled gear speed + active buffs, bounded to 3–11.

Combat mana recovery = min(5, 1.5 + effective INT × 0.012) per second
Resting mana recovery = max(3, maximum mana × 3.5%) per second
Resting HP recovery = maximum HP × 2.5% per second
No automatic HP recovery during combat. Combat state lasts six seconds after threat/damage.
```

Each extra primary point increases attack by `1.3 + 0.006 × W`. A Health point gives a guaranteed class-specific HP gain. STR armor and DEX crit are secondary benefits, not substitutes for the appropriate class primary attribute.

### Hit resolution

Melee basic attacks start at 100% of Attack; ranged basic attacks at 85%. Skills use their authored attack multiplier. Healing uses Attack × the healing multiplier and respects actual missing HP; ordinary healing does not roll critical hits. Class mechanics such as stealth, backstab, marks, execute thresholds and timed shields then apply according to the skill. Range and line of sight are checked by the action resolver.

```
Armor multiplier = max(0.25, 100 / (100 + Defense))
Element multiplier against an actor = 1 − clamp(resistance / 100, 0, 0.65)
Incoming actor damage = round(raw × armor multiplier × element multiplier
                             × (1 + incoming-damage modifier))
```

Damage has a minimum of one before temporary defensive skills. Buff damage reduction caps at 40%; absorption consumes the shield's remaining points; mana barriers consume actual remaining mana and can reduce a hit to zero. Armor applies to all incoming damage types in this game's model; matching resistance adds elemental protection. Types without a resistance affix receive armor protection only. Ordinary monsters retain their authored elemental weaknesses. Orc soldiers use actor mitigation instead of name-based monster weaknesses.

Basic range is 2.8 for melee and 10 for ranged classes plus equipment range. Authored body radius contributes a bounded reach allowance, letting melee weapons reach large bosses without requiring the player to stand inside them. Item procs retain their chance and trigger limits; the update does not add random accuracy misses or an unshown dodge stat.

### Measured examples

The following unbuffed level-70 builds allocate three primary and two Health points per level, have no armor/accessories, and use the strongest legally equippable class weapon at +3 (two for Assassin). These are controlled comparisons, not a claim that players will own those weapons on reaching the level.

| Class | Attack | HP | Basic-only time against a level-70 ordinary monster |
|---|---:|---:|---:|
| Warrior | 2,406 | 4,348 | 6.7 sec |
| Assassin | 2,828 | 3,315 | 5.7 sec |
| Archer | 2,099 | 3,236 | 9.1 sec |
| Mage | 2,200 | 2,780 | 8.7 sec |
| Priest | 1,677 | 3,775 | 11.4 sec |

The basic-only estimate excludes critical hits, skills, potions, procs, travel and enemy attacks. Mage area damage and control, Priest healing, Warrior protection, Assassin positional burst, and Archer range must also be considered when comparing actual encounters. Priest's lower solo attack is intentional; its group contribution comes from support.

At level 70 with no equipment, the same build has 4,348 Warrior HP versus 2,780 Mage HP, and 417 Warrior mana versus 1,343 Mage mana. The old uniform HP coefficients produced 3,637 versus 3,482 HP: almost the same health for both roles. Mage combat mana recovery is now 4.10/sec instead of 12.09/sec for that unarmored build.

### Progression

XP required remains `140 + 35L + 8L²`, with level cap 70 and five points per earned level. Ordinary monster HP remains `(105 + 21L + 1.3L²) × 1.6`, attack `10 + 3.2L`, defense `4 + 0.65L`, XP `24 + 7L`, and coins `8 + 2L`, rounded where applicable. Regional boss HP is 20 times the ordinary curve, attack 1.6 times and XP 8 times. Existing elites, regional modifiers, class loot eligibility, boss chests and quest rewards retain their separate rules. National Points do not affect these curves.

## Design reference and practical limits

Blizzard's [Diablo IV 1.5.0 notes](https://news.blizzard.com/en-us/article/24123440/diablo-iv-1-5-0-patch-notes) illustrate primary attributes, attack/resource tradeoffs and class-specific balancing. This is an ARPG reference, not a claim to reproduce Knight Online or another MMO's private formulas. The coefficients above are this game's own implementation.

Automated verification includes all classes and maps, every existing ability, AI economy and progression, independent parties and support credit, faction safety and delayed damage, NP eligibility/duplicate prevention/save recovery/shop atomicity, a 90-second battle, finite attribute growth, map-edge spawn checks, mobile touch controls, rendered maps, resource cleanup, and service-worker update/offline recovery. Browser automation runs Chromium with phone viewport/touch emulation; actual iPhone Safari performance and long-term NP earning pace still need device playtesting. Map combat is simulated locally, and save exports remain the way to transfer progression between devices.

## Release verification record

Published on the existing free Pages project as **v0.7.0**, build **79c07d5d469b12ac**. Immutable deployment: https://213033c2.zelveron-isometric-arpg.pages.dev/ . The permanent `/update` launcher was independently checked in the browser and displayed this version; a fresh deployment tab started the game and exposed the new faction guide.

- Full gameplay suite: **86/86** checks passed.
- Final targeted faction/stat/border checks plus offline loading: **13/13** passed after final refinements.
- Mobile: **4/4** scenarios passed, covering 390×844, 844×390, 320×568 and explicit dual wield actions; boss/reward/toolbar overlap checks included.
- Content: **6/6** checks, including 101 regional monster/boss designs.
- Graphics: **12/12** checks, including ten maps and resource cleanup.
- Final release: **6/6** service-worker update, saved-progress and offline-reopen checks passed against build 79c07d5d469b12ac.

Reports and screenshots are in `test-results/`. `gameplay-full.json` retains the complete 86-check run; `gameplay.json` contains the final focused rerun. Direct shell HTTP probes were reset by the network, so public release verification used the browser instead; local release tests verified the build's asset integrity and offline behavior.
