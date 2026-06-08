/**
 * Gemini destekli planlama fonksiyonları.
 * predictSizes, suggestForBlockers ve suggestSprintGoal'ın yerini alır.
 */

import type {
  BlockerSuggestion,
  JiraTask,
  PredictiveSize,
  Sprint,
  StoryPoint,
} from "@/lib/types";
import { callGemini } from "./gemini";
import { predictSizes } from "./sizing";
import { suggestForBlockers } from "./blockers";
import { suggestSprintGoal, type SprintGoalSuggestion } from "./goal";

const FIBONACCI: StoryPoint[] = [1, 2, 3, 5, 8, 13, 21];

function snapFib(n: number): StoryPoint {
  return FIBONACCI.reduce((prev, curr) =>
    Math.abs(curr - n) < Math.abs(prev - n) ? curr : prev
  );
}

// ─── Story Point Tahmini ─────────────────────────────────────────────────────

export async function geminiPredictSizes(
  tasks: JiraTask[]
): Promise<PredictiveSize[]> {
  if (tasks.length === 0) return [];

  const taskList = tasks.map((t) => ({
    key: t.key,
    title: t.title,
    description: t.description?.slice(0, 200) || "",
    labels: t.labels,
    type: t.type,
  }));

  const prompt = `Sen deneyimli bir yazılım Scrum Master'ısın. Aşağıdaki Jira görev listesini analiz et.
Her görev için Fibonacci story point tahmini yap (izin verilen değerler: 1, 2, 3, 5, 8, 13, 21).
Türkçe kısa gerekçe yaz. Tahmin güven skorunu 0-100 arasında belirt.

Görevler:
${JSON.stringify(taskList, null, 2)}

SADECE aşağıdaki JSON formatında yanıt ver, başka hiçbir şey ekleme:
[
  {
    "key": "PAYD-254",
    "predictedPoints": 5,
    "confidence": 75,
    "rationale": "Türkçe kısa gerekçe"
  }
]`;

  try {
    const raw = await callGemini(prompt);
    console.log("[geminiPlanning] predictSizes ham yanıt:", raw.slice(0, 200));
    const parsed = JSON.parse(raw) as Array<{
      key: string;
      predictedPoints: number;
      confidence: number;
      rationale: string;
    }>;

    if (!Array.isArray(parsed) || parsed.length === 0) {
      console.warn("[geminiPlanning] Gemini boş dizi döndürdü, fallback.");
      return tasks.map((t) => ({
        key: t.key,
        predictedPoints: snapFib(3),
        confidence: 30,
        rationale: "Gemini tahmini alınamadı.",
        similarTaskKeys: [],
      }));
    }

    const byKey = new Map(parsed.map((p) => [p.key, p]));

    return tasks.map((t) => {
      const p = byKey.get(t.key);
      if (!p) {
        return {
          key: t.key,
          predictedPoints: snapFib(3),
          confidence: 30,
          rationale: "Gemini bu görev için tahmin üretmedi.",
          similarTaskKeys: [],
        };
      }
      return {
        key: t.key,
        predictedPoints: snapFib(p.predictedPoints),
        confidence: Math.max(0, Math.min(100, p.confidence)),
        rationale: p.rationale,
        similarTaskKeys: [],
      };
    });
  } catch (err) {
    console.error("[geminiPlanning] predictSizes hatası:", err);
    return tasks.map((t) => ({
      key: t.key,
      predictedPoints: snapFib(3),
      confidence: 20,
      rationale: "Gemini bağlantı hatası — tahmin üretilemedi.",
      similarTaskKeys: [],
    }));
  }
}

// ─── Blocker Analizi ─────────────────────────────────────────────────────────

export async function geminiSuggestBlockers(
  tasks: JiraTask[]
): Promise<BlockerSuggestion[]> {
  if (tasks.length === 0) return [];

  const taskList = tasks.map((t) => ({
    key: t.key,
    title: t.title,
    description: t.description?.slice(0, 200) || "",
    labels: t.labels,
    blockedReason: t.blockedReason,
  }));

  const prompt = `Sen deneyimli bir yazılım Scrum Master'ısın. Aşağıdaki Jira görev listesini analiz et.
Bağımlılık, belirsizlik, teknik risk veya "blocked" etiketi açısından sorunlu görevleri belirle.
Her sorunlu görev için Türkçe açıklama ve 2-3 somut çözüm önerisi yaz.

Görevler:
${JSON.stringify(taskList, null, 2)}

SADECE sorunlu görevler için aşağıdaki JSON formatında yanıt ver (sorun yoksa boş dizi döndür):
[
  {
    "key": "PAYD-xxx",
    "reason": "Türkçe blokaj nedeni",
    "suggestions": ["Öneri 1", "Öneri 2", "Öneri 3"],
    "severity": "high"
  }
]

severity değerleri yalnızca: "high", "medium", "low"`;

  try {
    const raw = await callGemini(prompt);
    const parsed = JSON.parse(raw) as BlockerSuggestion[];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("[geminiPlanning] suggestBlockers hatası, fallback:", err);
    return suggestForBlockers(tasks);
  }
}

// ─── Sprint Hedefi ────────────────────────────────────────────────────────────

export async function geminiSprintGoal(
  plannedTasks: JiraTask[],
  previousSprints: Sprint[]
): Promise<SprintGoalSuggestion | null> {
  if (plannedTasks.length === 0) return null;

  const taskList = plannedTasks.map((t) => ({
    key: t.key,
    title: t.title,
    labels: t.labels,
    type: t.type,
  }));

  const recentGoals = previousSprints
    .slice(-3)
    .map((s) => s.goal)
    .filter(Boolean);

  const prompt = `Sen deneyimli bir Scrum Master'sın. Seçilen sprint görevlerini analiz et ve sprint için net, ilham verici bir hedef öner.

Seçilen görevler:
${JSON.stringify(taskList, null, 2)}

Önceki sprint hedefleri (tekrar etme):
${JSON.stringify(recentGoals)}

SADECE aşağıdaki JSON formatında yanıt ver:
{
  "goal": "Sprint hedef cümlesi (kısa, eylem odaklı, Türkçe)",
  "rationale": "Neden bu hedef? Türkçe 1-2 cümle açıklama",
  "theme": "Tema adı (2-4 kelime, Türkçe)"
}`;

  try {
    const raw = await callGemini(prompt);
    const parsed = JSON.parse(raw) as SprintGoalSuggestion;
    if (!parsed.goal) return suggestSprintGoal(plannedTasks, previousSprints);
    return parsed;
  } catch (err) {
    console.error("[geminiPlanning] sprintGoal hatası, fallback:", err);
    return suggestSprintGoal(plannedTasks, previousSprints);
  }
}
