# Manual saving — v0.13.2

Removed automatic saving at the user's request to eliminate its interruptions during gameplay.

- No five-second timer and no serialization from the game loop.
- No saves on tab hiding, app switching, page closing, travel, death, quest rewards, upgrades or character initialization.
- Gameplay changes only set an in-memory dirty flag. The Save button and the explicit Save & restart update action write progress.
- Backup export/import, existing recovery copies and protection before deliberately starting a new character remain available. Checkpoint copies can only be written as part of a manual save.
- New characters, the guide and backup screen state that autosave is off. Progress since the last manual save stays in memory until the player presses Save.

Validation includes instrumented gameplay/lifecycle tests for zero save captures and zero storage writes, a real Save-button round trip through reload, existing recovery/upgrade persistence checks with explicit saves, and the six offline update/restart checks.
