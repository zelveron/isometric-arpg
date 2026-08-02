using UnityEngine;
using UnityEngine.Events;

/// <summary>
/// Central character stats component used by both Player and Mobs.
/// Handles HP, Mana, Level, EXP, and stat allocation.
/// </summary>
public class CharacterStats : MonoBehaviour, IDamageable
{
    [Header("Base Stats")]
    public float maxHP = 100f;
    public float currentHP;
    public float maxMana = 50f;
    public float currentMana;
    public float attackDamage = 10f;
    public float defense = 5f;

    [Header("Attributes")]
    public int strength = 10;
    public int dexterity = 10;
    public int intelligence = 10;
    public int statPoints;

    [Header("Level & EXP")]
    public int level = 1;
    public int currentEXP;
    public int requiredEXP = 100;
    [Tooltip("EXP curve multiplier. requiredEXP for next level = base * level^multiplier")]
    public float expCurveMultiplier = 1.5f;
    public int baseRequiredEXP = 100;

    [Header("Combat")]
    [Tooltip("Temporary damage multiplier from buffs.")]
    [HideInInspector] public float damageBonusMultiplier = 1f;

    [Header("Events")]
    public UnityEvent<float> onHealthChanged;
    public UnityEvent<float> onManaChanged;
    public UnityEvent<int, int> onEXPChanged;    // (current, required)
    public UnityEvent<int> onLevelUp;
    public UnityEvent<float, GameObject> onTakeDamage; // (damage, source)
    public UnityEvent onDeath;

    [Header("Health Bar")]
    [SerializeField] private HealthBarUI healthBar;

    private bool isDead;

    private void Awake()
    {
        currentHP = maxHP;
        currentMana = maxMana;
    }

    private void Start()
    {
        NotifyHealthChanged();
        NotifyManaChanged();
    }

    #region IDamageable

    public void TakeDamage(float damage, GameObject source)
    {
        if (isDead) return;

        // Defense calculation: damage reduced by defense
        float effectiveDamage = Mathf.Max(1f, damage - defense * 0.3f);
        currentHP -= effectiveDamage;

        onTakeDamage?.Invoke(effectiveDamage, source);
        NotifyHealthChanged();

        // Show damage text
        DamageTextManager.Instance?.ShowDamage(
            transform.position + Vector3.up * 2f, effectiveDamage);

        if (currentHP <= 0f)
        {
            currentHP = 0f;
            Die();
        }
    }

    public Transform GetTransform() => transform;

    #endregion

    #region Leveling

    /// <summary>
    /// Add EXP and handle level ups.
    /// </summary>
    public void AddEXP(int amount)
    {
        if (isDead) return;

        currentEXP += amount;
        onEXPChanged?.Invoke(currentEXP, requiredEXP);

        while (currentEXP >= requiredEXP)
        {
            LevelUp();
        }
    }

    private void LevelUp()
    {
        currentEXP -= requiredEXP;
        level++;
        statPoints += 3; // 3 stat points per level

        // Scale stats
        maxHP += 20f;
        currentHP = maxHP; // Full heal on level up
        maxMana += 10f;
        currentMana = maxMana;
        attackDamage += 2f;

        // Calculate next required EXP
        requiredEXP = Mathf.RoundToInt(baseRequiredEXP * Mathf.Pow(level, expCurveMultiplier));

        onLevelUp?.Invoke(level);
        NotifyHealthChanged();
        NotifyManaChanged();
        onEXPChanged?.Invoke(currentEXP, requiredEXP);
    }

    #endregion

    #region Stat Allocation

    public void AllocateStatPoint(StatType stat)
    {
        if (statPoints <= 0) return;

        switch (stat)
        {
            case StatType.Strength:
                strength++;
                attackDamage += 1.5f;
                break;
            case StatType.Dexterity:
                dexterity++;
                break;
            case StatType.Intelligence:
                intelligence++;
                maxMana += 5f;
                break;
            case StatType.Health:
                maxHP += 15f;
                currentHP += 15f;
                break;
            case StatType.Mana:
                maxMana += 10f;
                currentMana += 10f;
                break;
        }

        statPoints--;
        NotifyHealthChanged();
        NotifyManaChanged();
    }

    #endregion

    #region Mana

    public void ConsumeMana(float amount)
    {
        currentMana = Mathf.Max(0f, currentMana - amount);
        NotifyManaChanged();
    }

    public void RestoreMana(float amount)
    {
        currentMana = Mathf.Min(maxMana, currentMana + amount);
        NotifyManaChanged();
    }

    #endregion

    #region Health

    public void Heal(float amount)
    {
        if (isDead) return;
        currentHP = Mathf.Min(maxHP, currentHP + amount);
        NotifyHealthChanged();
    }

    #endregion

    #region Death

    private void Die()
    {
        if (isDead) return;
        isDead = true;
        onDeath?.Invoke();

        // For player: handle respawn logic
        if (CompareTag("Player"))
        {
            Debug.Log("Player died!");
            // TODO: Respawn system
        }
    }

    public bool IsDead() => isDead;

    #endregion

    #region Notifications

    private void NotifyHealthChanged()
    {
        onHealthChanged?.Invoke(currentHP / maxHP);
        if (healthBar != null)
            healthBar.SetFill(currentHP / maxHP);
    }

    private void NotifyManaChanged()
    {
        onManaChanged?.Invoke(currentMana / maxMana);
    }

    #endregion
}
