using UnityEngine;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine.SceneManagement;

/// <summary>
/// Minimal guaranteed-to-work scene setup.
/// Run via: Window > Isometric RPG > Quick Setup (No Assets)
/// </summary>
public class QuickSceneSetup
{
    [MenuItem("Window/Isometric RPG/Quick Setup (No Assets Needed)")]
    public static void SetupQuick()
    {
        // Create fresh scene
        Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

        // --- Ground ---
        var ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
        ground.name = "Ground";
        ground.transform.localScale = new Vector3(10, 1, 10);
        ground.transform.position = Vector3.zero;
        ground.GetComponent<Renderer>().sharedMaterial = CreateMaterial(new Color(0.35f, 0.55f, 0.25f));

        // --- Directional Light ---
        var lightGo = new GameObject("Directional Light");
        var lightComp = lightGo.AddComponent<Light>();
        lightComp.type = LightType.Directional;
        lightComp.intensity = 1.5f;
        lightComp.shadows = LightShadows.Soft;
        lightGo.transform.rotation = Quaternion.Euler(50, 30, 0);

        // --- Player ---
        var player = GameObject.CreatePrimitive(PrimitiveType.Capsule);
        player.name = "Player";
        player.tag = "Player";
        player.transform.position = new Vector3(0, 1, 0);
        Object.DestroyImmediate(player.GetComponent<CapsuleCollider>());
        var cc = player.AddComponent<CharacterController>();
        cc.height = 2f;
        cc.radius = 0.4f;
        cc.center = new Vector3(0, 1, 0);
        var playerMat = CreateMaterial(new Color(0.2f, 0.5f, 1f));
        player.GetComponent<Renderer>().sharedMaterial = playerMat;

        // Add player components
        player.AddComponent<PlayerController>();
        var stats = player.AddComponent<CharacterStats>();
        var skillSys = player.AddComponent<SkillSystem>();
        player.AddComponent<VisualIntegrationManager>();

        // Configure stats
        stats.maxHP = 200f; stats.currentHP = 200f;
        stats.maxMana = 80f; stats.currentMana = 80f;
        stats.strength = 10; stats.dexterity = 10; stats.intelligence = 10;
        stats.level = 1;

        // Cast point child
        var castPoint = new GameObject("CastPoint");
        castPoint.transform.SetParent(player.transform);
        castPoint.transform.localPosition = new Vector3(0, 1.2f, 0.5f);

        // Aim line child
        var aimLine = new GameObject("AimLine");
        aimLine.transform.SetParent(player.transform);
        var lr = aimLine.AddComponent<LineRenderer>();
        lr.startWidth = 0.08f;
        lr.endWidth = 0.04f;
        var lrMat = CreateMaterial(new Color(1f, 0.3f, 0.3f, 0.7f), unlit: true);
        lr.material = lrMat;

        var validMat = CreateMaterial(new Color(0.3f, 1f, 0.3f, 0.7f), unlit: true);
        var invalidMat = CreateMaterial(new Color(1f, 0.2f, 0.2f, 0.7f), unlit: true);

        // Set skill system fields via reflection (since they're private serialized)
        var skillSo = new SerializedObject(skillSys);
        skillSo.FindProperty("aimLineRenderer").objectReferenceValue = lr;
        skillSo.FindProperty("castPoint").objectReferenceValue = castPoint.transform;
        skillSo.FindProperty("aimLineValidMat").objectReferenceValue = validMat;
        skillSo.FindProperty("aimLineInvalidMat").objectReferenceValue = invalidMat;
        skillSo.ApplyModifiedProperties();

        // --- Camera Rig ---
        var cameraRig = new GameObject("CameraRig");
        cameraRig.transform.position = new Vector3(0, 18, -12);
        cameraRig.transform.rotation = Quaternion.Euler(45, 45, 0);
        var camFollow = cameraRig.AddComponent<SmoothCameraFollow>();
        var camSo = new SerializedObject(camFollow);
        camSo.FindProperty("target").objectReferenceValue = player.transform;
        camSo.ApplyModifiedProperties();

        var mainCam = new GameObject("Main Camera");
        mainCam.transform.SetParent(cameraRig.transform);
        mainCam.transform.localPosition = Vector3.zero;
        mainCam.transform.localRotation = Quaternion.identity;
        var cam = mainCam.AddComponent<Camera>();
        cam.fieldOfView = 50;
        cam.nearClipPlane = 0.3f;
        cam.farClipPlane = 100;
        mainCam.tag = "MainCamera";
        Camera.SetupCurrent(cam);

        // --- Mob Spawners ---
        CreateSpawner("MobSpawner_A", new Vector3(12, 0, 8), new Vector3(10, 0, 10));
        CreateSpawner("MobSpawner_B", new Vector3(-10, 0, -8), new Vector3(10, 0, 10));
        CreateSpawner("MobSpawner_C", new Vector3(5, 0, -14), new Vector3(10, 0, 10));

        // --- Managers ---
        new GameObject("DamageTextManager").AddComponent<DamageTextManager>();
        new GameObject("InventoryManager").AddComponent<InventoryManager>();
        new GameObject("UpgradeManager").AddComponent<UpgradeManager>();

        // --- Save ---
        string path = "Assets/Scenes/Main.unity";
        EnsureDirectory("Assets/Scenes");
        EditorSceneManager.SaveScene(scene, path);

        Selection.activeGameObject = player;
        EditorUtility.DisplayDialog("Scene Ready!",
            "Everything is set up:\n\n" +
            "• Player (blue capsule) - WASD to move\n" +
            "• 3 Mob spawn zones\n" +
            "• Isometric camera\n" +
            "• Skill aim line\n" +
            "• All managers\n\n" +
            "Press PLAY to test!",
            "OK");
    }

    private static void CreateSpawner(string name, Vector3 pos, Vector3 zoneSize)
    {
        var go = new GameObject(name);
        go.transform.position = pos;
        var spawner = go.AddComponent<MobSpawner>();
        var so = new SerializedObject(spawner);
        so.FindProperty("maxMobs").intValue = 5;
        so.FindProperty("respawnDelay").floatValue = 5f;
        so.FindProperty("spawnZoneSize").vector3Value = zoneSize;
        so.ApplyModifiedProperties();
    }

    private static void EnsureDirectory(string path)
    {
        string full = System.IO.Path.Combine(Application.dataPath, path.Replace("Assets/", ""));
        if (!System.IO.Directory.Exists(full))
            System.IO.Directory.CreateDirectory(full);
    }

    private static Material CreateMaterial(Color color, bool unlit = false)
    {
        Shader shader;
        if (unlit)
            shader = Shader.Find("Universal Render Pipeline/Unlit") ?? Shader.Find("Unlit/Color") ?? Shader.Find("Standard");
        else
            shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");

        // If still null, use the absolute fallback
        if (shader == null)
            shader = Shader.Find("Standard");

        var mat = new Material(shader);
        mat.color = color;
        return mat;
    }
}
