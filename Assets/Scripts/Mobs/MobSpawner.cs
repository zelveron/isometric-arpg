using System.Collections.Generic;
using UnityEngine;
using System.Collections;

/// <summary>
/// Slot Manager: spawns up to N mobs in a defined zone with respawn timers.
/// Knight Online-style mob slot farming system.
/// </summary>
public class MobSpawner : MonoBehaviour
{
    [Header("Spawn Settings")]
    [SerializeField] private MobData mobData;
    [SerializeField] private int maxMobs = 5;
    [SerializeField] private float respawnDelay = 5f;
    [SerializeField] private Vector3 spawnZoneSize = new Vector3(10f, 0f, 10f);

    [Header("Visual (Phase 1)")]
    [SerializeField] private GameObject mobPrefab; // Primitive-based prefab

    [Header("Debug")]
    [SerializeField] private bool showSpawnZone = true;

    private List<MobAI> activeMobs = new List<MobAI>();
    private List<MobAI> deadMobs = new List<MobAI>();
    private int totalSpawned;

    private void Start()
    {
        // Initial spawn
        for (int i = 0; i < maxMobs; i++)
        {
            SpawnMob();
        }
    }

    /// <summary>
    /// Spawns a single mob at a random position within the zone.
    /// </summary>
    public MobAI SpawnMob()
    {
        Vector3 spawnPos = GetRandomSpawnPosition();

        GameObject mobObj;
        if (mobPrefab != null)
        {
            mobObj = Instantiate(mobPrefab, spawnPos, Quaternion.identity, transform);
        }
        else
        {
            // Phase 1: Create primitive placeholder (Capsule or Cube)
            mobObj = CreatePrimitiveMob(spawnPos);
        }

        MobAI mobAI = mobObj.GetComponent<MobAI>();
        if (mobAI == null)
            mobAI = mobObj.AddComponent<MobAI>();

        mobAI.Initialize(mobData);
        string mobName = mobData != null ? mobData.mobName : "Mob";
        mobObj.name = $"{mobName}_{++totalSpawned}";

        activeMobs.Add(mobAI);
        deadMobs.Remove(mobAI);

        return mobAI;
    }

    /// <summary>
    /// Creates a primitive-based mob placeholder (Phase 1).
    /// </summary>
    private GameObject CreatePrimitiveMob(Vector3 position)
    {
        GameObject mob = GameObject.CreatePrimitive(PrimitiveType.Cube);
        mob.transform.position = position;
        mob.transform.localScale = new Vector3(1f, 2f, 1f);
        mob.transform.SetParent(transform);

        // Add components
        mob.AddComponent<CharacterController>();
        mob.AddComponent<CharacterStats>();

        // Set material color (red-ish for enemies)
        Renderer rend = mob.GetComponent<Renderer>();
        if (rend != null)
        {
            Shader shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            rend.material = new Material(shader);
            rend.material.color = new Color(1f, 0.3f, 0.3f);
        }

        return mob;
    }

    /// <summary>
    /// Called by MobAI when a mob dies. Schedules respawn.
    /// </summary>
    public void OnMobDied(MobAI mob)
    {
        activeMobs.Remove(mob);
        deadMobs.Add(mob);
        StartCoroutine(RespawnAfterDelay(mob));
    }

    private IEnumerator RespawnAfterDelay(MobAI deadMob)
    {
        yield return new WaitForSeconds(respawnDelay);

        deadMobs.Remove(deadMob);

        // Only respawn if we haven't hit the cap
        if (activeMobs.Count < maxMobs)
        {
            SpawnMob();
        }
    }

    /// <summary>
    /// Returns a random position within the spawn zone.
    /// </summary>
    private Vector3 GetRandomSpawnPosition()
    {
        Vector3 halfSize = spawnZoneSize * 0.5f;
        float x = Random.Range(-halfSize.x, halfSize.x);
        float z = Random.Range(-halfSize.z, halfSize.z);
        return transform.position + new Vector3(x, 0f, z);
    }

    /// <summary>
    /// Returns the number of currently active (alive) mobs.
    /// </summary>
    public int ActiveMobCount => activeMobs.Count;

    private void OnDrawGizmos()
    {
        if (!showSpawnZone) return;

        Gizmos.color = new Color(0f, 1f, 0f, 0.2f);
        Gizmos.DrawCube(transform.position, spawnZoneSize);
        Gizmos.color = Color.green;
        Gizmos.DrawWireCube(transform.position, spawnZoneSize);
    }
}
