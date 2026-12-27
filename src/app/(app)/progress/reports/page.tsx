import type { Metadata } from "next";
import { Suspense } from "react";
import { Stat } from "@/components/dashboard/week-card";
import { GrowthFlower } from "@/components/illustrations/flower";
import { PageHeader } from "@/components/layout/page-header";
import { DayBars } from "@/components/progress/day-bars";
import { ProgressNav } from "@/components/progress/progress-nav";
import { ReportSwitch, type ReportView } from "@/components/progress/report-switch";
import { BadgeIcon } from "@/components/shared/badge-icon";
import { Card, CardHeader } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary, type Viewer } from "@/lib/auth/viewer";
import { flowerForMonthKey } from "@/lib/flower";
import { targetsOf } from "@/lib/data/nutrition";
import { getMeasurements } from "@/lib/data/progress";
import { getBadges, getGarden } from "@/lib/data/rewards";
import { getDailySummary, summarisePeriod, type PeriodStats } from "@/lib/data/summary";
import { getHabits } from "@/lib/data/wellbeing";
import { getPersonalRecords, type PersonalRecord } from "@/lib/data/workouts";
import {
  addDays,
  addMonths,
  endOfMonth,
  isIsoDate,
  startOfMonth,
  startOfWeek,
  type IsoDate,
} from "@/lib/dates";
import { comparePeriod, METRIC_INFO, signed } from "@/lib/progress";
import { summaryWords } from "@/lib/reports";
import { badgeInfo, stageInfo } from "@/lib/rewards";
import { compactNumber, plural, wholeNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Summaries" };

export default function ReportsPage({ searchParams }: PageProps<"/progress/reports">) {
  return (
    <>
      <PageHeader title="Progress" description="Only you can see this." />
      <ProgressNav />
      <Suspense fallback={<PageSkeleton cards={3} />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const periodOf = (view: ReportView, date: IsoDate) =>
  view === "week"
    ? { from: startOfWeek(date), to: addDays(startOfWeek(date), 6), before: addDays(startOfWeek(date), -7) }
    : { from: startOfMonth(date), to: endOfMonth(date), before: addMonths(date, -1) };

async function Report({ searchParams }: { searchParams: PageProps<"/progress/reports">["searchParams"] }) {
  const viewer = await requirePrimary();
  const params = await searchParams;
  const { today } = viewer;
  const view: ReportView = params.view === "month" ? "month" : "week";
  const date = isIsoDate(params.date) && params.date <= today ? params.date : today;
  const { from, to, before } = periodOf(view, date);

  const [days, measurements, habits, badges, records, garden] = await Promise.all([
    getDailySummary(viewer, before, to),
    getMeasurements(viewer),
    getHabits(viewer),
    getBadges(viewer),
    getPersonalRecords(viewer),
    getGarden(viewer),
  ]);
  const targets = targetsOf(viewer);
  const options = {
    today,
    activeHabits: habits.length,
    proteinTarget: targets.protein_g,
    waterTarget: targets.water_ml,
  };
  const inside = days.filter((day) => day.day >= from);
  const stats = summarisePeriod(inside, options);
  const previous = summarisePeriod(
    days.filter((day) => day.day < from),
    options,
  );
  const running = to >= today;
  const words = summaryWords(stats, { period: view, running });
  const body = comparePeriod(measurements, from, to).filter((entry) => entry.to !== null);
  const earned = badges.filter(
    (badge) =>
      badge.period_start >= from &&
      badge.period_start <= to &&
      (view === "month" || badge.period !== "month"),
  );
  const bests = records.filter(
    (record) =>
      record.achieved_on >= from &&
      record.achieved_on <= to &&
      record.sessions > 1 &&
      record.best_weight_kg > 0,
  );
  const month = garden.months.find((entry) => entry.month === from);

  return (
    <>
      <ReportSwitch view={view} date={date} today={today} />
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-5">
        <div className="grid gap-4 lg:gap-5">
          <Card className="bg-linear-to-br from-blush to-peach">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-[1.75rem] leading-tight">{words.title}</h2>
                <p className="mt-1.5 text-sm">{words.text}</p>
              </div>
              {view === "month" && month && month.points > 0 ? (
                <figure className="shrink-0 text-center">
                  <GrowthFlower
                    stage={month.stage}
                    flower={flowerForMonthKey(month.month)}
                    still
                    className="mx-auto h-28"
                  />
                  <figcaption className="text-xs font-semibold">{stageInfo(month.stage).name}</figcaption>
                </figure>
              ) : null}
            </div>
          </Card>
          <Card>
            <CardHeader title="In numbers" description="Averages only count days with entries" />
            <Numbers
              stats={stats}
              previous={previous}
              view={view}
              running={running}
              viewer={viewer}
              days={inside.filter((day) => day.day <= today).length}
            />
          </Card>
          {bests.length > 0 ? (
            <Card>
              <CardHeader title="New personal bests" className="mb-2" />
              <Bests records={bests.slice(0, BESTS_SHOWN)} />
              {bests.length > BESTS_SHOWN ? (
                <details className="group border-t border-border">
                  <summary className="cursor-pointer list-none py-2.5 text-sm font-semibold text-rose-ink outline-none group-open:hidden focus-visible:ring-4 focus-visible:ring-ring/35">
                    Show {bests.length - BESTS_SHOWN} more
                  </summary>
                  <Bests records={bests.slice(BESTS_SHOWN)} />
                </details>
              ) : null}
            </Card>
          ) : null}
        </div>
        <div className="grid gap-4 lg:gap-5">
          <Card>
            <CardHeader title="Day by day" />
            <DayBars
              days={inside.map((day) => ({
                day: day.day,
                calories: day.calories,
                protein: day.protein_g,
                water: day.water_ml,
              }))}
              targets={{ calories: targets.calories, protein: targets.protein_g, water: targets.water_ml }}
            />
          </Card>
          {body.length > 0 ? (
            <Card>
              <CardHeader
                title="Your body"
                description="Small ups and downs are water, food and hormones"
                className="mb-2"
              />
              <dl className="divide-y divide-border">
                {body.map(({ metric, to: value, change }) => (
                  <div key={metric} className="flex items-baseline justify-between gap-3 py-2.5">
                    <dt>{METRIC_INFO[metric].label}</dt>
                    <dd>
                      <span className="font-semibold">
                        {compactNumber(value!)} {METRIC_INFO[metric].unit}
                      </span>
                      {change !== null ? (
                        <span className="ml-1 text-[0.8125rem] text-muted-foreground">
                          {" "}
                          {signed(change, METRIC_INFO[metric].unit)}
                        </span>
                      ) : null}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          ) : null}
          {earned.length > 0 ? (
            <Card>
              <CardHeader title="Badges you earned" />
              <ul className="grid grid-cols-3 gap-x-2 gap-y-4 text-center">
                {earned.map((badge) => (
                  <li key={badge.id}>
                    <BadgeIcon badgeKey={badge.badge_key} className="mx-auto" />
                    <span className="mt-1.5 block text-[0.8125rem] leading-tight font-semibold">
                      {badgeInfo(badge.badge_key).title}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}

const BESTS_SHOWN = 5;

function Bests({ records }: { records: PersonalRecord[] }) {
  return (
    <ul className="divide-y divide-border">
      {records.map((record) => (
        <li key={record.exercise_key} className="flex items-baseline justify-between gap-3 py-2.5">
          <span>{record.exercise_name}</span>
          <span className="shrink-0 font-semibold">
            {compactNumber(record.best_weight_kg)} kg × {record.best_weight_reps}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Numbers({
  stats,
  previous,
  view,
  running,
  viewer,
  days,
}: {
  stats: PeriodStats;
  previous: PeriodStats;
  view: ReportView;
  running: boolean;
  viewer: Viewer;
  days: number;
}) {
  const logged = stats.daysLogged > 0;
  const budget = view === "week" ? viewer.profile.weekly_budget : null;
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
        <Stat
          label="Workouts"
          value={String(stats.workouts)}
          unit={stats.workoutMinutes > 0 ? `${wholeNumber(stats.workoutMinutes)} min` : undefined}
        />
        <Stat label="Habits completed" value={`${stats.habitPercent}%`} />
        <Stat
          label="Average calories"
          value={logged ? wholeNumber(stats.averageCalories) : "–"}
          unit="kcal"
        />
        <Stat label="Average protein" value={logged ? wholeNumber(stats.averageProtein) : "–"} unit="g" />
        <Stat label="Water goal reached" value={String(stats.waterDays)} unit={`of ${plural(days, "day")}`} />
        <Stat label="Recovery days" value={String(stats.recoveryDays)} unit={`of ${plural(days, "day")}`} />
        <Stat
          label="Meals logged on"
          value={String(stats.daysLogged)}
          unit={stats.daysLogged === 1 ? "day" : "days"}
        />
        <Stat
          label="Spent on food"
          value={`RM${wholeNumber(stats.spentRm)}`}
          unit={budget ? `of ${wholeNumber(budget)}` : undefined}
        />
      </dl>
      {!running && previous.workouts > 0 && stats.workouts > previous.workouts ? (
        <p className="mt-4 rounded-xl bg-blush px-4 py-3 text-sm">
          {plural(stats.workouts - previous.workouts, "more workout", "more workouts")} than the {view}{" "}
          before.
        </p>
      ) : null}
    </>
  );
}
