import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { PlanEditor } from "@/components/workouts/plan-editor";
import { requirePrimary } from "@/lib/auth/viewer";
import { getProgramme } from "@/lib/data/workouts";
import { weekdayOf } from "@/lib/dates";

export const metadata: Metadata = { title: "My workout plan" };

export default function PlanPage() {
  return (
    <>
      <PageHeader
        title="My plan"
        description="Change any day to fit your energy."
        back={{ href: "/workouts", label: "Workouts" }}
      />
      <Suspense fallback={<PageSkeleton cards={2} />}>
        <Plan />
      </Suspense>
    </>
  );
}

async function Plan() {
  const viewer = await requirePrimary();
  return (
    <div className="mx-auto max-w-2xl">
      <PlanEditor days={await getProgramme(viewer)} initialDay={weekdayOf(viewer.today)} />
    </div>
  );
}
