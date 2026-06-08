import { NextResponse } from "next/server";
import type { JiraTask, Sprint } from "@/lib/types";
import { geminiSprintGoal } from "@/lib/ai/geminiPlanning";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { tasks, previousSprints } = (await req.json()) as {
      tasks: JiraTask[];
      previousSprints: Sprint[];
    };

    const goal = await geminiSprintGoal(tasks, previousSprints);
    return NextResponse.json(goal);
  } catch (err) {
    console.error("[api/ai/sprint-goal]", err);
    return NextResponse.json(null);
  }
}
