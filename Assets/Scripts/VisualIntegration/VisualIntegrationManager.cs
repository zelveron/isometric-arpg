using UnityEngine;

/// <summary>
/// Modular visual wrapper for character/mob prefabs.
/// Handles swapping between primitive placeholder and imported 3D mesh
/// while preserving scripts, colliders, and transform references.
/// </summary>
public class VisualIntegrationManager : MonoBehaviour
{
    [Header("Visual Configuration")]
    [Tooltip("The primitive placeholder (Capsule/Cube) used in Phase 1.")]
    [SerializeField] private GameObject placeholderVisual;

    [Tooltip("The imported 3D mesh/FBX model for Phase 2.")]
    [SerializeField] private GameObject importedModel;

    [Tooltip("If true, disables the placeholder and enables the imported model.")]
    [SerializeField] private bool useImportedModel;

    [Header("Model Configuration")]
    [SerializeField] private Vector3 modelPositionOffset = Vector3.zero;
    [SerializeField] private Vector3 modelRotationOffset = Vector3.zero;
    [SerializeField] private Vector3 modelScale = Vector3.one;

    [Header("References (Auto-resolved)")]
    [SerializeField] private Animator animator;
    [SerializeField] private Transform weaponBone;
    [SerializeField] private Transform handBone;
    [SerializeField] private Transform headBone;

    private GameObject activeVisual;

    private void Awake()
    {
        ApplyVisualConfiguration();
    }

    /// <summary>
    /// Swaps between primitive and imported visual at runtime.
    /// </summary>
    public void ApplyVisualConfiguration()
    {
        // Disable all visuals first
        if (placeholderVisual != null)
            placeholderVisual.SetActive(!useImportedModel);

        if (importedModel != null)
            importedModel.SetActive(useImportedModel);

        activeVisual = useImportedModel ? importedModel : placeholderVisual;

        // Resolve references on the active visual
        ResolveReferences();
    }

    /// <summary>
    /// Swaps to the imported model, preserving all component references.
    /// Call this from the Editor tool or at runtime.
    /// </summary>
    public void SwapToImportedModel(GameObject newModel)
    {
        if (importedModel != null)
            DestroyImmediate(importedModel);

        importedModel = Instantiate(newModel, transform);
        importedModel.transform.localPosition = modelPositionOffset;
        importedModel.transform.localRotation = Quaternion.Euler(modelRotationOffset);
        importedModel.transform.localScale = modelScale;

        // Copy or set up colliders on the imported model
        SetupColliders(importedModel);

        // Set layer to match parent
        importedModel.SetLayerRecursively(gameObject.layer);

        useImportedModel = true;
        ApplyVisualConfiguration();
    }

    /// <summary>
    /// Swaps back to the primitive placeholder.
    /// </summary>
    public void SwapToPlaceholder()
    {
        useImportedModel = false;
        ApplyVisualConfiguration();
    }

    /// <summary>
    /// Sets up colliders on the imported model to match the placeholder.
    /// </summary>
    private void SetupColliders(GameObject model)
    {
        // Remove any existing colliders on the model (typically from FBX import)
        Collider[] existingColliders = model.GetComponentsInChildren<Collider>();
        foreach (var col in existingColliders)
        {
            if (col.gameObject != model)
                Destroy(col);
        }

        // Copy collider configuration from placeholder
        Collider placeholderCol = placeholderVisual?.GetComponent<Collider>();
        if (placeholderCol != null)
        {
            if (placeholderCol is CapsuleCollider capCol)
            {
                CapsuleCollider newCol = model.AddComponent<CapsuleCollider>();
                newCol.center = capCol.center;
                newCol.radius = capCol.radius;
                newCol.height = capCol.height;
                newCol.direction = capCol.direction;
            }
            else if (placeholderCol is BoxCollider boxCol)
            {
                BoxCollider newCol = model.AddComponent<BoxCollider>();
                newCol.center = boxCol.center;
                newCol.size = boxCol.size;
            }
            else if (placeholderCol is SphereCollider sphereCol)
            {
                SphereCollider newCol = model.AddComponent<SphereCollider>();
                newCol.center = sphereCol.center;
                newCol.radius = sphereCol.radius;
            }
        }
    }

    /// <summary>
    /// Resolves bone references and animator on the active visual.
    /// </summary>
    private void ResolveReferences()
    {
        if (activeVisual == null) return;

        // Animator
        animator = activeVisual.GetComponentInChildren<Animator>();
        if (animator == null)
            animator = activeVisual.GetComponent<Animator>();

        // Bone references (by name convention)
        if (activeVisual != null)
        {
            weaponBone = FindChildRecursive(activeVisual.transform, "Weapon") ??
                         FindChildRecursive(activeVisual.transform, "weapon") ??
                         FindChildRecursive(activeVisual.transform, "Hand_R");

            handBone = FindChildRecursive(activeVisual.transform, "Hand_R") ??
                       FindChildRecursive(activeVisual.transform, "hand_r");

            headBone = FindChildRecursive(activeVisual.transform, "Head") ??
                       FindChildRecursive(activeVisual.transform, "head");
        }

        // Update VFX hooks if present
        VFXHook[] hooks = GetComponentsInChildren<VFXHook>();
        foreach (var hook in hooks)
        {
            hook.RefreshBoneReferences(this);
        }
    }

    private Transform FindChildRecursive(Transform parent, string name)
    {
        foreach (Transform child in parent)
        {
            if (child.name.Equals(name, System.StringComparison.OrdinalIgnoreCase))
                return child;

            Transform found = FindChildRecursive(child, name);
            if (found != null) return found;
        }
        return null;
    }

    #region Public Accessors

    public Animator GetAnimator() => animator;
    public Transform GetWeaponBone() => weaponBone;
    public Transform GetHandBone() => handBone;
    public Transform GetHeadBone() => headBone;
    public GameObject GetActiveVisual() => activeVisual;
    public bool IsUsingImportedModel() => useImportedModel;

    #endregion
}

/// <summary>
/// Extension method to set layer recursively on a GameObject and all children.
/// </summary>
public static class GameObjectExtensions
{
    public static void SetLayerRecursively(this GameObject obj, int layer)
    {
        obj.layer = layer;
        foreach (Transform child in obj.transform)
        {
            child.gameObject.SetLayerRecursively(layer);
        }
    }
}
