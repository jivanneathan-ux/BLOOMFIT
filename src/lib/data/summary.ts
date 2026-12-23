import "server-only";
import { cache } from "react";
import type { Viewer } from "@/lib/auth/viewer";
import type { IsoDate } from "@/lib/dates";
import { habitPercent } from "@/lib/habits";
import { loggedAverages } from "@/lib/nutrition";
import type { Database } from "@/lib/supabase/database.types";
import { rows } from "./query";

export type DaySummary = Database["public"]["Functions"]["daily_summary"]["Returns"][number];

/** One row per day with everything that was logged, including empty days. */
export const getDailySummary = cache(
  async (viewer: Viewer, from: IsoDate, to: IsoDate): Promise<DaySummary[]> =>
    rows(viewer.supabase.rpc("daily_summary", { p_from: from, p_to: to }), "your days"),
);

export interface PeriodStats {
  workouts: number;
  workoutMinutes: number;
  daysLogged: number;
  averageCalories: number;
  averageProtein: number;
  averageCarbs: number;
  averageFat: number;
  proteinDays: number;
  waterDays: number;
  averageWaterMl: number;
  habitPercent: number;
  habitsDone: number;
  recoveryDays: number;
  spentRm: number;
}

/** Totals for a week or a month. Days still in the future are left out. */
export function summarisePeriod(
  days: DaySummary[],
  {
    today,
    activeHabits,
    proteinTarget,
    waterTarget,
  }: { today: IsoDate; activeHabits: number; proteinTarget: number; waterTarget: number },
): PeriodStats {
  const past = days.filter((day) => day.day <= today);
  const averages = loggedAverages(past);
  const waterLogged = past.filter((day) => day.water_ml > 0);
  const habitsDone = past.reduce((sum, day) => sum + day.habits_done, 0);
  return {
    workouts: past.reduce((sum, day) => sum + day.workouts_completed, 0),
    workoutMinutes: Math.round(past.reduce((sum, day) => sum + day.workout_seconds, 0) / 60),
    daysLogged: averages.days,
    averageCalories: averages.calories,
    averageProtein: averages.protein_g,
    averageCarbs: averages.carbs_g,
    averageFat: averages.fat_g,
    proteinDays: past.filter((day) => day.protein_g >= proteinTarget * 0.9 && day.food_entries > 0).length,
    waterDays: past.filter((day) => day.water_ml >= waterTarget).length,
    averageWaterMl: waterLogged.length
      ? Math.round(waterLogged.reduce((sum, day) => sum + day.water_ml, 0) / waterLogged.length)
      : 0,
    habitPercent: habitPercent(habitsDone, activeHabits, past.length),
    habitsDone,
    recoveryDays: past.filter((day) => day.recovery_done > 0).length,
    spentRm: past.reduce((sum, day) => sum + day.spent_rm, 0),
  };
}
