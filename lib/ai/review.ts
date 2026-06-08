import type { JiraTask, Sprint, SprintReview } from "@/lib/types";

/**
 * AI Sprint Review — "Bu Sprint Ne Başardık?" özet metni üretir.
 * Tamamlanan görevleri ve oranı esas alarak yönetici/demo dostu bir özet hazırlar.
 */
export function generateReview(
  sprint: Sprint,
  tasks: JiraTask[]
): SprintReview {
  const completed = tasks.filter((t) =>
    sprint.completedTaskKeys.includes(t.key)
  );
  const carriedOver = sprint.carriedOverTaskKeys.length;
  const totalConsidered =
    sprint.completedTaskKeys.length + sprint.carriedOverTaskKeys.length;
  const completionRate =
    totalConsidered === 0
      ? 0
      : (sprint.completedTaskKeys.length / totalConsidered) * 100;

  const themes = summarizeThemes(completed);
  const highlights = completed.slice(0, 5).map((t) => `${t.key} — ${t.title}`);

  const headline =
    completionRate >= 90
      ? `${sprint.name}: Hedeflerin tamamına yakını başarıyla teslim edildi 🎯`
      : completionRate >= 60
      ? `${sprint.name}: Sağlam bir ilerleme kaydedildi`
      : `${sprint.name}: Kısmi ilerleme — odak alanları netleşti`;

  const summary =
    `${sprint.name} kapsamında "${sprint.goal}" hedefiyle çalışıldı. ` +
    `Takım, planlanan ${sprint.plannedPoints} puanın ` +
    `${sprint.completedPoints} puanını tamamladı ` +
    `(${Math.round(completionRate)}% tamamlanma). ` +
    `${completed.length} görev bitirildi${
      themes ? `; başlıca odak alanları: ${themes}` : ""
    }. ` +
    (carriedOver > 0
      ? `${carriedOver} görev bir sonraki sprinte devredildi.`
      : `Hiçbir görev devredilmedi — kapsam tam olarak teslim edildi.`);

  return {
    sprintId: sprint.id,
    headline,
    summary,
    highlights,
    completedCount: completed.length,
    carriedOverCount: carriedOver,
    completionRatePct: Math.round(completionRate),
  };
}

function summarizeThemes(tasks: JiraTask[]): string {
  const counts = new Map<string, number>();
  for (const t of tasks) {
    for (const l of t.labels) {
      counts.set(l, (counts.get(l) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([label]) => label)
    .join(", ");
}
