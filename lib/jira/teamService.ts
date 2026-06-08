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

async function fetchActors(url: string, token: string): Promise<RoleActor[]> {
  const res = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    console.warn(`[teamService] Rol endpoint'i hatası (${res.status}): ${url}`);
    return [];
  }
  const data = (await res.json()) as RoleResponse;
  return data.actors ?? [];
}

/**
 * Jira proje rolü endpoint'inden takım üyelerini çeker.
 * JIRA_TEAM_ROLE_URL — tüm üyeler (Members)
 * JIRA_ANALYST_ROLE_URL — analistler (opsiyonel; varsa bu listedekiler Analist olur)
 * JIRA_TEAM_BEARER_TOKEN — bearer token
 */
export async function fetchTeamFromRoleEndpoint(): Promise<TeamMember[] | null> {
  const url = process.env.JIRA_TEAM_ROLE_URL;
  const analystUrl = process.env.JIRA_ANALYST_ROLE_URL;
  const token = process.env.JIRA_TEAM_BEARER_TOKEN;

  if (!url || !token) return null;

  const [allActors, analystActors] = await Promise.all([
    fetchActors(url, token),
    analystUrl ? fetchActors(analystUrl, token) : Promise.resolve([] as RoleActor[]),
  ]);

  if (allActors.length === 0) return null;

  const analystNames = new Set(analystActors.map((a) => a.name.toLowerCase()));

  return allActors.map((actor, i): TeamMember => {
    const isAnalyst = analystNames.size > 0
      ? analystNames.has(actor.name.toLowerCase())
      : false;
    const role: TeamRole = isAnalyst ? "Analist" : "Developer";
    return {
      id: actor.name,
      name: toTitleCase(actor.displayName),
      title: role,
      role,
      avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
      capacity: 10,
      currentLoad: 0,
      completedLoad: 0,
    };
  });
}
