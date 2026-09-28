# v0.13.0 — Relics, masterworks and accessory combining

The website update rebalances **all 183 equipment entries**, audits **198 total items**, and adds **39 items**. Item IDs from earlier releases stay stable. Potions, scrolls and Trina keep their existing purposes.

## Rarity and class progression

Every class and usable equipment slot now has Common → Rare → Epic → Legendary → Unique progression. Rarity budgets no longer depend on which development update originally added an item. A higher rarity has a higher equipment score than every lower-rarity item in that slot at the same upgrade rank. Upgraded lower-tier gear can remain useful against an unupgraded higher tier; both rarity and investment matter.

Weapons have class-specific attack and primary-attribute budgets, including reduced per-dagger attack for dual wielding. Accessories and class-neutral armor give STR, DEX and INT, so a shared item benefits each class. Legendary and Unique equipment have additional passive bonuses shown in inspection, comparison and the character sheet.

Chest armor blessings:

| Class | Legendary at +0 | Unique at +0 |
|---|---|---|
| Warrior | +7% max HP, 3% damage reduction | +12% max HP, 5% damage reduction |
| Assassin | +3 percentage points critical chance, +0.12 critical multiplier | +5 points critical chance, +0.25 critical multiplier |
| Archer | +6% attack speed, +1 range | +10% attack speed, +2 range |
| Mage | +12% max mana, +7% damage skill power | +20% max mana, +12% damage skill power |
| Priest | +8% max mana, +12% healing power | +15% max mana, +22% healing power |

Other slots offer wards, movement, critical chance, HP, mana or class-specific weapon bonuses. Traits and resistances scale more gently than core stats, reaching twice their base value at the maximum rank. Character-wide caps prevent stacked traits from producing invulnerability or unlimited healing: gear wards 25%, bonus HP 60%, bonus mana/healing 80%, damage skill power 60%, and extra critical multiplier 0.8. Existing critical chance, speed and resistance limits still apply. Displayed character values include these caps.

The old trade-off arsenal has been corrected as well: Swift Daggers give +18% attack speed per hand, Glass Cannon Blade takes 8% extra damage, Berserker Pendant takes 5% extra damage, and the heavy maul/shield attack 8% slower. Their identities remain, but excessive speed stacking and penalties no longer overturn the rarity progression. Actual character performance is checked at +0, +7 and +10 for all five classes, including dual wielding.

New equipment includes Nightglass Fang for assassin burst builds, Dawnsong Scepter for priests, missing warrior shields, archer/priest Legendary chest pieces, five class-specific Unique armor families (five pieces each), and missing accessory rarities. Three distinct pieces of a class relic set grant +100 ATK, +120 DEF and +900 HP. The existing one-active-set rule still applies.

New Unique equipment comes only from eligible apex boss loot tables; regular monsters, quests and National Point vendors cannot award it. Legendary equipment remains available through the established high-level routes. Accessory drops start at +0 so their combination progression is earned. Loot-quality comparisons now use normalized slot budgets: a ring is not treated as a poor drop merely because it has less raw attack than a weapon.

## Weapons and armor

| Rank | Core stat multiplier |
|---:|---:|
| +0 | 1.00× |
| +1 | 1.08× |
| +2 | 1.17× |
| +3 | 1.28× |
| +4 | 1.42× |
| +5 | 1.60× |
| +6 | 1.85× |
| +7 | **2.40×** |
| +8 | **3.20×** |
| +9 | **4.40×** |
| +10 | **6.00×** |

Core stats include attack, defense, equipment HP/mana and attributes. Percentage affixes and existing special procs do not receive this full multiplier. The forge previews both the increase and the resulting stats. Weapons/armor keep Blessed Scrolls, existing upgrade odds, destructive failure and optional Trina (+30 percentage points).

Armor now uses `0.10 + 0.90 × 100 / (100 + DEF)` as its damage multiplier. More defense continues helping past the former 300-DEF ceiling, with diminishing returns toward 90% armor reduction. Resistances and gear wards apply afterward. Boss health increases 50%; boss damage above level 35 scales further to preserve their threat against the new equipment. Boss stats depend on level, never on the player's current equipment.

## Accessories

Rings, earrings, pendants/necklaces and belts combine at the Runesmith. Body armor named “Gauntlet” is still armor, not an accessory.

| Recipe | Success | Fee | Result's core stats |
|---|---:|---:|---:|
| 3 identical +0 → 1 +1 | 100% | 50g | 1.45× |
| 3 identical +1 → 1 +2 | 100% | 100g | 2.10× |
| 3 identical +2 → 1 +3 | 100% | 200g | 3.05× |
| 3 identical +3 → 1 +4 | 95% | 400g | 4.40× |
| 3 identical +4 → 1 +5 | 90% | 800g | 6.40× |

Only the same item ID and rank match. All three must be unlocked and in the inventory. Equipped, locked, wrong-rank and auction-listed items are excluded. Scrolls and Trina are not used. A failed combination destroys all three accessories and consumes the fee; the forge states this before the attempt. Results save before their reveal animation, preventing repeat taps, closing or reload from duplicating or rerolling them. +5 is the maximum.

AI adventurers retain useful duplicate accessories, buy affordable matching copies, combine owned materials at the Runesmith and preserve potion money. Risky AI combinations require a separate fallback item. Auction values reflect the three-for-one material cost. Inventory quick sell now consistently pays half the normal vendor rate; it previously applied an extra rarity multiplier that could overpay.

## Saves and graphics

Existing player and AI equipment is rebuilt using the revised item definitions. Old accessory ranks above +5 become +5; at 6.4× base stats this exceeds the old +10 multiplier of 1.8×. Ownership, locks, inventories, banks, held rewards and listings are retained.

At +7, weapons gain full-length elemental effects: layered flame tongues, flickering lightning arcs, frost shards or poison energy. +8 intensifies them, +9 adds orbiting energy, and +10 adds a moving crown of energy. Daggers keep their physical size. Effects follow the held weapon, use visual-only randomness and release their resources when gear changes. Particle counts remain bounded and low-quality settings reduce emission.

Automated checks cover the full catalogue, rarity ordering, every upgrade rank, material ownership, failure/save behavior, old-save migration, AI purchasing/combining, boss balance and mobile forge interaction. Browser phone checks use emulation, not a physical iPhone.

Release verification: 165 distinct gameplay checks verified across the full run and focused follow-up, 4 mobile checks, 13 graphics checks, 4 elemental effect galleries and 6 offline/update checks. The full run had one outdated PvP fixture using level-one health against a level-30 opponent; it was corrected to a properly trained/equipped level-30 hero and passed. The final focused run passed 33/33 checks. Release revision: `89136eedf7e9cb9a`.
