import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { DayNavigator } from "@/components/shared/day-navigator";
import { PageSkeleton } from "@/components/ui/skeleton";
import { WaterDay } from "@/components/water/water-day";
import { WaterHistory } from "@/components/water/water-history";
import { requirePrimary } from "@/lib/auth/viewer";
import { getDailySummary } from "@/lib/data/summary";
import { getWater } from "@/lib/data/wellbeing";
import { addDays, dateInZone, isIsoDate, timeInZone } from "@/lib/dates";

export const metadata: Metadata = { title: "Water" };

export default function WaterPage({ searchParams }: PageProps<"/water">) {
  return (
    <>
      <PageHeader title="Water" />
      <Suspense fallback={<PageSkeleton cards={2} />}>
        <Day searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Day({ searchParams }: { searchParams: PageProps<"/water">["searchParams"] }) {
  const viewer = await requirePrimary();
  const { date: asked } = await searchParams;
  const date = isIsoDate(asked) && asked <= viewer.today ? asked : viewer.today;
  const [{ entries }, days] = await Promise.all([
    getWater(viewer, date),
    getDailySummary(viewer, addDays(viewer.today, -13), viewer.today),
  ]);
  const { timezone, water_target_ml: goal } = viewer.profile;
  const drinks = entries.map(({ id, amount_ml, created_at }) => {
    const added = new Date(created_at);
    return { id, amount_ml, time: dateInZone(timezone, added) === date ? timeInZone(timezone, added) : null };
  });
  return (
    <div className="mx-auto max-w-2xl">
      <DayNavigator date={date} today={viewer.today} basePath="/water" max={viewer.today} />
      <WaterDay key={date} drinks={drinks} goal={goal} date={date} isToday={date === viewer.today} />
      <div className="mt-4">
        <WaterHistory days={days} goal={goal} today={viewer.today} chosen={date} />
      </div>
    </div>
  );
}
