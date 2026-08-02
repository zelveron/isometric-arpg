using System;
using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// A single entry in a drop table with a weighted probability.
/// </summary>
[Serializable]
public class DropEntry
{
    public ItemData item;
    [Range(0f, 1f)]
    [Tooltip("Probability weight (0 to 1). Higher = more likely.")]
    public float weight = 0.1f;
    [Tooltip("Minimum quantity dropped.")]
    public int minQuantity = 1;
    [Tooltip("Maximum quantity dropped.")]
    public int maxQuantity = 1;
}

/// <summary>
/// ScriptableObject drop table: probability-based loot calculator.
/// Create via: Assets > Create > Data > Drop Table
/// </summary>
[CreateAssetMenu(fileName = "NewDropTable", menuName = "Data/Drop Table")]
public class DropTable : ScriptableObject
{
    [Header("Drop Settings")]
    [Tooltip("Chance that ANY item drops at all (0-1).")]
    [Range(0f, 1f)]
    public float baseDropChance = 0.3f;

    [Tooltip("Maximum number of different item types that can drop at once.")]
    public int maxDropTypes = 3;

    [Header("Drop Pool")]
    public List<DropEntry> entries = new List<DropEntry>();

    /// <summary>
    /// Calculates which items drop based on weighted probabilities.
    /// Returns a list of (ItemData, quantity) tuples.
    /// </summary>
    public List<(ItemData item, int quantity)> CalculateDrops()
    {
        List<(ItemData, int)> drops = new List<(ItemData, int)>();

        if (entries.Count == 0) return drops;

        // Roll for base drop chance
        if (UnityEngine.Random.value > baseDropChance)
            return drops;

        // Calculate total weight
        float totalWeight = 0f;
        foreach (var entry in entries)
            totalWeight += entry.weight;

        if (totalWeight <= 0f) return drops;

        int typesDropped = 0;
        // Shuffle entries to avoid bias
        List<DropEntry> shuffled = new List<DropEntry>(entries);
        Shuffle(shuffled);

        foreach (var entry in shuffled)
        {
            if (typesDropped >= maxDropTypes) break;

            float roll = UnityEngine.Random.value * totalWeight;
            if (roll <= entry.weight)
            {
                int qty = UnityEngine.Random.Range(entry.minQuantity, entry.maxQuantity + 1);
                drops.Add((entry.item, qty));
                typesDropped++;
            }
        }

        return drops;
    }

    private void Shuffle<T>(List<T> list)
    {
        for (int i = list.Count - 1; i > 0; i--)
        {
            int j = UnityEngine.Random.Range(0, i + 1);
            T temp = list[i];
            list[i] = list[j];
            list[j] = temp;
        }
    }
}
