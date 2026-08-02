using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// Manages skill casting, aiming, cooldowns, and execution.
/// Uses right joystick for aiming direction / AOE placement.
/// </summary>
public class SkillSystem : MonoBehaviour
{
    [Header("Skills")]
    [SerializeField] private SkillData[] equippedSkills = new SkillData[3]; // 3 skill slots

    [Header("Aiming")]
    [SerializeField] private LineRenderer aimLineRenderer;
    [SerializeField] private int aimLinePoints = 30;
    [SerializeField] private float aimLineArcHeight = 0.5f;
    [SerializeField] private Material aimLineValidMat;
    [SerializeField] private Material aimLineInvalidMat;

    [Header("Cast Point")]
    [SerializeField] private Transform castPoint; // Where projectiles spawn (e.g., hand/weapon)

    private int currentSkillIndex = 0;
    private Vector2 aimInput;
    private bool isAiming;
    private float[] cooldownTimers;
    private CharacterStats stats;
    private PlayerController player;

    // Events
    public System.Action<SkillData, Vector3> OnSkillCast;

    private void Awake()
    {
        stats = GetComponent<CharacterStats>();
        player = GetComponent<PlayerController>();
        cooldownTimers = new float[equippedSkills.Length];

        if (aimLineRenderer != null)
            aimLineRenderer.enabled = false;

        if (castPoint == null)
            castPoint = transform;
    }

    /// <summary>
    /// Set aim input directly from a UI Joystick or mouse.
    /// </summary>
    public void SetAimInput(Vector2 input)
    {
        aimInput = input;
        isAiming = aimInput.magnitude > 0.15f;

        if (isAiming)
            UpdateAimLine();
        else if (aimLineRenderer != null)
            aimLineRenderer.enabled = false;
    }

    /// <summary>
    /// Select which skill slot to use (0-based).
    /// </summary>
    public void SelectSkill(int index)
    {
        if (index < 0 || index >= equippedSkills.Length) return;
        currentSkillIndex = index;
    }

    /// <summary>
    /// Called when the skill button is released / tapped.
    /// Casts the currently selected skill in the aimed direction.
    /// </summary>
    public void CastCurrentSkill()
    {
        if (currentSkillIndex < 0 || currentSkillIndex >= equippedSkills.Length) return;
        SkillData skill = equippedSkills[currentSkillIndex];
        if (skill == null) return;

        // Cooldown check
        if (cooldownTimers[currentSkillIndex] > 0f) return;

        // Mana check
        if (stats != null && stats.currentMana < skill.manaCost) return;

        Vector3 castDirection = GetCastDirection();
        Vector3 targetPosition = GetTargetPosition(skill);

        // Consume mana
        if (stats != null)
            stats.ConsumeMana(skill.manaCost);

        // Start cooldown
        cooldownTimers[currentSkillIndex] = skill.cooldown;

        // Execute skill based on type
        switch (skill.skillType)
        {
            case SkillType.Projectile:
                CastProjectile(skill, castDirection);
                break;
            case SkillType.AOE:
                CastAOE(skill, targetPosition);
                break;
            case SkillType.SelfBuff:
                CastSelfBuff(skill);
                break;
            case SkillType.Dash:
                CastDash(skill, castDirection);
                break;
        }

        OnSkillCast?.Invoke(skill, targetPosition);

        // Hide aim line after casting
        if (aimLineRenderer != null)
            aimLineRenderer.enabled = false;
    }

    private Vector3 GetCastDirection()
    {
        if (isAiming && aimInput.magnitude > 0.15f)
        {
            // Convert isometric aim input to world direction
            Vector3 isoForward = new Vector3(1f, 0f, 1f).normalized;
            Vector3 isoRight = new Vector3(1f, 0f, -1f).normalized;
            return (isoForward * aimInput.y + isoRight * aimInput.x).normalized;
        }

        // Default: aim in player's facing direction
        return transform.forward;
    }

    private Vector3 GetTargetPosition(SkillData skill)
    {
        Vector3 dir = GetCastDirection();
        return transform.position + dir * skill.range;
    }

    private void UpdateAimLine()
    {
        if (aimLineRenderer == null) return;

        SkillData skill = equippedSkills[currentSkillIndex];
        if (skill == null) return;

        aimLineRenderer.enabled = true;

        Vector3 dir = GetCastDirection();
        Vector3 start = castPoint != null ? castPoint.position : transform.position + Vector3.up;
        Vector3 end = start + dir * skill.range;

        // Set line material based on whether we can cast
        bool canCast = cooldownTimers[currentSkillIndex] <= 0f &&
                       (stats == null || stats.currentMana >= skill.manaCost);
        aimLineRenderer.material = canCast ? aimLineValidMat : aimLineInvalidMat;

        // Draw trajectory (arc for projectiles, straight for others)
        aimLineRenderer.positionCount = aimLinePoints;
        for (int i = 0; i < aimLinePoints; i++)
        {
            float t = i / (float)(aimLinePoints - 1);
            Vector3 point = Vector3.Lerp(start, end, t);

            // Add arc for projectile skills
            if (skill.skillType == SkillType.Projectile)
            {
                float arc = Mathf.Sin(t * Mathf.PI) * aimLineArcHeight;
                point.y += arc;
            }

            aimLineRenderer.SetPosition(i, point);
        }
    }

    #region Skill Execution

    private void CastProjectile(SkillData skill, Vector3 direction)
    {
        if (skill.projectilePrefab == null)
        {
            Debug.LogWarning($"No projectile prefab assigned for {skill.skillName}");
            return;
        }

        Vector3 spawnPos = castPoint != null ? castPoint.position : transform.position + Vector3.up;
        GameObject proj = Instantiate(skill.projectilePrefab, spawnPos, Quaternion.LookRotation(direction));

        Projectile projectile = proj.GetComponent<Projectile>();
        if (projectile == null)
            projectile = proj.AddComponent<Projectile>();

        projectile.Initialize(skill, direction, gameObject);
    }

    private void CastAOE(SkillData skill, Vector3 targetPosition)
    {
        // Clamp to ground level
        targetPosition.y = 0f;

        if (skill.aoeEffectPrefab != null)
        {
            Instantiate(skill.aoeEffectPrefab, targetPosition, Quaternion.identity);
        }

        // Deal damage in radius
        Collider[] hits = Physics.OverlapSphere(targetPosition, skill.aoeRadius);
        foreach (Collider hit in hits)
        {
            if (hit.gameObject == gameObject) continue;

            IDamageable damageable = hit.GetComponent<IDamageable>();
            if (damageable != null)
            {
                float dmg = skill.damage;
                if (stats != null) dmg += stats.strength * 0.5f;
                damageable.TakeDamage(dmg, gameObject);
            }
        }
    }

    private void CastSelfBuff(SkillData skill)
    {
        // Apply buff to self via CharacterStats
        if (stats != null)
        {
            StartCoroutine(ApplyBuffCoroutine(skill));
        }
    }

    private System.Collections.IEnumerator ApplyBuffCoroutine(SkillData skill)
    {
        // Simple damage boost buff
        float originalBonus = stats.damageBonusMultiplier;
        stats.damageBonusMultiplier *= skill.buffValue;

        yield return new WaitForSeconds(skill.buffDuration);

        stats.damageBonusMultiplier = originalBonus;
    }

    private void CastDash(SkillData skill, Vector3 direction)
    {
        if (player == null) return;

        Vector3 dashEnd = transform.position + direction * skill.range;

        // Simple instant dash via CharacterController
        CharacterController cc = GetComponent<CharacterController>();
        if (cc != null)
        {
            // Check if dash position is valid
            if (!Physics.Raycast(dashEnd + Vector3.up * 2f, Vector3.down, 5f))
            {
                dashEnd = transform.position + direction * (skill.range * 0.5f);
            }
            cc.Move(direction * skill.range);
        }
        else
        {
            transform.position = dashEnd;
        }
    }

    #endregion

    private void Update()
    {
        // Update cooldowns
        for (int i = 0; i < cooldownTimers.Length; i++)
        {
            if (cooldownTimers[i] > 0f)
                cooldownTimers[i] -= Time.deltaTime;
        }
    }

    /// <summary>
    /// Returns cooldown remaining for skill at index (0-1 normalized).
    /// </summary>
    public float GetCooldownPercent(int index)
    {
        if (index < 0 || index >= equippedSkills.Length || equippedSkills[index] == null)
            return 0f;
        return Mathf.Clamp01(cooldownTimers[index] / equippedSkills[index].cooldown);
    }

    public SkillData GetEquippedSkill(int index)
    {
        if (index < 0 || index >= equippedSkills.Length) return null;
        return equippedSkills[index];
    }
}
