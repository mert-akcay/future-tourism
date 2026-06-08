import type { TeamMember, TeamRole } from "@/lib/types";

const AVATAR_COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
];

function toTitleCase(str: string): string {
  return str.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

interface RoleActor {
  id: number;
  displayName: string;
  name: string;
  avatarUrl: string;
}

interface RoleResponse {
  name: string;
  actors: RoleActor[];
}

/**
 * Jira proje rolü endpoint'inden takım üyelerini çeker.
 * JIRA_TEAM_ROLE_URL ve JIRA_TEAM_BEARER_TOKEN env değişkenleri gereklidir.
 * Env değişkenleri eksikse null döner (çağıran taraf fallback uygular).
 */
export async function fetchTeamFromRoleEndpoint(): Promise<TeamMember[] | null> {
  const url = process.env.JIRA_TEAM_ROLE_URL;
  const token = process.env.JIRA_TEAM_BEARER_TOKEN;

  if (!url || !token) return null;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Takım rolü API hatası (${res.status}): ${url}`);
  }

  const data = (await res.json()) as RoleResponse;
  const roleName = data.name ?? "";
  const role: TeamRole = roleName.toLowerCase().includes("anal")
    ? "Analist"
    : "Developer";

  return data.actors.map((actor, i): TeamMember => ({
    id: actor.name,
    name: toTitleCase(actor.displayName),
    title: role,
    role,
    avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
    capacity: 10,
    currentLoad: 0,
    completedLoad: 0,
  }));
}
