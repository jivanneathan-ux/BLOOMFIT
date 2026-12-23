"use client";

import { useRef } from "react";
import { Play, Square } from "lucide-react";
import { HabitFlower } from "@/components/illustrations/flower";
import type { missingFrom, SetDraft } from "@/lib/session";
import { usesDuration, usesReps, usesWeight, type PlannedExercise } from "@/lib/workouts";
import { cn } from "@/lib/utils";

const FIELD =
  "h-12 w-full min-w-0 flex-1 rounded-lg border border-input bg-card text-center text-lg font-semibold tabular-nums outline-none transition-colors focus:border-ring focus:ring-4 focus:ring-ring/25";

export function SetRow({
  exercise,
  number,
  set,
  missing,
  holding,
  onChange,
  onCommit,
  onToggle,
  onHold,
}: {
  exercise: PlannedExercise;
  number: number;
  set: SetDraft;
  missing: ReturnType<typeof missingFrom>;
  holding: boolean;
  onChange: (values: Partial<SetDraft>) => void;
  /** After changing a set that was already ticked. */
  onCommit: () => void;
  onToggle: () => void;
  onHold: () => void;
}) {
  const before = useRef("");
  const field = (key: "weight" | "reps" | "seconds", label: string, mode: "decimal" | "numeric") => (
    <input
      type="text"
      inputMode={mode}
      autoComplete="off"
      enterKeyHint="done"
      maxLength={6}
      aria-label={`Set ${number}, ${label}`}
      aria-invalid={missing === key || undefined}
      value={set[key]}
      onChange={(event) => onChange({ [key]: event.target.value.replace(/[^\d.,]/g, "") })}
      onFocus={(event) => {
        before.current = set[key];
        event.target.select();
      }}
      onBlur={() => {
        if (set.done && before.current !== set[key]) onCommit();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
      className={cn(
        FIELD,
        set.done && "border-transparent bg-blush",
        missing === key && "border-destructive",
      )}
    />
  );

  return (
    <li className="flex items-center gap-2.5">
      <span className="numeral w-6 shrink-0 text-center text-xl text-muted-foreground" aria-hidden>
        {number}
      </span>
      <div className="flex min-w-0 flex-1 gap-2.5">
        {usesWeight(exercise.kind)
          ? field("weight", exercise.kind === "assisted" ? "kilograms of help" : "kilograms", "decimal")
          : null}
        {usesReps(exercise.kind) ? field("reps", "reps", "numeric") : null}
        {usesDuration(exercise.kind) ? (
          <>
            {field("seconds", "seconds", "numeric")}
            {set.done ? null : (
              <button
                type="button"
                onClick={onHold}
                aria-label={
                  holding ? `Stop the timer for set ${number}` : `Start the timer for set ${number}`
                }
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-accent font-semibold text-accent-foreground transition-transform outline-none focus-visible:ring-4 focus-visible:ring-ring/35 active:scale-[0.97]"
              >
                {holding ? (
                  <Square className="size-4 fill-current" aria-hidden />
                ) : (
                  <Play className="size-4 fill-current" aria-hidden />
                )}
                {holding ? "Stop" : "Timer"}
              </button>
            )}
          </>
        ) : null}
      </div>
      <button
        type="button"
        aria-pressed={set.done}
        aria-label={`Set ${number} done`}
        onClick={onToggle}
        className="grid size-12 shrink-0 place-items-center rounded-full transition-transform duration-200 ease-petal outline-none focus-visible:ring-4 focus-visible:ring-ring/35 active:scale-90"
      >
        <HabitFlower done={set.done} className="size-10" />
      </button>
    </li>
  );
}
