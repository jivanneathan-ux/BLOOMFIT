import "server-only";
import type { Viewer } from "@/lib/auth/viewer";
import { addDays, type IsoDate } from "@/lib/dates";
import { gentleStreak } from "@/lib/habits";
import type { Tables } from "@/lib/supabase/database.types";
import { rows } from "./query";

export type HabitDefinition = Pick<
  Tables<"habit_definitions">,
  "id" | "name" | "icon" | "category" | "linked_to" | "position" | "is_active" | "is_starter"
>;

export interface Habit extends HabitDefinition {
  /** Days it was done in the loaded range, oldest first. */
  days: IsoDate[];
  streak: number;
}

const HISTORY_DAYS = 120;

export async function getHabits(viewer: Viewer, { includeArchived = false } = {}): Promise<Habit[]> {
  let query = viewer.supabase
    .from("habit_definitions")
    .select("id, name, icon, category, linked_to, position, is_active, is_starter")
    .eq("user_id", viewer.userId)
    .order("position")
    .order("created_at");
  if (!includeArchived) query = query.eq("is_active", true);

  const [definitions, history] = await Promise.all([
    rows(query, "your habits"),
    rows(
      viewer.supabase.rpc("habit_history", {
        p_from: addDays(viewer.today, -HISTORY_DAYS),
        p_to: viewer.today,
      }),
      "your habit history",
    ),
  ]);
  const byHabit = new Map(history.map((row) => [row.habit_id, row.days]));
  return definitions.map((habit) => {
    const days = byHabit.get(habit.id) ?? [];
    return { ...habit, days, streak: gentleStreak(days, viewer.today) };
  });
}

export interface WaterEntry {
  id: string;
  amount_ml: number;
  created_at: string;
}

export async function getWater(
  viewer: Viewer,
  date: IsoDate,
): Promise<{ entries: WaterEntry[]; total: number }> {
  const entries = await rows(
    viewer.supabase
      .from("water_logs")
      .select("id, amount_ml, created_at")
      .eq("user_id", viewer.userId)
      .eq("logged_on", date)
      .order("created_at", { ascending: false }),
    "your water",
  );
  return { entries, total: entries.reduce((sum, entry) => sum + entry.amount_ml, 0) };
}
