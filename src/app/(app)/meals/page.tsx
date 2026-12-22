import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MealPlanner } from "@/components/meals/meal-planner";
import { WeekNavigator } from "@/components/shared/week-navigator";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary } from "@/lib/auth/viewer";
import { budgetsOf, getFoods, getPlannedMeals } from "@/lib/data/nutrition";
import { isIsoDate, weekDates } from "@/lib/dates";

export const metadata: Metadata = { title: "Meal planner" };

export default function MealsPage({ searchParams }: PageProps<"/meals">) {
  return (
    <>
      <PageHeader title="Meal planner" />
      <Suspense fallback={<PageSkeleton cards={4} />}>
        <PlannedWeek searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PlannedWeek({ searchParams }: { searchParams: PageProps<"/meals">["searchParams"] }) {
  const viewer = await requirePrimary();
  const { week } = await searchParams;
  const dates = weekDates(isIsoDate(week) ? week : viewer.today);
  const [meals, foods] = await Promise.all([getPlannedMeals(viewer, dates[0], dates[6]), getFoods(viewer)]);
  const { daily, weekly } = budgetsOf(viewer);
  return (
    <>
      <WeekNavigator week={dates[0]} today={viewer.today} basePath="/meals" />
      <MealPlanner
        key={dates[0]}
        dates={dates}
        today={viewer.today}
        initialDay={dates.includes(viewer.today) ? viewer.today : dates[0]}
        meals={meals}
        foods={foods}
        limits={{ daily, weekly }}
      />
    </>
  );
}
