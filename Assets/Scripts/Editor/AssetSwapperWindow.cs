using UnityEngine;
using UnityEditor;
using System.Linq;

/// <summary>
/// Custom Unity Editor Window for automated visual asset swapping.
/// Allows selecting a primitive placeholder and swapping it with any
/// imported 3D mesh/FBX while preserving scripts, colliders, and references.
///
/// Open via: Window > Isometric RPG > Asset Swapper
/// </summary>
public class AssetSwapperWindow : EditorWindow
{
    // Swap target
    private GameObject targetPlaceholder;
    private GameObject importedFBX;

    // Preview
    private Editor previewEditor;
    private GameObject previewInstance;

    // Options
    private bool preserveColliders = true;
    private bool preserveScripts = true;
    private bool autoBindAnimations = true;
    private bool autoSetupVFX = true;
    private bool copyTransformValues = true;

    // Animation
    private AnimationClip idleClip;
    private AnimationClip runClip;
    private AnimationClip attackClip;
    private AnimationClip skillClip;
    private AnimationClip dieClip;
    private AnimationClip hitClip;

    // Scroll
    private Vector2 scrollPosition;

    [MenuItem("Window/Isometric RPG/Asset Swapper")]
    public static void ShowWindow()
    {
        AssetSwapperWindow window = GetWindow<AssetSwapperWindow>("Asset Swapper");
        window.minSize = new Vector2(400, 600);
    }

    private void OnGUI()
    {
        scrollPosition = EditorGUILayout.BeginScrollView(scrollPosition);

        GUILayout.Label("Automated Asset Swapper", EditorStyles.boldLabel);
        GUILayout.Space(10);

        DrawSwapSection();
        GUILayout.Space(15);
        DrawOptionsSection();
        GUILayout.Space(15);
        DrawAnimationSection();
        GUILayout.Space(15);
        DrawActionButtons();
        GUILayout.Space(15);
        DrawBatchSwapSection();

        EditorGUILayout.EndScrollView();
    }

    private void DrawSwapSection()
    {
        GUILayout.Label("Swap Configuration", EditorStyles.boldLabel);

        EditorGUILayout.BeginVertical(EditorStyles.helpBox);

        targetPlaceholder = (GameObject)EditorGUILayout.ObjectField(
            "Placeholder (Primitive)", targetPlaceholder, typeof(GameObject), true);

        importedFBX = (GameObject)EditorGUILayout.ObjectField(
            "Imported FBX / Model", importedFBX, typeof(GameObject), false);

        EditorGUILayout.EndVertical();

        // Validation
        if (targetPlaceholder != null)
        {
            bool hasVisualIntegration = targetPlaceholder.GetComponent<VisualIntegrationManager>() != null;
            if (!hasVisualIntegration)
            {
                EditorGUILayout.HelpBox(
                    "The placeholder doesn't have a VisualIntegrationManager component. " +
                    "One will be added automatically during swap.",
                    MessageType.Info);
            }
        }
    }

    private void DrawOptionsSection()
    {
        GUILayout.Label("Options", EditorStyles.boldLabel);

        EditorGUILayout.BeginVertical(EditorStyles.helpBox);

        preserveColliders = EditorGUILayout.Toggle("Preserve Colliders", preserveColliders);
        preserveScripts = EditorGUILayout.Toggle("Preserve Scripts", preserveScripts);
        autoBindAnimations = EditorGUILayout.Toggle("Auto-Bind Animations", autoBindAnimations);
        autoSetupVFX = EditorGUILayout.Toggle("Auto-Setup VFX Hooks", autoSetupVFX);
        copyTransformValues = EditorGUILayout.Toggle("Copy Transform Values", copyTransformValues);

        EditorGUILayout.EndVertical();
    }

    private void DrawAnimationSection()
    {
        if (!autoBindAnimations) return;

        GUILayout.Label("Animation Clips (Optional)", EditorStyles.boldLabel);

        EditorGUILayout.BeginVertical(EditorStyles.helpBox);

        idleClip = (AnimationClip)EditorGUILayout.ObjectField("Idle", idleClip, typeof(AnimationClip), false);
        runClip = (AnimationClip)EditorGUILayout.ObjectField("Run", runClip, typeof(AnimationClip), false);
        attackClip = (AnimationClip)EditorGUILayout.ObjectField("Attack", attackClip, typeof(AnimationClip), false);
        skillClip = (AnimationClip)EditorGUILayout.ObjectField("Skill", skillClip, typeof(AnimationClip), false);
        dieClip = (AnimationClip)EditorGUILayout.ObjectField("Die", dieClip, typeof(AnimationClip), false);
        hitClip = (AnimationClip)EditorGUILayout.ObjectField("Hit", hitClip, typeof(AnimationClip), false);

        if (importedFBX != null)
        {
            if (GUILayout.Button("Auto-Detect from FBX"))
            {
                AutoDetectAnimations();
            }
        }

        EditorGUILayout.EndVertical();
    }

    private void DrawActionButtons()
    {
        GUILayout.Label("Actions", EditorStyles.boldLabel);

        EditorGUILayout.BeginHorizontal();

        GUI.enabled = targetPlaceholder != null && importedFBX != null;
        if (GUILayout.Button("Swap Asset", GUILayout.Height(40)))
        {
            PerformSwap();
        }
        GUI.enabled = true;

        if (GUILayout.Button("Revert to Primitive", GUILayout.Height(40)))
        {
            RevertToPrimitive();
        }

        EditorGUILayout.EndHorizontal();
    }

    private void DrawBatchSwapSection()
    {
        GUILayout.Label("Batch Operations", EditorStyles.boldLabel);

        EditorGUILayout.BeginVertical(EditorStyles.helpBox);

        EditorGUILayout.HelpBox(
            "Select multiple placeholder GameObjects in the Hierarchy, " +
            "then click below to swap all selected at once with the same FBX.",
            MessageType.Info);

        if (GUILayout.Button("Batch Swap All Selected", GUILayout.Height(30)))
        {
            BatchSwap();
        }

        EditorGUILayout.EndVertical();
    }

    #region Swap Logic

    private void PerformSwap()
    {
        if (targetPlaceholder == null || importedFBX == null)
        {
            EditorUtility.DisplayDialog("Error", "Please assign both a placeholder and an imported FBX.", "OK");
            return;
        }

        Undo.RecordObject(targetPlaceholder, "Asset Swap");

        // Ensure VisualIntegrationManager exists
        VisualIntegrationManager visualMgr = targetPlaceholder.GetComponent<VisualIntegrationManager>();
        if (visualMgr == null)
        {
            visualMgr = Undo.AddComponent<VisualIntegrationManager>(targetPlaceholder);
        }

        // Perform the swap via the manager
        SerializedObject serializedMgr = new SerializedObject(visualMgr);

        // Set the imported model reference
        visualMgr.SwapToImportedModel(importedFBX);

        // Setup DynamicAnimatorBinder if requested
        if (autoBindAnimations)
        {
            SetupAnimationBinder(targetPlaceholder);
        }

        // Setup VFXHook if requested
        if (autoSetupVFX)
        {
            SetupVFXHook(targetPlaceholder);
        }

        // Mark as dirty
        EditorUtility.SetDirty(targetPlaceholder);

        EditorUtility.DisplayDialog("Swap Complete",
            $"Successfully swapped '{targetPlaceholder.name}' with '{importedFBX.name}'.\n" +
            "Scripts, colliders, and references have been preserved.", "OK");

        Selection.activeGameObject = targetPlaceholder;
    }

    private void RevertToPrimitive()
    {
        if (targetPlaceholder == null) return;

        VisualIntegrationManager visualMgr = targetPlaceholder.GetComponent<VisualIntegrationManager>();
        if (visualMgr != null)
        {
            Undo.RecordObject(targetPlaceholder, "Revert to Primitive");
            visualMgr.SwapToPlaceholder();
            EditorUtility.SetDirty(targetPlaceholder);
            EditorUtility.DisplayDialog("Revert Complete",
                $"'{targetPlaceholder.name}' reverted to primitive placeholder.", "OK");
        }
    }

    private void BatchSwap()
    {
        GameObject[] selected = Selection.gameObjects;
        if (selected.Length == 0)
        {
            EditorUtility.DisplayDialog("No Selection",
                "Please select GameObjects in the Hierarchy first.", "OK");
            return;
        }

        if (importedFBX == null)
        {
            EditorUtility.DisplayDialog("No FBX", "Please assign an imported FBX/model first.", "OK");
            return;
        }

        int swapped = 0;
        foreach (GameObject obj in selected)
        {
            Undo.RecordObject(obj, "Batch Asset Swap");

            VisualIntegrationManager visualMgr = obj.GetComponent<VisualIntegrationManager>();
            if (visualMgr == null)
                visualMgr = Undo.AddComponent<VisualIntegrationManager>(obj);

            visualMgr.SwapToImportedModel(importedFBX);

            if (autoBindAnimations)
                SetupAnimationBinder(obj);

            if (autoSetupVFX)
                SetupVFXHook(obj);

            EditorUtility.SetDirty(obj);
            swapped++;
        }

        EditorUtility.DisplayDialog("Batch Swap Complete",
            $"Successfully swapped {swapped} GameObjects.", "OK");
    }

    #endregion

    #region Setup Helpers

    private void SetupAnimationBinder(GameObject target)
    {
        DynamicAnimatorBinder binder = target.GetComponent<DynamicAnimatorBinder>();
        if (binder == null)
            binder = Undo.AddComponent<DynamicAnimatorBinder>(target);

        SerializedObject serializedBinder = new SerializedObject(binder);
        serializedBinder.FindProperty("idleClip").objectReferenceValue = idleClip;
        serializedBinder.FindProperty("runClip").objectReferenceValue = runClip;
        serializedBinder.FindProperty("attackClip").objectReferenceValue = attackClip;
        serializedBinder.FindProperty("skillClip").objectReferenceValue = skillClip;
        serializedBinder.FindProperty("dieClip").objectReferenceValue = dieClip;
        serializedBinder.FindProperty("hitClip").objectReferenceValue = hitClip;
        serializedBinder.ApplyModifiedProperties();

        binder.BindAnimations();
    }

    private void SetupVFXHook(GameObject target)
    {
        VFXHook hook = target.GetComponent<VFXHook>();
        if (hook == null)
            hook = Undo.AddComponent<VFXHook>(target);

        // Refresh bone references from VisualIntegrationManager
        VisualIntegrationManager visualMgr = target.GetComponent<VisualIntegrationManager>();
        if (visualMgr != null)
        {
            hook.RefreshBoneReferences(visualMgr);
        }
    }

    private void AutoDetectAnimations()
    {
        if (importedFBX == null) return;

        // Try to find animation clips in the FBX asset
        string assetPath = AssetDatabase.GetAssetPath(importedFBX);
        Object[] subAssets = AssetDatabase.LoadAllAssetsAtPath(assetPath);

        foreach (Object asset in subAssets)
        {
            if (asset is AnimationClip clip)
            {
                string name = clip.name.ToLower();
                if (name.Contains("idle") && idleClip == null) idleClip = clip;
                else if ((name.Contains("run") || name.Contains("walk")) && runClip == null) runClip = clip;
                else if (name.Contains("attack") && attackClip == null) attackClip = clip;
                else if (name.Contains("skill") && skillClip == null) skillClip = clip;
                else if ((name.Contains("die") || name.Contains("death")) && dieClip == null) dieClip = clip;
                else if ((name.Contains("hit") || name.Contains("hurt")) && hitClip == null) hitClip = clip;
            }
        }

        Repaint();
        Debug.Log($"Auto-detected animations from {importedFBX.name}");
    }

    #endregion

    private void OnSelectionChange()
    {
        if (Selection.activeGameObject != null)
        {
            // Auto-populate placeholder if it looks like a primitive
            GameObject selected = Selection.activeGameObject;
            if (selected.GetComponent<VisualIntegrationManager>() != null ||
                selected.name.Contains("Placeholder") ||
                selected.name.Contains("Primitive"))
            {
                targetPlaceholder = selected;
                Repaint();
            }
        }
    }

    private void OnDestroy()
    {
        if (previewEditor != null)
            DestroyImmediate(previewEditor);

        if (previewInstance != null)
            DestroyImmediate(previewInstance);
    }
}
