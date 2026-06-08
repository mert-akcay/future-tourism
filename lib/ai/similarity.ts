import { FIBONACCI, type StoryPoint } from "@/lib/types";

/** Verilen sayıyı en yakın Fibonacci story point değerine yuvarlar */
export function snapToFibonacci(value: number): StoryPoint {
  let closest: StoryPoint = FIBONACCI[0];
  let minDiff = Infinity;
  for (const f of FIBONACCI) {
    const diff = Math.abs(f - value);
    if (diff < minDiff) {
      minDiff = diff;
      closest = f;
    }
  }
  return closest;
}

const STOPWORDS = new Set([
  "ve",
  "ile",
  "için",
  "bir",
  "the",
  "ya",
  "da",
  "de",
  "veya",
]);

/** Başlıktan anlamlı anahtar kelimeleri çıkarır */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/** İki etiket/kelime kümesi arasındaki Jaccard benzerliği (0-1) */
export function jaccard(a: string[], b: string[]): number {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size === 0 && setB.size === 0) return 0;
  let inter = 0;
  setA.forEach((x) => {
    if (setB.has(x)) inter += 1;
  });
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : inter / union;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function average(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((s, n) => s + n, 0) / nums.length;
}
