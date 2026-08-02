using UnityEngine;

/// <summary>
/// Type of skill targeting/execution.
/// </summary>
public enum SkillType
{
    Projectile,     // Fires a projectile in the aimed direction
    AOE,            // Area of effect at target position
    SelfBuff,       // Applies buff to caster
    Dash            // Movement skill in aimed direction
}

/// <summary>
/// ScriptableObject defining a skill's properties.
/// Create via: Assets > Create > Data > Skill Data
/// </summary>
[CreateAssetMenu(fileName = "NewSkillData", menuName = "Data/Skill Data")]
public class SkillData : ScriptableObject
{
    [Header("Identity")]
    public string skillName = "Fireball";
    public Sprite icon;
    [TextArea(2, 3)]
    public string description;

    [Header("Skill Type")]
    public SkillType skillType;

    [Header("Stats")]
    public float damage = 25f;
    public float cooldown = 3f;
    public float manaCost = 15f;
    public float range = 10f;

    [Header("Projectile Settings")]
    [Tooltip("Prefab for the projectile (Sphere primitive in Phase 1).")]
    public GameObject projectilePrefab;
    public float projectileSpeed = 15f;

    [Header("AOE Settings")]
    public float aoeRadius = 3f;
    [Tooltip("Prefab for AOE effect indicator.")]
    public GameObject aoeEffectPrefab;

    [Header("Buff Settings")]
    public float buffDuration = 5f;
    public float buffValue = 1.2f;  // Multiplier, e.g., 1.2 = +20%

    [Header("Visual (Phase 2)")]
    public GameObject castVFXPrefab;
    public GameObject hitVFXPrefab;
    public AudioClip castSFX;
    public AudioClip hitSFX;
}
