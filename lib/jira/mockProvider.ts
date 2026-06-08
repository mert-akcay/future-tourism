import type { JiraProvider } from "./provider";
import type {
  JiraTask,
  Sprint,
  SkillMatrixEntry,
  TeamMember,
} from "@/lib/types";
import teamData from "@/data/team.json";
import sprintData from "@/data/sprints.json";
import backlogData from "@/data/backlog.json";
import { fetchTeamFromRoleEndpoint } from "./teamService";
import { fetchBacklogFromJira } from "./taskService";

/**
 * Yerel seed JSON'dan beslenen mock sağlayıcı.
 * İnternet/Jira erişimi gerektirmez; demo için varsayılan kaynaktır.
 */
export class MockJiraProvider implements JiraProvider {
  readonly mode = "mock" as const;

  async getBacklog(): Promise<JiraTask[]> {
    const realBacklog = await fetchBacklogFromJira();
    if (realBacklog) return realBacklog;
    return backlogData.tasks as JiraTask[];
  }

  async getSprints(): Promise<Sprint[]> {
    return sprintData.sprints as Sprint[];
  }

  async getTeam(): Promise<TeamMember[]> {
    const realTeam = await fetchTeamFromRoleEndpoint();
    if (realTeam) return realTeam;
    return teamData.team as TeamMember[];
  }

  async getSkillMatrix(): Promise<SkillMatrixEntry[]> {
    return teamData.skillMatrix as SkillMatrixEntry[];
  }
}
