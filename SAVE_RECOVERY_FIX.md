# Save reliability hotfix — v0.13.1

The item update enlarged each saved item by copying the full canonical definition, including every class's armor traits, into player and AI inventories. A reproduced endgame scenario with 84 adventurers and 100 items each produced a 5,362,384-byte JSON snapshot; saving returned false. The failure was only reported once through the combat log. The user's exact failure and remaining on-device data have not yet been confirmed.

Changes:

- Persist item ID, rank, quantity, instance UID, lock state, failure count, and auction state. The existing loader reconstructs current canonical definitions. Do not persist temporary companion buffs that the loader discards; long party blessings retain their existing serialization.
- Serialize and validate the whole snapshot before changing stored saves. Storage/serialization errors produce a persistent red export/recovery control. Successful saves display their time and reset the error state.
- Stop autosave until character initialization or restoration has completed. Failed loads retain existing saves, including unreadable source data.
- Preserve a pre-repair copy when possible, keep a 15-minute checkpoint, expose existing backups on the creation screen and in the guide, and display class, level, coins and date before restoration.
- Starting a new character when saved data exists requires choosing the explicit new-character action, which first preserves the previous adventure. Continue is also available when only a backup remains.
- Accept old JSON exports up to 16 MB instead of 2 MB; compact imported item data before storage. Preserve pre-import progress. Offer download of unreadable recovery data without clearing it.
- Keep the legacy local loader's repair behavior; retain stricter bounds for externally imported files. Website data and existing save keys are not cleared by the release updater.

Validation:

- 19/19 focused gameplay checks, including item upgrades, five-skill save migration, save failures, corruption handling, and AI save transfer.
- An additional 3/3 run exercised oversized legacy import, endgame cold reload, landscape touch recovery, and offline loading. Repeated checks are not additional unique coverage.
- Endgame fixture: level 70; 84 AI; 8,400 stored items; 987,654 coins; bank balance; national points; five party companions; +10 locked gear; potion/scroll quantities; loadout identity and auction pricing. The compact snapshot was 709,737 characters and all asserted state survived reload through the actual Continue button.
- A simulated quota failure left the current save byte-for-byte unchanged and live progress remained exportable. Restoring storage restored successful save status.
- All six release lifecycle checks passed, including waiting-worker activation, retained progress, offline reload, and closed/reopened Home Screen launch URLs.
- Landscape recovery was operated through touch controls and visually reviewed at 844 × 390.

Evidence: `test-results/save-diagnosis.json`, `test-results/save-recovery-v0131.json`, `test-results/save-recovery-touch-legacy-v0131.json`, `test-results/release-v0131.json`, `test-results/save-recovery-landscape.png`.

Recovery limits: saves remain local to the browser / installed app. This hotfix cannot recreate data already overwritten or cleared, or inspect the user's iPhone remotely. Remaining local backups and exported files must be checked on the device that held the character. No paid services or APK changes are involved.

Published to the existing production project at `https://zelveron-isometric-arpg.pages.dev/`, revision `be5df46c5b95f37b` (deployment `66abe0c1`). The production launcher displayed v0.13.1, activated the waiting release, and opened the recovery screen. No character was started or restored in the user's browser. The Codex in-app browser had no readable saves; this does not establish the state of the user's iPhone or another browser.
