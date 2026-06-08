import { getJiraProvider } from "@/lib/jira";
import type {
  JiraTask,
  Sprint,
  SkillMatrixEntry,
  TeamMember,
} from "@/lib/types";

interface DataSnapshot {
  backlog: JiraTask[];
  sprints: Sprint[];
  team: TeamMember[];
  skillMatrix: SkillMatrixEntry[];
}

/**
 * Süreç-içi (in-memory) veri deposu.
 * Jira sağlayıcısından salt-okunur veriyi çeker ve önbelleğe alır.
 * Planlamaya eklenen görevler yalnızca bellekte tutulur (Jira'ya yazılmaz).
 */
class Store {
  private snapshot: DataSnapshot | null = null;
  /** Aktif sprinte (planlamaya) eklenen backlog görev key'leri — yalnızca bellek */
  private plannedKeys = new Set<string>();

  private async load(): Promise<DataSnapshot> {
    if (this.snapshot) return this.snapshot;
    const provider = getJiraProvider();
    const [backlog, sprints, team, skillMatrix] = await Promise.all([
      provider.getBacklog(),
      provider.getSprints(),
      provider.getTeam(),
      provider.getSkillMatrix(),
    ]);
    this.snapshot = { backlog, sprints, team, skillMatrix };
    return this.snapshot;
  }

  async getAll(): Promise<DataSnapshot> {
    return this.load();
  }

  async getBacklog(): Promise<JiraTask[]> {
    const { backlog } = await this.load();
    // Backlog: henüz bir sprinte dahil edilmemiş görevler
    return backlog.filter((t) => t.status === "Backlog");
  }

  /** Tüm görevler (geçmiş + aktif + backlog) — benzerlik/tahmin geçmişi için */
  async getAllTasks(): Promise<JiraTask[]> {
    const { backlog } = await this.load();
    return backlog;
  }

  /** Story point'i tanımlı geçmiş görevler — predictive sizing referansı */
  async getSizedHistory(): Promise<JiraTask[]> {
    const { backlog } = await this.load();
    return backlog.filter((t) => t.storyPoints != null);
  }

  async getTask(key: string): Promise<JiraTask | undefined> {
    const { backlog } = await this.load();
    return backlog.find((t) => t.key === key);
  }

  async getSprints(): Promise<Sprint[]> {
    const { sprints } = await this.load();
    return sprints;
  }

  async getActiveSprint(): Promise<Sprint | undefined> {
    const { sprints } = await this.load();
    return sprints.find((s) => s.status === "active");
  }

  /** Planlanacak (gelecek) sprint — status: planned */
  async getPlannedSprint(): Promise<Sprint | undefined> {
    const { sprints } = await this.load();
    return sprints.find((s) => s.status === "planned");
  }

  async getCompletedSprints(): Promise<Sprint[]> {
    const { sprints } = await this.load();
    return sprints.filter((s) => s.status === "completed");
  }

  async getTeam(): Promise<TeamMember[]> {
    const { team } = await this.load();
    return team;
  }

  async getSkillMatrix(): Promise<SkillMatrixEntry[]> {
    const { skillMatrix } = await this.load();
    return skillMatrix;
  }

  /** Tarihsel hız (velocity) — son 12 tamamlanmış sprintin completedPoints dizisi */
  async getVelocityHistory(): Promise<
    { sprintId: string; sprintName: string; points: number }[]
  > {
    const completed = await this.getCompletedSprints();
    // Geriye yönelik en fazla 12 sprint analiz edilir
    return completed.slice(-12).map((s) => ({
      sprintId: s.id,
      sprintName: s.name,
      points: s.completedPoints,
    }));
  }

  // ---- Planlama (yalnızca bellek) ----
  getPlannedKeys(): string[] {
    return Array.from(this.plannedKeys);
  }

  addToPlan(key: string): void {
    this.plannedKeys.add(key);
  }

  removeFromPlan(key: string): void {
    this.plannedKeys.delete(key);
  }

  isPlanned(key: string): boolean {
    return this.plannedKeys.has(key);
  }
}

// Geliştirme modunda hot-reload sırasında tekil örneği koru
const globalForStore = globalThis as unknown as { __store?: Store };
export const store = globalForStore.__store ?? new Store();
if (process.env.NODE_ENV !== "production") globalForStore.__store = store;
