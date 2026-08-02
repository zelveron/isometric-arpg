using UnityEngine;

/// <summary>
/// Programmatically binds animation clips to the Unity Animator Controller.
/// Phase 1 (primitives): No-op. Phase 2: Binds Idle/Run/Attack/Skill/Die/Hit clips.
/// </summary>
[RequireComponent(typeof(Animator))]
public class DynamicAnimatorBinder : MonoBehaviour
{
    [Header("Animation Clips")]
    public AnimationClip idleClip;
    public AnimationClip runClip;
    public AnimationClip attackClip;
    public AnimationClip skillClip;
    public AnimationClip dieClip;
    public AnimationClip hitClip;

    [Header("Settings")]
    [SerializeField] private bool bindOnStart = true;

    private Animator animator;

    private void Awake()
    {
        animator = GetComponent<Animator>();
    }

    private void Start()
    {
        if (bindOnStart)
            BindAnimations();
    }

    /// <summary>
    /// Binds animation clips by name matching.
    /// Uses the AnimatorOverrideController indexer (no KeyValuePair).
    /// </summary>
    public void BindAnimations()
    {
        if (animator == null)
            animator = GetComponent<Animator>();

        if (animator == null || animator.runtimeAnimatorController == null)
            return;

        var overrideController = new AnimatorOverrideController(animator.runtimeAnimatorController);

        // Try to bind clips by common state names
        TryBind(overrideController, "idle", idleClip);
        TryBind(overrideController, "run", runClip);
        TryBind(overrideController, "walk", runClip);
        TryBind(overrideController, "attack", attackClip);
        TryBind(overrideController, "skill", skillClip);
        TryBind(overrideController, "die", dieClip);
        TryBind(overrideController, "death", dieClip);
        TryBind(overrideController, "hit", hitClip);
        TryBind(overrideController, "hurt", hitClip);

        animator.runtimeAnimatorController = overrideController;
    }

    private void TryBind(AnimatorOverrideController controller, string stateName, AnimationClip replacement)
    {
        if (replacement == null) return;

        // Find the original clip that contains this state name
        AnimationClip original = FindClipByName(controller, stateName);
        if (original != null)
        {
            controller[original] = replacement;
        }
    }

    private AnimationClip FindClipByName(AnimatorOverrideController controller, string partialName)
    {
        // Iterate through animation clips in the controller
        var clips = controller.animationClips;
        foreach (var clip in clips)
        {
            if (clip != null && clip.name.ToLower().Contains(partialName.ToLower()))
                return clip;
        }
        return null;
    }
}
