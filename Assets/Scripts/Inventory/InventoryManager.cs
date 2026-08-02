using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// Singleton grid-based inventory manager (28 slots).
/// Handles adding, removing, equipping, and unequipping items.
/// </summary>
public class InventoryManager : MonoBehaviour
{
    public static InventoryManager Instance { get; private set; }

    [Header("Inventory Settings")]
    [SerializeField] private int totalSlots = 28;
    [SerializeField] private int slotsPerRow = 7;

    [Header("Equipment Slots")]
    [SerializeField] private InventorySlot weaponSlot;
    [SerializeField] private InventorySlot armorSlot;
    [SerializeField] private InventorySlot helmetSlot;
    [SerializeField] private InventorySlot glovesSlot;
    [SerializeField] private InventorySlot bootsSlot;
    [SerializeField] private InventorySlot accessorySlot;

    [Header("References")]
    [SerializeField] private CharacterStats playerStats;

    // Main inventory grid
    public List<InventorySlot> inventorySlots = new List<InventorySlot>();

    // Events
    public System.Action onInventoryChanged;
    public System.Action<EquipmentSlotType, InventorySlot> onEquipmentChanged;

    public enum EquipmentSlotType
    {
        Weapon, Armor, Helmet, Gloves, Boots, Accessory
    }

    private void Awake()
    {
        if (Instance == null)
            Instance = this;
        else
            Destroy(gameObject);

        // Initialize inventory slots
        for (int i = 0; i < totalSlots; i++)
        {
            inventorySlots.Add(new InventorySlot(null, 0));
        }
    }

    private void Start()
    {
        if (playerStats == null)
        {
            GameObject player = GameObject.FindGameObjectWithTag("Player");
            if (player != null)
                playerStats = player.GetComponent<CharacterStats>();
        }
    }

    #region Inventory Operations

    /// <summary>
    /// Tries to add an item to the inventory. Returns true if successful.
    /// </summary>
    public bool AddItem(ItemData item, int quantity = 1)
    {
        if (item == null || quantity <= 0) return false;

        // Try to stack with existing items of same type (non-equippable or scrolls)
        if (!item.isEquippable)
        {
            foreach (var slot in inventorySlots)
            {
                if (!slot.IsEmpty && slot.item.itemID == item.itemID && slot.upgradeLevel == 0)
                {
                    slot.quantity += quantity;
                    onInventoryChanged?.Invoke();
                    return true;
                }
            }
        }

        // Find first empty slot
        int emptyIndex = FindFirstEmptySlot();
        if (emptyIndex >= 0)
        {
            inventorySlots[emptyIndex] = new InventorySlot(item, quantity);
            onInventoryChanged?.Invoke();
            return true;
        }

        Debug.LogWarning("Inventory full!");
        return false;
    }

    /// <summary>
    /// Removes an item from a specific slot.
    /// </summary>
    public void RemoveItem(int slotIndex, int quantity = 1)
    {
        if (slotIndex < 0 || slotIndex >= inventorySlots.Count) return;
        if (inventorySlots[slotIndex].IsEmpty) return;

        inventorySlots[slotIndex].quantity -= quantity;
        if (inventorySlots[slotIndex].quantity <= 0)
        {
            inventorySlots[slotIndex].Clear();
        }

        onInventoryChanged?.Invoke();
    }

    /// <summary>
    /// Swaps or moves items between two inventory slots.
    /// </summary>
    public void SwapSlots(int fromIndex, int toIndex)
    {
        if (fromIndex < 0 || fromIndex >= inventorySlots.Count) return;
        if (toIndex < 0 || toIndex >= inventorySlots.Count) return;

        InventorySlot temp = inventorySlots[fromIndex];
        inventorySlots[fromIndex] = inventorySlots[toIndex];
        inventorySlots[toIndex] = temp;

        onInventoryChanged?.Invoke();
    }

    private int FindFirstEmptySlot()
    {
        for (int i = 0; i < inventorySlots.Count; i++)
        {
            if (inventorySlots[i].IsEmpty)
                return i;
        }
        return -1;
    }

    public bool HasSpace()
    {
        return FindFirstEmptySlot() >= 0;
    }

    public InventorySlot GetSlot(int index)
    {
        if (index < 0 || index >= inventorySlots.Count) return null;
        return inventorySlots[index];
    }

    #endregion

    #region Equipment

    /// <summary>
    /// Equips an item from inventory to its corresponding equipment slot.
    /// </summary>
    public bool EquipItem(int inventorySlotIndex)
    {
        if (inventorySlotIndex < 0 || inventorySlotIndex >= inventorySlots.Count) return false;

        InventorySlot invSlot = inventorySlots[inventorySlotIndex];
        if (invSlot.IsEmpty || !invSlot.item.isEquippable) return false;

        ItemData item = invSlot.item;
        EquipmentSlotType equipType = GetEquipmentSlotType(item.itemType);

        if (equipType == EquipmentSlotType.Accessory && item.itemType != ItemType.Accessory)
        {
            // Only accessories go in accessory slot
            Debug.Log("This item type cannot be equipped.");
            return false;
        }

        // Get reference to the equipment slot
        InventorySlot equipSlot = GetEquipmentSlot(equipType);

        // If something is already equipped, swap it back to inventory
        if (equipSlot != null && !equipSlot.IsEmpty)
        {
            // Swap equipped item with inventory item
            InventorySlot temp = new InventorySlot(equipSlot.item, equipSlot.quantity, equipSlot.upgradeLevel);
            equipSlot.item = item;
            equipSlot.quantity = 1;
            equipSlot.upgradeLevel = invSlot.upgradeLevel;

            inventorySlots[inventorySlotIndex] = temp;
        }
        else
        {
            // Equip directly
            if (equipSlot != null)
            {
                equipSlot.item = item;
                equipSlot.quantity = 1;
                equipSlot.upgradeLevel = invSlot.upgradeLevel;
            }
            inventorySlots[inventorySlotIndex].Clear();
        }

        ApplyEquipmentStats();
        onInventoryChanged?.Invoke();
        onEquipmentChanged?.Invoke(equipType, GetEquipmentSlot(equipType));
        return true;
    }

    /// <summary>
    /// Unequips an item from an equipment slot back to inventory.
    /// </summary>
    public bool UnequipItem(EquipmentSlotType equipType)
    {
        if (!HasSpace())
        {
            Debug.LogWarning("No inventory space to unequip!");
            return false;
        }

        InventorySlot equipSlot = GetEquipmentSlot(equipType);
        if (equipSlot == null || equipSlot.IsEmpty) return false;

        int emptyIndex = FindFirstEmptySlot();
        if (emptyIndex >= 0)
        {
            inventorySlots[emptyIndex] = new InventorySlot(equipSlot.item, 1, equipSlot.upgradeLevel);
            equipSlot.Clear();
        }

        ApplyEquipmentStats();
        onInventoryChanged?.Invoke();
        onEquipmentChanged?.Invoke(equipType, null);
        return true;
    }

    private EquipmentSlotType GetEquipmentSlotType(ItemType itemType)
    {
        switch (itemType)
        {
            case ItemType.Weapon: return EquipmentSlotType.Weapon;
            case ItemType.Armor: return EquipmentSlotType.Armor;
            case ItemType.Helmet: return EquipmentSlotType.Helmet;
            case ItemType.Gloves: return EquipmentSlotType.Gloves;
            case ItemType.Boots: return EquipmentSlotType.Boots;
            case ItemType.Accessory: return EquipmentSlotType.Accessory;
            default: return EquipmentSlotType.Accessory;
        }
    }

    private InventorySlot GetEquipmentSlot(EquipmentSlotType type)
    {
        switch (type)
        {
            case EquipmentSlotType.Weapon: return weaponSlot;
            case EquipmentSlotType.Armor: return armorSlot;
            case EquipmentSlotType.Helmet: return helmetSlot;
            case EquipmentSlotType.Gloves: return glovesSlot;
            case EquipmentSlotType.Boots: return bootsSlot;
            case EquipmentSlotType.Accessory: return accessorySlot;
            default: return null;
        }
    }

    /// <summary>
    /// Applies all equipped item stats to the player's CharacterStats.
    /// </summary>
    public void ApplyEquipmentStats()
    {
        if (playerStats == null) return;

        // Reset to base stats first (this is simplified; ideally you'd track base separately)
        // In a full implementation, store base values and re-apply equipment on top.

        float totalStr = 0f, totalDex = 0f, totalInt = 0f;
        float totalHP = 0f, totalMana = 0f;
        float totalDamage = 0f, totalDefense = 0f;

        // Sum all equipped items' stats with upgrade bonuses
        SumEquipmentStats(weaponSlot, ref totalStr, ref totalDex, ref totalInt,
                          ref totalHP, ref totalMana, ref totalDamage, ref totalDefense);
        SumEquipmentStats(armorSlot, ref totalStr, ref totalDex, ref totalInt,
                          ref totalHP, ref totalMana, ref totalDamage, ref totalDefense);
        SumEquipmentStats(helmetSlot, ref totalStr, ref totalDex, ref totalInt,
                          ref totalHP, ref totalMana, ref totalDamage, ref totalDefense);
        SumEquipmentStats(glovesSlot, ref totalStr, ref totalDex, ref totalInt,
                          ref totalHP, ref totalMana, ref totalDamage, ref totalDefense);
        SumEquipmentStats(bootsSlot, ref totalStr, ref totalDex, ref totalInt,
                          ref totalHP, ref totalMana, ref totalDamage, ref totalDefense);
        SumEquipmentStats(accessorySlot, ref totalStr, ref totalDex, ref totalInt,
                          ref totalHP, ref totalMana, ref totalDamage, ref totalDefense);

        // Apply equipment stats as bonuses (additive to base)
        playerStats.maxHP += totalHP;
        playerStats.maxMana += totalMana;
        playerStats.attackDamage += totalDamage;
        playerStats.defense += totalDefense;

        // Note: A more robust system would separate base stats from equipment bonuses
        // and recalculate on every equip/unequip.
    }

    private void SumEquipmentStats(InventorySlot slot,
        ref float str, ref float dex, ref float intel,
        ref float hp, ref float mana, ref float dmg, ref float def)
    {
        if (slot == null || slot.IsEmpty) return;

        ItemData item = slot.item;
        int lvl = slot.upgradeLevel;

        str += item.GetUpgradedStat(item.strengthBonus, lvl);
        dex += item.GetUpgradedStat(item.dexterityBonus, lvl);
        intel += item.GetUpgradedStat(item.intelligenceBonus, lvl);
        hp += item.GetUpgradedStat(item.healthBonus, lvl);
        mana += item.GetUpgradedStat(item.manaBonus, lvl);
        dmg += item.GetUpgradedStat(item.baseDamage, lvl);
        def += item.GetUpgradedStat(item.baseDefense, lvl);
    }

    public InventorySlot GetEquippedSlot(EquipmentSlotType type)
    {
        return GetEquipmentSlot(type);
    }

    #endregion
}
