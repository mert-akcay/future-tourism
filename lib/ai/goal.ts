import type { JiraTask, Sprint } from "@/lib/types";

export interface SprintGoalSuggestion {
  goal: string;
  rationale: string;
  theme: string;
}

interface ThemeRule {
  match: RegExp;
  theme: string;
  goal: string;
}

const THEME_RULES: ThemeRule[] = [
  { match: /auth|security|2fa/i, theme: "Güvenlik & Kimlik", goal: "Kimlik doğrulama ve güvenlik yeteneklerini güçlendirmek" },
  { match: /payment|wallet|refund/i, theme: "Ödeme & Cüzdan", goal: "Ödeme ve cüzdan akışlarını uçtan uca tamamlamak" },
  { match: /notification|realtime/i, theme: "Bildirim", goal: "Bildirim altyapısını ve kullanıcı deneyimini geliştirmek" },
  { match: /mobile|performance|cache/i, theme: "Mobil & Performans", goal: "Mobil deneyimi ve performansı iyileştirmek" },
  { match: /dashboard|reporting|analytics/i, theme: "Raporlama & Panel", goal: "Raporlama ve yönetim paneli yeteneklerini genişletmek" },
  { match: /search|filter/i, theme: "Arama & Filtreleme", goal: "Arama ve filtreleme deneyimini geliştirmek" },
  { match: /i18n|profile|ui/i, theme: "Kullanıcı Deneyimi", goal: "Kullanıcı arayüzü ve deneyimini iyileştirmek" },
  { match: /devops|ci|infra/i, theme: "Altyapı & DevOps", goal: "Dağıtım altyapısını ve geliştirme verimliliğini artırmak" },
];

/**
 * Seçilen görevlerin baskın temasına ve geçmiş sprint hedeflerine bakarak
 * yapay zeka destekli bir sprint hedefi (goal) önerir ve gerekçesini açıklar.
 */
export function suggestSprintGoal(
  plannedTasks: JiraTask[],
  previousSprints: Sprint[]
): SprintGoalSuggestion | null {
  if (plannedTasks.length === 0) return null;

  // Etiket frekansına göre baskın temayı bul
  const labelCounts = new Map<string, number>();
  for (const t of plannedTasks) {
    for (const l of t.labels) {
      labelCounts.set(l, (labelCounts.get(l) ?? 0) + 1);
    }
  }
  const topLabels = Array.from(labelCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([l]) => l);

  const haystack = topLabels.join(" ");
  const rule =
    THEME_RULES.find((r) => r.match.test(haystack)) ?? {
      theme: "Karma Kapsam",
      goal: "Backlog önceliklerini dengeli biçimde teslim etmek",
    };

  // Geçmiş sprint hedeflerinde benzer temaya değinilmiş mi?
  const recent = previousSprints.slice(-3);
  const relatedPast = recent.filter((s) =>
    topLabels.some((l) => s.goal.toLowerCase().includes(l.toLowerCase()))
  );
  const avgCompleted =
    recent.length > 0
      ? Math.round(
          recent.reduce((sum, s) => sum + s.completedPoints, 0) / recent.length
        )
      : 0;

  const rationale =
    `Seçilen ${plannedTasks.length} görevin baskın temaları ` +
    `(${topLabels.slice(0, 3).join(", ")}) analiz edildi ve "${rule.theme}" ` +
    `odağı belirlendi. ` +
    (relatedPast.length > 0
      ? `Bu tema son sprintlerden ${relatedPast
          .map((s) => s.name)
          .join(", ")} ile süreklilik gösteriyor. `
      : `Bu tema, son sprintlere göre yeni bir odak alanı oluşturuyor. `) +
    (avgCompleted > 0
      ? `Son 3 sprintin ortalama tamamlanan hızı ${avgCompleted} SP olduğundan, hedef bu kapasiteye uygun ölçeklenmelidir.`
      : "");

  return { goal: rule.goal, rationale, theme: rule.theme };
}
