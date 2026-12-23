import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { History, PencilRuler } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { WeekNavigator } from "@/components/shared/week-navigator";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { RecordsCard } from "@/components/workouts/records-card";
import { RhythmCard } from "@/components/workouts/rhythm-card";
import { WorkoutWeek } from "@/components/workouts/workout-week";
import { requirePrimary } from "@/lib/auth/viewer";
import { getActiveSession, getPersonalRecords, getRhythm, getWeek } from "@/lib/data/workouts";
import { isIsoDate, startOfWeek } from "@/lib/dates";

export const metadata: Metadata = { title: "Workouts" };

export default function WorkoutsPage({ searchParams }: PageProps<"/workouts">) {
  return (
    <>
      <PageHeader title="Workouts" />
      <Suspense fallback={<PageSkeleton cards={3} />}>
        <Week searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Week({ searchParams }: { searchParams: PageProps<"/workouts">["searchParams"] }) {
  const viewer = await requirePrimary();
  const { week } = await searchParams;
  const monday = startOfWeek(isIsoDate(week) ? week : viewer.today);
  const thisWeek = monday === startOfWeek(viewer.today);
  const [days, current, active, records, rhythm] = await Promise.all([
    getWeek(viewer, monday),
    thisWeek ? null : getWeek(viewer, viewer.today),
    getActiveSession(viewer),
    getPersonalRecords(viewer),
    getRhythm(viewer),
  ]);
  const done = (current ?? days)
    .flatMap((day) => day.sessions)
    .filter((session) => session.status === "completed").length;

  return (
    <>
      <WeekNavigator week={monday} today={viewer.today} basePath="/workouts" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-5">
        <div>
          <WorkoutWeek key={monday} days={days} today={viewer.today} active={active} />
        </div>
        <div className="grid gap-4 lg:gap-5">
          <div className="grid grid-cols-2 gap-3">
            <Button asChild variant="outline" size="lg" className="px-3">
              <Link href="/workouts/plan">
                <PencilRuler aria-hidden /> My plan
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="px-3">
              <Link href="/workouts/history">
                <History aria-hidden /> History
              </Link>
            </Button>
          </div>
          <RhythmCard rhythm={rhythm} doneThisWeek={done} />
          <RecordsCard records={records} limit={4} />
          <p className="px-2 text-center text-[0.8125rem] text-muted-foreground">
            Sharp pain, dizziness or anything that feels wrong is a reason to stop and talk to a doctor.
          </p>
        </div>
      </div>
    </>
  );
}
