using UnityEngine;

/// <summary>
/// Attached to loot pickup objects in the world.
/// Player walks over them to collect items into inventory.
/// </summary>
[RequireComponent(typeof(SphereCollider))]
public class LootPickup : MonoBehaviour
{
    public ItemData Item { get; private set; }
    public int Quantity { get; private set; }

    [SerializeField] private float pickupRadius = 1.5f;
    [SerializeField] private float despawnTime = 60f;
    [SerializeField] private float bobSpeed = 2f;
    [SerializeField] private float bobHeight = 0.3f;

    private float elapsed;
    private Vector3 startPosition;

    public void Initialize(ItemData item, int quantity)
    {
        Item = item;
        Quantity = quantity;
        startPosition = transform.position;

        // Setup collider
        SphereCollider col = GetComponent<SphereCollider>();
        col.isTrigger = true;
        col.radius = pickupRadius;

        // Auto-destroy after despawn time
        Destroy(gameObject, despawnTime);
    }

    private void Update()
    {
        elapsed += Time.deltaTime;

        // Bobbing animation
        float bob = Mathf.Sin(elapsed * bobSpeed) * bobHeight;
        transform.position = startPosition + Vector3.up * bob;

        // Spin
        transform.Rotate(Vector3.up, 60f * Time.deltaTime);
    }

    private void OnTriggerEnter(Collider other)
    {
        if (other.CompareTag("Player"))
        {
            InventoryManager inventory = InventoryManager.Instance;
            if (inventory != null)
            {
                bool added = inventory.AddItem(Item, Quantity);
                if (added)
                {
                    // TODO: Play pickup sound/VFX (Phase 2)
                    Destroy(gameObject);
                }
            }
        }
    }
}
