import type { JiraTask, TaskStatus, TaskType, StoryPoint } from "@/lib/types";

const FIBONACCI = [1, 2, 3, 5, 8, 13, 21];

function mapStatus(categoryKey: string): TaskStatus {
  switch (categoryKey) {
    case "done":
      return "Done";
    case "indeterminate":
      return "InProgress";
    case "new":
      return "Backlog";
    default:
      return "Backlog";
  }
}

function mapType(labels: string[]): TaskType | null {
  for (const label of labels) {
    const l = label.toLowerCase();
    if (l.startsWith("dev_")) return "Development";
    if (l.startsWith("analiz_")) return "Analiz";
    if (l.startsWith("test_")) return "Test";
    if (l.startsWith("inceleme_") || l.startsWith("İnceleme_") || l.startsWith("review_")) return "İnceleme";
  }
  return null;
}

function toStoryPoint(value: unknown): StoryPoint | null {
  const n = typeof value === "number" ? value : null;
  if (n == null) return null;
  return (FIBONACCI.includes(n) ? n : null) as StoryPoint | null;
}

interface JiraV2Issue {
  id: string;
  key: string;
  fields: {
    summary: string;
    description: string | null;
    issuetype?: { name: string };
    status?: { statusCategory?: { key: string } };
    labels?: string[];
    assignee?: { name: string } | null;
    [key: string]: unknown;
  };
}

/**
 * Jira Server REST API v2 /search endpoint'inden backlog görevlerini çeker.
 * JIRA_BACKLOG_URL ve JIRA_TEAM_BEARER_TOKEN env değişkenleri gereklidir.
 * Eksikse null döner (çağıran taraf fallback uygular).
 */
export async function fetchBacklogFromJira(): Promise<JiraTask[] | null> {
  const url = process.env.JIRA_BACKLOG_URL;
  const token = process.env.JIRA_TEAM_BEARER_TOKEN;

  if (!url || !token) {
    console.warn("[taskService] JIRA_BACKLOG_URL veya JIRA_TEAM_BEARER_TOKEN eksik — mock veriye düşülüyor.");
    return null;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });
  } catch (err) {
    console.error("[taskService] Jira fetch hatası:", err);
    return null;
  }

  if (!res.ok) {
    console.error(`[taskService] Jira backlog API hatası (${res.status}): ${url}`);
    return null;
  }

  const data = (await res.json()) as { issues: JiraV2Issue[] };
  console.log(`[taskService] Jira'dan ${data.issues?.length ?? 0} görev alındı.`);

  return (data.issues ?? []).map((issue): JiraTask => {
    const f = issue.fields;
    const labels: string[] = f.labels ?? [];
    const blocked = labels.find((l) => l.toLowerCase().includes("blocked"));
    const type: TaskType = mapType(labels) ?? ((f.issuetype?.name ?? "Task") as TaskType);

    return {
      key: issue.key,
      title: f.summary ?? "",
      description: typeof f.description === "string" ? f.description : "",
      type,
      status: mapStatus(f.status?.statusCategory?.key ?? ""),
      storyPoints: toStoryPoint(f["story_points"] ?? f["customfield_10016"]),
      labels,
      blockedReason: blocked ? "Jira'da 'blocked' etiketi mevcut." : null,
      assigneeId: f.assignee?.name ?? null,
      sprintId: null,
    };
  });
}
