import type {
  Discipline,
  JiraTask,
  StoryPoint,
  Subtask,
} from "@/lib/types";

interface Template {
  discipline: Discipline;
  titleFn: (task: JiraTask) => string;
  weight: number;
}

const LABEL_DISCIPLINE: { match: RegExp; discipline: Discipline }[] = [
  { match: /frontend|ui|mobile|i18n|dashboard|profile/i, discipline: "Frontend" },
  { match: /backend|api|auth|payment|notification|search|integration/i, discipline: "Backend" },
  { match: /database|migration|reporting|analytics|cache/i, discipline: "Database" },
  { match: /test|e2e|automation|qa/i, discipline: "Test" },
  { match: /devops|ci|deploy|infra/i, discipline: "DevOps" },
];

const TEMPLATES: Record<Discipline, Template> = {
  Backend: {
    discipline: "Backend",
    weight: 0.35,
    titleFn: (t) => `API/servis katmanı: ${t.title}`,
  },
  Frontend: {
    discipline: "Frontend",
    weight: 0.3,
    titleFn: (t) => `Arayüz geliştirme: ${t.title}`,
  },
  Database: {
    discipline: "Database",
    weight: 0.2,
    titleFn: (t) => `Veri modeli/şema: ${t.title}`,
  },
  Test: {
    discipline: "Test",
    weight: 0.2,
    titleFn: (t) => `Test senaryoları: ${t.title}`,
  },
  DevOps: {
    discipline: "DevOps",
    weight: 0.15,
    titleFn: (t) => `Dağıtım/altyapı: ${t.title}`,
  },
};

/** Görevin etiket ve türüne göre hangi disiplinlere bölüneceğini belirler */
function inferDisciplines(task: JiraTask): Discipline[] {
  const found = new Set<Discipline>();
  const haystack = [task.title, ...task.labels].join(" ");
  for (const { match, discipline } of LABEL_DISCIPLINE) {
    if (match.test(haystack)) found.add(discipline);
  }
  // Geliştirme görevleri en az test gerektirir; analiz/inceleme hariç
  if (task.type === "Development") found.add("Test");
  // Hiç eşleşme yoksa makul bir varsayılan
  if (found.size === 0 || (found.size === 1 && found.has("Test"))) {
    found.add("Backend");
    found.add("Frontend");
  }
  return Array.from(found);
}

/**
 * Task Decomposition — Otomatik görev kırılımı.
 * Bir görevi mantıklı teknik alt görevlere (Frontend/Backend/DB/Test/DevOps) böler
 * ve üst görev puanını ağırlıklarına göre alt görevlere dağıtır.
 */
export function decompose(task: JiraTask, parentPoints: StoryPoint): Subtask[] {
  const disciplines = inferDisciplines(task);
  const totalWeight = disciplines.reduce(
    (s, d) => s + TEMPLATES[d].weight,
    0
  );

  return disciplines.map((d, i): Subtask => {
    const t = TEMPLATES[d];
    const raw = (parentPoints * t.weight) / totalWeight;
    const estimate = Math.max(1, Math.round(raw));
    return {
      id: `${task.key}-ST${i + 1}`,
      parentKey: task.key,
      title: t.titleFn(task),
      discipline: d,
      estimatePoints: estimate,
    };
  });
}
