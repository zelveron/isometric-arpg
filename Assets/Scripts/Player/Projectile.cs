using UnityEngine;

/// <summary>
/// Interface for any object that can take damage.
/// </summary>
public interface IDamageable
{
    void TakeDamage(float damage, GameObject source);
    Transform GetTransform();
}

/// <summary>
/// Generic projectile component used by the SkillSystem.
/// Moves in a straight line and damages the first IDamageable it hits.
/// </summary>
[RequireComponent(typeof(SphereCollider))]
public class Projectile : MonoBehaviour
{
    private SkillData skillData;
    private Vector3 direction;
    private GameObject owner;
    private float lifetime = 5f;
    private float elapsed;

    public void Initialize(SkillData skill, Vector3 dir, GameObject ownerObj)
    {
        skillData = skill;
        direction = dir;
        owner = ownerObj;
        elapsed = 0f;

        // Set up collider
        SphereCollider col = GetComponent<SphereCollider>();
        col.isTrigger = true;
        col.radius = 0.3f;

        // Destroy after lifetime
        Destroy(gameObject, lifetime);
    }

    private void Update()
    {
        if (skillData == null) return;

        transform.position += direction * skillData.projectileSpeed * Time.deltaTime;
        elapsed += Time.deltaTime;

        if (elapsed >= lifetime)
        {
            Destroy(gameObject);
        }
    }

    private void OnTriggerEnter(Collider other)
    {
        if (other.gameObject == owner) return;

        IDamageable damageable = other.GetComponent<IDamageable>();
        if (damageable != null)
        {
            float dmg = skillData.damage;
            // Bonus from owner's stats if available
            CharacterStats ownerStats = owner?.GetComponent<CharacterStats>();
            if (ownerStats != null)
                dmg += ownerStats.strength * 0.3f;

            damageable.TakeDamage(dmg, owner);

            // Hit VFX
            if (skillData.hitVFXPrefab != null)
            {
                Instantiate(skillData.hitVFXPrefab, transform.position, Quaternion.identity);
            }

            Destroy(gameObject);
        }
    }
}
