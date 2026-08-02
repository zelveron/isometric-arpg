using UnityEngine;

/// <summary>
/// Isometric camera that smoothly follows the player.
/// Rotation: X=45, Y=45, Z=0 (standard isometric view).
/// </summary>
public class SmoothCameraFollow : MonoBehaviour
{
    [Header("Target")]
    [SerializeField] private Transform target;
    [SerializeField] private Vector3 offset = new Vector3(0f, 12f, -10f);

    [Header("Smoothing")]
    [SerializeField] private float followSpeed = 8f;
    [SerializeField] private float rotationSpeed = 5f;

    [Header("Isometric Settings")]
    [SerializeField] private Vector3 isoRotation = new Vector3(45f, 45f, 0f);

    [Header("Look Ahead")]
    [SerializeField] private bool useLookAhead = true;
    [SerializeField] private float lookAheadDistance = 3f;
    [SerializeField] private float lookAheadSmooth = 5f;

    private Vector3 currentLookAhead;
    private Vector3 lastTargetPosition;

    private void Start()
    {
        if (target != null)
        {
            transform.position = target.position + offset;
            transform.rotation = Quaternion.Euler(isoRotation);
            lastTargetPosition = target.position;
        }
    }

    private void LateUpdate()
    {
        if (target == null)
        {
            // Auto-find player if not assigned
            GameObject player = GameObject.FindGameObjectWithTag("Player");
            if (player != null) target = player.transform;
            else return;
        }

        // Look-ahead based on movement direction
        if (useLookAhead)
        {
            Vector3 moveDelta = target.position - lastTargetPosition;
            Vector3 targetLookAhead = moveDelta.normalized * lookAheadDistance;
            currentLookAhead = Vector3.Lerp(currentLookAhead, targetLookAhead, lookAheadSmooth * Time.deltaTime);
            lastTargetPosition = target.position;
        }

        // Desired position
        Vector3 desiredPos = target.position + offset + currentLookAhead;

        // Smooth follow
        transform.position = Vector3.Lerp(transform.position, desiredPos, followSpeed * Time.deltaTime);

        // Smooth rotation
        Quaternion desiredRot = Quaternion.Euler(isoRotation);
        transform.rotation = Quaternion.Slerp(transform.rotation, desiredRot, rotationSpeed * Time.deltaTime);
    }

    /// <summary>
    /// Assign the camera target at runtime.
    /// </summary>
    public void SetTarget(Transform newTarget)
    {
        target = newTarget;
        lastTargetPosition = target.position;
    }
}
