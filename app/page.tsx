import { store } from "@/lib/store";
import { computeHealth } from "@/lib/ai/health";
import { suggestForBlockers } from "@/lib/ai/blockers";
import { average } from "@/lib/ai/similarity";
import { workDaysBetween } from "@/lib/utils";
import { HomeClient } from "./home-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [allTasks, backlog, activeSprint, velocity, team] = await Promise.all([
    store.getAllTasks(),
    store.getBacklog(),
    store.getActiveSprint(),
    store.getVelocityHistory(),
    store.getTeam(),
  ]);

  const sprint = activeSprint!;
  const health = computeHealth(sprint, allTasks);
  const blockers = suggestForBlockers(allTasks.filter((t) => t.blockedReason));
  const avgVelocity = average(velocity.map((v) => v.points));
  const workDays = workDaysBetween(sprint.startDate, sprint.endDate);

  return (
    <HomeClient
      sprint={sprint}
      health={health}
      velocity={velocity}
      avgVelocity={avgVelocity}
      backlogCount={backlog.length}
      blockerCount={blockers.length}
      team={team}
      workDays={workDays}
    />
  );
}
