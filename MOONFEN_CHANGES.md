# v0.5.0 — Moonfen and the bestiary

## What changed

- Replaced the shared primitive monster renderer with 96 authored species profiles. Anatomy, accessories, palettes and proportions follow the creature: eight-legged spiders, coiled serpents, feathered phoenixes, horned demons, skeletal undead, rocky golems, wolves, boars and antlered beasts.
- Bosses have authored larger proportions, reaching roughly twice to three times human height depending on species. Health bars, name labels, selection rings and targeting markers follow their actual size. Melee, projectiles and area attacks account for a bounded body radius; wings are decorative. Ground danger markers retain their existing damage boundaries.
- Added joint motion for monster legs, wings, heads, arms and tails. Attack and cast poses reset after completion. Monster art construction does not consume the gameplay random sequence, including Three.js UUID allocation.
- Daggers now have 0.54-unit blades and shorter grips. Short swords use 1.28, long swords 1.55, and greatswords/polearms 1.85. Both assassin blades retain their forward-facing silver silhouette.

## Moonfen Sanctuary

An optional level 15–24 region reached through the Town Travel Gate. Six camps surround moonlit paths, reflective shallow pools, luminous fungi, silver ruins and a broken lunar dial. Its 100-unit map size is shared by movement and minimap projection.

Eight new enemies: Mossback Toad, Lantern Wisp, Bog Basilisk, Fen Stalker, Rootbound Guardian, Spore Witch, Moonwing Moth and Drowned Sentinel. Aurelith, the Moon Stag is the region boss. The boss uses the existing interruptible attack warnings and phase rules.

Three Quest Master contracts: Lights in the Reeds, The Rootbound Watch and Crown of the Fen. The first unlocks at level 15 independently of other quest chains. Regional gear rewards require enough level to equip the item; the scroll remains an available choice.

Ten new rare items (IDs 130–139): Moonward Longsword, Wispfang Dagger, Moonwing Bow, Lanternbloom Staff, Aurelith Scepter, Rootwoven Mantle, Moonwarden Helm, Fenstrider Boots, Aurelith Aegis and Lantern Tear. Weapons require level 18; other pieces require level 16. Silver and jade materials and a crescent emblem distinguish their equipment models, with existing upgrade effects retained. These pieces fill the interval between early rare and level 28+ epic equipment. They enter through Moonfen loot, boss drops and its contracts; newly generated adventurers and ordinary shops do not supply them automatically.

## Save transfer and iPhone

Open **Guide → Save backup & transfer**, or **Import save / iPhone help** before selecting a class. Export a JSON backup to Files/iCloud Drive, then import it in the destination browser or installed web app. Imports preview the character and require pressing Restore. The previous adventure is retained under `arpg_save_before_import` and can be reviewed/restored from the same screen. The game pauses while this dialog is open.

Exports capture the current in-memory adventure even when local storage is full. Imports validate JSON structure, version, party references and file size before replacing progress; a storage write failure leaves the active save intact. Existing v3 saves and older supported saves use the existing migration path. Unknown item IDs are ignored rather than interpreted as item definitions.

For iPhone installation, upload the contents of `dist/web` to a stable HTTPS hosting address. Open that address in Safari and use Share → Add to Home Screen, keeping Open as Web App enabled if shown ([Apple instructions](https://support.apple.com/en-za/guide/iphone/iphea86e5236/ios)). Open the installed icon online once so its service worker can cache the game. Import the backup there and continue using that same icon. Localhost/127.0.0.1 on a phone does not point to the PC. This update prepares the web build but does not create a public hosting account or deploy it.

Progress is local to the browser/web-app installation; transfers are manual, not automatic cloud sync. Export regular file backups, particularly before clearing browser data or changing hosting addresses. The browser's optional persistent-storage permission is not a substitute for a file backup ([WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/)). No Apple Developer account is involved in this web installation path.

## Verification

- `npm run check`: all runtime scripts parse and are listed in the atomic offline cache.
- `npm test`: gameplay regression and balance checks, including healing, party behavior, autobot, map transitions, previous saves and offline loading.
- `npm run test:content`: all 96 species render, variants retain anatomy, large boss reach/markers work, Moonfen level gates and regional drops work, valid backups transfer to a fresh browser and invalid imports preserve progress. Produces region bestiary sheets and a phone-sized restore-dialog image in `test-results/content`.
- `npm run test:graphics`: nine map renders, equipment, skill effects and resource cleanup checks.
- `npm run build:web` and `npm run test:release`: packaged assets, real service-worker upgrade and offline reload checks.

Automated mobile checks use Chromium viewport emulation. Physical iPhone/Safari performance and installation still need device testing. Rendering uses procedural low-poly geometry with bounded scenery batches and the existing low/medium/high graphics setting.

The Windows launcher in the MMO folder builds and verifies the latest local release. Save and close older game tabs, then open `http://127.0.0.1:4173/update.html` in the same browser as your current adventure to preserve its local save.
