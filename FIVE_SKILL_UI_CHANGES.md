# v0.12.0 — Five skills and a clear combat HUD

Website update at https://zelveron-isometric-arpg.pages.dev/. Use https://zelveron-isometric-arpg.pages.dev/update to install the latest offline files while keeping your saved character.

## Combat controls

- Five assignable skill buttons. Slots 1–3 remain across the top of the combat grid; slots 4 and 5 sit beside the closest-enemy button on its bottom row. Attack and potions remain in the middle row.
- The ultimate has its own button beside the grid. Unlocking it no longer inserts another row or moves the other controls upward.
- Keyboard shortcuts are **1–5** for the five slots and **R** for the ultimate. Number labels also connect the combat buttons to the loadout editor.
- The killfeed occupies the left edge below the minimap, away from skills, potions, targeting and the ultimate. It temporarily replaces the quest/toast area while entries are visible; those displays return after the feed expires.
- Party-panel height respects the combat grid. On short landscape screens its controls scroll with the roster so they cannot cover every member row.

## Skills & loadout

- A two-column window with a scrollable skill library beside the slot layout. Skill descriptions, mana cost, cooldown and explicit cast time are readable without opening separate tooltips.
- Filters for all abilities, unlocked abilities and abilities on the combat bar.
- Select a skill, then tap a destination slot. Assigning an ability already on the bar swaps the two slots. The library retains its scroll position and confirms the assignment.
- Locked abilities can be inspected, but cannot be assigned or cast before their required level. The ultimate explains its separate button instead of offering an invalid assignment.
- The close button stays in the fixed top-right header. Number keys assign the selected skill while this menu is open; they never cast through the menu.

## Saves and combat rules

Legacy three-slot saves preserve those exact positions and gain two distinct class skills. New or invalid positions are filled with unused skills in level order. Five-slot loadouts persist through normal saves and portable backups. Duplicate, unknown and ultimate IDs cannot create invalid active slots.

Cooldowns remain keyed to abilities, so swapping or unequipping a skill cannot reset its cooldown. Level requirements, damage formulas and skill costs remain in effect. Extra buttons that contain skills above your level display the requirement and become usable on level-up.

## Verification

`tests/five-skill-ui.cjs` covers all-class legacy migration and backup restoration, invalid assignments, touch and keyboard casts, cooldowns, ultimate separation, filters, level unlocks, slot swapping and landscape layouts from 568×320 to 1280×720, including simulated iPhone safe-area insets, a full party and three killfeed entries. The existing gameplay, mobile and offline release suites cover surrounding behavior. Phone checks use browser emulation rather than a physical iPhone.

Release verification: **152/152 gameplay checks**, **4/4 mobile checks** and **6/6 offline/update checks** passed for v0.12.0 (`c75b2763453111e9`).
