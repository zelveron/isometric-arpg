using UnityEngine;

/// <summary>
/// Player movement via legacy Input system (WASD/arrows + UI Joystick).
/// </summary>
[RequireComponent(typeof(CharacterController))]
[RequireComponent(typeof(CharacterStats))]
public class PlayerController : MonoBehaviour
{
    [Header("Movement")]
    [SerializeField] private float moveSpeed = 6f;
    [SerializeField] private float acceleration = 15f;
    [SerializeField] private float rotationSpeed = 720f;

    [Header("Grounding")]
    [SerializeField] private LayerMask groundMask = ~0;
    [SerializeField] private float gravity = -20f;

    // Joystick input
    private Vector2 moveInput;
    private Vector3 currentVelocity;
    private float verticalVelocity;

    // Components
    private CharacterController characterController;
    private CharacterStats stats;
    private Animator animator;

    // Public properties
    public Vector3 MoveDirection { get; private set; }
    public bool IsMoving => moveInput.magnitude > 0.1f;

    private void Awake()
    {
        characterController = GetComponent<CharacterController>();
        stats = GetComponent<CharacterStats>();
        animator = GetComponentInChildren<Animator>();
    }

    /// <summary>
    /// Set move input directly from a UI Joystick script or keyboard.
    /// </summary>
    public void SetMoveInput(Vector2 input)
    {
        moveInput = input;
    }

    private void Update()
    {
        // Read keyboard input (WASD / Arrow keys)
        float kbX = Input.GetAxis("Horizontal");
        float kbY = Input.GetAxis("Vertical");
        if (Mathf.Abs(kbX) > 0.1f || Mathf.Abs(kbY) > 0.1f)
        {
            moveInput = new Vector2(kbX, kbY);
        }

        ApplyGravity();
        HandleMovement();
        HandleRotation();
        UpdateAnimator();
    }

    private void HandleMovement()
    {
        // Convert isometric input to world-space direction
        Vector3 inputDir = IsometricToWorld(moveInput);
        MoveDirection = inputDir;

        float effectiveSpeed = moveSpeed;
        if (stats != null)
            effectiveSpeed = moveSpeed * (1f + stats.dexterity * 0.01f);

        Vector3 targetVelocity = inputDir * effectiveSpeed;
        currentVelocity = Vector3.Lerp(currentVelocity, targetVelocity, acceleration * Time.deltaTime);
        currentVelocity.y = verticalVelocity;

        characterController.Move(currentVelocity * Time.deltaTime);
    }

    /// <summary>
    /// Converts 2D joystick input into isometric world direction.
    /// Isometric: camera is rotated 45° on Y, looking down at ~45°.
    /// Forward = up-right on screen, Right = down-right on screen.
    /// </summary>
    private Vector3 IsometricToWorld(Vector2 input)
    {
        if (input.magnitude < 0.05f) return Vector3.zero;

        // Isometric axes: forward goes north-east, right goes south-east
        Vector3 isoForward = new Vector3(1f, 0f, 1f).normalized;   // NE
        Vector3 isoRight = new Vector3(1f, 0f, -1f).normalized;     // SE

        return (isoForward * input.y + isoRight * input.x).normalized;
    }

    private void HandleRotation()
    {
        if (MoveDirection.magnitude < 0.1f) return;

        Quaternion targetRot = Quaternion.LookRotation(MoveDirection);
        transform.rotation = Quaternion.RotateTowards(
            transform.rotation, targetRot, rotationSpeed * Time.deltaTime);
    }

    private void ApplyGravity()
    {
        if (characterController.isGrounded)
        {
            verticalVelocity = -2f; // Small downward force to stay grounded
        }
        else
        {
            verticalVelocity += gravity * Time.deltaTime;
        }
    }

    private void UpdateAnimator()
    {
        if (animator == null) return;
        float speed = moveInput.magnitude;
        animator.SetFloat("Speed", speed);
    }

    /// <summary>
    /// Returns the player's current position (for mob targeting / camera).
    /// </summary>
    public Vector3 GetPosition() => transform.position;

    /// <summary>
    /// Current effective move speed including stat bonuses.
    /// </summary>
    public float GetEffectiveSpeed()
    {
        float s = moveSpeed;
        if (stats != null) s *= (1f + stats.dexterity * 0.01f);
        return s;
    }
}
