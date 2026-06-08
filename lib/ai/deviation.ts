import type { DeviationMetric, Sprint } from "@/lib/types";

function daysBetween(start: string, end: string): number {
  if (!start || !end) return 0;
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return Math.max(0, Math.round(ms / (1000 * 60 * 60 * 24)));
}

/**
 * Planlanan vs Gerçekleşen (Süre/Puan) sapma metriklerini hesaplar.
 */
export function computeDeviation(sprint: Sprint): DeviationMetric {
  const plannedDays = daysBetween(sprint.startDate, sprint.endDate);
  // Gerçekleşen süre: tamamlanma oranına göre orantısal yaklaşım
  const ratio =
    sprint.plannedPoints === 0
      ? 0
      : sprint.completedPoints / sprint.plannedPoints;
  const actualDays =
    sprint.status === "completed"
      ? plannedDays
      : Math.round(plannedDays * Math.min(1, ratio));

  const pointDeviationPct =
    sprint.plannedPoints === 0
      ? 0
      : ((sprint.completedPoints - sprint.plannedPoints) /
          sprint.plannedPoints) *
        100;

  return {
    sprintId: sprint.id,
    sprintName: sprint.name,
    plannedPoints: sprint.plannedPoints,
    completedPoints: sprint.completedPoints,
    pointDeviationPct: Math.round(pointDeviationPct),
    plannedDays,
    actualDays,
  };
}

export function computeDeviations(sprints: Sprint[]): DeviationMetric[] {
  return sprints.map(computeDeviation);
}
