/**
 * Google Gemini REST API yardımcısı.
 * Yapılandırma: GEMINI_API_KEY env değişkeni gereklidir.
 */

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

/**
 * Gemini yanıtından markdown code block'larını temizleyip saf JSON döndürür.
 */
function extractJson(raw: string): string {
  // ```json ... ``` veya ``` ... ``` bloklarını temizle
  const stripped = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  return stripped || "{}";
}

export async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY env değişkeni eksik");

  const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
      },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API hatası (${res.status}): ${err.slice(0, 500)}`);
  }

  const data = await res.json();
  const text: string =
    data.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
  return extractJson(text);
}
