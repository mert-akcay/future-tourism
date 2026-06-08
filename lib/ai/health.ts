import type { JiraTask, Sprint, SprintHealth } from "@/lib/types";
import { clamp } from "./similarity";

/**
 * Sprint-Health Skoru (1-100) — Bonus.
 *
 * Ağırlıklı faktörler:
 *  - Tamamlanma oranı (%40): completedPoints / plannedPoints
 *  - Puan sapması (%20): planlanana göre sapmanın azlığı
 *  - Geçişkenlik (%20): sonraki sprinte devredilen görev oranının azlığı
 *  - Blokaj (%20): sprintteki bloklu görev oranının azlığı
 */
export function computeHealth(
  sprint: Sprint,
  tasks: JiraTask[]
): SprintHealth {
  const completion =
    sprint.plannedPoints === 0
      ? 0
      : clamp(sprint.completedPoints / sprint.plannedPoints, 0, 1) * 100;

  const deviationPct =
    sprint.plannedPoints === 0
      ? 0
      : Math.abs(
          (sprint.completedPoints - sprint.plannedPoints) /
            sprint.plannedPoints
        ) * 100;
  const deviationScore = clamp(100 - deviationPct, 0, 100);

  const committed =
    sprint.completedTaskKeys.length + sprint.carriedOverTaskKeys.length;
  const carryoverRate =
    committed === 0
      ? 0
      : (sprint.carriedOverTaskKeys.length / committed) * 100;
  const carryoverScore = clamp(100 - carryoverRate, 0, 100);

  const sprintTasks = tasks.filter((t) => t.sprintId === sprint.id);
  const blockedCount = sprintTasks.filter((t) => t.blockedReason).length;
  const blockedRate =
    sprintTasks.length === 0
      ? 0
      : (blockedCount / sprintTasks.length) * 100;
  const blockedScore = clamp(100 - blockedRate, 0, 100);

  const factors = [
    {
      name: "Tamamlanma oranı",
      value: Math.round(completion),
      weight: 0.4,
      note: `${sprint.completedPoints}/${sprint.plannedPoints} puan tamamlandı`,
    },
    {
      name: "Puan sapması",
      value: Math.round(deviationScore),
      weight: 0.2,
      note: `Planlanana göre ~%${Math.round(deviationPct)} sapma`,
    },
    {
      name: "Geçişkenlik (carryover)",
      value: Math.round(carryoverScore),
      weight: 0.2,
      note: `${sprint.carriedOverTaskKeys.length} görev devredildi`,
    },
    {
      name: "Blokaj durumu",
      value: Math.round(blockedScore),
      weight: 0.2,
      note: `${blockedCount} bloklu görev`,
    },
  ];

  const raw = factors.reduce((s, f) => s + f.value * f.weight, 0);
  const score = clamp(Math.round(raw), 1, 100);

  const label: SprintHealth["label"] =
    score >= 85
      ? "Mükemmel"
      : score >= 65
      ? "İyi"
      : score >= 45
      ? "Riskli"
      : "Kritik";

  return { sprintId: sprint.id, score, label, factors };
}
