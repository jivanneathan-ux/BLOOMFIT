"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronRight, Clock, ListChecks } from "lucide-react";
import { BloomMark, HabitFlower } from "@/components/illustrations/flower";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { SessionSummary, WorkoutDay } from "@/lib/data/workouts";
import { formatDate, type IsoDate } from "@/lib/dates";
import { INTENSITY_LABELS, describePrescription, estimateMinutes, formatDuration } from "@/lib/workouts";
import { cn, compactNumber, plural } from "@/lib/utils";
import { ExerciseFigure } from "./exercise-figure";
import { StartWorkoutButton } from "./start-workout";

const TONES = {
  focus: "bg-blush text-rose-ink",
  light: "bg-lavender text-lavender-ink",
  rest: "bg-sage-soft text-sage-ink",
} as const;

/** The week as a calendar, with the chosen day's plan underneath. */
export function WorkoutWeek({
  days,
  today,
  active,
}: {
  days: WorkoutDay[];
  today: IsoDate;
  active: SessionSummary | null;
}) {
  const [chosen, setChosen] = useState(() => (days.some((day) => day.date === today) ? today : days[0].date));
  const day = days.find((entry) => entry.date === chosen) ?? days[0];

  return (
    <>
      <ol
        className="mb-4 grid grid-cols-7 gap-1 rounded-2xl border border-border/70 bg-card p-1.5 shadow-card"
        aria-label="Days of the week"
      >
        {days.map(({ date, plan, sessions }) => {
          const selected = date === day.date;
          const done = sessions.some((session) => session.status === "completed");
          return (
            <li key={date}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => setChosen(date)}
                className={cn(
                  "flex w-full flex-col items-center rounded-xl py-2 transition-colors duration-200 outline-none focus-visible:ring-4 focus-visible:ring-ring/35",
                  selected ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                )}
              >
                <span className="sr-only">
                  {formatDate(date, "full")}, {done ? "done" : (plan?.title ?? "nothing planned")}
                </span>
                <span className={cn("text-xs", !selected && "text-muted-foreground")} aria-hidden>
                  {formatDate(date, "weekdayShort").slice(0, 2)}
                </span>
                <span
                  className={cn(
                    "numeral text-2xl leading-tight",
                    date === today && !selected && "text-rose-ink",
                  )}
                  aria-hidden
                >
                  {formatDate(date, "dayNumber")}
                </span>
                <span className="mt-0.5 grid h-5 place-items-center">
                  {done ? (
                    <HabitFlower done className="size-5" />
                  ) : (
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        plan?.intensity === "rest" || !plan
                          ? "bg-transparent"
                          : selected
                            ? "bg-primary-foreground/80"
                            : plan.intensity === "light"
                              ? "bg-lavender-deep"
                              : "bg-rose",
                      )}
                    />
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <DayPanel key={day.date} day={day} today={today} active={active} />
    </>
  );
}

function DayPanel({
  day,
  today,
  active,
}: {
  day: WorkoutDay;
  today: IsoDate;
  active: SessionSummary | null;
}) {
  const { plan, date } = day;
  const isToday = date === today;
  const finished = day.sessions.filter((session) => session.status === "completed");
  const exercises = plan?.exercises ?? [];
  const lead = exercises.find((exercise) => exercise.kind !== "cardio") ?? exercises[0];
  const resting = !plan || plan.intensity === "rest";

  return (
    <Card className="overflow-hidden p-0 sm:p-0">
      {lead ? (
        <ExerciseFigure
          exerciseKey={lead.key}
          name={lead.name}
          className="aspect-16/9 rounded-none sm:aspect-5/2"
        />
      ) : (
        <div className="grid aspect-5/2 place-items-center bg-linear-to-br from-lavender to-blush">
          <BloomMark className="size-20" />
        </div>
      )}
      <div className="p-5 sm:p-6">
        {plan ? (
          <span
            className={cn("inline-block rounded-full px-3 py-1 text-xs font-semibold", TONES[plan.intensity])}
          >
            {INTENSITY_LABELS[plan.intensity]}
          </span>
        ) : null}
        <h2 className="mt-2 text-[1.9rem] leading-tight">{plan?.title ?? "Nothing planned"}</h2>
        <p className="text-sm text-muted-foreground">{formatDate(date, "full")}</p>
        {plan?.note ? <p className="mt-2 text-sm">{plan.note}</p> : null}
        {exercises.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <ListChecks className="size-4" aria-hidden />
              {plural(exercises.length, "exercise")}
            </li>
            <li className="flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden />
              about {estimateMinutes(exercises)} min
            </li>
          </ul>
        ) : null}

        {finished.map((session) => (
          <Link
            key={session.id}
            href={`/workouts/session/${session.id}`}
            className="mt-4 flex items-center gap-3 rounded-xl bg-sage-soft px-4 py-3 text-sage-ink outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
          >
            <Check className="size-5 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 leading-snug font-semibold">{session.title}</span>
              <span className="block text-[0.8125rem]">
                Done
                {session.duration_seconds
                  ? ` in ${formatDuration(Math.max(60, Math.round(session.duration_seconds / 60) * 60))}`
                  : ""}
              </span>
            </span>
            <ChevronRight className="size-5 shrink-0" aria-hidden />
          </Link>
        ))}

        <div className="mt-4 flex gap-2">
          {active ? (
            <Button
              asChild
              size="lg"
              className="h-auto min-h-13 flex-1 shrink py-3 text-center leading-snug whitespace-normal"
            >
              <Link href={`/workouts/session/${active.id}`}>
                Continue {active.title} <ArrowRight aria-hidden />
              </Link>
            </Button>
          ) : plan && exercises.length > 0 && !(isToday && finished.length > 0) ? (
            <StartWorkoutButton
              planId={plan.id}
              title={plan.title}
              label={isToday ? (resting ? "Start gently" : "Start workout") : "Do this one today"}
              variant={isToday ? "primary" : "soft"}
              size="lg"
              className="flex-1"
            />
          ) : null}
        </div>

        {exercises.length > 0 ? (
          <ol className="mt-5 -mx-1.5">
            {exercises.map((exercise) => (
              <li key={exercise.id}>
                <Link
                  href={`/workouts/exercises/${exercise.key}`}
                  className="flex items-center gap-3 rounded-xl p-1.5 transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
                >
                  <ExerciseFigure
                    exerciseKey={exercise.key}
                    name={exercise.name}
                    animate={false}
                    className="aspect-square size-14 shrink-0 rounded-xl"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block leading-snug font-semibold">{exercise.name}</span>
                    <span className="block text-[0.8125rem] text-muted-foreground">
                      {describePrescription(exercise)}
                      {exercise.target_weight_kg ? `, ${compactNumber(exercise.target_weight_kg)} kg` : ""}
                    </span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            Rest is part of the plan. A walk, a stretch or a nap all count.
          </p>
        )}
      </div>
    </Card>
  );
}
