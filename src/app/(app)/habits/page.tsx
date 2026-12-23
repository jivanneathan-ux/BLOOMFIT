import type { Metadata } from "next";
import { Suspense } from "react";
import { HabitMonth } from "@/components/habits/habit-month";
import { HabitWeek } from "@/components/habits/habit-week";
import { PageHeader } from "@/components/layout/page-header";
import { WeekNavigator } from "@/components/shared/week-navigator";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary } from "@/lib/auth/viewer";
import { getHabits } from "@/lib/data/wellbeing";
import { addDays, clampDate, isIsoDate, startOfWeek, weekDates } from "@/lib/dates";

export const metadata: Metadata = { title: "Habits" };

export default function HabitsPage({ searchParams }: PageProps<"/habits">) {
  return (
    <>
      <PageHeader title="Habits" />
      <Suspense fallback={<PageSkeleton cards={3} />}>
        <Week searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Week({ searchParams }: { searchParams: PageProps<"/habits">["searchParams"] }) {
  const viewer = await requirePrimary();
  const { week } = await searchParams;
  // The history that is loaded goes back seventeen weeks.
  const monday = startOfWeek(
    isIsoDate(week) ? clampDate(week, addDays(viewer.today, -112), viewer.today) : viewer.today,
  );
  const habits = await getHabits(viewer, { includeArchived: true });
  return (
    <>
      <WeekNavigator week={monday} today={viewer.today} basePath="/habits" noFuture />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-5">
        <div>
          <HabitWeek key={monday} habits={habits} week={weekDates(monday)} today={viewer.today} />
        </div>
        <HabitMonth habits={habits} today={viewer.today} />
      </div>
    </>
  );
}
