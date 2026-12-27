import type { Metadata } from "next";
import { Suspense } from "react";
import { Sprout } from "lucide-react";
import { BadgeWall } from "@/components/garden/badge-wall";
import { Flower3D } from "@/components/garden/flower-3d";
import { Flowerbed3D } from "@/components/garden/flowerbed-3d";
import { Island3D } from "@/components/garden/island-3d";
import { StageUpCelebration } from "@/components/garden/stage-up";
import { StagePath } from "@/components/garden/stage-path";
import { GrowthFlower } from "@/components/illustrations/flower";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary } from "@/lib/auth/viewer";
import { getBadges, getGarden } from "@/lib/data/rewards";
import { formatDate } from "@/lib/dates";
import { pandaLookOf } from "@/lib/panda-look";
import { flowerForMonthKey } from "@/lib/flower";
import { accessoryForBadges } from "@/lib/panda-mood";
import { GROWTH_SOURCES, stageInfo, stageProgress } from "@/lib/rewards";
import { plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Garden" };

export default function GardenPage() {
  return (
    <>
      <PageHeader title="Your garden" description="A new flower grows every month." />
      <Suspense fallback={<PageSkeleton cards={3} />}>
        <Garden />
      </Suspense>
    </>
  );
}

async function Garden() {
  const viewer = await requirePrimary();
  const [{ current, months }, badges] = await Promise.all([getGarden(viewer), getBadges(viewer)]);
  const stage = stageInfo(current.stage);
  const past = months.filter((month) => month.month < current.month && month.points > 0);
  const pastAsc = [...past].sort((a, b) => a.month.localeCompare(b.month));
  const islandMonths = [...months]
    .sort((a, b) => a.month.localeCompare(b.month))
    .filter((month) => month.workouts > 0)
    .map((month) => ({
      label: formatDate(month.month, "monthName"),
      workouts: month.workouts,
    }));
  const flower = flowerForMonthKey(current.month);
  const accessory = accessoryForBadges(badges);
  const toGo = current.next_at === null ? 0 : current.next_at - current.points;

  return (
    <div className="grid gap-4 lg:grid-cols-[23rem_minmax(0,1fr)] lg:items-start lg:gap-5">
      <div className="grid gap-4 lg:gap-5">
        <StageUpCelebration
          stage={current.stage}
          progress={stageProgress(current)}
          monthKey={current.month}
          accessory={accessory}
          look={pandaLookOf(viewer.profile)}
        />
        <Card className="bg-linear-to-b from-hero-from via-hero-via to-card text-center">
          <p className="text-sm font-semibold text-foreground">{formatDate(current.month, "month")}</p>
          <Flower3D
            stage={current.stage}
            progress={stageProgress(current)}
            flower={flower}
            className="mx-auto my-3 h-64 w-full max-w-sm"
          />
          <h2 className="text-[2rem] leading-tight">{stage.name}</h2>
          <p className="text-sm font-semibold text-rose-ink">
            This month: a {flower.name.toLowerCase()}
          </p>
          <p className="text-sm text-muted-foreground">{stage.note}</p>
          <ProgressBar
            value={stageProgress(current)}
            max={100}
            label="Progress to the next stage"
            className="mt-5"
          />
          <p className="mt-2 text-[0.8125rem] text-muted-foreground">
            {current.next_at === null
              ? `${current.points} points of care this month`
              : `${plural(toGo, "point")} until the next stage`}
          </p>
          <div className="mt-6 border-t border-border/70 pt-5">
            <StagePath stage={current.stage} flower={flower} />
          </div>
        </Card>
        <Card>
          <CardHeader title="What helps it grow" description="Points only ever add up" className="mb-3" />
          <dl className="grid gap-2 text-sm">
            {GROWTH_SOURCES.map(({ label, points }) => (
              <div key={label} className="flex items-baseline justify-between gap-4">
                <dt>{label}</dt>
                <dd className="shrink-0 text-right font-semibold text-rose-ink">{points}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
      <div className="grid gap-4 lg:gap-5">
        {past.length > 0 ? (
          <Card>
            <CardHeader title="Flowers you grew" description="Drag to wander through her months" />
            <Flowerbed3D
              months={pastAsc.map((month) => ({
                monthKey: month.month,
                label: formatDate(month.month, "monthName"),
                stage: month.stage,
                species: flowerForMonthKey(month.month),
              }))}
              fallback={
                <ul className="grid grid-cols-3 gap-3 p-1 sm:grid-cols-4">
                  {pastAsc.map((month) => (
                    <li key={month.month} className="text-center">
                      <GrowthFlower
                        stage={month.stage}
                        flower={flowerForMonthKey(month.month)}
                        still
                        className="mx-auto h-24"
                      />
                      <span className="block text-sm font-semibold">
                        {formatDate(month.month, "monthName")}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {plural(month.workouts, "workout")}
                      </span>
                    </li>
                  ))}
                </ul>
              }
              className="h-72 w-full sm:h-80 lg:h-96"
            />
          </Card>
        ) : null}
        {islandMonths.length > 0 ? (
          <Card>
            <CardHeader title="Her island" description="Every strong month plants something new" />
            <Island3D
              months={islandMonths}
              fallback={
                <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Sprout className="size-10 text-sage-ink" aria-hidden />
                  <p className="text-sm text-muted-foreground">
                    Her island grows here, one strong month at a time.
                  </p>
                </div>
              }
              className="h-72 w-full sm:h-80 lg:h-96"
            />
          </Card>
        ) : null}
        <BadgeWall earned={badges} />
      </div>
    </div>
  );
}
