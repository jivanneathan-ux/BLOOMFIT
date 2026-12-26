import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PencilRuler } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { TrendChart } from "@/components/shared/trend-chart";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ExerciseFigure } from "@/components/workouts/exercise-figure";
import { ExerciseGuideText, GoingHeavier } from "@/components/workouts/exercise-guide";
import { requirePrimary } from "@/lib/auth/viewer";
import { getExerciseHistory, getPersonalRecords, getProgrammeExercise } from "@/lib/data/workouts";
import { formatDate } from "@/lib/dates";
import { EXERCISE_LIBRARY, guideFor } from "@/lib/exercise-library";
import {
  KIND_LABELS,
  describeBest,
  describePrescription,
  describeSet,
  formatDuration,
  sessionBest,
  suggestProgression,
  topEndStreak,
  usesDuration,
  usesWeight,
  type PlannedExercise,
} from "@/lib/workouts";
import { compactNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Exercise" };

type Props = PageProps<"/workouts/exercises/[key]">;

export default function ExercisePage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Exercise" back={{ href: "/workouts", label: "Workouts" }} />
          <PageSkeleton cards={3} />
        </>
      }
    >
      <Exercise params={params} />
    </Suspense>
  );
}

async function Exercise({ params }: { params: Props["params"] }) {
  const { key: raw } = await params;
  const key = decodeURIComponent(raw).slice(0, 80);
  const viewer = await requirePrimary();
  const [planned, history, records] = await Promise.all([
    getProgrammeExercise(viewer, key),
    getExerciseHistory(viewer, key),
    getPersonalRecords(viewer),
  ]);
  const library = EXERCISE_LIBRARY.get(key);
  const record = records.find((entry) => entry.exercise_key === key);
  const name = planned?.name ?? library?.name ?? record?.exercise_name;
  const kind = planned?.kind ?? library?.kind ?? record?.kind;
  if (!name || !kind) notFound();

  const exercise: PlannedExercise = planned ?? {
    key,
    name,
    kind,
    muscles: library?.muscles ?? [],
    note: null,
    target_weight_kg: null,
    ...(library?.defaults ?? {
      sets: 3,
      reps_min: 10,
      reps_max: 12,
      per_side: false,
      duration_seconds: null,
      rest_seconds: 60,
    }),
  };
  const last = history[0];
  const suggestion = suggestProgression(
    exercise,
    last?.sets ?? [],
    "good",
    topEndStreak(
      history.map((session) => ({ sets: session.sets })),
      exercise,
    ),
  );
  const used = last ? sessionBest(kind, last.sets) : null;
  const points = history
    .map((session) => ({ date: session.date, value: sessionBest(kind, session.sets) }))
    .filter((point): point is { date: string; value: number } => point.value !== null)
    .reverse();
  const unit = usesDuration(kind)
    ? "sec"
    : usesWeight(kind) && last?.sets.some((set) => set.weight_kg !== null)
      ? "kg"
      : "reps";
  const best = record ? describeBest(record) : null;

  const facts = [
    { label: "Your plan", value: describePrescription(exercise) },
    { label: "Rest", value: exercise.rest_seconds > 0 ? formatDuration(exercise.rest_seconds) : "None" },
    {
      label: used !== null ? "Last time" : exercise.target_weight_kg !== null ? "Weight" : "Type",
      value:
        used !== null
          ? `${compactNumber(used)} ${unit}`
          : exercise.target_weight_kg !== null
            ? `${compactNumber(exercise.target_weight_kg)} kg`
            : KIND_LABELS[kind],
    },
    ...(best ? [{ label: "Personal best", value: `${best.value} ${best.detail}`.trim() }] : []),
  ];

  return (
    <>
      <PageHeader
        title={name}
        description={library?.equipment}
        back={{ href: "/workouts", label: "Workouts" }}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-5">
        <div className="grid gap-4 lg:gap-5">
          <ExerciseFigure exerciseKey={key} name={name} className="aspect-4/3 sm:aspect-16/9" />
          {exercise.muscles.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label="Target muscles">
              {exercise.muscles.map((muscle) => (
                <li
                  key={muscle}
                  className="rounded-full bg-blush px-3.5 py-1.5 text-[0.8125rem] font-semibold text-foreground"
                >
                  {muscle}
                </li>
              ))}
            </ul>
          ) : null}
          <Card>
            <dl className="grid grid-cols-2 gap-4">
              {facts.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-[0.8125rem] text-muted-foreground">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm">
              <span className="block font-semibold">
                {suggestion.tone === "start" ? "Your first time" : "Next time"}
              </span>
              {suggestion.text}
              {last?.note ? (
                <span className="mt-2 block">
                  <span className="font-semibold">Your note last time:</span> {last.note}
                </span>
              ) : null}
            </p>
            {exercise.note ? (
              <p className="mt-3 text-sm text-muted-foreground italic">{exercise.note}</p>
            ) : null}
          </Card>
          <Card>
            <CardHeader title="How to do it" />
            <ExerciseGuideText guide={guideFor(key, planned?.instructions)} />
            <GoingHeavier kind={kind} />
          </Card>
        </div>

        <div className="grid gap-4 lg:gap-5">
          <Card>
            <CardHeader
              title="Your progress"
              description={
                points.length > 0
                  ? unit === "kg" && kind === "assisted"
                    ? "Less help means more strength"
                    : `Best set of each session, in ${unit}`
                  : "It starts with your first session"
              }
              className={points.length > 0 ? undefined : "mb-0"}
            />
            {points.length > 0 ? (
              <TrendChart points={points} unit={unit} label="Best set" className="mb-3 h-48" />
            ) : null}
            <ul className="divide-y divide-border">
              {history.slice(0, 12).map((session) => (
                <li key={session.id}>
                  <Link
                    href={`/workouts/session/${session.id}`}
                    className="block rounded-md py-2.5 outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
                  >
                    <span className="block text-sm font-semibold">{formatDate(session.date, "medium")}</span>
                    <span className="block text-[0.8125rem] text-muted-foreground">
                      {session.sets.map((set) => describeSet(kind, set)).join(", ")}
                    </span>
                    {session.note ? (
                      <span className="block text-[0.8125rem] text-muted-foreground italic">
                        {session.note}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          {planned ? (
            <Button asChild variant="outline" size="lg">
              <Link href="/workouts/plan">
                <PencilRuler aria-hidden /> Change it in my plan
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </>
  );
}
