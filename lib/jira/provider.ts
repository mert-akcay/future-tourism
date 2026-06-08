import type {
  JiraTask,
  Sprint,
  SkillMatrixEntry,
  TeamMember,
} from "@/lib/types";

/**
 * Salt-okunur Jira veri sağlayıcı arayüzü.
 * ÖNEMLİ: Bu katman Jira üzerinde HİÇBİR yazma işlemi yapmaz; yalnızca okur.
 */
export interface JiraProvider {
  readonly mode: "mock" | "jira";
  getBacklog(): Promise<JiraTask[]>;
  getSprints(): Promise<Sprint[]>;
  getTeam(): Promise<TeamMember[]>;
  getSkillMatrix(): Promise<SkillMatrixEntry[]>;
}
