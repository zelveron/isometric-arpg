using UnityEngine;
using TMPro;

/// <summary>
/// World-space health bar that follows a character.
/// Attach to a Canvas child of the character.
/// </summary>
public class HealthBarUI : MonoBehaviour
{
    [SerializeField] private RectTransform fillRect;
    [SerializeField] private TextMeshProUGUI nameText;
    [SerializeField] private TextMeshProUGUI levelText;

    [Header("Settings")]
    [SerializeField] private Vector3 worldOffset = new Vector3(0f, 2.5f, 0f);
    [SerializeField] private bool alwaysFaceCamera = true;

    private Transform target;
    private Camera mainCamera;

    public void Initialize(Transform targetTransform, string displayName, int level)
    {
        target = targetTransform;
        mainCamera = Camera.main;

        if (nameText != null) nameText.text = displayName;
        if (levelText != null) levelText.text = $"Lv.{level}";
    }

    public void SetFill(float percent)
    {
        if (fillRect != null)
            fillRect.localScale = new Vector3(Mathf.Clamp01(percent), 1f, 1f);
    }

    private void LateUpdate()
    {
        if (target == null) return;

        transform.position = target.position + worldOffset;

        if (alwaysFaceCamera && mainCamera != null)
        {
            transform.forward = mainCamera.transform.forward;
        }
    }
}
