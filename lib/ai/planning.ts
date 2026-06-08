import type {
  DevAffinity,
  JiraTask,
  TaskType,
  TeamMember,
  TeamRole,
} from "@/lib/types";

const FRONTEND_RE = /frontend|ui|mobile|i18n|dashboard|profile/i;
const BACKEND_RE =
  /backend|api|auth|payment|notification|search|integration|security|database|cache|migration|realtime|email|devops|\bci\b|reporting|analytics|performance/i;

/** Görevin etiket/başlığından frontend/backend yatkınlığını (lean) çıkarır */
export function taskLean(labels: string[], title = ""): DevAffinity {
  const hay = [title, ...labels].join(" ");
  const fe = FRONTEND_RE.test(hay);
  const be = BACKEND_RE.test(hay);
  if (fe && !be) return "Frontend";
  if (be && !fe) return "Backend";
  return "Dengeli";
}

/**
 * Görev tipine göre sorumlu rolü döndürür.
 * - Development → Developer
 * - Test, Analiz → Analist
 * - İnceleme → hem developer hem analist (Any)
 */
export function responsibleRole(type: TaskType): TeamRole | "Any" {
  switch (type) {
    case "Development":
      return "Developer";
    case "Test":
    case "Analiz":
      return "Analist";
    case "İnceleme":
    default:
      return "Any";
  }
}

/** Verilen görev tipi için atanabilecek (uygun) ekip üyelerini döndürür */
export function eligibleMembers(
  type: TaskType,
  team: TeamMember[]
): TeamMember[] {
  const role = responsibleRole(type);
  const list = team.filter((m) => role === "Any" || m.role === role);
  return list.length > 0 ? list : team;
}

export interface MemberAffinity {
  memberId: string;
  lean: DevAffinity;
  frontend: number;
  backend: number;
  label: string;
}

/**
 * Her developer'ın geçmiş tamamladığı işlerden frontend/backend yatkınlığını çıkarır.
 * Analistler için yatkınlık hesaplanmaz.
 */
export function computeAffinities(
  team: TeamMember[],
  history: JiraTask[]
): MemberAffinity[] {
  return team.map((m) => {
    if (m.role !== "Developer") {
      return {
        memberId: m.id,
        lean: "Dengeli" as DevAffinity,
        frontend: 0,
        backend: 0,
        label: "Analiz & Test",
      };
    }
    const mine = history.filter(
      (t) => t.assigneeId === m.id && t.status === "Done"
    );
    let fe = 0;
    let be = 0;
    for (const t of mine) {
      const lean = taskLean(t.labels, t.title);
      if (lean === "Frontend") fe += 1;
      else if (lean === "Backend") be += 1;
    }
    let lean: DevAffinity = "Dengeli";
    if (fe > be) lean = "Frontend";
    else if (be > fe) lean = "Backend";
    const label =
      lean === "Dengeli" ? "Dengeli (FE/BE)" : `${lean} ağırlıklı`;
    return { memberId: m.id, lean, frontend: fe, backend: be, label };
  });
}

export interface PlannedTaskInput {
  key: string;
  points: number;
  type: TaskType;
  lean: DevAffinity;
}

export interface PlannedAssignment {
  key: string;
  memberId: string;
  points: number;
  type: TaskType;
  manual: boolean;
}

export interface MemberLoad {
  memberId: string;
  capacity: number;
  assigned: number;
  free: number;
}

export interface PlanningAssignmentResult {
  assignments: PlannedAssignment[];
  loads: MemberLoad[];
}

/**
 * Planlamaya dahil edilen görevleri rol kurallarına ve kalan kapasiteye göre
 * takım üyelerine atar. Manuel atamalar önce yerleştirilir; geri kalanlar
 * açgözlü (greedy) yaklaşımla dengelenir. Development görevlerinde, görevin
 * frontend/backend yatkınlığına uyan developer önceliklendirilir.
 * Her üyenin kapasitesi = sprintteki iş günü sayısı (1 SP = 1 iş günü).
 */
export function assignPlannedTasks(
  tasks: PlannedTaskInput[],
  team: TeamMember[],
  affinities: MemberAffinity[],
  perPersonCapacity: number,
  manualAssignments: Record<string, string> = {}
): PlanningAssignmentResult {
  const load = new Map<string, number>(team.map((m) => [m.id, 0]));
  const memberById = new Map(team.map((m) => [m.id, m]));
  const affOf = (id: string) => affinities.find((a) => a.memberId === id);
  const assignments: PlannedAssignment[] = [];

  // 1) Manuel atamaları önce yerleştir
  const autoTasks: PlannedTaskInput[] = [];
  for (const task of tasks) {
    const manualId = manualAssignments[task.key];
    if (manualId && memberById.has(manualId)) {
      load.set(manualId, (load.get(manualId) ?? 0) + task.points);
      assignments.push({
        key: task.key,
        memberId: manualId,
        points: task.points,
        type: task.type,
        manual: true,
      });
    } else {
      autoTasks.push(task);
    }
  }

  // 2) Kalanları otomatik ata — büyük görevler önce
  const ordered = [...autoTasks].sort((a, b) => b.points - a.points);
  for (const task of ordered) {
    const eligible = eligibleMembers(task.type, team);
    const scored = eligible
      .map((m) => {
        const projected = (load.get(m.id) ?? 0) + task.points;
        const loadRatio = projected / Math.max(1, perPersonCapacity);
        let score = 100 - loadRatio * 100;
        // Developer yatkınlık bonusu
        if (m.role === "Developer" && task.lean !== "Dengeli") {
          const aff = affOf(m.id);
          if (aff && aff.lean === task.lean) score += 25;
        }
        const fits = projected <= perPersonCapacity;
        return { member: m, projected, score, fits };
      })
      .sort((a, b) => {
        if (a.fits !== b.fits) return a.fits ? -1 : 1;
        return b.score - a.score;
      });

    const best = scored[0];
    load.set(best.member.id, best.projected);
    assignments.push({
      key: task.key,
      memberId: best.member.id,
      points: task.points,
      type: task.type,
      manual: false,
    });
  }

  const loads: MemberLoad[] = team.map((m) => {
    const assigned = load.get(m.id) ?? 0;
    return {
      memberId: m.id,
      capacity: perPersonCapacity,
      assigned,
      free: Math.max(0, perPersonCapacity - assigned),
    };
  });

  return { assignments, loads };
}
