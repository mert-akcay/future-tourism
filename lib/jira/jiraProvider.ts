import type { JiraProvider } from "./provider";
import type {
  JiraTask,
  Sprint,
  SkillMatrixEntry,
  StoryPoint,
  TaskStatus,
  TaskType,
  TeamMember,
} from "@/lib/types";
import teamData from "@/data/team.json";
import { fetchTeamFromRoleEndpoint } from "./teamService";
import { fetchBacklogFromJira } from "./taskService";

/**
 * Gerçek Jira Cloud REST API'sinden SALT-OKUNUR veri çeken sağlayıcı.
 *
 * Yapılandırma (.env):
 *   JIRA_MODE=jira
 *   JIRA_BASE_URL=https://your-domain.atlassian.net
 *   JIRA_EMAIL=you@example.com
 *   JIRA_API_TOKEN=xxxxx
 *   JIRA_BOARD_ID=1
 *   JIRA_PROJECT_KEY=SCRUM
 *   JIRA_STORY_POINTS_FIELD=customfield_10016
 *
 * NOT: Yalnızca GET istekleri yapılır; Jira'da hiçbir değişiklik yapılmaz.
 * Takım yetkinlik matrisi Jira'da bulunmadığından seed verisinden okunur.
 */
export class JiraCloudProvider implements JiraProvider {
  readonly mode = "jira" as const;

  private baseUrl = process.env.JIRA_BASE_URL ?? "";
  private email = process.env.JIRA_EMAIL ?? "";
  private token = process.env.JIRA_API_TOKEN ?? "";
  private boardId = process.env.JIRA_BOARD_ID ?? "";
  private projectKey = process.env.JIRA_PROJECT_KEY ?? "";
  private spField = process.env.JIRA_STORY_POINTS_FIELD ?? "customfield_10016";

  private authHeader(): string {
    const basic = Buffer.from(`${this.email}:${this.token}`).toString("base64");
    return `Basic ${basic}`;
  }

  private async get<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "GET", // SALT-OKUNUR: yalnızca GET
      headers: {
        Authorization: this.authHeader(),
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Jira API hatası (${res.status}): ${path}`);
    }
    return (await res.json()) as T;
  }

  private mapStatus(category: string): TaskStatus {
    switch (category) {
      case "done":
        return "Done";
      case "indeterminate":
        return "InProgress";
      default:
        return "Backlog";
    }
  }

  private toStoryPoint(value: unknown): StoryPoint | null {
    const n = typeof value === "number" ? value : null;
    if (n == null) return null;
    const allowed = [1, 2, 3, 5, 8, 13, 21];
    return (allowed.includes(n) ? n : null) as StoryPoint | null;
  }

  async getBacklog(): Promise<JiraTask[]> {
    const realBacklog = await fetchBacklogFromJira();
    if (realBacklog) return realBacklog;

    const jql = encodeURIComponent(
      `project = ${this.projectKey} ORDER BY created DESC`
    );
    const fields = `summary,description,issuetype,status,labels,assignee,${this.spField}`;
    const data = await this.get<{ issues: any[] }>(
      `/rest/api/2/search?jql=${jql}&maxResults=100&fields=${fields}`
    );

    return (data.issues ?? []).map((issue): JiraTask => {
      const f = issue.fields ?? {};
      const blocked = (f.labels ?? []).find((l: string) =>
        l.toLowerCase().includes("blocked")
      );
      return {
        key: issue.key,
        title: f.summary ?? "",
        description: typeof f.description === "string" ? f.description : "",
        type: (f.issuetype?.name ?? "Task") as TaskType,
        status: this.mapStatus(f.status?.statusCategory?.key ?? "new"),
        storyPoints: this.toStoryPoint(f[this.spField]),
        labels: f.labels ?? [],
        blockedReason: blocked ? "Jira'da 'blocked' etiketi mevcut." : null,
        assigneeId: f.assignee?.accountId ?? null,
        sprintId: null,
      };
    });
  }

  async getSprints(): Promise<Sprint[]> {
    const data = await this.get<{ values: any[] }>(
      `/rest/agile/1.0/board/${this.boardId}/sprint?maxResults=50`
    );
    return (data.values ?? []).map((s): Sprint => ({
      id: String(s.id),
      name: s.name,
      goal: s.goal ?? "",
      startDate: s.startDate ?? "",
      endDate: s.endDate ?? "",
      status:
        s.state === "closed"
          ? "completed"
          : s.state === "active"
          ? "active"
          : "planned",
      plannedPoints: 0,
      completedPoints: 0,
      completedTaskKeys: [],
      carriedOverTaskKeys: [],
    }));
  }

  async getTeam(): Promise<TeamMember[]> {
    const realTeam = await fetchTeamFromRoleEndpoint();
    if (realTeam) return realTeam;
    // Yetkinlik/kapasite verisi Jira'da bulunmaz; seed'den okunur.
    return teamData.team as TeamMember[];
  }

  async getSkillMatrix(): Promise<SkillMatrixEntry[]> {
    return teamData.skillMatrix as SkillMatrixEntry[];
  }
}
