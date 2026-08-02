using UnityEngine;

/// <summary>
/// ScriptableObject defining a mob type's stats, behavior, and loot table.
/// Create assets via: Assets > Create > Data > Mob Data
/// </summary>
[CreateAssetMenu(fileName = "NewMobData", menuName = "Data/Mob Data")]
public class MobData : ScriptableObject
{
    [Header("Identity")]
    public string mobName = "Slime";
    [TextArea(2, 4)]
    public string description;

    [Header("Stats")]
    public float maxHP = 100f;
    public float attackDamage = 10f;
    public float attackSpeed = 1.5f;        // Attacks per second
    public float moveSpeed = 3f;
    public float attackRange = 2f;

    [Header("AI")]
    public float aggroRadius = 8f;
    public float patrolRadius = 5f;
    public float patrolWaitTime = 2f;
    public float loseAggroDistance = 12f;

    [Header("Rewards")]
    public int expYield = 50;
    [Tooltip("Loot table that determines what drops on death.")]
    public DropTable lootTable;

    [Header("Visual (Phase 2)")]
    public GameObject visualPrefab;         // FBX model placeholder
    public RuntimeAnimatorController animatorController;
}
