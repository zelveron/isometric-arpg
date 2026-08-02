using System;

/// <summary>
/// Represents a single item instance in the inventory with its upgrade level.
/// </summary>
[Serializable]
public class InventorySlot
{
    public ItemData item;
    public int quantity;
    public int upgradeLevel; // 0 to +8

    public bool IsEmpty => item == null || quantity <= 0;

    public InventorySlot(ItemData itemData, int qty = 1, int upgradeLvl = 0)
    {
        item = itemData;
        quantity = qty;
        upgradeLevel = upgradeLvl;
    }

    public void Clear()
    {
        item = null;
        quantity = 0;
        upgradeLevel = 0;
    }
}
