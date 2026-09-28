# Assassin, frontier and guild update — v0.10.0

The assassin now commits to one target, delivers a short burst, and has explicit escape tools. Existing characters and equipment remain compatible. Old assassin hotbars migrate once to Backstab, Shadow Step and Vanish; subsequent loadouts remain yours. Unlock and equip other attacks in **Skills**.

## Assassin combat

All damaging assassin skills hit one selected enemy. Assassin attacks also suppress area-damage equipment procs, so a splash enchantment cannot turn this kit into an area build.

| Skill | Effect | Cooldown |
|---|---|---:|
| Backstab | 2.4× ATK; 50% more from behind | 5s |
| Toxic Blade | 1.7× ATK and five seconds of poison | 8s |
| Shadow Step | Move behind one enemy within 14 units and strike for 1.2× ATK; respects obstacles and faction bases | 9s |
| Heartseeker | 3.8× ATK to one target | 10s |
| Vanish | Five seconds of invisibility, cleanse harmful effects, drop threat/target locks and incoming projectiles; +3 speed for three seconds, next strike +50% | 20s |
| Assassinate | 5× ATK; 35% more against a target below 30% HP | 18s |
| Venom Rupture | 2.8× ATK; 50% more against an actively poisoned target | 10s |
| Blood Razor | 3.2× ATK; heals for 20% of effective damage, subject to PvP recovery rules | 10s |
| Death Flurry | Five strikes over one second, 5× ATK total; movement, control, lost reach, death or map changes stop it | 14s |
| Assassin Mark | 1.8× ATK; eight-second mark amplifies your damage by 20% | 16s |
| Nightfall | 3.6× ATK, retreat up to five units and become invisible for 1.5 seconds | 22s |
| Death Mark (ultimate) | 7× ATK to one target with its execute/mark mechanics | 90s |

Sprint and Shadow Grace remain mobility/critical-chance utilities. Receiving damage reveals a hidden assassin. AI assassins use Vanish under pressure or after committing their main burst, then retreat without immediately attacking out of cover. Assassin ultimates no longer wait for an enemy crowd.

Melee basic reach is **4.2 units**, with assassin melee skills at 4.2–4.5. Ranged basic reach is **13 units**; bow and spell projectile skills gained three units. Existing bounded body-radius and equipment reach adjustments still apply. Basic attacks and skills recheck reach and cover at impact. AI firing positions use the increased range.

## Priest response windows and blessings

Healing normally has a **1.15-second cast**, with longer resurrection timing retained. Offensive spells and other utilities have visible windups. Moving more than 0.4 units, control effects, death or travel cancels a priest cast; mana and cooldown are committed on starting it. A gathering overhead light and rotating ring make the cast visible before its effect lands. Orc Mending Prayer uses the same 1.15-second response window.

- **Blessing of Vigor:** +20% maximum HP for 12 minutes; 1.2-second cast, 25 mana, eight-second cooldown. It does not grant an instant heal.
- **Aegis Covenant:** +30% defense for 12 minutes; 1.4-second cast, 30 mana, eight-second cooldown.

Blessings affect living party/expedition members within 18 units and line of sight. Duplicate blessings replace their own group rather than stacking. Human AI priests prepare them; orc priests prepare them for their four-person squads outside immediate combat. Player and human companion blessings persist across saves with real elapsed offline time deducted. Death removes them. Saved data restores only the canonical blessing effects, never arbitrary serialized bonuses.

There is **no per-hit enemy-nation damage cap**. Normal armor, resistance and the existing 58% baseline PvP damage reduction remain symmetric. Healing/potion smoothing from v0.9.0 remains: 15% HP potions over four seconds, a shared 12-second potion cooldown, and bounded healing delivery. No new damage ceiling replaces the removed cap.

## Sundered March

- **400 × 400**, up from 160 × 160: **6.25 times the area**.
- Human and orc citadels are centered at x −140 and +140. Their protected radius remains 19. Farms behind a town are outside this protection.
- **Crownscar Bowl:** a lower arena framed by broken rock ridges with four broad, traversable passes. The floor uses worn concentric stonework and a crown crest. Its collision surface and walking surface agree.
- **32 monster camps / 68 monsters:** 28 outer camps of two and four bowl camps of three. Camps extend behind both citadels and along northern/southern routes.
- Bowl monsters have twice ordinary HP, 1.5× attack, triple XP and coins, and a 60% equipment roll. Those bonuses remain on respawn.
- **24 orc adventurers**, six class-based squads, including central combatants and patrols raiding rear farms. Active frontier population targets 24 independent human adventurers, in addition to your party. The persistent roster supports 84 actors, preserving room for frontier regulars beyond the ordinary 60-actor population.
- Four new monster identities: Crownscar Ravager, Relicbound Sentinel, Duskroot Stalker and Ashwing Harrier, each with a distinct silhouette and materials.
- **18 battlefield-exclusive items:** five class weapons and a signet in each of the Marchguard (Rare, level 20), Crownscar (Epic, level 35) and Sundered (Legendary, level 55) families. They originate from PvP-map monsters, not ordinary-map drops, quest choices or NPC stock. Existing player/AI resale is allowed. Ordinary monsters still cannot originate Unique items.
- A dedicated regional equipment pool has 16% selection weight on outer-camp equipment rolls and 50% in the bowl when eligible. The ordinary rarity pool may also contain eligible battlefield items; the in-game loot guide lists both paths and their actual chances.
- The minimap scales the entire battlefield, marks the bowl/camps and uses the same town/NPC coordinates as the world. Distant actors continue simulating while their meshes and skeletal poses are culled beyond 70 units to reduce mobile rendering work.

## Guild roster

Open **Guild** at the top right, then **Recruit** to add adventurers. Guilds support 30 members including you. **Guild roster** offers direct party invitations, removal and a name/class filter; settings allow renaming. The active party still contains six including you.

Guild membership uses persistent actor IDs and survives reload/backup. Leaving a party does not leave the guild. Members continue independent adventures when outside your party. Invite locally, call distant members from Town, or call resting members from the Human Citadel. Full parties, unknown actors and unavailable remote combatants are rejected without changing membership.

## Verification and delivery

Automated coverage includes single-target damage with splash gear, timed flurry cancellation, stealth targeting/projectiles/opacity, Nightfall retreat, reach boundaries, both-faction uncapped hits, interruptible priest healing, non-stacking blessings and offline expiry, legacy/full-roster migration, both factions' support AI, camp capacity/reachability, regional loot isolation and touch guild actions.

Screenshots and render checks cover the bowl, rear farms, guild roster and priest windup at 844 × 390 landscape. Existing gameplay, economy, boss/loot, graphics, mobile and service-worker regression suites remain part of release verification. Automated desktop Chrome emulation is not a physical iPhone/Android device test.

Public play/update: https://zelveron-isometric-arpg.pages.dev/update . Following the [Cloudflare Direct Upload workflow](https://developers.cloudflare.com/pages/get-started/direct-upload/), the existing Cloudflare Pages project is used without creating paid resources. The versioned APK is placed in the parent MMO folder and the repository's `IsometricARPG.apk` alias is refreshed. Browser and installed-app saves remain local; use Guide → Save backup & transfer when moving progress between them.

Release verification: **131/131 gameplay checks**, 13 graphics checks, four landscape/mobile checks, six service-worker/update checks and four frontier visual checks passed. Public assassin startup, guild panel and the permanent updater were verified in the in-app browser. Build `3b2d9f961d3f4725` is deployed at https://fd2ce943.zelveron-isometric-arpg.pages.dev/ .

The 4,593,314-byte APK has SHA-256 `ca8185ab250159b5701d3a669a6990fd3b48f0f8a4a793a96d8342d2382d25ca`, application ID `com.arpg.isometric`, version code 1000, and the same signing identity as v0.9.0. Its 39 web assets match the verified release.
