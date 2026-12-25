import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BookHeart, CalendarHeart } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { CalorieCard } from "@/components/nutrition/calorie-card";
import { Diary } from "@/components/nutrition/diary";
import { WeekAverages } from "@/components/nutrition/week-averages";
import { DayNavigator } from "@/components/shared/day-navigator";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary } from "@/lib/auth/viewer";
import {
  getDiary,
  getFoods,
  getPlannedMeals,
  getRecentFoodIds,
  getRepeatCandidates,
  targetsOf,
} from "@/lib/data/nutrition";
import { getDailySummary, summarisePeriod } from "@/lib/data/summary";
import { addDays, isIsoDate, weekDates } from "@/lib/dates";
import { mealSlot } from "@/lib/validation/common";

export const metadata: Metadata = { title: "Nutrition" };

type Search = PageProps<"/nutrition">["searchParams"];

export default function NutritionPage({ searchParams }: PageProps<"/nutrition">) {
  return (
    <>
      <PageHeader title="Nutrition" />
      <Suspense fallback={<PageSkeleton cards={4} />}>
        <NutritionDay searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NutritionDay({ searchParams }: { searchParams: Search }) {
  const viewer = await requirePrimary();
  const { date: requested, add } = await searchParams;
  const latest = addDays(viewer.today, 7);
  const date = isIsoDate(requested) && requested <= latest ? requested : viewer.today;
  const week = weekDates(date);
  const slot = mealSlot.safeParse(add);

  const [diary, planned, foods, recentIds, days, repeat] = await Promise.all([
    getDiary(viewer, date),
    getPlannedMeals(viewer, date, date),
    getFoods(viewer),
    getRecentFoodIds(viewer),
    getDailySummary(viewer, week[0], week[6]),
    getRepeatCandidates(viewer, date),
  ]);
  const targets = targetsOf(viewer);
  const stats = summarisePeriod(days, {
    today: week[6],
    activeHabits: 0,
    proteinTarget: targets.protein_g,
    waterTarget: targets.water_ml,
  });

  return (
    <>
      <DayNavigator date={date} today={viewer.today} basePath="/nutrition" max={latest} />
      <CalorieCard
        totals={diary.totals}
        targets={targets}
        isToday={date === viewer.today}
        className="mb-4 lg:mb-5"
      />
      <Diary
        key={`${date}-${slot.success ? slot.data : ""}`}
        date={date}
        entries={diary.entries}
        planned={planned}
        foods={foods}
        recentIds={recentIds}
        repeat={repeat}
        initialSlot={slot.success ? slot.data : null}
      />
      <WeekAverages days={days} stats={stats} target={targets.calories} date={date} />
      <div className="mt-4 grid grid-cols-2 gap-3 lg:mt-5">
        <Button asChild variant="outline" size="lg" className="px-3">
          <Link href="/nutrition/foods">
            <BookHeart aria-hidden /> My foods
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="px-3">
          <Link href="/meals">
            <CalendarHeart aria-hidden /> Meal planner
          </Link>
        </Button>
      </div>
      <p className="mt-6 text-center text-[0.8125rem] text-muted-foreground">
        Starter foods use rough estimates. Correct anything you have better numbers for.
      </p>
    </>
  );
}
