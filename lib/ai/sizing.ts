import type { JiraTask, PredictiveSize } from "@/lib/types";
import {
  average,
  clamp,
  jaccard,
  snapToFibonacci,
  tokenize,
} from "./similarity";

interface Scored {
  task: JiraTask;
  similarity: number;
}

/**
 * Predictive Sizing — Tahmini boyutlandırma.
 *
 * Yaklaşım (deterministik sezgisel):
 *  1) Geçmişte story point'i olan görevler arasında, hedef görevle
 *     etiket (label) ve başlık kelime benzerliğine göre en yakın olanları bulur.
 *  2) Benzerlik ağırlıklı ortalama puan hesaplar.
 *  3) Takımın genel ortalama görev boyutuyla harmanlayıp en yakın Fibonacci'ye yuvarlar.
 *  4) Benzer görev sayısı ve benzerlik gücüne göre güven (confidence) üretir.
 */
export function predictSize(
  target: JiraTask,
  history: JiraTask[]
): PredictiveSize {
  const sized = history.filter(
    (t) => t.storyPoints != null && t.key !== target.key
  );

  const targetTokens = [...tokenize(target.title), ...target.labels];

  const scored: Scored[] = sized
    .map((t) => {
      const tokens = [...tokenize(t.title), ...t.labels];
      const labelSim = jaccard(target.labels, t.labels);
      const titleSim = jaccard(tokenize(target.title), tokenize(t.title));
      // Etiket benzerliği başlık benzerliğinden daha belirleyici
      const similarity = 0.65 * labelSim + 0.35 * titleSim;
      return { task: t, similarity };
    })
    .filter((s) => s.similarity > 0)
    .sort((a, b) => b.similarity - a.similarity);

  const teamAvg = average(sized.map((t) => t.storyPoints as number));

  if (scored.length === 0) {
    // Benzer görev yoksa takım ortalamasına düş
    return {
      key: target.key,
      predictedPoints: snapToFibonacci(teamAvg || 5),
      confidence: 35,
      rationale:
        "Benzer geçmiş görev bulunamadı; takımın ortalama görev boyutu temel alındı.",
      similarTaskKeys: [],
    };
  }

  const top = scored.slice(0, 4);
  const weightSum = top.reduce((s, x) => s + x.similarity, 0);
  const weighted =
    top.reduce(
      (s, x) => s + (x.task.storyPoints as number) * x.similarity,
      0
    ) / (weightSum || 1);

  // Ağırlıklı benzer puan ile takım ortalamasını harmanla
  const blended = 0.75 * weighted + 0.25 * teamAvg;
  const predicted = snapToFibonacci(blended);

  const bestSim = top[0].similarity;
  const coverage = clamp(top.length / 3, 0, 1);
  const confidence = Math.round(
    clamp(40 + bestSim * 45 + coverage * 15, 30, 96)
  );

  const similarKeys = top.map((x) => x.task.key);
  const rationale =
    `${top.length} benzer geçmiş görev (${similarKeys.join(", ")}) ` +
    `analiz edildi. Ortak etiketler ve başlık benzerliğine göre ` +
    `ağırlıklı ortalama ${weighted.toFixed(1)} puan; takım ortalamasıyla ` +
    `harmanlanarak ${predicted} olarak tahmin edildi.`;

  return {
    key: target.key,
    predictedPoints: predicted,
    confidence,
    rationale,
    similarTaskKeys: similarKeys,
  };
}

export function predictSizes(
  targets: JiraTask[],
  history: JiraTask[]
): PredictiveSize[] {
  return targets.map((t) => predictSize(t, history));
}
