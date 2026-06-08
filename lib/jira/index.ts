import type { JiraProvider } from "./provider";
import { MockJiraProvider } from "./mockProvider";
import { JiraCloudProvider } from "./jiraProvider";

let cached: JiraProvider | null = null;

/**
 * Aktif Jira sağlayıcısını döndürür.
 * JIRA_MODE=jira ve gerekli env değişkenleri tanımlıysa gerçek Jira'ya bağlanır;
 * aksi halde yerel mock sağlayıcı kullanılır (varsayılan).
 */
export function getJiraProvider(): JiraProvider {
  if (cached) return cached;

  const mode = (process.env.JIRA_MODE ?? "mock").toLowerCase();
  const hasJiraConfig =
    !!process.env.JIRA_BASE_URL &&
    !!process.env.JIRA_EMAIL &&
    !!process.env.JIRA_API_TOKEN;

  if (mode === "jira" && hasJiraConfig) {
    cached = new JiraCloudProvider();
  } else {
    cached = new MockJiraProvider();
  }
  return cached;
}

export type { JiraProvider } from "./provider";
