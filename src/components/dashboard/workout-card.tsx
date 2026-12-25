import Link from "next/link";
import { ArrowRight, Check, Clock, ListChecks } from "lucide-react";
import { Pinky } from "@/components/illustrations/pinky";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StartWorkoutButton } from "@/components/workouts/start-workout";
import { ExerciseFigure } from "@/components/workouts/exercise-figure";
import type { SessionSummary, WorkoutDay } from "@/lib/data/workouts";
import { INTENSITY_LABELS, estimateMinutes, formatDuration } from "@/lib/workouts";
import { cn, plural } from "@/lib/utils";

export function WorkoutCard({
  day,
  active,
  className,
}: {
  day: WorkoutDay | undefined;
  active: SessionSummary | null;
  className?: string;
}) {
  const plan = day?.plan ?? null;
  const finished = day?.sessions.find((session) => session.status === "completed");
  const exercises = plan?.exercises ?? [];
  const lead = exercises.find((exercise) => exercise.kind !== "cardio") ?? exercises[0];
  const resting = !plan || plan.intensity === "rest";

  return (
    <Card className={cn("flex flex-col overflow-hidden p-0 sm:p-0", className)}>
      {lead ? (
        <ExerciseFigure
          exerciseKey={lead.key}
          name={lead.name}
          className="aspect-16/9 rounded-none lg:aspect-auto lg:min-h-52 lg:flex-1"
        />
      ) : (
        <div
          className="grid aspect-16/9 place-items-center bg-linear-to-br from-lavender to-blush lg:aspect-auto lg:min-h-52 lg:flex-1"
          aria-hidden
        >
          <Pinky variant="sleep" sizes="128px" className="h-36 aspect-[2/3] rounded-3xl" />
        </div>
      )}
      <div className="p-5 sm:p-6">
        <p className="text-[0.8125rem] font-semibold text-rose-ink">
          {finished
            ? "Done for today"
            : active
              ? "In progress"
              : plan
                ? INTENSITY_LABELS[plan.intensity]
                : "Today"}
        </p>
        <h2 className="mt-0.5 text-[1.75rem] leading-tight">
          {active?.title ?? plan?.title ?? "Nothing planned"}
        </h2>
        {finished ? (
          <p className="mt-1.5 text-sm text-muted-foreground">
            {finished.duration_seconds
              ? `${formatDuration(Math.round(finished.duration_seconds / 60) * 60)} well spent. `
              : ""}
            Rest and refuel now.
          </p>
        ) : resting ? (
          <p className="mt-1.5 text-sm text-muted-foreground">
            Muscles grow while you rest. A walk or a stretch is plenty.
          </p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <ListChecks className="size-4" aria-hidden />
              {plural(exercises.length, "exercise")}
            </li>
            <li className="flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden />
              about {estimateMinutes(exercises)} min
            </li>
          </ul>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {active ? (
            <Button asChild className="flex-1">
              <Link href={`/workouts/session/${active.id}`}>
                Continue <ArrowRight aria-hidden />
              </Link>
            </Button>
          ) : finished ? (
            <Button asChild variant="soft" className="flex-1">
              <Link href={`/workouts/session/${finished.id}`}>
                <Check aria-hidden /> See your session
              </Link>
            </Button>
          ) : plan && exercises.length > 0 ? (
            <StartWorkoutButton
              planId={plan.id}
              title={plan.title}
              className="flex-1"
              label={resting ? "Start gently" : "Start workout"}
            />
          ) : null}
          <Button
            asChild
            variant="outline"
            className={cn("grow", exercises.length > 0 && "min-[360px]:grow-0")}
          >
            <Link href="/workouts">See the week</Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
