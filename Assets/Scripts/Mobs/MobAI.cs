using UnityEngine;
using System.Collections;

/// <summary>
/// Mob AI: patrols around spawn point, detects player, attacks, drops loot on death.
/// Implements IDamageable for combat interaction.
/// </summary>
[RequireComponent(typeof(CharacterController))]
public class MobAI : MonoBehaviour, IDamageable
{
    [Header("Data")]
    [SerializeField] private MobData mobData;

    [Header("References")]
    [SerializeField] private Transform visualTransform;

    // State
    private enum MobState { Idle, Patrol, Chase, Attack, Dead }
    private MobState currentState = MobState.Idle;

    // Components
    private CharacterController characterController;
    private CharacterStats stats;
    private Animator animator;

    // AI data
    private Vector3 spawnPoint;
    private Vector3 patrolTarget;
    private float patrolTimer;
    private float attackTimer;
    private Transform playerTarget;
    private bool isDead;

    // Properties from MobData (cached at start)
    private float currentHP;
    private float attackRange;
    private float aggroRadius;
    private float moveSpeed;

    // Safe accessors with defaults
    private float PatrolWaitTime => mobData != null ? mobData.patrolWaitTime : 2f;
    private float LoseAggroDistance => mobData != null ? mobData.loseAggroDistance : 14f;
    private float PatrolRadius => mobData != null ? mobData.patrolRadius : 5f;
    private float AttackSpeed => mobData != null ? mobData.attackSpeed : 1.2f;
    private float AttackDamage => mobData != null ? mobData.attackDamage : 10f;
    private int ExpYield => mobData != null ? mobData.expYield : 30;
    private DropTable LootTable => mobData != null ? mobData.lootTable : null;

    private void Awake()
    {
        characterController = GetComponent<CharacterController>();
        stats = GetComponent<CharacterStats>();
        animator = GetComponentInChildren<Animator>();
        spawnPoint = transform.position;

        // Set defaults in case no MobData is assigned
        currentHP = 60f;
        attackRange = 2f;
        aggroRadius = 8f;
        moveSpeed = 3f;
    }

    private void Start()
    {
        if (mobData != null)
        {
            Initialize(mobData);
        }
    }

    /// <summary>
    /// Initialize mob with data (called by MobSpawner).
    /// </summary>
    public void Initialize(MobData data)
    {
        mobData = data;
        if (data != null)
        {
            currentHP = data.maxHP;
            attackRange = data.attackRange;
            aggroRadius = data.aggroRadius;
            moveSpeed = data.moveSpeed;

            if (stats != null)
            {
                stats.maxHP = data.maxHP;
                stats.currentHP = data.maxHP;
                stats.attackDamage = data.attackDamage;
            }
        }

        currentState = MobState.Idle;
        patrolTimer = Random.Range(0f, PatrolWaitTime);
        SetNewPatrolTarget();
    }

    private void Update()
    {
        if (isDead) return;

        UpdateAnimator();
        ApplyGravity();

        switch (currentState)
        {
            case MobState.Idle:
                HandleIdle();
                break;
            case MobState.Patrol:
                HandlePatrol();
                break;
            case MobState.Chase:
                HandleChase();
                break;
            case MobState.Attack:
                HandleAttack();
                break;
        }

        // Always check for player detection
        DetectPlayer();
    }

    #region State Handlers

    private void HandleIdle()
    {
        patrolTimer -= Time.deltaTime;
        if (patrolTimer <= 0f)
        {
            SetNewPatrolTarget();
            currentState = MobState.Patrol;
        }
    }

    private void HandlePatrol()
    {
        MoveTowards(patrolTarget, moveSpeed * 0.5f);

        if (Vector3.Distance(transform.position, patrolTarget) < 0.5f)
        {
            currentState = MobState.Idle;
            patrolTimer = PatrolWaitTime;
        }
    }

    private void HandleChase()
    {
        if (playerTarget == null)
        {
            ReturnToPatrol();
            return;
        }

        float dist = Vector3.Distance(transform.position, playerTarget.position);

        // Lost aggro
        if (dist > LoseAggroDistance)
        {
            playerTarget = null;
            ReturnToPatrol();
            return;
        }

        // In attack range
        if (dist <= attackRange)
        {
            currentState = MobState.Attack;
            attackTimer = 0f;
            return;
        }

        MoveTowards(playerTarget.position, moveSpeed);
        FaceTarget(playerTarget.position);
    }

    private void HandleAttack()
    {
        if (playerTarget == null)
        {
            ReturnToPatrol();
            return;
        }

        float dist = Vector3.Distance(transform.position, playerTarget.position);
        if (dist > attackRange)
        {
            currentState = MobState.Chase;
            return;
        }

        FaceTarget(playerTarget.position);

        attackTimer -= Time.deltaTime;
        if (attackTimer <= 0f)
        {
            PerformAttack();
            attackTimer = 1f / AttackSpeed;
        }
    }

    #endregion

    #region AI Behavior

    private void DetectPlayer()
    {
        if (playerTarget != null) return;

        Collider[] hits = Physics.OverlapSphere(transform.position, aggroRadius);
        foreach (Collider hit in hits)
        {
            if (hit.CompareTag("Player"))
            {
                playerTarget = hit.transform;
                currentState = MobState.Chase;
                return;
            }
        }
    }

    private void PerformAttack()
    {
        if (playerTarget == null) return;

        // Trigger attack animation
        if (animator != null)
            animator.SetTrigger("Attack");

        // Deal damage to player
        IDamageable damageable = playerTarget.GetComponent<IDamageable>();
        if (damageable != null)
        {
            damageable.TakeDamage(AttackDamage, gameObject);
        }

        // Attack VFX would go here in Phase 2 via VFXHook
    }

    private void SetNewPatrolTarget()
    {
        Vector2 randomCircle = Random.insideUnitCircle * PatrolRadius;
        patrolTarget = spawnPoint + new Vector3(randomCircle.x, 0f, randomCircle.y);
    }

    private void ReturnToPatrol()
    {
        currentState = MobState.Idle;
        patrolTimer = PatrolWaitTime;
        SetNewPatrolTarget();
    }

    private void MoveTowards(Vector3 target, float speed)
    {
        Vector3 dir = (target - transform.position).normalized;
        dir.y = 0f;
        Vector3 move = dir * speed;
        move.y = verticalVelocity;
        characterController.Move(move * Time.deltaTime);
    }

    private void FaceTarget(Vector3 target)
    {
        Vector3 dir = (target - transform.position).normalized;
        dir.y = 0f;
        if (dir.magnitude > 0.01f)
        {
            Quaternion rot = Quaternion.LookRotation(dir);
            if (visualTransform != null)
                visualTransform.rotation = Quaternion.RotateTowards(visualTransform.rotation, rot, 360f * Time.deltaTime);
            else
                transform.rotation = Quaternion.RotateTowards(transform.rotation, rot, 360f * Time.deltaTime);
        }
    }

    private float verticalVelocity;
    private void ApplyGravity()
    {
        if (characterController.isGrounded)
            verticalVelocity = -2f;
        else
            verticalVelocity += -20f * Time.deltaTime;
    }

    private void UpdateAnimator()
    {
        if (animator == null) return;
        animator.SetBool("IsMoving", currentState == MobState.Patrol || currentState == MobState.Chase);
    }

    #endregion

    #region IDamageable

    public void TakeDamage(float damage, GameObject source)
    {
        if (isDead) return;

        currentHP -= damage;

        // Show damage text
        DamageTextManager.Instance?.ShowDamage(transform.position + Vector3.up * 2f, damage);

        // Trigger hit reaction
        if (animator != null)
            animator.SetTrigger("Hit");

        if (currentHP <= 0f)
        {
            Die(source);
        }
        else if (currentState != MobState.Attack && currentState != MobState.Chase)
        {
            // Aggro on hit if we have a source
            if (source != null && source.CompareTag("Player"))
            {
                playerTarget = source.transform;
                currentState = MobState.Chase;
            }
        }
    }

    public Transform GetTransform() => transform;

    #endregion

    #region Death & Loot

    private void Die(GameObject killer)
    {
        if (isDead) return;
        isDead = true;
        currentState = MobState.Dead;

        // Death animation
        if (animator != null)
            animator.SetTrigger("Die");

        // Grant EXP to killer
        if (killer != null)
        {
            CharacterStats killerStats = killer.GetComponent<CharacterStats>();
            if (killerStats != null)
            {
                killerStats.AddEXP(ExpYield);
            }
        }

        // Drop loot
        DropLoot();

        // Death VFX (Phase 2)
        // VFXHook would be used here in Phase 2

        // Disable collider and destroy
        Collider col = GetComponent<Collider>();
        if (col != null) col.enabled = false;
        characterController.enabled = false;

        // Notify spawner
        MobSpawner spawner = GetComponentInParent<MobSpawner>();
        if (spawner == null)
            spawner = FindAnyObjectByType<MobSpawner>();
        spawner?.OnMobDied(this);

        StartCoroutine(DestroyAfterDelay(2f));
    }

    private void DropLoot()
    {
        if (LootTable == null) return;

        var drops = LootTable.CalculateDrops();

        foreach (var (item, quantity) in drops)
        {
            // Spawn loot pickup
            SpawnLootPickup(item, quantity);
        }
    }

    private void SpawnLootPickup(ItemData item, int quantity)
    {
        // Spawn a pickup object (Sphere primitive + LootPickup component)
        Vector3 dropPos = transform.position + Random.insideUnitSphere * 1.5f;
        dropPos.y = 0.5f;

        GameObject pickup = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        pickup.transform.position = dropPos;
        pickup.transform.localScale = Vector3.one * 0.5f;

        // Configure the existing SphereCollider for pickup
        SphereCollider col = pickup.GetComponent<SphereCollider>();
        if (col != null)
        {
            col.isTrigger = true;
            col.radius = 1.5f;
        }

        // Add LootPickup component
        LootPickup lootPickup = pickup.AddComponent<LootPickup>();
        lootPickup.Initialize(item, quantity);

        // Color based on item type (Phase 1 visual)
        Renderer rend = pickup.GetComponent<Renderer>();
        if (rend != null)
        {
            rend.material.color = GetLootColor(item.itemType);
        }
    }

    private Color GetLootColor(ItemType type)
    {
        switch (type)
        {
            case ItemType.Weapon: return Color.red;
            case ItemType.Armor: return Color.blue;
            case ItemType.Scroll: return Color.yellow;
            case ItemType.Consumable: return Color.green;
            default: return Color.white;
        }
    }

    private IEnumerator DestroyAfterDelay(float delay)
    {
        yield return new WaitForSeconds(delay);
        Destroy(gameObject);
    }

    #endregion

    private void OnDrawGizmosSelected()
    {
        if (mobData == null) return;

        // Aggro radius
        Gizmos.color = new Color(1f, 0f, 0f, 0.15f);
        Gizmos.DrawSphere(transform.position, mobData.aggroRadius);

        // Patrol radius
        Gizmos.color = new Color(0f, 0f, 1f, 0.15f);
        if (Application.isPlaying)
            Gizmos.DrawSphere(spawnPoint, mobData.patrolRadius);
        else
            Gizmos.DrawSphere(transform.position, mobData.patrolRadius);

        // Attack range
        Gizmos.color = Color.yellow;
        Gizmos.DrawWireSphere(transform.position, mobData.attackRange);
    }
}
