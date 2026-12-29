import Link from "next/link";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { ExerciseFigure } from "./exercise-figure";
import { TrendChart } from "@/components/shared/trend-chart";
import { Card, CardHeader } from "@/components/ui/card";
import { formatDate, formatRange, addDays } from "@/lib/dates";
import { cn, compactNumber, plural, wholeNumber } from "@/lib/utils";
import {
  WEIGHT_REVIEW_WEEKS,
  type ExerciseWeightReview,
  type WeekBest,
  type WeightProgressSummary,
} from "@/lib/weight-progress";

const fmtBest = (kind: ExerciseWeightReview["kind"], best: { bestKg: number; repsAtBest: number | null }) =>
  `${compactNumber(best.bestKg)} kg${kind === "assisted" ? " help" : ""}${
    best.repsAtBest !== null ? ` × ${best.repsAtBest}` : ""
  }`;

type Delta = { label: string; tone: "up" | "down" | "same" | "new" };

function deltaFor(summary: WeightProgressSummary, exercise: ExerciseWeightReview): Delta | null {
  if (exercise.changeKg !== null) {
    const change = exercise.changeKg;
    if (exercise.kind === "assisted") {
      if (change < 0) return { label: `${compactNumber(-change)} kg less help`, tone: "up" };
      if (change > 0) return { label: `${compactNumber(change)} kg more help`, tone: "down" };
      return { label: "Same help", tone: "same" };
    }
    if (change > 0) return { label: `+${compactNumber(change)} kg`, tone: "up" };
    if (change < 0) return { label: `−${compactNumber(-change)} kg`, tone: "down" };
    return { label: "Same", tone: "same" };
  }
  if (exercise.thisWeek && exercise.first && exercise.first.date >= summary.thisWeekStart) {
    return { label: "New this week", tone: "new" };
  }
  return null;
}

function detailFor(exercise: ExerciseWeightReview): string {
  const thisWeek: WeekBest | null = exercise.thisWeek;
  if (thisWeek) {
    const main = `This week ${fmtBest(exercise.kind, thisWeek)}`;
    if (exercise.lastWeek) return `${main} · Last week ${fmtBest(exercise.kind, exercise.lastWeek)}`;
    if (exercise.previous)
      return `${main} · Before: ${fmtBest(exercise.kind, exercise.previous)} on ${formatDate(exercise.previous.date, "short")}`;
    return main;
  }
  if (exercise.lastWeek) {
    return `Last week ${fmtBest(exercise.kind, exercise.lastWeek)} · Latest ${formatDate(exercise.lastWeek.latestOn, "short")}`;
  }
  if (exercise.latest) {
    return `Latest ${formatDate(exercise.latest.date, "short")} · ${fmtBest(exercise.kind, {
      bestKg: exercise.latest.value,
      repsAtBest: null,
    })}`;
  }
  return "";
}

const TONE_CLASSES: Record<Delta["tone"], string> = {
  up: "bg-sage-soft text-sage-ink",
  down: "bg-muted text-muted-foreground",
  same: "bg-muted text-muted-foreground",
  new: "bg-blush text-rose-ink",
};

/**
 * Last week against this week, exercise by exercise, with the total kg she
 * carried each week over the last few weeks. Tapping an exercise opens its
 * full session-by-session history. Hidden until she has logged weighted work.
 */
export function WeightProgressCard({ summary }: { summary: WeightProgressSummary }) {
  if (summary.exercises.length === 0) return null;

  const hasVolume = summary.weeks.some((week) => week.volumeKg > 0);
  const thisWeek = summary.weeks.at(-1);
  const lastWeek = summary.weeks.at(-2);
  const volumeDelta: Delta | null =
    summary.thisWeekVolumeKg === 0 && summary.lastWeekVolumeKg === 0
      ? null
      : summary.volumeChangeKg > 0
        ? { label: `+${wholeNumber(summary.volumeChangeKg)} kg`, tone: "up" }
        : summary.volumeChangeKg < 0
          ? { label: `−${wholeNumber(-summary.volumeChangeKg)} kg`, tone: "down" }
          : { label: "Same", tone: "same" };

  return (
    <Card className="mb-4 lg:mb-5">
      <CardHeader
        title="Your weights, week by week"
        description={`Heaviest set per exercise — this week against last week. This week counts what you have logged so far.`}
        className={hasVolume ? undefined : "mb-2"}
      />

      {hasVolume ? (
        <>
          <dl className="mb-4 grid grid-cols-3 gap-3">
            <div>
              <dt className="text-[0.8125rem] text-muted-foreground">This week so far</dt>
              <dd className="leading-snug font-semibold">
                <span className="numeral text-xl">{wholeNumber(summary.thisWeekVolumeKg)}</span> kg
              </dd>
              <dd className="text-[0.8125rem] text-muted-foreground">
                {thisWeek ? plural(thisWeek.sessions, "session") : ""}
              </dd>
            </div>
            <div>
              <dt className="text-[0.8125rem] text-muted-foreground">Last week</dt>
              <dd className="leading-snug font-semibold">
                <span className="numeral text-xl">{wholeNumber(summary.lastWeekVolumeKg)}</span> kg
              </dd>
              <dd className="text-[0.8125rem] text-muted-foreground">
                {lastWeek ? plural(lastWeek.sessions, "session") : ""}
              </dd>
            </div>
            <div>
              <dt className="text-[0.8125rem] text-muted-foreground">Change</dt>
              <dd className="leading-snug font-semibold">
                {volumeDelta ? (
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap",
                      TONE_CLASSES[volumeDelta.tone],
                    )}
                  >
                    {volumeDelta.label}
                  </span>
                ) : (
                  "—"
                )}
              </dd>
              <dd className="text-[0.8125rem] text-muted-foreground">vs last week</dd>
            </div>
          </dl>

          <h3 className="mb-1 text-[0.8125rem] font-semibold text-muted-foreground">
            Total kg lifted each week, last {WEIGHT_REVIEW_WEEKS} weeks
          </h3>
          <TrendChart
            points={summary.weeks.map((week) => ({ date: week.weekStart, value: week.volumeKg }))}
            unit="kg"
            label="Total lifted"
            className="mb-2 h-44"
          />
          <p className="mb-3 text-[0.8125rem] text-muted-foreground">
            {lastWeek ? `Last week: ${formatRange(lastWeek.weekStart, addDays(lastWeek.weekStart, 6))}` : ""}{" "}
            ·{" "}
            {thisWeek ? `This week: ${formatRange(thisWeek.weekStart, addDays(thisWeek.weekStart, 6))}` : ""}
          </p>
        </>
      ) : null}

      <ul className="-mx-1.5 divide-y divide-border">
        {summary.exercises.map((exercise) => {
          const delta = deltaFor(summary, exercise);
          return (
            <li key={exercise.key}>
              <Link
                href={`/workouts/exercises/${exercise.key}`}
                className="flex items-center gap-3 rounded-xl p-1.5 transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
              >
                <ExerciseFigure
                  exerciseKey={exercise.key}
                  name={exercise.name}
                  animate={false}
                  className="aspect-square size-12 shrink-0 rounded-xl"
                />
                <span className="min-w-0 flex-1">
                  <span className="block leading-snug font-semibold">{exercise.name}</span>
                  <span className="block text-[0.8125rem] text-muted-foreground">{detailFor(exercise)}</span>
                </span>
                {delta ? (
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-semibold",
                      TONE_CLASSES[delta.tone],
                    )}
                  >
                    {delta.tone === "up" ? (
                      <TrendingUp className="size-3.5" aria-hidden />
                    ) : delta.tone === "down" ? (
                      <TrendingDown className="size-3.5" aria-hidden />
                    ) : delta.tone === "same" ? (
                      <Minus className="size-3.5" aria-hidden />
                    ) : null}
                    {delta.label}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">
        Tap an exercise to see every session and how its weight has moved since you started it.
      </p>
    </Card>
  );
}
