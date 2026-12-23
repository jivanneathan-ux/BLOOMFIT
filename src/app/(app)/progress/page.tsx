import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { CheckIns } from "@/components/progress/check-ins";
import { DirectionCard } from "@/components/progress/direction-card";
import { ProgressNav } from "@/components/progress/progress-nav";
import { TrendCard } from "@/components/progress/trend-card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary } from "@/lib/auth/viewer";
import { getMeasurements } from "@/lib/data/progress";
import { weightNote } from "@/lib/progress";

export const metadata: Metadata = { title: "Progress" };

export default function ProgressPage() {
  return (
    <>
      <PageHeader title="Progress" description="Only you can see this." />
      <ProgressNav />
      <Suspense fallback={<PageSkeleton cards={3} />}>
        <Measurements />
      </Suspense>
    </>
  );
}

async function Measurements() {
  const viewer = await requirePrimary();
  const measurements = await getMeasurements(viewer);
  const { start_weight_kg: start, goal_weight_kg: goal } = viewer.profile;
  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-5">
      <div className="grid gap-4 lg:gap-5">
        <TrendCard
          measurements={measurements}
          goalWeight={goal}
          note={weightNote(measurements, viewer.today)}
          today={viewer.today}
        />
        <DirectionCard start={start} goal={goal} measurements={measurements} />
      </div>
      <div className="grid gap-4 lg:gap-5">
        <CheckIns measurements={measurements} today={viewer.today} />
      </div>
    </div>
  );
}
