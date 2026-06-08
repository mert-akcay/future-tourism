// Domain model — AI Scrum/Kanban Asistanı
// Tüm tipler salt-okunur Jira verisini ve yerel hesaplama sonuçlarını temsil eder.

export type TaskStatus = "Backlog" | "ToDo" | "InProgress" | "Done";
/** Görev tipi: geliştirme, analiz, test veya inceleme */
export type TaskType = "Development" | "Analiz" | "Test" | "İnceleme";
/** Ekip rolü: yalnızca developer veya analist */
export type TeamRole = "Developer" | "Analist";
/** Developer'ın geçmiş işlerinden çıkarılan geliştirme yatkınlığı */
export type DevAffinity = "Frontend" | "Backend" | "Dengeli";
export type Discipline = "Frontend" | "Backend" | "Database" | "Test" | "DevOps";

/** Fibonacci story point ölçeği */
export const FIBONACCI = [1, 2, 3, 5, 8, 13, 21] as const;
export type StoryPoint = (typeof FIBONACCI)[number];

export interface TeamMember {
  id: string;
  name: string;
  title: string;
  /** Ekip rolü: Developer veya Analist */
  role: TeamRole;
  avatarColor: string;
  /** Sprint başına kapasite (story point) */
  capacity: number;
  /** Bu sprintte hâlihazırda atanmış yük (story point) */
  currentLoad: number;
  /** Worklog'a göre tamamlanan yük (1 SP = 1 gün worklog) */
  completedLoad: number;
}

/** Üye başına disiplin yetkinlik matrisi (0-5) */
export interface SkillMatrixEntry {
  memberId: string;
  skills: Record<Discipline, number>;
}

export interface JiraTask {
  key: string; // ör. SCRUM-101
  title: string;
  description: string;
  type: TaskType;
  status: TaskStatus;
  /** Jira'da tanımlı story point (varsa) */
  storyPoints: StoryPoint | null;
  labels: string[];
  /** Bloklanma nedeni (varsa) */
  blockedReason: string | null;
  assigneeId: string | null;
  sprintId: string | null;
}

export interface Sprint {
  id: string;
  name: string;
  goal: string;
  startDate: string;
  endDate: string;
  status: "completed" | "active" | "planned";
  plannedPoints: number;
  completedPoints: number;
  /** Tamamlanan görev key'leri */
  completedTaskKeys: string[];
  /** Sonraki sprinte devredilen görev key'leri */
  carriedOverTaskKeys: string[];
}

// ---- AI çıktı tipleri ----

export interface PredictiveSize {
  key: string;
  predictedPoints: StoryPoint;
  confidence: number; // 0-100
  rationale: string;
  similarTaskKeys: string[];
}

export interface BlockerSuggestion {
  key: string;
  reason: string;
  suggestions: string[];
  severity: "low" | "medium" | "high";
}

export interface Subtask {
  id: string;
  parentKey: string;
  title: string;
  discipline: Discipline;
  estimatePoints: number;
}

export interface AssignmentSuggestion {
  subtaskId: string;
  memberId: string;
  score: number; // 0-100
  reason: string;
  alternatives: { memberId: string; score: number }[];
}

export interface DecompositionResult {
  parentKey: string;
  subtasks: Subtask[];
  assignments: AssignmentSuggestion[];
}

export interface DeviationMetric {
  sprintId: string;
  sprintName: string;
  plannedPoints: number;
  completedPoints: number;
  pointDeviationPct: number; // (+) fazla, (-) eksik
  plannedDays: number;
  actualDays: number;
}

export interface SprintReview {
  sprintId: string;
  headline: string;
  summary: string;
  highlights: string[];
  completedCount: number;
  carriedOverCount: number;
  completionRatePct: number;
}

export interface SprintHealth {
  sprintId: string;
  score: number; // 1-100
  label: "Kritik" | "Riskli" | "İyi" | "Mükemmel";
  factors: { name: string; value: number; weight: number; note: string }[];
}
