# Private multiplayer proposal

Assessed against v0.13.4 on 2026-09-23. This is a proposed next phase; multiplayer has not been implemented or deployed.

## Recommended first version

An invite-only persistent world for 2–6 friends, opened through the same browser/iPhone website. Players log into their own character, join the same world, form a party, hunt the same monsters, fight the same bosses and trade through a shared economy. The world should not depend on the creator keeping their browser open.

The current game is a browser simulation, not a multiplayer client. `js/main.js` advances its world locally, `js/systems/actions.js` and `companions.js` resolve combat and AI locally, and `captureSaveData()` in `js/systems/player.js` bundles personal and world data into one local save. Static Pages hosting alone cannot coordinate those independent worlds.

## Save ownership

| Data | Proposed owner |
| --- | --- |
| Monsters, current health/positions, spawn deadlines, bosses, human/orc AI, AI equipment/economy, NPC/world state and auction listings | Shared world record on the server |
| Class, level, XP, allocated stats, skills/skill bar, equipment, inventory, consumables, currency, bank/stash, quests, National Points and cooldowns | Separate character record per player, also persisted on the server |
| Graphics/audio settings, controls and downloaded backup files | Each device |

Separate personal saves are the right model, but online characters should be server-owned too. Otherwise an older local backup could bring back an item after it was traded, spent or destroyed. Inventory transfers, upgrades, loot and gold changes need atomic server transactions and unique ownership IDs.

## Keeping the existing character

1. Export and retain the current solo backup.
2. Sign in and explicitly import its character into the private world once. Preserve the canonical equipment IDs, upgrade ranks, bank/stash, progression, skills and quests; recompute derived stats from the server's catalogue.
3. Give the imported character a server identity and record the migration so a repeat request cannot duplicate items or currency.
4. Continue online using the server character from any signed-in device. Keep the original solo save as an independent backup/branch. Do not automatically merge later offline and online progress.
5. If the owner wants their existing AI roster, auction state and boss deadlines, seed the world from the owner's save once. Joining friends import only their personal character, not a second copy of the world.

For this trusted private group, accepting an offline character import is reasonable. A public competitive server would need a different policy because a local save is editable.

## Engineering work

- Extract combat formulas, skills, loot, equipment, pathing/collision and AI decisions into simulation modules that do not depend on the DOM, rendered Three.js objects, or one global `P`. Rendering and sound stay in the client.
- Add accounts, invite-only world membership and reconnectable character sessions. Two tabs must not independently operate the same inventory.
- Send movement/skill/item-use intentions over WebSockets. The server checks requirements, ranges, cooldowns, hits and rewards; browsers render snapshots and interpolate/predict movement for responsiveness.
- Start with a measured simulation rate around 10–20 ticks/second and send nearby updates, not the entire world to every phone. Retain accurate scheduled combat/cast events. Measure CPU, bandwidth and latency with the full AI/monster population before fixing these rates.
- Persist economic/progression changes transactionally and checkpoint transient world state in bounded batches. Do not serialize the entire world into browser storage during combat. This is separate from the removed local autosave.
- When no one is connected, save and suspend active combat. Reconcile timestamped boss respawns, auction expiry and other explicit timers on return. Continuing every AI fight while the world is empty would need a separate simulation/cost decision.
- Define simultaneous loot/quest credit, party membership, AI recruitment ownership, disconnect behavior, map travel, and recovery after server restarts.

The existing solo PvP scaling follows one player's build. A shared orc cannot have a different HP value for each friend. Multiplayer therefore needs a shared world difficulty rule, such as a selected party level/gear bracket, while keeping the current 1.75× solo rule in solo mode. This should be chosen before porting faction combat.

## Hosting recommendation and cost

Keep the existing Pages frontend. Prototype a Worker for sessions/routing and one SQLite-backed Durable Object per private world. Its storage can initially hold both the world and per-player rows, keeping trades atomic without an extra database service. Durable Objects provide shared coordination, persistent storage and WebSockets suitable for a room-based design. This is an architectural recommendation, not proof that the present simulation fits its performance budget. [Cloudflare overview](https://developers.cloudflare.com/durable-objects/concepts/what-are-durable-objects/), [WebSocket guidance](https://developers.cloudflare.com/durable-objects/best-practices/websockets/).

SQLite-backed Durable Objects are available on the Free plan. Published free allowances include 100,000 metered requests/day and 13,000 GB-seconds/day; exceeding a free limit makes those operations fail. A game loop with scheduled callbacks cannot hibernate while active. Test actual traffic, storage writes and active-room duration before promising a free production service. No paid services have been enabled. [Pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/), [limits](https://developers.cloudflare.com/durable-objects/platform/limits/), [hibernation restrictions](https://developers.cloudflare.com/durable-objects/best-practices/websockets/).

## Delivery stages

1. Extract and test the simulation; safely import a character; synchronize two players and one monster on a test map.
2. Add persistent character/world storage, reconnect/restart recovery, authoritative loot/trading and party combat.
3. Port the remaining maps, bosses, auction house and AI economy; settle shared PvP difficulty.
4. Test 2–6 simultaneous clients, iPhone interruption/reconnect, duplicate commands, conflicting trades, restoration from backups, latency and hosting quotas before exposing the full shared world.

Success means two friends see one monster die, loot is granted once, a trade cannot duplicate an item, and both characters plus the world survive a restart. It is a substantial gameplay/server refactor rather than a hosting switch.
