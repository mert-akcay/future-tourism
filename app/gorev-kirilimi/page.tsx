import { store } from "@/lib/store";
import { GorevClient } from "./gorev-client";

export const dynamic = "force-dynamic";

export default async function GorevKirilimiPage() {
  const [backlog, sizedHistory, team, skillMatrix] = await Promise.all([
    store.getBacklog(),
    store.getSizedHistory(),
    store.getTeam(),
    store.getSkillMatrix(),
  ]);

  return (
    <GorevClient
      backlog={backlog}
      sizedHistory={sizedHistory}
      team={team}
      skillMatrix={skillMatrix}
    />
  );
}
