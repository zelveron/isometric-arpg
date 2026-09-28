# Recommended next development milestones

These are design recommendations based on the current game. They are not implemented as part of the APK build.

## 1. Persistent adventurer guilds and personal goals

Current independent parties form around nearby eligible adventurers. Extend that into durable groups with a leader, role preferences, relationships and a shared destination. Give each adventurer a concrete long-term goal: acquire a named weapon, accumulate upgrade funds, finish a dungeon or raise their faction rank. Let their decisions follow that goal across sessions.

Make intentions legible through short contextual messages and an inspection history: who they are meeting, what they are saving for, why they retreat, and when they will return. Different experience and risk profiles should produce believable variation while using the same resources and cooldowns as the player. Distinct faction rivals should remember encounters and return with improved gear.

First deliverable: three named guilds, one persistent party per guild, saved goals and relationships, and a ten-minute simulation showing sensible progress and expenditure. This directly supports the game's central solo-MMO experience.

## 2. One excellent party dungeon

Build an 8–12 minute adventure with three authored encounters, a useful midway checkpoint and a named final reward. Teach one mechanic at a time: protect a healer, interrupt a ritual, separate dangerous enemies, then combine them in the boss fight. Tanks, healers, melee and ranged characters should each have useful jobs.

Companions must recognize the actual encounter state, communicate commitments and recover when a member fails. A successful run should depend on positioning and decisions as well as gear. Validate each class as the player's role, multiple legal party compositions, and a missing/heavily undergeared member. This is also a focused test bed for AI quality.

## 3. Builds that change how skills work

Add two or three meaningful, mutually exclusive augments to selected core skills. Examples: a warrior chooses protective control or risky burst; an assassin specializes in poison or positional attacks; a priest chooses shields or sustained healing. Pair named drops with these choices, such as a ring that changes a skill's behavior.

Keep trade-offs explicit and use the same effect definitions for the player, AI scoring and the comparison UI. Avoid making every higher-tier variant a universal replacement. [Last Epoch's skill specializations](https://lastepoch.com/skills/) are a useful design reference; a small number of clear choices is an appropriate starting scale here.

## 4. Give faction battles objectives

Extend Sundered March with capturable watchtowers, escorted supplies and limited battle rounds. AI groups should divide between attack, defense and reinforcement based on the state of the map. Preserve protected towns and enemy-faction exclusivity to the war map.

Award capped National Points for meaningful objective, healing and defensive participation. A visible battle result and a reason to regroup will make the existing two-faction space feel like a war rather than an endless stream of individual fights.

## 5. Events that change a region

Use short event chains: a caravan is ambushed, survivors request help, defeating the raiders reveals their captain, and success restores a service or changes local supply. Let independent AI parties participate and let failure produce a recoverable consequence.

Start with one event chain on an existing map. [ArenaNet's explanation of world events](https://www.guildwars2.com/en-gb/news/the-megaserver-system-world-bosses-and-events/) illustrates how events can affect access to content and resources. The proposed implementation should remain small and readable enough for solo play.

## 6. Combat feel and persistence

Add distinct weapon impact sounds, readable attack anticipation, enemy hit reactions, grounded footstep audio and restrained camera feedback. Keep dangerous attack signals visible through skill effects and maintain the phone's frame budget during large battles.

Add optional account-backed save synchronization with automatic snapshots and conflict handling. The existing manual JSON transfer is the starting point; a cloud save should never silently replace a newer adventure from another device. Choose hosting and any paid services only when that feature is approved.

Recommended order: establish the guild/goal model, use it in the first dungeon, then add skill augments and faction objectives. Measure whether runs and parties feel meaningfully different before expanding the number of maps.
