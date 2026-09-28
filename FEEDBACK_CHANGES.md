# Feedback fixes — v0.4.1

Run `../Play Latest Game.cmd` on Windows. It rebuilds the local release, starts or finds the localhost server, verifies the served build, and opens the version page. Save and close older game tabs before pressing **Play latest version**. The site address stays `http://127.0.0.1:4173`, so saves remain available in the same browser. The launcher does not pull or push GitHub changes.

- Potions log their name and restored resource only after successful consumption. Failed attempts during the shared cooldown no longer flood the log.
- Clicking or tapping inventory gear compares it against every compatible equipment slot. Previews include upgrades, off-hand scaling, primary-stat scaling, sets and resistance caps. The default Equip destination is identified; selecting an item still does not equip it immediately.
- Parties support six total members: the player plus five companions. Party names are yellow in the roster, party panel and world. Formation positions spread all five companions, and mobile command controls remain accessible while scrolling.
- Town adventurers now visit services, practice, rest, travel to appropriate hunting regions, earn XP and equipment, and return for supplies. Existing stationary recruits migrate to this behavior. Their routines continue on unloaded maps; party commands take priority. Recruitment remains available through the roster from town.
- Player-credit kills, including companion final blows, show XP and coins once. XP messages respect the level cap; guild contract messages now include coins.
- Autobot chooses valid targets in stationary mode, uses actual attack range, finds routes around obstacles, temporarily skips unreachable monsters, and resets its hunting anchor after map changes. Skill selection checks legality before casting.
- Assassin daggers are wider, longer, brighter and angled forward from both hands, with a visible spine even before upgrades.
- Town service characters are 35% larger, with service colors, crests, platforms and work props. Smith and runesmith share the east side, supplies and contracts sit west, and the bank and auction building occupy the north market. Roads, AI stops and minimap markers use the current map data.
- The auction house is a single clickable building. Removing its embedded character and using local geometry coordinates fixes the separated house/NPC appearance.
- A visible release badge and a save-and-restart update notice replace the guesswork around cached versions. Updates remain cached atomically for offline play; the update launcher activates them explicitly.

Validation: `npm run check`, `npm test`, `npm run test:graphics`, `npm run build:web`, `npm run test:release`. Browser tests use isolated saves, including legacy recruits, six-member reloads, potion retries, blocked targets and an older installed service worker. Native Android/iOS packaging requires a separate rebuild.

Suggested next priorities: selectable party difficulty for larger groups; authored dungeon encounters with coordinated boss mechanics; class-specific item affixes that alter skills; and persistent companion preferences, conversations and shared achievements.
