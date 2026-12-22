"use client";

import { useOptimistic } from "react";
import { useAction } from "@/hooks/use-action";
import { setHabitDone } from "@/lib/actions/wellbeing";
import type { IsoDate } from "@/lib/dates";

const slot = (habitId: string, date: IsoDate) => `${habitId}|${date}`;

/** Ticks change at once on screen and are saved in the background. */
export function useHabitToggle(habits: { id: string; days: IsoDate[] }[]) {
  const { run } = useAction();
  const saved = new Set(habits.flatMap((habit) => habit.days.map((day) => slot(habit.id, day))));
  const [changes, change] = useOptimistic<ReadonlyMap<string, boolean>, [string, boolean]>(
    NO_CHANGES,
    (current, [key, done]) => new Map(current).set(key, done),
  );
  const isDone = (habitId: string, date: IsoDate) => {
    const key = slot(habitId, date);
    return changes.get(key) ?? saved.has(key);
  };
  const toggle = (habitId: string, date: IsoDate) => {
    const done = !isDone(habitId, date);
    run(() => {
      change([slot(habitId, date), done]);
      return setHabitDone(habitId, date, done);
    });
  };
  return { isDone, toggle };
}

const NO_CHANGES: ReadonlyMap<string, boolean> = new Map();
