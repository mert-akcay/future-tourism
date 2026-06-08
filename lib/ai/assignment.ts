import type {
  AssignmentSuggestion,
  Discipline,
  SkillMatrixEntry,
  Subtask,
  TeamMember,
} from "@/lib/types";
import { clamp } from "./similarity";

interface Candidate {
  member: TeamMember;
  skill: number; // 0-5
  projectedLoad: number;
}

/**
 * Akıllı Atama — Smart Assignment.
 *
 * Her alt görev için takım üyelerini puanlar:
 *   skor = yetkinlik(%60) - kapasite doluluğu(%40)
 * Yetkinlik: ilgili disiplindeki yetenek (0-5) normalize edilir.
 * Kapasite: üyenin mevcut + bu turda atanan yükünün kapasiteye oranı.
 * Atama yapıldıkça yük güncellenir; böylece iş takıma dengeli dağılır.
 */
export function suggestAssignments(
  subtasks: Subtask[],
  team: TeamMember[],
  skillMatrix: SkillMatrixEntry[]
): AssignmentSuggestion[] {
  // Üye bazında bu turda eklenecek yükü takip et
  const runningLoad = new Map<string, number>(
    team.map((m) => [m.id, m.currentLoad])
  );
  const skillOf = (memberId: string, d: Discipline): number =>
    skillMatrix.find((s) => s.memberId === memberId)?.skills[d] ?? 0;

  const results: AssignmentSuggestion[] = [];

  for (const sub of subtasks) {
    const candidates: (Candidate & { score: number })[] = team.map((m) => {
      const skill = skillOf(m.id, sub.discipline);
      const projectedLoad =
        (runningLoad.get(m.id) ?? 0) + sub.estimatePoints;
      const loadRatio = clamp(projectedLoad / Math.max(1, m.capacity), 0, 1.5);
      const skillScore = (skill / 5) * 100;
      const loadPenalty = loadRatio * 100;
      const score = clamp(0.6 * skillScore - 0.4 * loadPenalty, 0, 100);
      return { member: m, skill, projectedLoad, score };
    });

    candidates.sort((a, b) => b.score - a.score);
    const best = candidates[0];
    runningLoad.set(best.member.id, best.projectedLoad);

    const overCapacity = best.projectedLoad > best.member.capacity;
    const reason =
      `${best.member.name}, "${sub.discipline}" alanında ${best.skill}/5 ` +
      `yetkinliğe sahip ve kapasitesi uygun ` +
      `(${best.projectedLoad}/${best.member.capacity} SP). ` +
      (overCapacity
        ? "Dikkat: bu atama ile kapasitenin üzerine çıkılıyor."
        : "Mevcut sprint yüküne göre en dengeli seçim.");

    results.push({
      subtaskId: sub.id,
      memberId: best.member.id,
      score: Math.round(best.score),
      reason,
      alternatives: candidates.slice(1, 3).map((c) => ({
        memberId: c.member.id,
        score: Math.round(c.score),
      })),
    });
  }

  return results;
}
