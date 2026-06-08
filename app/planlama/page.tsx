import { store } from "@/lib/store";
import { geminiPredictSizes, geminiSuggestBlockers } from "@/lib/ai/geminiPlanning";
import { computeAffinities } from "@/lib/ai/planning";
import { workDaysBetween } from "@/lib/utils";
import { PlanlamaClient } from "./planlama-client";

export const dynamic = "force-dynamic";

export default async function PlanlamaPage() {
  const [
    backlog,
    allTasks,
    sizedHistory,
    team,
    plannedSprint,
    completedSprints,
  ] = await Promise.all([
    store.getBacklog(),
    store.getAllTasks(),
    store.getSizedHistory(),
    store.getTeam(),
    store.getPlannedSprint(),
    store.getCompletedSprints(),
  ]);

  const predictions = await geminiPredictSizes(backlog);
  const blockers = await geminiSuggestBlockers(backlog);
  const affinities = computeAffinities(team, allTasks);
  const workDays = plannedSprint
    ? workDaysBetween(plannedSprint.startDate, plannedSprint.endDate)
    : 10;

  return (
    <PlanlamaClient
      backlog={backlog}
      predictions={predictions}
      blockers={blockers}
      team={team}
      affinities={affinities}
      plannedSprint={plannedSprint!}
      previousSprints={completedSprints}
      workDays={workDays}
    />
  );
}
