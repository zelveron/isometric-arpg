using UnityEngine;

/// <summary>
/// Defines the type/category of an item.
/// </summary>
public enum ItemType
{
    Weapon,
    Armor,
    Helmet,
    Gloves,
    Boots,
    Accessory,
    Scroll,         // Upgrade scrolls (BUS, etc.)
    Consumable,
    Material
}

/// <summary>
/// Defines which stat the item primarily boosts.
/// </summary>
public enum StatType
{
    Strength,
    Dexterity,
    Intelligence,
    Health,
    Mana
}

/// <summary>
/// ScriptableObject for every item in the game (weapons, armor, scrolls, etc.).
/// Create via: Assets > Create > Data > Item Data
/// </summary>
[CreateAssetMenu(fileName = "NewItemData", menuName = "Data/Item Data")]
public class ItemData : ScriptableObject
{
    [Header("Identity")]
    public string itemName = "New Item";
    public int itemID;
    public ItemType itemType;
    public Sprite icon;
    [TextArea(2, 3)]
    public string description;

    [Header("Base Stats")]
    public float baseDamage;
    public float baseDefense;
    public float strengthBonus;
    public float dexterityBonus;
    public float intelligenceBonus;
    public float healthBonus;
    public float manaBonus;

    [Header("Upgrade")]
    [Range(0, 8)]
    public int maxUpgradeLevel = 8;
    [Tooltip("Multiplier applied per upgrade level. E.g., 1.1 = +10% per level.")]
    public float upgradeMultiplier = 1.1f;

    [Header("Scroll Properties (if Scroll type)")]
    [Tooltip("Upgrade success rate bonus this scroll provides (0-1).")]
    [Range(0f, 1f)]
    public float scrollSuccessBonus;

    [Header("Equip")]
    public bool isEquippable;

    /// <summary>
    /// Returns the stat value at a given upgrade level.
    /// </summary>
    public float GetUpgradedStat(float baseValue, int upgradeLevel)
    {
        return baseValue * Mathf.Pow(upgradeMultiplier, upgradeLevel);
    }
}
