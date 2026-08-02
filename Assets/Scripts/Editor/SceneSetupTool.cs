using UnityEngine;
using UnityEditor;
using UnityEngine.SceneManagement;
using UnityEditor.SceneManagement;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using TMPro;

/// <summary>
/// One-click scene setup for the Isometric Action RPG.
/// Window > Isometric RPG > Setup Full Game Scene
/// </summary>
public class SceneSetupTool : EditorWindow
{
    [MenuItem("Window/Isometric RPG/Setup Full Game Scene")]
    public static void ShowWindow()
    {
        if (EditorUtility.DisplayDialog("Setup Full Game Scene",
            "This will create all GameObjects, ScriptableObjects, and UI for the Isometric Action RPG.\n\n" +
            "WARNING: This replaces the current scene. Save your work first!\n\n" +
            "Continue?",
            "Yes, Setup Everything", "Cancel"))
        {
            SetupEverything();
        }
    }

    [MenuItem("Window/Isometric RPG/Setup Quick (Scene Only)")]
    public static void SetupQuickScene()
    {
        SetupScene();
    }

    private static void SetupEverything()
    {
        // Ensure folders exist
        EnsureFolder("Assets/ScriptableObjects");
        EnsureFolder("Assets/ScriptableObjects/Mobs");
        EnsureFolder("Assets/ScriptableObjects/Items");
        EnsureFolder("Assets/ScriptableObjects/DropTables");
        EnsureFolder("Assets/ScriptableObjects/Skills");
        EnsureFolder("Assets/Prefabs");
        EnsureFolder("Assets/Scenes");
        EnsureFolder("Assets/Settings");

        // Create URP Asset first
        CreateURPAsset();

        // Create ScriptableObjects
        AssetDatabase.Refresh();
        var mobData = CreateMobAssets();
        var itemData = CreateItemAssets();
        var dropTable = CreateDropTableAssets(itemData);
        var skillData = CreateSkillAssets();
        var projectilePrefab = CreateProjectilePrefab();

        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();

        // Setup scene
        SetupScene(mobData, dropTable, skillData, projectilePrefab);
    }

    #region URP

    private static void CreateURPAsset()
    {
        string path = "Assets/Settings/UniversalRP.asset";
        if (System.IO.File.Exists(path)) return;

        var urpAsset = ScriptableObject.CreateInstance<UniversalRenderPipelineAsset>();
        urpAsset.supportsCameraDepthTexture = true;
        urpAsset.shadowDistance = 50f;
        urpAsset.shadowCascadeCount = 2;

        AssetDatabase.CreateAsset(urpAsset, path);
        EditorUtility.SetDirty(urpAsset);
        AssetDatabase.SaveAssets();

        // Assign in Graphics settings
        var graphicsSettingsPath = "ProjectSettings/GraphicsSettings.asset";
        // Use reflection or SerializedObject to set the pipeline
        Debug.Log("URP Asset created at: " + path + " - Please assign in Edit > Project Settings > Graphics > Scriptable Render Pipeline Settings");
    }

    #endregion

    #region ScriptableObject Creation

    private static MobData[] CreateMobAssets()
    {
        MobData[] mobs = new MobData[3];

        // Slime
        mobs[0] = CreateAsset<MobData>("Assets/ScriptableObjects/Mobs/Slime.asset");
        mobs[0].mobName = "Slime";
        mobs[0].maxHP = 60f;
        mobs[0].attackDamage = 8f;
        mobs[0].attackSpeed = 1.2f;
        mobs[0].moveSpeed = 2.5f;
        mobs[0].attackRange = 1.8f;
        mobs[0].aggroRadius = 8f;
        mobs[0].patrolRadius = 5f;
        mobs[0].patrolWaitTime = 2f;
        mobs[0].loseAggroDistance = 14f;
        mobs[0].expYield = 30;

        // Wolf
        mobs[1] = CreateAsset<MobData>("Assets/ScriptableObjects/Mobs/Wolf.asset");
        mobs[1].mobName = "Wolf";
        mobs[1].maxHP = 90f;
        mobs[1].attackDamage = 14f;
        mobs[1].attackSpeed = 1.5f;
        mobs[1].moveSpeed = 4.5f;
        mobs[1].attackRange = 2f;
        mobs[1].aggroRadius = 10f;
        mobs[1].patrolRadius = 7f;
        mobs[1].patrolWaitTime = 1.5f;
        mobs[1].loseAggroDistance = 18f;
        mobs[1].expYield = 55;

        // Goblin
        mobs[2] = CreateAsset<MobData>("Assets/ScriptableObjects/Mobs/Goblin.asset");
        mobs[2].mobName = "Goblin";
        mobs[2].maxHP = 120f;
        mobs[2].attackDamage = 20f;
        mobs[2].attackSpeed = 1f;
        mobs[2].moveSpeed = 3.2f;
        mobs[2].attackRange = 2.2f;
        mobs[2].aggroRadius = 9f;
        mobs[2].patrolRadius = 6f;
        mobs[2].patrolWaitTime = 3f;
        mobs[2].loseAggroDistance = 16f;
        mobs[2].expYield = 80;

        return mobs;
    }

    private static ItemData[] CreateItemAssets()
    {
        ItemData[] items = new ItemData[8];

        items[0] = CreateAsset<ItemData>("Assets/ScriptableObjects/Items/ShortSword.asset");
        items[0].itemName = "Short Sword"; items[0].itemID = 0; items[0].itemType = ItemType.Weapon;
        items[0].baseDamage = 8f; items[0].strengthBonus = 3f;
        items[0].maxUpgradeLevel = 8; items[0].upgradeMultiplier = 1.1f; items[0].isEquippable = true;

        items[1] = CreateAsset<ItemData>("Assets/ScriptableObjects/Items/LeatherArmor.asset");
        items[1].itemName = "Leather Armor"; items[1].itemID = 1; items[1].itemType = ItemType.Armor;
        items[1].baseDefense = 5f; items[1].healthBonus = 15f;
        items[1].maxUpgradeLevel = 8; items[1].upgradeMultiplier = 1.1f; items[1].isEquippable = true;

        items[2] = CreateAsset<ItemData>("Assets/ScriptableObjects/Items/IronHelm.asset");
        items[2].itemName = "Iron Helm"; items[2].itemID = 2; items[2].itemType = ItemType.Helmet;
        items[2].baseDefense = 3f; items[2].healthBonus = 8f;
        items[2].maxUpgradeLevel = 8; items[2].upgradeMultiplier = 1.1f; items[2].isEquippable = true;

        items[3] = CreateAsset<ItemData>("Assets/ScriptableObjects/Items/BattleGloves.asset");
        items[3].itemName = "Battle Gloves"; items[3].itemID = 3; items[3].itemType = ItemType.Gloves;
        items[3].baseDamage = 4f; items[3].dexterityBonus = 2f;
        items[3].maxUpgradeLevel = 8; items[3].upgradeMultiplier = 1.1f; items[3].isEquippable = true;

        items[4] = CreateAsset<ItemData>("Assets/ScriptableObjects/Items/LeatherBoots.asset");
        items[4].itemName = "Leather Boots"; items[4].itemID = 4; items[4].itemType = ItemType.Boots;
        items[4].dexterityBonus = 3f;
        items[4].maxUpgradeLevel = 8; items[4].upgradeMultiplier = 1.1f; items[4].isEquippable = true;

        items[5] = CreateAsset<ItemData>("Assets/ScriptableObjects/Items/RubyRing.asset");
        items[5].itemName = "Ruby Ring"; items[5].itemID = 5; items[5].itemType = ItemType.Accessory;
        items[5].intelligenceBonus = 5f; items[5].manaBonus = 20f;
        items[5].maxUpgradeLevel = 5; items[5].upgradeMultiplier = 1.1f; items[5].isEquippable = true;

        items[6] = CreateAsset<ItemData>("Assets/ScriptableObjects/Items/BlessedUpgradeScroll.asset");
        items[6].itemName = "Blessed Upgrade Scroll"; items[6].itemID = 6; items[6].itemType = ItemType.Scroll;
        items[6].scrollSuccessBonus = 0.1f; items[6].isEquippable = false;

        items[7] = CreateAsset<ItemData>("Assets/ScriptableObjects/Items/HealthPotion.asset");
        items[7].itemName = "Health Potion"; items[7].itemID = 7; items[7].itemType = ItemType.Consumable;
        items[7].isEquippable = false;

        return items;
    }

    private static DropTable CreateDropTableAssets(ItemData[] items)
    {
        var dt = CreateAsset<DropTable>("Assets/ScriptableObjects/DropTables/CommonDrops.asset");
        dt.baseDropChance = 0.35f;
        dt.maxDropTypes = 2;
        dt.entries = new System.Collections.Generic.List<DropEntry>
        {
            new DropEntry { item = items[0], weight = 0.08f, minQuantity = 1, maxQuantity = 1 },
            new DropEntry { item = items[1], weight = 0.06f, minQuantity = 1, maxQuantity = 1 },
            new DropEntry { item = items[2], weight = 0.04f, minQuantity = 1, maxQuantity = 1 },
            new DropEntry { item = items[3], weight = 0.04f, minQuantity = 1, maxQuantity = 1 },
            new DropEntry { item = items[4], weight = 0.04f, minQuantity = 1, maxQuantity = 1 },
            new DropEntry { item = items[5], weight = 0.02f, minQuantity = 1, maxQuantity = 1 },
            new DropEntry { item = items[6], weight = 0.05f, minQuantity = 1, maxQuantity = 1 },
            new DropEntry { item = items[7], weight = 0.10f, minQuantity = 1, maxQuantity = 2 },
        };
        return dt;
    }

    private static SkillData[] CreateSkillAssets()
    {
        SkillData[] skills = new SkillData[3];

        skills[0] = CreateAsset<SkillData>("Assets/ScriptableObjects/Skills/Fireball.asset");
        skills[0].skillName = "Fireball"; skills[0].skillType = SkillType.Projectile;
        skills[0].damage = 30f; skills[0].cooldown = 2f; skills[0].manaCost = 12f;
        skills[0].range = 14f; skills[0].projectileSpeed = 16f;

        skills[1] = CreateAsset<SkillData>("Assets/ScriptableObjects/Skills/FrostNova.asset");
        skills[1].skillName = "Frost Nova"; skills[1].skillType = SkillType.AOE;
        skills[1].damage = 40f; skills[1].cooldown = 5f; skills[1].manaCost = 25f;
        skills[1].range = 6f; skills[1].aoeRadius = 5f;

        skills[2] = CreateAsset<SkillData>("Assets/ScriptableObjects/Skills/Dash.asset");
        skills[2].skillName = "Dash"; skills[2].skillType = SkillType.Dash;
        skills[2].damage = 15f; skills[2].cooldown = 3.5f; skills[2].manaCost = 10f;
        skills[2].range = 8f;

        return skills;
    }

    private static GameObject CreateProjectilePrefab()
    {
        string path = "Assets/Prefabs/FireballProjectile.prefab";
        if (System.IO.File.Exists(path))
            return AssetDatabase.LoadAssetAtPath<GameObject>(path);

        GameObject proj = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        proj.name = "FireballProjectile";
        proj.transform.localScale = new Vector3(0.3f, 0.3f, 0.3f);

        // Add Projectile component
        proj.AddComponent<Projectile>();

        // Red material
        var renderer = proj.GetComponent<Renderer>();
        var mat = new Material(Shader.Find("Universal Render Pipeline/Lit"));
        mat.color = new Color(1f, 0.3f, 0.1f);
        renderer.sharedMaterial = mat;

        // Save as prefab
        GameObject prefab = PrefabUtility.SaveAsPrefabAsset(proj, path);
        Object.DestroyImmediate(proj);
        return prefab;
    }

    #endregion

    #region Scene Setup

    private static void SetupScene(MobData[] mobData = null, DropTable dropTable = null,
        SkillData[] skillData = null, GameObject projectilePrefab = null)
    {
        // Create new scene
        Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

        // --- Lighting ---
        var lightGo = new GameObject("Directional Light");
        var light = lightGo.AddComponent<Light>();
        light.type = LightType.Directional;
        light.intensity = 1.5f;
        light.color = new Color(1f, 0.95f, 0.85f);
        light.shadows = LightShadows.Soft;
        light.shadowStrength = 0.6f;
        lightGo.transform.rotation = Quaternion.Euler(50f, 30f, 0f);

        // --- Ground ---
        var ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
        ground.name = "Ground";
        ground.transform.localScale = new Vector3(8f, 1f, 8f);
        ground.transform.position = Vector3.zero;
        var groundMat = new Material(Shader.Find("Universal Render Pipeline/Lit"));
        groundMat.color = new Color(0.3f, 0.5f, 0.25f);
        ground.GetComponent<Renderer>().sharedMaterial = groundMat;

        // --- Player ---
        var playerGo = GameObject.CreatePrimitive(PrimitiveType.Capsule);
        playerGo.name = "Player";
        playerGo.tag = "Player";
        playerGo.transform.position = new Vector3(0f, 1f, 0f);
        playerGo.transform.localScale = new Vector3(0.8f, 1f, 0.8f);

        // Remove capsule collider, add CharacterController
        Object.DestroyImmediate(playerGo.GetComponent<CapsuleCollider>());
        var cc = playerGo.AddComponent<CharacterController>();
        cc.height = 2f;
        cc.radius = 0.4f;
        cc.center = new Vector3(0f, 1f, 0f);

        // Player color
        var playerMat = new Material(Shader.Find("Universal Render Pipeline/Lit"));
        playerMat.color = new Color(0.2f, 0.5f, 1f);
        playerGo.GetComponent<Renderer>().sharedMaterial = playerMat;

        // Add components
        playerGo.AddComponent<PlayerController>();
        var stats = playerGo.AddComponent<CharacterStats>();
        var skillSys = playerGo.AddComponent<SkillSystem>();
        playerGo.AddComponent<VisualIntegrationManager>();

        // Configure stats
        stats.maxHP = 200f;
        stats.currentHP = 200f;
        stats.maxMana = 80f;
        stats.currentMana = 80f;
        stats.strength = 10;
        stats.dexterity = 10;
        stats.intelligence = 10;
        stats.level = 1;

        // Skill system - assign skills via SerializedObject
        if (skillData != null && skillData.Length >= 3)
        {
            var skillSo = new SerializedObject(skillSys);
            var skillsProp = skillSo.FindProperty("equippedSkills");
            if (skillsProp != null)
            {
                skillsProp.arraySize = 3;
                for (int i = 0; i < 3; i++)
                {
                    skillsProp.GetArrayElementAtIndex(i).objectReferenceValue = skillData[i];
                }
                skillSo.ApplyModifiedProperties();
            }

            // Assign projectile prefab to fireball skill
            if (projectilePrefab != null && skillData[0] != null)
            {
                var sdSo = new SerializedObject(skillData[0]);
                sdSo.FindProperty("projectilePrefab").objectReferenceValue = projectilePrefab;
                sdSo.ApplyModifiedProperties();
                EditorUtility.SetDirty(skillData[0]);
            }
        }

        // Cast point (child)
        var castPoint = new GameObject("CastPoint");
        castPoint.transform.SetParent(playerGo.transform);
        castPoint.transform.localPosition = new Vector3(0f, 1.2f, 0.5f);

        // Aim Line (child)
        var aimLine = new GameObject("AimLine");
        aimLine.transform.SetParent(playerGo.transform);
        var lr = aimLine.AddComponent<LineRenderer>();
        lr.startWidth = 0.08f;
        lr.endWidth = 0.04f;
        lr.material = new Material(Shader.Find("Universal Render Pipeline/Unlit"));
        lr.material.color = new Color(1f, 0.3f, 0.3f, 0.6f);
        lr.positionCount = 0;

        var aimLineValidMat = new Material(Shader.Find("Universal Render Pipeline/Unlit"));
        aimLineValidMat.color = new Color(0.3f, 1f, 0.3f, 0.7f);
        var aimLineInvalidMat = new Material(Shader.Find("Universal Render Pipeline/Unlit"));
        aimLineInvalidMat.color = new Color(1f, 0.2f, 0.2f, 0.7f);

        var skillSysSo2 = new SerializedObject(skillSys);
        skillSysSo2.FindProperty("aimLineRenderer").objectReferenceValue = lr;
        skillSysSo2.FindProperty("castPoint").objectReferenceValue = castPoint.transform;
        skillSysSo2.FindProperty("aimLineValidMat").objectReferenceValue = aimLineValidMat;
        skillSysSo2.FindProperty("aimLineInvalidMat").objectReferenceValue = aimLineInvalidMat;
        skillSysSo2.ApplyModifiedProperties();

        // --- Camera Rig ---
        var cameraRig = new GameObject("CameraRig");
        cameraRig.transform.position = new Vector3(0f, 18f, -12f);
        cameraRig.transform.rotation = Quaternion.Euler(45f, 45f, 0f);
        var camFollow = cameraRig.AddComponent<SmoothCameraFollow>();

        var mainCamGo = new GameObject("Main Camera");
        mainCamGo.transform.SetParent(cameraRig.transform);
        mainCamGo.transform.localPosition = Vector3.zero;
        mainCamGo.transform.localRotation = Quaternion.identity;
        var cam = mainCamGo.AddComponent<Camera>();
        cam.fieldOfView = 50f;
        cam.nearClipPlane = 0.3f;
        cam.farClipPlane = 100f;
        mainCamGo.tag = "MainCamera";

        var camSo = new SerializedObject(camFollow);
        camSo.FindProperty("target").objectReferenceValue = playerGo.transform;
        camSo.ApplyModifiedProperties();

        // --- Mob Spawners ---
        if (mobData != null && dropTable != null)
        {
            CreateSpawner("MobSpawner_Slimes", new Vector3(12f, 0f, 8f), mobData[0], dropTable);
            CreateSpawner("MobSpawner_Wolves", new Vector3(-10f, 0f, -6f), mobData[1], dropTable);
            CreateSpawner("MobSpawner_Goblins", new Vector3(5f, 0f, -14f), mobData[2], dropTable);
        }
        else
        {
            // Create spawners without data (assign later)
            CreateSpawner("MobSpawner_Slimes", new Vector3(12f, 0f, 8f), null, null);
        }

        // --- Managers ---
        var dmgTextGo = new GameObject("DamageTextManager");
        dmgTextGo.AddComponent<DamageTextManager>();

        var invGo = new GameObject("InventoryManager");
        invGo.AddComponent<InventoryManager>();

        var upgradeGo = new GameObject("UpgradeManager");
        upgradeGo.AddComponent<UpgradeManager>();

        // --- UI Canvas ---
        CreateGameUI();

        // --- Decorative trees ---
        CreateDecorations();

        // Save scene
        string scenePath = "Assets/Scenes/Main.unity";
        EditorSceneManager.SaveScene(scene, scenePath);
        Debug.Log("Scene saved to: " + scenePath);

        Selection.activeGameObject = playerGo;
        EditorUtility.DisplayDialog("Scene Setup Complete!",
            "The game scene is ready!\n\n" +
            "• Player with all components\n• 3 Mob spawn zones (Slime/Wolf/Goblin)\n" +
            "• Camera rig\n• UI (HUD, Joysticks, Skills)\n" +
            "• All managers\n\n" +
            "Press Play to test!\n\n" +
            "Controls: WASD=Move | Mouse=Aim | Click=Fire | 1/2/3=Skills | I=Inventory",
            "OK");
    }

    private static void CreateSpawner(string name, Vector3 pos, MobData mobData, DropTable dropTable)
    {
        var go = new GameObject(name);
        go.transform.position = pos;
        var spawner = go.AddComponent<MobSpawner>();

        if (mobData != null)
        {
            // Set mob data on spawner if it has a serialized field
            // Note: MobSpawner has [SerializeField] private MobData mobData
            var so = new SerializedObject(spawner);
            so.FindProperty("mobData").objectReferenceValue = mobData;
            so.ApplyModifiedProperties();

            // Assign drop table to mob data
            if (dropTable != null)
            {
                var mdSo = new SerializedObject(mobData);
                mdSo.FindProperty("lootTable").objectReferenceValue = dropTable;
                mdSo.ApplyModifiedProperties();
                EditorUtility.SetDirty(mobData);
            }
        }
    }

    private static void CreateGameUI()
    {
        // Canvas
        var canvasGo = new GameObject("GameCanvas");
        var canvas = canvasGo.AddComponent<Canvas>();
        canvas.renderMode = RenderMode.ScreenSpaceOverlay;
        canvasGo.AddComponent<UnityEngine.UI.CanvasScaler>();
        canvasGo.AddComponent<UnityEngine.UI.GraphicRaycaster>();

        // --- HUD Panel (Top-Left) ---
        var hud = CreateUIElement("HUD", canvasGo.transform);
        var hudRect = hud.AddComponent<RectTransform>();
        hudRect.anchorMin = new Vector2(0, 1); hudRect.anchorMax = new Vector2(0, 1);
        hudRect.pivot = new Vector2(0, 1);
        hudRect.anchoredPosition = new Vector2(15, -15);
        hudRect.sizeDelta = new Vector2(220, 140);

        // HP Bar
        var hpBg = CreateUIElement("HP_BG", hud.transform, new Vector2(0, 0), new Vector2(200, 20));
        var hpBgImg = hpBg.AddComponent<UnityEngine.UI.Image>();
        hpBgImg.color = new Color(0.2f, 0.2f, 0.2f);
        var hpFill = CreateUIElement("HP_Fill", hpBg.transform, new Vector2(0, 0), new Vector2(200, 20));
        var hpFillImg = hpFill.AddComponent<UnityEngine.UI.Image>();
        hpFillImg.color = Color.red;
        hpFill.GetComponent<RectTransform>().pivot = new Vector2(0, 0.5f);

        // MP Bar
        var mpBg = CreateUIElement("MP_BG", hud.transform, new Vector2(0, -25), new Vector2(200, 14));
        var mpBgImg = mpBg.AddComponent<UnityEngine.UI.Image>();
        mpBgImg.color = new Color(0.2f, 0.2f, 0.2f);
        var mpFill = CreateUIElement("MP_Fill", mpBg.transform, new Vector2(0, 0), new Vector2(200, 14));
        var mpFillImg = mpFill.AddComponent<UnityEngine.UI.Image>();
        mpFillImg.color = Color.blue;
        mpFill.GetComponent<RectTransform>().pivot = new Vector2(0, 0.5f);

        // EXP Bar
        var expBg = CreateUIElement("EXP_BG", hud.transform, new Vector2(0, -44), new Vector2(200, 10));
        var expBgImg = expBg.AddComponent<UnityEngine.UI.Image>();
        expBgImg.color = new Color(0.2f, 0.2f, 0.2f);
        var expFill = CreateUIElement("EXP_Fill", expBg.transform, new Vector2(0, 0), new Vector2(200, 10));
        var expFillImg = expFill.AddComponent<UnityEngine.UI.Image>();
        expFillImg.color = new Color(1f, 0.7f, 0.1f);
        expFill.GetComponent<RectTransform>().pivot = new Vector2(0, 0.5f);

        // Labels
        CreateLabel("HP_Label", hud.transform, "HP", new Vector2(205, -1));
        CreateLabel("MP_Label", hud.transform, "MP", new Vector2(205, -26));
        CreateLabel("LV_Label", hud.transform, "Lv.1", new Vector2(0, -58));
        CreateLabel("EXP_Label", hud.transform, "EXP: 0/100", new Vector2(50, -58));

        // --- Skill Buttons (Bottom-Center) ---
        var skillBar = CreateUIElement("SkillBar", canvasGo.transform);
        var skillBarRect = skillBar.GetComponent<RectTransform>();
        skillBarRect.anchorMin = new Vector2(0.5f, 0); skillBarRect.anchorMax = new Vector2(0.5f, 0);
        skillBarRect.pivot = new Vector2(0.5f, 0);
        skillBarRect.anchoredPosition = new Vector2(0, 15);
        skillBarRect.sizeDelta = new Vector2(220, 70);

        for (int i = 0; i < 3; i++)
        {
            string[] names = { "Fireball", "FrostNova", "Dash" };
            var btnGo = CreateUIElement("SkillBtn_" + i, skillBar.transform,
                new Vector2((i - 1) * 75, 0), new Vector2(65, 65));
            var btnImg = btnGo.AddComponent<UnityEngine.UI.Image>();
            btnImg.color = new Color(0.1f, 0.1f, 0.15f, 0.85f);
            var btn = btnGo.AddComponent<UnityEngine.UI.Button>();
            CreateLabel("SkillText_" + i, btnGo.transform, "🔥\n" + names[i], Vector2.zero, 11);
        }

        // --- Mobile Joysticks (Bottom Corners) ---
        CreateJoystickUI("MoveJoystick", canvasGo.transform, new Vector2(0.15f, 0.15f));
        CreateJoystickUI("AimJoystick", canvasGo.transform, new Vector2(0.85f, 0.15f));

        Debug.Log("Game UI created.");
    }

    private static void CreateJoystickUI(string name, Transform parent, Vector2 anchor)
    {
        var baseGO = CreateUIElement(name + "_Base", parent);
        var baseRect = baseGO.GetComponent<RectTransform>();
        baseRect.anchorMin = anchor; baseRect.anchorMax = anchor;
        baseRect.sizeDelta = new Vector2(140, 140);
        var baseImg = baseGO.AddComponent<UnityEngine.UI.Image>();
        baseImg.color = new Color(1f, 1f, 1f, 0.08f);

        var thumbGO = CreateUIElement(name + "_Thumb", baseGO.transform);
        var thumbRect = thumbGO.GetComponent<RectTransform>();
        thumbRect.sizeDelta = new Vector2(65, 65);
        var thumbImg = thumbGO.AddComponent<UnityEngine.UI.Image>();
        thumbImg.color = new Color(1f, 1f, 1f, 0.25f);
    }

    private static GameObject CreateUIElement(string name, Transform parent, Vector2 pos = default, Vector2 size = default)
    {
        var go = new GameObject(name);
        go.transform.SetParent(parent);
        var rt = go.AddComponent<RectTransform>();
        rt.anchoredPosition = pos;
        if (size != default) rt.sizeDelta = size;
        rt.localScale = Vector3.one;
        return go;
    }

    private static void CreateLabel(string name, Transform parent, string text, Vector2 pos, int fontSize = 12)
    {
        var go = CreateUIElement(name, parent, pos, new Vector2(160, 20));
        var tmp = go.AddComponent<TextMeshProUGUI>();
        tmp.text = text;
        tmp.fontSize = fontSize;
        tmp.color = Color.white;
        tmp.alignment = TextAlignmentOptions.Left;
    }

    private static void CreateDecorations()
    {
        // Add some trees/rocks for visual interest
        for (int i = 0; i < 20; i++)
        {
            Vector3 pos = new Vector3(
                Random.Range(-35f, 35f), 0f, Random.Range(-35f, 35f));
            if (Vector3.Distance(pos, Vector3.zero) < 5f) continue; // Don't block spawn

            if (Random.value < 0.6f)
            {
                // Tree (cylinder + cone)
                var trunk = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                trunk.name = "TreeTrunk";
                trunk.transform.position = pos + Vector3.up * 0.75f;
                trunk.transform.localScale = new Vector3(0.3f, 1.5f, 0.3f);
                trunk.GetComponent<Renderer>().sharedMaterial =
                    new Material(Shader.Find("Universal Render Pipeline/Lit"))
                    { color = new Color(0.4f, 0.25f, 0.1f) };

                var leaves = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                leaves.name = "TreeLeaves";
                leaves.transform.position = pos + Vector3.up * 2.2f;
                leaves.transform.localScale = new Vector3(1.2f, 1.5f, 1.2f);
                leaves.GetComponent<Renderer>().sharedMaterial =
                    new Material(Shader.Find("Universal Render Pipeline/Lit"))
                    { color = new Color(0.1f, Random.Range(0.4f, 0.7f), 0.1f) };
            }
            else
            {
                var rock = GameObject.CreatePrimitive(PrimitiveType.Cube);
                rock.name = "Rock";
                rock.transform.position = pos + Vector3.up * 0.2f;
                rock.transform.localScale = new Vector3(
                    Random.Range(0.5f, 1.5f), Random.Range(0.2f, 0.6f), Random.Range(0.5f, 1.5f));
                rock.transform.rotation = Random.rotation;
                rock.GetComponent<Renderer>().sharedMaterial =
                    new Material(Shader.Find("Universal Render Pipeline/Lit"))
                    { color = new Color(0.5f, 0.5f, 0.5f) };
            }
        }
    }

    #endregion

    #region Helpers

    private static T CreateAsset<T>(string path) where T : ScriptableObject
    {
        var existing = AssetDatabase.LoadAssetAtPath<T>(path);
        if (existing != null) return existing;
        var asset = ScriptableObject.CreateInstance<T>();
        AssetDatabase.CreateAsset(asset, path);
        EditorUtility.SetDirty(asset);
        return asset;
    }

    private static void EnsureFolder(string path)
    {
        string fullPath = System.IO.Path.Combine(Application.dataPath, path.Replace("Assets/", ""));
        if (!System.IO.Directory.Exists(fullPath))
            System.IO.Directory.CreateDirectory(fullPath);
    }

    #endregion
}
