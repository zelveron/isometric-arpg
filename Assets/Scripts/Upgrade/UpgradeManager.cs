using UnityEngine;
using System.Collections;

/// <summary>
/// Anvil Upgrade System (Knight Online style).
/// Combines a weapon/armor with a Blessed Upgrade Scroll (BUS).
/// Calculates success rates from +0 → +8. On failure: destroy or downgrade.
/// </summary>
public class UpgradeManager : MonoBehaviour
{
    public static UpgradeManager Instance { get; private set; }

    [Header("Upgrade Success Rates (0 to 1)")]
    [Tooltip("Success rate for each upgrade level (+0→+1 is index 0, +7→+8 is index 7).")]
    [SerializeField] private float[] baseSuccessRates = new float[]
    {
        1.00f,  // +0 → +1: 100%
        0.95f,  // +1 → +2: 95%
        0.85f,  // +2 → +3: 85%
        0.70f,  // +3 → +4: 70%
        0.55f,  // +4 → +5: 55%
        0.35f,  // +5 → +6: 35%
        0.20f,  // +6 → +7: 20%
        0.08f,  // +7 → +8: 8%
    };

    [Header("Failure Consequences")]
    [Tooltip("At which upgrade level does failure start destroying the item?")]
    [SerializeField] private int destroyThreshold = 4; // +4 and above: item can break
    [Tooltip("Chance item is destroyed on failure (otherwise downgraded).")]
    [Range(0f, 1f)]
    [SerializeField] private float destroyChanceOnFail = 0.5f;

    [Header("Visual Feedback")]
    [SerializeField] private GameObject upgradeSuccessVFX;
    [SerializeField] private GameObject upgradeFailVFX;
    [SerializeField] private GameObject upgradeDestroyVFX;
    [SerializeField] private AudioClip successSFX;
    [SerializeField] private AudioClip failSFX;
    [SerializeField] private AudioClip destroySFX;

    // Events
    public System.Action<UpgradeResult> onUpgradeComplete;

    public enum UpgradeResult
    {
        Success,
        Fail,
        Destroyed,
        Downgraded,
        NoScroll,
        MaxLevel,
        InvalidItem
    }

    private void Awake()
    {
        if (Instance == null)
            Instance = this;
        else
            Destroy(gameObject);
    }

    /// <summary>
    /// Attempts to upgrade an item using a Blessed Upgrade Scroll.
    /// </summary>
    /// <param name="itemSlot">The inventory slot containing the item to upgrade.</param>
    /// <param name="scrollSlot">The inventory slot containing the BUS.</param>
    /// <returns>The result of the upgrade attempt.</returns>
    public UpgradeResult AttemptUpgrade(InventorySlot itemSlot, InventorySlot scrollSlot)
    {
        if (itemSlot == null || itemSlot.IsEmpty)
            return UpgradeResult.InvalidItem;

        if (itemSlot.item.itemType != ItemType.Weapon && itemSlot.item.itemType != ItemType.Armor)
            return UpgradeResult.InvalidItem;

        if (itemSlot.upgradeLevel >= itemSlot.item.maxUpgradeLevel)
            return UpgradeResult.MaxLevel;

        if (scrollSlot == null || scrollSlot.IsEmpty || scrollSlot.item.itemType != ItemType.Scroll)
            return UpgradeResult.NoScroll;

        // Calculate success rate
        int currentLevel = itemSlot.upgradeLevel;
        float baseRate = currentLevel < baseSuccessRates.Length ? baseSuccessRates[currentLevel] : 0.05f;

        // Add scroll bonus
        float scrollBonus = scrollSlot.item.scrollSuccessBonus;
        float finalRate = Mathf.Clamp01(baseRate + scrollBonus);

        // Consume the scroll
        int scrollIndex = InventoryManager.Instance.inventorySlots.IndexOf(scrollSlot);
        if (scrollIndex >= 0)
            InventoryManager.Instance.RemoveItem(scrollIndex, 1);

        // Roll for success
        float roll = Random.value;
        bool success = roll <= finalRate;

        if (success)
        {
            // Upgrade successful!
            itemSlot.upgradeLevel++;
            InventoryManager.Instance.ApplyEquipmentStats();
            InventoryManager.Instance.onInventoryChanged?.Invoke();

            PlayFeedback(UpgradeResult.Success);
            onUpgradeComplete?.Invoke(UpgradeResult.Success);
            return UpgradeResult.Success;
        }
        else
        {
            // Upgrade failed
            if (currentLevel >= destroyThreshold)
            {
                // Item can be destroyed or downgraded
                if (Random.value <= destroyChanceOnFail)
                {
                    // Destroy the item
                    int itemIndex = InventoryManager.Instance.inventorySlots.IndexOf(itemSlot);
                    if (itemIndex >= 0)
                        InventoryManager.Instance.RemoveItem(itemIndex, itemSlot.quantity);

                    InventoryManager.Instance.onInventoryChanged?.Invoke();
                    PlayFeedback(UpgradeResult.Destroyed);
                    onUpgradeComplete?.Invoke(UpgradeResult.Destroyed);
                    return UpgradeResult.Destroyed;
                }
                else
                {
                    // Downgrade
                    itemSlot.upgradeLevel = Mathf.Max(0, itemSlot.upgradeLevel - 1);
                    InventoryManager.Instance.ApplyEquipmentStats();
                    InventoryManager.Instance.onInventoryChanged?.Invoke();

                    PlayFeedback(UpgradeResult.Downgraded);
                    onUpgradeComplete?.Invoke(UpgradeResult.Downgraded);
                    return UpgradeResult.Downgraded;
                }
            }
            else
            {
                // Below destroy threshold: just downgrade
                itemSlot.upgradeLevel = Mathf.Max(0, itemSlot.upgradeLevel - 1);
                InventoryManager.Instance.ApplyEquipmentStats();
                InventoryManager.Instance.onInventoryChanged?.Invoke();

                PlayFeedback(UpgradeResult.Downgraded);
                onUpgradeComplete?.Invoke(UpgradeResult.Downgraded);
                return UpgradeResult.Downgraded;
            }
        }
    }

    /// <summary>
    /// Returns the success rate for upgrading from the current level.
    /// </summary>
    public float GetSuccessRate(int currentUpgradeLevel, float scrollBonus = 0f)
    {
        if (currentUpgradeLevel < 0 || currentUpgradeLevel >= baseSuccessRates.Length)
            return 0.05f;

        float baseRate = baseSuccessRates[currentUpgradeLevel];
        return Mathf.Clamp01(baseRate + scrollBonus);
    }

    #region Visual Feedback

    private void PlayFeedback(UpgradeResult result)
    {
        switch (result)
        {
            case UpgradeResult.Success:
                if (upgradeSuccessVFX != null)
                    Instantiate(upgradeSuccessVFX, Vector3.zero, Quaternion.identity);
                if (successSFX != null)
                    AudioSource.PlayClipAtPoint(successSFX, Camera.main.transform.position);
                break;

            case UpgradeResult.Destroyed:
                if (upgradeDestroyVFX != null)
                    Instantiate(upgradeDestroyVFX, Vector3.zero, Quaternion.identity);
                if (destroySFX != null)
                    AudioSource.PlayClipAtPoint(destroySFX, Camera.main.transform.position);
                break;

            case UpgradeResult.Downgraded:
            case UpgradeResult.Fail:
                if (upgradeFailVFX != null)
                    Instantiate(upgradeFailVFX, Vector3.zero, Quaternion.identity);
                if (failSFX != null)
                    AudioSource.PlayClipAtPoint(failSFX, Camera.main.transform.position);
                break;
        }
    }

    #endregion
}
