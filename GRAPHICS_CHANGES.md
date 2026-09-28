# Visual overhaul — v0.4

The art direction is a stylized fantasy diorama, with readable silhouettes, warm metal, textured terrain and contrasting regional lighting. The assets are procedural and bundled with the game; playing offline needs no CDN, model download, or image service. This release builds on the v0.3 gameplay work and keeps save version 3.

## Environments

All eight regions now use authored palettes, generated ground textures, paths connecting hunting areas, detailed portal arches, camp landmarks, rocks, ground cover and distant boundary silhouettes.

| Region | Visual identity |
| --- | --- |
| Town | Worn paving, timber houses with lit windows, fountain water, banners, trees and warm braziers |
| Dark Forest | Mossy paths, broadleaf and pine groves, overgrown stonework, pale turquoise fire and drifting motes |
| Dark Dungeon | Blue-gray masonry, broken columns, arches, rubble and warm torch contrast |
| Ice Cavern | Snow and blue ice, crystal formations, cold metal light and falling snow particles |
| Volcano | Basalt, glowing fissures, animated lava, ember light and scorched ruins |
| Abyssal Crypt | Cold stone, a suspended obelisk and rotating spectral ornaments |
| Eslant | Sandstone roads, weathered colonnades, desert rocks and muted grass |
| Chaos Dungeon | Violet fractures, crystal fields and an unstable floating monument |

Scenery generation uses a separate seeded random stream. Spawn points, NPC approaches, hunting clearings and routes have decoration exclusion zones. Main routes stay flat for the existing combat/navigation system; cliffs and ruins provide visual height rather than introducing an untested vertical movement mechanic. Existing tree collisions use trunk-sized proxies.

## Characters and equipment

All five classes have jointed shoulders, elbows, hands, hips and knees. Class garments, faces, capes, helmets and silhouettes have been rebuilt. Player and companion running uses alternating strides, knee bend, arm swing, body lean and cape movement. Gear stays attached to its hand or armor joint during attacks and movement.

Weapon families have separate silhouettes: swords, daggers, axes/scythes, maces, bows and staves. Armor has shaped chest plates, layered shoulders, trim, crests, helmets, bracers and boots. Metal uses a locally generated reflection environment, so it remains readable in dark regions.

Upgrade stages on weapons, shields and chest armor:

| Rank | Added art |
| --- | --- |
| +3 | Luminous inset gem |
| +5 | Engraved glowing runes |
| +7 | Enchantment-colored aura and drifting particles |
| +9 and +10 | Orbiting energy and denser motes |

Helmet gems also light up at +5. The same equipment art is used for companions. These effects do not alter upgrade chances, damage, or item ownership.

## Combat presentation

Skills use ground sigils during their windup, joint-driven casts, weapon arcs, projectile trails, elemental impact sparks and distinct area effects. Fire uses layered flame sprites and embers; ice grows crystal spikes; lightning branches into jagged strikes; healing sends rising lights through the recipient. Dashes leave a short luminous trail. Ultimates add larger shockwaves, arrow streaks or elemental bursts.

Enemy hazard boundaries are outlined from the same circle/cone/ring geometry used for their damage tests. Cosmetic effects are bounded and disposable; the gameplay clock remains authoritative. Hit flashes restore each material's own color and emission. A spawn animation now preserves a boss or variant's intended scale instead of resetting it to one.

## Performance and verification

Static terrain decoration is merged by material into a small number of batches. Particles share one reusable GPU buffer: up to 180 on Low, 480 on Medium and 960 on High. Temporary effect groups are capped at 28 on Low and 70 otherwise. Maps have at most two unshadowed torch lights; Low disables them and shadows. Graphics changes also update the camera aspect ratio, including portrait layout.

Run `npm run check`, `npm test`, and `npm run test:graphics`. The graphics suite renders every region, five equipped classes, elemental effects and a portrait frame; it checks joint attachment, material restoration, bounded effects and resource cleanup. Screenshots and measured render counters are written to `test-results/graphics/`. These are browser checks, not physical Android/iOS performance measurements.

Validation for this change: 48 gameplay checks and 10 graphics checks passed. The eight captured regions used 3–6 static scenery material batches; those counts exclude characters, UI, dynamic objects, shadows and effects. Repeated town/forest transitions held the town's tracked geometry and texture counts steady.

Run `npm run build:web` to package the release, or `npm start` to build and serve it locally. Every new visual module is precached for offline play. A running tab retains its current service-worker release until all game tabs are closed; reopen the same address to activate an already downloaded update. Use the same browser and address to retain the existing local save. The old committed APK still needs a native rebuild with this web bundle.
