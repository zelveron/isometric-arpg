using UnityEngine;

/// <summary>
/// Manages VFX/particle effect instantiation at designated hook points
/// (weapon trail, skill cast, hit impact, death effect).
/// </summary>
public class VFXHook : MonoBehaviour
{
    [Header("Hook Points")]
    [SerializeField] private Transform weaponCastPoint;
    [SerializeField] private Transform hitImpactPoint;
    [SerializeField] private Transform deathEffectPoint;
    [SerializeField] private Transform footstepPoint;

    [Header("VFX Prefabs")]
    [SerializeField] private GameObject weaponTrailVFX;
    [SerializeField] private GameObject hitImpactVFX;
    [SerializeField] private GameObject deathVFX;
    [SerializeField] private GameObject levelUpVFX;
    [SerializeField] private GameObject upgradeSuccessVFX;
    [SerializeField] private GameObject upgradeFailVFX;

    [Header("Audio")]
    [SerializeField] private AudioSource audioSource;
    [SerializeField] private AudioClip attackSFX;
    [SerializeField] private AudioClip hitSFX;
    [SerializeField] private AudioClip deathSFX;
    [SerializeField] private AudioClip skillCastSFX;

    private Transform defaultCastPoint;

    private void Awake()
    {
        if (defaultCastPoint == null)
            defaultCastPoint = transform;

        if (audioSource == null)
            audioSource = GetComponent<AudioSource>();
    }

    /// <summary>
    /// Refreshes bone references from the VisualIntegrationManager.
    /// </summary>
    public void RefreshBoneReferences(VisualIntegrationManager visualMgr)
    {
        if (visualMgr == null) return;

        weaponCastPoint = visualMgr.GetWeaponBone() ?? defaultCastPoint;
        hitImpactPoint = visualMgr.GetHandBone() ?? defaultCastPoint;
        deathEffectPoint = visualMgr.GetHeadBone() ?? transform;
        footstepPoint = transform;
    }

    #region VFX Playback

    /// <summary>
    /// Plays the weapon trail VFX at the weapon cast point.
    /// </summary>
    public GameObject PlayWeaponTrail()
    {
        return PlayVFX(weaponTrailVFX, weaponCastPoint);
    }

    /// <summary>
    /// Plays hit impact VFX at the hit point.
    /// </summary>
    public GameObject PlayHitImpact(Vector3? customPosition = null)
    {
        Transform spawnPoint = customPosition.HasValue ? null : hitImpactPoint;
        Vector3 pos = customPosition ?? (hitImpactPoint != null ? hitImpactPoint.position : transform.position);
        return PlayVFX(hitImpactVFX, spawnPoint, pos);
    }

    /// <summary>
    /// Plays death VFX.
    /// </summary>
    public GameObject PlayDeathEffect()
    {
        return PlayVFX(deathVFX, deathEffectPoint);
    }

    /// <summary>
    /// Plays level-up celebration VFX.
    /// </summary>
    public GameObject PlayLevelUpEffect()
    {
        return PlayVFX(levelUpVFX, transform);
    }

    /// <summary>
    /// Plays upgrade success VFX.
    /// </summary>
    public GameObject PlayUpgradeSuccess()
    {
        return PlayVFX(upgradeSuccessVFX, transform);
    }

    /// <summary>
    /// Plays upgrade failure VFX.
    /// </summary>
    public GameObject PlayUpgradeFail()
    {
        return PlayVFX(upgradeFailVFX, transform);
    }

    #endregion

    #region Sound Playback

    public void PlayAttackSound()
    {
        PlaySound(attackSFX);
    }

    public void PlayHitSound()
    {
        PlaySound(hitSFX);
    }

    public void PlayDeathSound()
    {
        PlaySound(deathSFX);
    }

    public void PlaySkillCastSound()
    {
        PlaySound(skillCastSFX);
    }

    #endregion

    #region Helpers

    private GameObject PlayVFX(GameObject vfxPrefab, Transform parent, Vector3? overridePosition = null)
    {
        if (vfxPrefab == null) return null;

        Vector3 pos = overridePosition ?? (parent != null ? parent.position : transform.position);
        Quaternion rot = parent != null ? parent.rotation : Quaternion.identity;

        GameObject vfx = Instantiate(vfxPrefab, pos, rot);

        // Auto-destroy particle systems
        ParticleSystem ps = vfx.GetComponent<ParticleSystem>();
        if (ps != null)
        {
            Destroy(vfx, ps.main.duration + ps.main.startLifetime.constantMax);
        }
        else
        {
            // Check children for particle systems
            ParticleSystem[] childPS = vfx.GetComponentsInChildren<ParticleSystem>();
            float maxDuration = 2f;
            foreach (var cps in childPS)
            {
                float dur = cps.main.duration + cps.main.startLifetime.constantMax;
                if (dur > maxDuration) maxDuration = dur;
            }
            Destroy(vfx, maxDuration);
        }

        return vfx;
    }

    private void PlaySound(AudioClip clip)
    {
        if (clip == null) return;

        if (audioSource != null)
        {
            audioSource.PlayOneShot(clip);
        }
        else
        {
            AudioSource.PlayClipAtPoint(clip, transform.position);
        }
    }

    #endregion
}
