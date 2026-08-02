using UnityEngine;
using TMPro;
using System.Collections;

/// <summary>
/// Singleton manager for world-space floating damage numbers.
/// </summary>
public class DamageTextManager : MonoBehaviour
{
    public static DamageTextManager Instance { get; private set; }

    [Header("Prefab")]
    [SerializeField] private GameObject damageTextPrefab;

    [Header("Settings")]
    [SerializeField] private float floatSpeed = 2f;
    [SerializeField] private float fadeDuration = 1f;
    [SerializeField] private float lifetime = 1.5f;
    [SerializeField] private Vector3 randomOffset = new Vector3(0.5f, 0f, 0.5f);

    [Header("Colors")]
    [SerializeField] private Color normalDamageColor = Color.white;
    [SerializeField] private Color critDamageColor = Color.yellow;
    [SerializeField] private Color healColor = Color.green;

    private void Awake()
    {
        if (Instance == null)
        {
            Instance = this;
        }
        else
        {
            Destroy(gameObject);
        }
    }

    /// <summary>
    /// Shows a floating damage/heal number at a world position.
    /// </summary>
    public void ShowDamage(Vector3 worldPosition, float amount, bool isCrit = false)
    {
        if (damageTextPrefab == null)
        {
            // Fallback: create TextMeshPro dynamically
            CreateDynamicText(worldPosition, amount, isCrit, false);
            return;
        }

        Vector3 offsetPos = worldPosition + new Vector3(
            Random.Range(-randomOffset.x, randomOffset.x),
            0f,
            Random.Range(-randomOffset.z, randomOffset.z)
        );

        GameObject textObj = Instantiate(damageTextPrefab, offsetPos, Quaternion.identity, transform);
        TextMeshPro tmp = textObj.GetComponent<TextMeshPro>();
        if (tmp != null)
        {
            tmp.text = amount > 0 ? $"-{Mathf.RoundToInt(amount)}" : $"+{Mathf.RoundToInt(-amount)}";
            tmp.color = isCrit ? critDamageColor : (amount > 0 ? normalDamageColor : healColor);
        }

        StartCoroutine(FloatAndFade(textObj));
    }

    private void CreateDynamicText(Vector3 worldPos, float amount, bool isCrit, bool isHeal)
    {
        GameObject textObj = new GameObject("DamageText");
        textObj.transform.position = worldPos;
        textObj.transform.SetParent(transform);

        TextMeshPro tmp = textObj.AddComponent<TextMeshPro>();
        tmp.text = Mathf.RoundToInt(amount).ToString();
        tmp.fontSize = 4;
        tmp.alignment = TextAlignmentOptions.Center;
        tmp.color = isCrit ? critDamageColor : normalDamageColor;

        StartCoroutine(FloatAndFade(textObj));
    }

    private IEnumerator FloatAndFade(GameObject textObj)
    {
        TextMeshPro tmp = textObj.GetComponent<TextMeshPro>();
        float elapsed = 0f;
        Vector3 startPos = textObj.transform.position;

        while (elapsed < lifetime)
        {
            elapsed += Time.deltaTime;

            // Float upward
            textObj.transform.position = startPos + Vector3.up * floatSpeed * elapsed;

            // Fade out near the end
            if (tmp != null && elapsed > lifetime - fadeDuration)
            {
                float alpha = 1f - ((elapsed - (lifetime - fadeDuration)) / fadeDuration);
                tmp.color = new Color(tmp.color.r, tmp.color.g, tmp.color.b, alpha);
            }

            yield return null;
        }

        Destroy(textObj);
    }
}
