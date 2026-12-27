"use client";

import {
  ChevronDown,
  Feather,
  Info,
  Minus,
  Plus,
  Sparkles,
  Sprout,
  TrendingUp,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { HabitFlower } from "@/components/illustrations/flower";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/field";
import { Panda3D } from "@/components/shared/panda-3d";
import { ExerciseFigure } from "@/components/workouts/exercise-figure";
import type { PandaLook } from "@/lib/panda-look";
import { buddyMoodFor } from "@/lib/panda-mood";
import type { LastTime } from "@/lib/data/workouts";
import { formatDate } from "@/lib/dates";
import { MAX_SETS, isExerciseDone, type missingFrom, type SetDraft } from "@/lib/session";
import {
  describePrescription,
  describeSet,
  formatDuration,
  usesDuration,
  usesWeight,
  type PlannedExercise,
  type Suggestion,
} from "@/lib/workouts";
import { cn } from "@/lib/utils";
import { SetRow } from "./set-row";

const TONES: Record<Suggestion["tone"], { icon: LucideIcon; className: string }> = {
  up: { icon: TrendingUp, className: "bg-sage-soft text-sage-ink" },
  almost: { icon: Sparkles, className: "bg-lavender text-lavender-ink" },
  steady: { icon: Waves, className: "bg-blush text-foreground" },
  ease: { icon: Feather, className: "bg-lavender text-lavender-ink" },
  start: { icon: Sprout, className: "bg-peach text-peach-ink" },
};

export interface SetProblem {
  position: number;
  index: number;
  missing: ReturnType<typeof missingFrom>;
}

export function ExerciseCard({
  exercise,
  position,
  sets,
  suggestion,
  last,
  note,
  open,
  problem,
  holdingIndex,
  onOpen,
  onGuide,
  onNoteChange,
  onChange,
  onCommit,
  onToggle,
  onHold,
  onAddSet,
  onRemoveSet,
  look,
}: {
  exercise: PlannedExercise;
  position: number;
  sets: SetDraft[];
  suggestion: Suggestion;
  last: LastTime | undefined;
  note: string;
  open: boolean;
  problem: SetProblem | null;
  holdingIndex: number | null;
  onOpen: () => void;
  onGuide: () => void;
  onNoteChange: (note: string) => void;
  onChange: (index: number, values: Partial<SetDraft>) => void;
  onCommit: (index: number) => void;
  onToggle: (index: number) => void;
  onHold: (index: number) => void;
  onAddSet: () => void;
  onRemoveSet: () => void;
  look?: PandaLook;
}) {
  const complete = isExerciseDone(sets);
  const done = sets.filter((set) => set.done).length;
  const tone = TONES[suggestion.tone];
  const canRemove = sets.length > 1 && !sets.at(-1)?.done;
  const side = exercise.per_side ? " a side" : "";

  return (
    <Card
      id={`exercise-${position}`}
      className={cn("scroll-mt-28 p-0 transition-shadow sm:p-0", open && "shadow-lift")}
    >
      <h2 className="font-sans text-base">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`sets-${position}`}
          onClick={onOpen}
          className="flex w-full items-center gap-3 rounded-2xl p-3 text-left outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
        >
          <ExerciseFigure
            exerciseKey={exercise.key}
            name={exercise.name}
            animate={false}
            className="aspect-square size-14 shrink-0 rounded-xl"
          />
          <span className="min-w-0 flex-1">
            <span className="block leading-snug font-semibold">{exercise.name}</span>
            <span className="block text-[0.8125rem] font-normal text-muted-foreground">
              {describePrescription(exercise)}
            </span>
          </span>
          {complete ? (
            <>
              <HabitFlower done className="size-9 shrink-0" />
              <span className="sr-only">Done</span>
            </>
          ) : (
            <span className="shrink-0 text-sm font-semibold text-muted-foreground tabular-nums">
              {done}/{sets.length}
              <span className="sr-only"> sets done</span>
            </span>
          )}
          <ChevronDown
            className={cn(
              "size-5 shrink-0 text-muted-foreground transition-transform duration-300 ease-petal",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </h2>

      <div
        id={`sets-${position}`}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-400 ease-petal",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">
          <div className="grid gap-4 px-4 pt-1 pb-4">
            <div className="relative">
              <ExerciseFigure
                exerciseKey={exercise.key}
                name={exercise.name}
                animate={open}
                className="aspect-16/9"
              />
              {open ? (
                <div aria-hidden className="absolute bottom-1 left-2">
                  <Panda3D
                    mood={buddyMoodFor(exercise.kind, exercise.muscles)}
                    look={look}
                    spin={false}
                    hint={false}
                    className="h-28 w-24"
                  />
                </div>
              ) : null}
              <Button
                variant="outline"
                size="sm"
                className="absolute right-2.5 bottom-2.5 border-transparent bg-card/85"
                onClick={onGuide}
              >
                <Info aria-hidden /> How to
              </Button>
            </div>
            <p
              className={cn(
                "flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-[0.8125rem] leading-snug font-medium",
                tone.className,
              )}
            >
              <tone.icon className="mt-px size-4 shrink-0" aria-hidden />
              {suggestion.text}
            </p>
            {exercise.note ? (
              <p className="px-1 text-[0.8125rem] text-muted-foreground italic">{exercise.note}</p>
            ) : null}
            <Field
              label="Note for next time"
              optional
              hint={
                last?.note && note.trim() === last.note.trim()
                  ? "Carried from last time. Change it, or clear it if it no longer applies."
                  : "For things like the machine setting or how it felt."
              }
            >
              <Textarea
                value={note}
                maxLength={500}
                placeholder="Seat on 4. Last set felt wobbly at the knees."
                onChange={(event) => onNoteChange(event.target.value)}
              />
            </Field>
            {last ? (
              <p className="px-1 text-[0.8125rem] text-muted-foreground">
                Last time, {formatDate(last.performed_on, "medium")}:{" "}
                {last.sets.map((set) => describeSet(exercise.kind, set)).join(", ")}
              </p>
            ) : null}

            <div>
              <div
                className="mb-1.5 flex gap-2.5 text-center text-xs font-semibold text-muted-foreground"
                aria-hidden
              >
                <span className="w-6">Set</span>
                <span className="flex flex-1 gap-2.5">
                  {usesWeight(exercise.kind) ? (
                    <span className="flex-1">{exercise.kind === "assisted" ? "kg of help" : "kg"}</span>
                  ) : null}
                  <span className="flex-1">
                    {usesDuration(exercise.kind) ? `Seconds${side}` : `Reps${side}`}
                  </span>
                  {usesDuration(exercise.kind) ? <span className="flex-1" /> : null}
                </span>
                <span className="w-12">Done</span>
              </div>
              <ol className="grid gap-2">
                {sets.map((set, index) => (
                  <SetRow
                    key={index}
                    exercise={exercise}
                    number={index + 1}
                    set={set}
                    missing={problem?.index === index ? problem.missing : null}
                    holding={holdingIndex === index}
                    onChange={(values) => onChange(index, values)}
                    onCommit={() => onCommit(index)}
                    onToggle={() => onToggle(index)}
                    onHold={() => onHold(index)}
                  />
                ))}
              </ol>
              {problem?.missing ? (
                <p role="alert" className="mt-2 text-center text-[0.8125rem] font-medium text-destructive">
                  {problem.missing === "reps"
                    ? "How many reps did you do?"
                    : problem.missing === "seconds"
                      ? "How long did you go?"
                      : "That weight looks a little unusual."}
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex">
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2 px-3"
                  onClick={onAddSet}
                  disabled={sets.length >= MAX_SETS}
                >
                  <Plus aria-hidden /> Set
                </Button>
                {canRemove ? (
                  <Button variant="ghost" size="sm" className="px-3" onClick={onRemoveSet}>
                    <Minus aria-hidden /> Set
                  </Button>
                ) : null}
              </div>
              {exercise.rest_seconds > 0 ? (
                <p className="text-[0.8125rem] text-muted-foreground">
                  Rest {formatDuration(exercise.rest_seconds)} between sets
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
