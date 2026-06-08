import { store } from "@/lib/store";
import { generateReview } from "@/lib/ai/review";
import { computeDeviations } from "@/lib/ai/deviation";
import { computeCarryovers } from "@/lib/ai/carryover";
import { computeHealth } from "@/lib/ai/health";
import { SprintReviewClient } from "./review-client";

export const dynamic = "force-dynamic";

export default async function SprintReviewPage() {
  const [sprints, tasks] = await Promise.all([
    store.getSprints(),
    store.getAllTasks(),
  ]);

  // İncelenebilir sprintler: görev detayı olan tamamlanan sprintler + aktif sprint
  const reviewable = sprints.filter(
    (s) =>
      (s.status === "completed" && s.completedTaskKeys.length > 0) ||
      s.status === "active"
  );

  const reviews = reviewable.map((s) => generateReview(s, tasks));
  const deviations = computeDeviations(reviewable);
  const carryovers = computeCarryovers(reviewable);
  const healths = reviewable.map((s) => computeHealth(s, tasks));

  return (
    <SprintReviewClient
      sprints={reviewable}
      reviews={reviews}
      deviations={deviations}
      carryovers={carryovers}
      healths={healths}
    />
  );
}
