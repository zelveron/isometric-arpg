# Landscape, forge and AI corrections — v0.8.0

## Interaction and menus

- Landscape is the supported play layout; the installed-web-app manifest requests landscape.
- Potion and travel menus use native clicks, so completing a scroll does not select the first touched row. The apothecary list has its own scrolling region and deliberate quantity/purchase steps.
- Fixed a separate NPC routing bug: opening the forge or auction also reopened an empty NPC menu underneath. These services now open only their own window.
- Top controls have at least 44 × 44 CSS-pixel touch areas. Landscape margins account for notches, browser viewport changes and the bottom home indicator. On small landscape screens the secondary tools sit below the top row.
- Town menus share a quieter frame, readable text, larger rows, consistent close buttons and clear potion restoration/price labels. Locked travel destinations are visibly disabled. Auction controls and cards use the same style.

## Inventory

- Equip/unequip and slot-specific replacement actions are above the scrolling inspector, away from Safari's bottom UI. Inspecting does not change ownership; full bags still block unequipping.
- Comparison cards explicitly identify CURRENTLY EQUIPPED and SELECTED IN BAG, with each name, upgrade, rarity and stats. Character deltas include shared derived-stat rules and set/off-hand effects. Full item requirements remain available below.
- Equipped slots surround an armored body silhouette, with named head, shoulders, chest, waist, hand, foot and jewelry locations. Small displays can scroll this pane independently.
- Inventory quick sale pays 50% of its former per-item amount, rounded down. It still only sells unlocked Common/Rare gear. NPC merchant prices are unchanged.

## Destructive upgrades

| Target rank | Success chance |
|---|---:|
| +1 / +2 | 100% |
| +3 | 90% |
| +4 | 80% |
| +5 | 70% |
| +6 | 60% |
| +7 | 50% |
| +8 | 40% |
| +9 | 30% |
| +10 | 25% |

Each attempt consumes one Blessed Scroll and `25 + 35 × current rank` coins. Success still adds 8% of base item stats per rank. Failure **permanently destroys the item**, with no pity carryover. Locked/equipped items cannot be submitted directly; unequip/unlock first.

The forge displays the selected item's name, rarity, target rank, exact odds and destruction rule before starting. A 2.4-second colored rune/energy animation precedes the success or shatter reveal. Reduced-motion settings shorten the reveal. Closing skips the visual; it does not cancel or reroll. Gold, scrolls and ownership are saved before the animation, and repeated clicks cannot submit a second attempt while it runs.

AI follows the same destructive rules. It reserves potion money, prioritizes worthwhile purchases and only risks an equipped item when it owns an eligible spare that preserves at least 90% of its equipment score and the expected character gain is positive. A failure destroys the original and equips that owned spare; it does not create a replacement.

## AI and autobot

- Existing level-up allocation already granted five points each earned level. Its recent-history message showed only the most recent five-point spend, and old saves could retain missing allocations when they already had personality data.
- Restoration now reconciles actual base attributes with `5 × (level − 1)`, repairs missing points and prevents repeated repairs from granting duplicates. Invalid overspent budgets are rebuilt. Primary attributes cap at 255; remaining allocated points go to Health.
- Adventurer interaction includes **Inspect stats & equipment**: total spent/earned/unspent points, base/allocated/gear attributes, derived combat totals, every worn item with rank and rarity, bag count and scrolls. Combat equipment changes still wait until between fights.
- Manual movement takes precedence over the autobot. It clears the previous automatic target/path and moves the hunting anchor with the hero; releasing movement selects a reachable local enemy rather than returning to the original hunting spot.

## Verification

Automated checks cover an actual touch drag on potion rows, deliberate purchases, destructive failure and reload, repeated submission, locked/max-rank items, successful upgrades, quick-sale/vendor separation, manual-movement retargeting, all five AI classes reaching level 70, old-save repair without duplicate points, actual gear equipping, and destruction/replacement of an AI weapon.

Landscape UI checks cover 667 × 375, 844 × 390, and 932 × 430, plus simulated notch/home-indicator margins. These are Chrome touch-emulation checks, not physical-iPhone Safari tests. The existing service-worker installation/update/offline suite is also run for publication.

## Published build and results

Published to the existing Cloudflare Pages project as **v0.8.0**, revision **b6ec13b4bd440697**. Immutable deployment: https://9c54006f.zelveron-isometric-arpg.pages.dev/ . Browser verification confirmed both the running game and the permanent `/update` launcher show v0.8.0.

- All 94 distinct gameplay checks were verified. The initial full run passed 93; the reveal-wait check timed out because that harness disables animation frames. Changing only the assertion's polling to a timer produced a successful focused rerun (forge persistence plus offline boot, 2/2). The runtime build was unchanged. Raw reports are `test-results/gameplay-full.json` and `test-results/gameplay.json`.
- Landscape interaction checks: 4/4, including the three phone sizes, simulated safe-area margins, and explicit off-hand equipment replacement.
- Installed-release/update/offline checks: 6/6 against v0.8.0.
- Syntax/precache audit: 31 scripts; 39 hashed deployment assets.
- Public browser smoke test started a disposable character on the immutable deployment URL; the production save was not used.

Publication uses the existing [Cloudflare Pages Direct Upload workflow](https://developers.cloudflare.com/pages/get-started/direct-upload/). No plan change, new paid resource, or domain purchase was performed.
