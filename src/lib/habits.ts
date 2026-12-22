import { addDays, type IsoDate } from "./dates";

/**
 * Days in a row, with room to be human: today not being ticked yet never ends a
 * streak, and one missed day in between is forgiven.
 */
export function gentleStreak(days: IsoDate[], today: IsoDate): number {
  const done = new Set(days);
  let cursor = done.has(today) ? today : addDays(today, -1);
  let streak = 0;
  let graceUsed = false;
  while (true) {
    if (done.has(cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
      continue;
    }
    if (!graceUsed && streak > 0 && done.has(addDays(cursor, -1))) {
      graceUsed = true;
      cursor = addDays(cursor, -1);
      continue;
    }
    return streak;
  }
}

/** Share of possible habit ticks completed between two dates. */
export function habitPercent(done: number, activeHabits: number, days: number) {
  const possible = activeHabits * days;
  return possible > 0 ? Math.min(100, Math.round((done / possible) * 100)) : 0;
}

export const HABIT_ICONS = [
  "flower",
  "egg",
  "salad",
  "droplets",
  "dumbbell",
  "footprints",
  "moon",
  "sparkles",
  "stretch",
  "book",
  "sun",
  "heart",
  "bath",
  "pill",
  "phone-off",
  "smile",
] as const;
export type HabitIcon = (typeof HABIT_ICONS)[number];

export const HABIT_CATEGORIES = ["nourish", "move", "recover", "care"] as const;

export const HABIT_CATEGORY_LABELS: Record<(typeof HABIT_CATEGORIES)[number], string> = {
  nourish: "Nourish",
  move: "Move",
  recover: "Recover",
  care: "Self-care",
};
