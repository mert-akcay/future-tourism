import type { Sprint } from "@/lib/types";

export interface CarryoverMetric {
  sprintId: string;
  sprintName: string;
  carriedOverCount: number;
  totalCommitted: number;
  carryoverRatePct: number;
  carriedKeys: string[];
}

/**
 * Sprintler arası geçişkenlik (carryover) metriği (Bonus).
 * Tamamlanamayıp sonraki sprinte kalan görevlerin oranını hesaplar.
 */
export function computeCarryover(sprint: Sprint): CarryoverMetric {
  const carried = sprint.carriedOverTaskKeys.length;
  const totalCommitted =
    sprint.completedTaskKeys.length + sprint.carriedOverTaskKeys.length;
  const rate = totalCommitted === 0 ? 0 : (carried / totalCommitted) * 100;
  return {
    sprintId: sprint.id,
    sprintName: sprint.name,
    carriedOverCount: carried,
    totalCommitted,
    carryoverRatePct: Math.round(rate),
    carriedKeys: sprint.carriedOverTaskKeys,
  };
}

export function computeCarryovers(sprints: Sprint[]): CarryoverMetric[] {
  return sprints.map(computeCarryover);
}
