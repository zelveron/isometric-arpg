# Isometric Action RPG — Unity Project Setup Guide

## Project Architecture Overview

```
Assets/
├── Scripts/
│   ├── Data/              # ScriptableObjects (MobData, ItemData, DropTable, SkillData)
│   ├── Player/            # PlayerController, SkillSystem, Projectile, SmoothCameraFollow
│   ├── Mobs/              # MobAI, MobSpawner, LootPickup
│   ├── Combat/            # CharacterStats, HealthBarUI, DamageTextManager
│   ├── Inventory/         # InventorySlot, InventoryManager
│   ├── Upgrade/           # UpgradeManager (Anvil System)
│   ├── VisualIntegration/ # VisualIntegrationManager, DynamicAnimatorBinder, VFXHook
│   └── Editor/            # AssetSwapperWindow
├── Scenes/
├── Prefabs/
└── ScriptableObjects/
    ├── MobData/
    ├── ItemData/
    ├── DropTables/
    └── SkillData/
```

---

## Phase 1: Core Prototyping Setup

### Step 1: Create the Player

1. **Create a Capsule** (GameObject > 3D Object > Capsule)
   - Name: `Player`
   - Position: (0, 1, 0)
   - Tag: `Player`
   - Add Components:
     - `Character Controller` (Radius: 0.4, Height: 2)
     - `PlayerController`
     - `SkillSystem`
     - `CharacterStats`
     - `VisualIntegrationManager`

2. **Create child Camera** under a separate GameObject:
   - Create empty `CameraRig` at (0, 10, -8)
   - Add `SmoothCameraFollow`, set Target = Player
   - Set rotation: X=45, Y=45, Z=0
   - Child: `Main Camera` at local (0, 0, 0)

### Step 2: Setup Mobile Joysticks

1. Install **Unity Input System** (Package Manager)
2. Add **UI > Canvas** (Screen Space - Overlay)
3. Add two **On-Screen Sticks** (or use Asset Store joystick):
   - **Left Stick**: Movement — bind to `PlayerController.OnMove`
   - **Right Stick**: Aim — bind to `SkillSystem.OnAim`
4. Or use `PlayerController.SetMoveInput(Vector2)` and `SkillSystem.SetAimInput(Vector2)` from custom UI

### Step 3: Create Skill Aim Line

1. On the Player, create a child `AimLine`
2. Add **LineRenderer** component:
   - Width: 0.1
   - Materials: assign `aimLineValidMat` and `aimLineInvalidMat`
3. Drag the AimLine GameObject into `SkillSystem.aimLineRenderer`

### Step 4: Create Cast Point

1. Create empty child `CastPoint` on Player
2. Position at (0, 1.2, 0.5) — roughly hand/weapon height
3. Assign to `SkillSystem.castPoint`

### Step 5: Setup Primitive Projectile (for Skills)

1. Create a **Sphere** (GameObject > 3D Object > Sphere)
   - Name: `FireballProjectile`
   - Scale: (0.3, 0.3, 0.3)
   - Add `Projectile` component
2. Save as Prefab in `Assets/Prefabs/`
3. Assign to SkillData assets

### Step 6: Create Damage Text Manager

1. Create empty `DamageTextManager` in scene
2. Add `DamageTextManager` component
3. (Optional) Create a TextMeshPro prefab and assign to `damageTextPrefab`
   - If left null, text is created dynamically

### Step 7: Setup Mob Spawner

1. Create empty `MobSpawner` at (10, 0, 0)
   - Add `MobSpawner` component
   - Set Spawn Zone Size: (10, 0, 10)
   - Max Mobs: 5
   - Respawn Delay: 5s
2. For Phase 1, leave `mobPrefab` empty (auto-creates Cube primitives)

### Step 8: Setup Inventory & Upgrade UI (Concept)

1. Create a Canvas for HUD/Inventory:
   - Health/Mana bars (linked to `CharacterStats.onHealthChanged`/`onManaChanged`)
   - EXP bar (linked to `CharacterStats.onEXPChanged`)
   - Level text
   - Skill cooldown indicators
   - 3 skill buttons calling `SkillSystem.SelectSkill(index)` and `SkillSystem.CastCurrentSkill()`

2. Create Inventory Panel (toggle visibility):
   - 28-slot grid (7×4)
   - 6 equipment slots (Weapon, Armor, Helmet, Gloves, Boots, Accessory)
   - Drag-and-drop system using `InventoryManager.SwapSlots()`

3. Create Anvil Panel:
   - Item slot + Scroll slot
   - "Upgrade" button calling `UpgradeManager.AttemptUpgrade()`
   - Success rate display

### Step 9: Create ScriptableObject Assets

Create these in `Assets/ScriptableObjects/`:

```
Right-click > Create > Data > Mob Data
Right-click > Create > Data > Item Data
Right-click > Create > Data > Drop Table
Right-click > Create > Data > Skill Data
```

**Example MobData (Slime):**
- Name: Slime, HP: 100, Damage: 10, Speed: 3
- Aggro Radius: 8, Patrol Radius: 5
- EXP: 50
- Assign a DropTable

**Example ItemData (Short Sword):**
- Name: Short Sword, Type: Weapon
- Base Damage: 15, Strength Bonus: 3
- Max Upgrade: +8, Upgrade Multiplier: 1.1

**Example DropTable:**
- Base Drop Chance: 0.3
- Entries: Short Sword (weight 0.1), Leather Armor (weight 0.1), BUS Scroll (weight 0.05)

**Example SkillData (Fireball):**
- Type: Projectile, Damage: 25, Cooldown: 3s
- Range: 10, Speed: 15
- Assign `FireballProjectile` prefab

---

## Phase 2: Automated Asset Swapping

### When You Import 3D Models (FBX):

1. Open the Asset Swapper: **Window > Isometric RPG > Asset Swapper**
2. Select your primitive placeholder (Player, Mob, etc.)
3. Assign the imported FBX model
4. (Optional) Assign animation clips or click "Auto-Detect from FBX"
5. Click **Swap Asset**

### What Happens Automatically:
- ✅ Primitive visual is replaced with imported model
- ✅ `CharacterController` / Colliders preserved
- ✅ All scripts (PlayerController, MobAI, etc.) remain attached
- ✅ `DynamicAnimatorBinder` binds Idle/Run/Attack/Skill/Die/Hit clips
- ✅ `VFXHook` resolves weapon/hand/head bone references
- ✅ Transform references maintained

### Batch Swap:
- Select multiple GameObjects in Hierarchy
- Click "Batch Swap All Selected" in the Asset Swapper window

---

## Key Systems Reference

| System | Entry Point | Key Methods |
|--------|------------|-------------|
| Movement | `PlayerController` | `SetMoveInput(Vector2)`, `OnMove(InputValue)` |
| Skills | `SkillSystem` | `SetAimInput(Vector2)`, `CastCurrentSkill()`, `SelectSkill(int)` |
| Combat | `CharacterStats` | `TakeDamage(float, GameObject)`, `AddEXP(int)` |
| Mobs | `MobSpawner` / `MobAI` | `SpawnMob()`, `OnMobDied(MobAI)` |
| Loot | `DropTable` | `CalculateDrops()` — returns `List<(ItemData, int)>` |
| Inventory | `InventoryManager` | `AddItem()`, `EquipItem()`, `UnequipItem()` |
| Upgrade | `UpgradeManager` | `AttemptUpgrade(InventorySlot, InventorySlot)` |
| Visual Swap | `VisualIntegrationManager` | `SwapToImportedModel(GameObject)` |
| Anim Binding | `DynamicAnimatorBinder` | `BindAnimations()` |
| VFX | `VFXHook` | `PlayWeaponTrail()`, `PlayHitImpact()`, `PlayDeathEffect()` |

---

## Upgrade Success Rate Table (Anvil)

| Level | Base Rate | With BUS (+10%) |
|-------|-----------|-----------------|
| +0 → +1 | 100% | 100% |
| +1 → +2 | 95% | 100% |
| +2 → +3 | 85% | 95% |
| +3 → +4 | 70% | 80% |
| +4 → +5 | 55% | 65% |
| +5 → +6 | 35% | 45% |
| +6 → +7 | 20% | 30% |
| +7 → +8 | 8% | 18% |

- **+4 and above**: failure may **destroy** (50% chance) or **downgrade** (50% chance)
- **Below +4**: failure only downgrades

---

## Input System Bindings

| Action | Binding | Receiver |
|--------|---------|----------|
| Move | Left Joystick (Vector2) | `PlayerController.OnMove` |
| Aim | Right Joystick (Vector2) | `SkillSystem.OnAim` |
| Skill 1/2/3 | UI Buttons | `SkillSystem.SelectSkill(0/1/2)` + `CastCurrentSkill()` |
| Attack | (Auto via Skill 1) | ─ |
